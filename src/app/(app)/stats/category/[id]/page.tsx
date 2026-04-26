"use client";

import { useMemo } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { TopBar } from "@/components/shell/TopBar";
import { TxRow } from "@/components/tx/TxRow";
import {
  useCategories,
  useProfile,
  useSheets,
  useTransactions,
} from "@/lib/query/hooks";
import { dateGroupLabel, formatCurrency } from "@/lib/format";
import { inRange, rangeFor, type RangeKey } from "@/lib/dateRange";

export default function CategoryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const rangeKey = (sp.get("range") as RangeKey) ?? "month";
  const sheetId = sp.get("sheet") ?? "all";
  const kind = (sp.get("kind") as "expense" | "income") ?? "expense";

  const tx = useTransactions();
  const cats = useCategories();
  const sheets = useSheets();
  const profile = useProfile();
  const currency = profile.data?.currency ?? "USD";

  const range = useMemo(() => rangeFor(rangeKey), [rangeKey]);
  const cat = (cats.data ?? []).find((c) => c.id === id);

  const filtered = (tx.data ?? []).filter(
    (t) =>
      (id === "uncategorized" ? t.category_id === null : t.category_id === id) &&
      t.kind === kind &&
      inRange(t.occurred_at, range) &&
      (sheetId === "all" || t.sheet_id === sheetId),
  );

  const total = filtered.reduce((s, t) => s + t.amount_cents, 0);
  const sheetById = new Map((sheets.data ?? []).map((s) => [s.id, s]));

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const t of filtered) {
      const key = t.occurred_at.slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered]);

  return (
    <>
      <TopBar title={cat?.name ?? "Uncategorized"} subtitle={range.label} back />

      <div className="px-6 pt-3">
        <div
          className="rounded-3xl p-5 mb-4"
          style={{
            background: `linear-gradient(135deg, ${cat?.color ?? "#94a3b8"}22, ${cat?.color ?? "#94a3b8"}05)`,
            border: `1px solid ${cat?.color ?? "#94a3b8"}33`,
          }}
        >
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
            Total {kind === "expense" ? "spent" : "earned"}
          </p>
          <p className="text-3xl font-bold tabular-nums">{formatCurrency(total, currency)}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {filtered.length} transaction{filtered.length === 1 ? "" : "s"}
          </p>
        </div>

        {grouped.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-10">No transactions.</p>
        ) : (
          grouped.map(([date, items]) => (
            <div key={date} className="mb-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2 px-1">
                {dateGroupLabel(date + "T00:00:00Z")}
              </p>
              <div className="bg-card border border-border rounded-2xl px-3 divide-y divide-border/50">
                {items.map((t) => (
                  <div key={t.id} className="relative">
                    <TxRow tx={t} category={cat} currency={currency} href={`/sheets/${t.sheet_id}/tx/${t.id}`} />
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground absolute right-1 -bottom-0.5">
                      {sheetById.get(t.sheet_id)?.name}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}

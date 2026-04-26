"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Plus, Settings } from "lucide-react";
import { TopBar } from "@/components/shell/TopBar";
import { TxRow } from "@/components/tx/TxRow";
import { RangeFilter } from "@/components/stats/RangeFilter";
import {
  useCategories,
  useProfile,
  useSheet,
  useTransactions,
} from "@/lib/query/hooks";
import { dateGroupLabel, formatCurrency } from "@/lib/format";
import { inRange, rangeFor, type RangeKey } from "@/lib/dateRange";

export default function SheetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const sheet = useSheet(id);
  const tx = useTransactions(id);
  const cats = useCategories();
  const profile = useProfile();
  const currency = profile.data?.currency ?? "USD";
  const [rangeKey, setRangeKey] = useState<RangeKey>("month");
  const range = useMemo(() => rangeFor(rangeKey), [rangeKey]);

  const filtered = (tx.data ?? []).filter((t) => inRange(t.occurred_at, range));

  const expense = filtered.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount_cents, 0);
  const income = filtered.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount_cents, 0);
  const net = income - expense;

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const t of filtered) {
      const key = t.occurred_at.slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered]);

  const catById = useMemo(() => {
    const m = new Map<string, NonNullable<typeof cats.data>[number]>();
    (cats.data ?? []).forEach((c) => m.set(c.id, c));
    return m;
  }, [cats.data]);

  return (
    <>
      <TopBar
        title={sheet.data?.name ?? "Sheet"}
        back
        rightAction={
          <Link
            href={`/sheets/${id}/settings`}
            className="w-10 h-10 -mr-2 flex items-center justify-center rounded-full active:bg-secondary"
            aria-label="Sheet settings"
          >
            <Settings size={20} />
          </Link>
        }
      />

      <div className="px-6 pt-2 pb-3 sticky top-14 bg-background z-30">
        <div
          className="rounded-3xl p-5 mb-3"
          style={{
            background: `linear-gradient(135deg, ${sheet.data?.color ?? "#10b981"}22, ${sheet.data?.color ?? "#10b981"}05)`,
            border: `1px solid ${sheet.data?.color ?? "#10b981"}33`,
          }}
        >
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
            Net · {range.label}
          </p>
          <p className="text-3xl font-bold tabular-nums">{formatCurrency(net, currency)}</p>
          <div className="mt-3 flex items-center gap-4 text-xs">
            <span className="text-muted-foreground">
              <span className="text-foreground font-semibold">{formatCurrency(expense, currency)}</span> spent
            </span>
            <span className="text-muted-foreground">
              <span className="text-emerald-400 font-semibold">{formatCurrency(income, currency)}</span> earned
            </span>
          </div>
        </div>

        <RangeFilter value={rangeKey} onChange={setRangeKey} />
      </div>

      <div className="flex-1 overflow-y-auto px-6 pt-4 pb-4 scrollbar-hide">
        {tx.isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-card animate-pulse" />
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <p className="font-semibold mb-1 text-foreground">No transactions yet</p>
            <p className="text-sm">Tap + to log your first one.</p>
          </div>
        ) : (
          grouped.map(([date, items]) => (
            <div key={date} className="mb-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2 px-1">
                {dateGroupLabel(date + "T00:00:00Z")}
              </p>
              <div className="bg-card border border-border rounded-2xl px-3 divide-y divide-border/50">
                {items.map((t) => (
                  <TxRow
                    key={t.id}
                    tx={t}
                    category={t.category_id ? catById.get(t.category_id) : undefined}
                    currency={currency}
                    href={`/sheets/${id}/tx/${t.id}`}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <Link
        href={`/sheets/${id}/tx/new`}
        className="fixed bottom-24 right-6 w-14 h-14 bg-primary text-primary-foreground rounded-full flex items-center justify-center shadow-2xl shadow-primary/40 z-30 active:scale-95 transition-transform"
        aria-label="Add transaction"
      >
        <Plus size={24} strokeWidth={2.5} />
      </Link>
    </>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { TopBar } from "@/components/shell/TopBar";
import { Donut, type DonutSlice } from "@/components/stats/Donut";
import { RangeFilter } from "@/components/stats/RangeFilter";
import {
  useCategories,
  useProfile,
  useSheets,
  useTransactions,
} from "@/lib/query/hooks";
import { formatCurrency } from "@/lib/format";
import { inRange, rangeFor, type RangeKey } from "@/lib/dateRange";
import { iconFor } from "@/lib/icons";

export default function StatsPage() {
  const tx = useTransactions();
  const cats = useCategories();
  const sheets = useSheets();
  const profile = useProfile();
  const currency = profile.data?.currency ?? "USD";

  const [view, setView] = useState<"expense" | "income">("expense");
  const [rangeKey, setRangeKey] = useState<RangeKey>("month");
  const [sheetId, setSheetId] = useState<string | "all">("all");
  const range = useMemo(() => rangeFor(rangeKey), [rangeKey]);

  const filtered = (tx.data ?? []).filter(
    (t) =>
      inRange(t.occurred_at, range) &&
      t.kind === view &&
      (sheetId === "all" || t.sheet_id === sheetId),
  );

  const expenseAll = (tx.data ?? [])
    .filter((t) => inRange(t.occurred_at, range) && t.kind === "expense" && (sheetId === "all" || t.sheet_id === sheetId))
    .reduce((s, t) => s + t.amount_cents, 0);
  const incomeAll = (tx.data ?? [])
    .filter((t) => inRange(t.occurred_at, range) && t.kind === "income" && (sheetId === "all" || t.sheet_id === sheetId))
    .reduce((s, t) => s + t.amount_cents, 0);
  const net = incomeAll - expenseAll;

  const total = filtered.reduce((s, t) => s + t.amount_cents, 0);

  const breakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of filtered) {
      const k = t.category_id ?? "uncategorized";
      map.set(k, (map.get(k) ?? 0) + t.amount_cents);
    }
    const rows = Array.from(map.entries()).map(([cid, amt]) => {
      const cat = cid === "uncategorized" ? null : (cats.data ?? []).find((c) => c.id === cid);
      return {
        id: cid,
        name: cat?.name ?? "Uncategorized",
        icon: cat?.icon,
        color: cat?.color ?? "#94a3b8",
        amountCents: amt,
      };
    });
    rows.sort((a, b) => b.amountCents - a.amountCents);
    return rows;
  }, [filtered, cats.data]);

  const slices: DonutSlice[] = breakdown.map((b) => ({
    id: b.id,
    label: b.name,
    amountCents: b.amountCents,
    color: b.color,
  }));

  return (
    <>
      <TopBar title="Analytics" />

      <div className="px-6 pt-2">
        <div className="flex bg-secondary rounded-2xl p-1 mb-4">
          {(["expense", "income"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setView(k)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold capitalize transition-all ${
                view === k ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              {k === "expense" ? "Expenses" : "Income"}
            </button>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1 mb-4">
          <button
            onClick={() => setSheetId("all")}
            className={`px-4 h-9 rounded-full text-sm font-semibold whitespace-nowrap ${
              sheetId === "all" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
            }`}
          >
            All sheets
          </button>
          {(sheets.data ?? []).map((s) => (
            <button
              key={s.id}
              onClick={() => setSheetId(s.id)}
              className={`px-4 h-9 rounded-full text-sm font-semibold whitespace-nowrap ${
                sheetId === s.id ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>

        <RangeFilter value={rangeKey} onChange={setRangeKey} />

        <div className="flex justify-center my-6">
          <Donut
            data={slices}
            totalCents={total}
            centerLabel={view === "expense" ? "SPENT" : "EARNED"}
            subLabel={range.label}
            currency={currency}
          />
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          <Stat label="Spent" value={formatCurrency(expenseAll, currency)} />
          <Stat label="Earned" value={formatCurrency(incomeAll, currency)} positive />
          <Stat
            label="Net"
            value={formatCurrency(net, currency)}
            positive={net >= 0}
            negative={net < 0}
          />
        </div>

        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
          Breakdown
        </p>

        {breakdown.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-10">No data for this range.</p>
        ) : (
          <ul className="space-y-1 pb-4">
            {breakdown.map((c) => {
              const Icon = iconFor(c.icon ?? undefined);
              const pct = total > 0 ? (c.amountCents / total) * 100 : 0;
              return (
                <li key={c.id}>
                  <Link
                    href={`/stats/category/${c.id}?range=${rangeKey}&sheet=${sheetId}&kind=${view}`}
                    className="py-3 flex items-center gap-3 active:bg-secondary/40 rounded-xl px-1"
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${c.color}22`, color: c.color }}
                    >
                      <Icon size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-semibold text-sm truncate">{c.name}</span>
                        <span className="font-bold text-sm tabular-nums">
                          {formatCurrency(c.amountCents, currency)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: c.color }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-muted-foreground w-9 text-right">
                          {Math.round(pct)}%
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}

function Stat({
  label,
  value,
  positive,
  negative,
}: {
  label: string;
  value: string;
  positive?: boolean;
  negative?: boolean;
}) {
  return (
    <div className="bg-card border border-border rounded-2xl p-3">
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
        {label}
      </p>
      <p
        className={`text-base font-bold tabular-nums ${
          positive ? "text-emerald-400" : negative ? "text-destructive" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

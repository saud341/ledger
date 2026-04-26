"use client";

import Link from "next/link";
import type { Sheet, Transaction } from "@/lib/supabase/types";
import { formatCurrency, relativeTime } from "@/lib/format";

export function SheetCard({
  sheet,
  transactions,
  currency,
}: {
  sheet: Sheet;
  transactions: Transaction[];
  currency: string;
}) {
  const inSheet = transactions.filter((t) => t.sheet_id === sheet.id);
  const expense = inSheet.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount_cents, 0);
  const income = inSheet.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount_cents, 0);
  const net = income - expense;
  const lastTx = inSheet[0];
  const updated = lastTx?.occurred_at ?? sheet.updated_at;

  return (
    <Link
      href={`/sheets/${sheet.id}`}
      className="block bg-card border border-border rounded-3xl p-5 active:scale-[0.98] transition-transform"
    >
      <div className="flex justify-between items-start mb-6">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-lg text-white"
          style={{ backgroundColor: sheet.color }}
        >
          {sheet.name.charAt(0).toUpperCase()}
        </div>
        <span className="text-xs font-medium text-muted-foreground bg-secondary px-2.5 py-1 rounded-full">
          {relativeTime(updated)}
        </span>
      </div>
      <p className="text-sm font-medium text-muted-foreground mb-1">{sheet.name}</p>
      <p className="text-2xl font-bold tabular-nums">{formatCurrency(net, currency)}</p>
      <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
        <span>
          <span className="text-foreground font-semibold">{formatCurrency(expense, currency)}</span> spent
        </span>
        <span>
          <span className="text-foreground font-semibold">{formatCurrency(income, currency)}</span> earned
        </span>
      </div>
    </Link>
  );
}

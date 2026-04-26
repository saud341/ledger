"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { TopBar } from "@/components/shell/TopBar";
import { SheetCard } from "@/components/sheets/SheetCard";
import { NewSheetModal } from "@/components/sheets/NewSheetModal";
import { useSheets, useTransactions, useProfile } from "@/lib/query/hooks";
import { formatCurrency } from "@/lib/format";

export default function SheetsHome() {
  const [open, setOpen] = useState(false);
  const sheets = useSheets();
  const tx = useTransactions();
  const profile = useProfile();
  const currency = profile.data?.currency ?? "USD";

  const allTx = tx.data ?? [];
  const totalExpense = allTx.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount_cents, 0);
  const totalIncome = allTx.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount_cents, 0);
  const netBalance = totalIncome - totalExpense;

  return (
    <>
      <TopBar title="Your Sheets" />

      <div className="flex-1 overflow-y-auto px-6 pt-2 scrollbar-hide">
        <div className="mb-6">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1">
            Total balance
          </p>
          <h2 className="text-4xl font-bold tracking-tight tabular-nums">
            {formatCurrency(netBalance, currency)}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {formatCurrency(totalExpense, currency)} spent · {formatCurrency(totalIncome, currency)} earned
          </p>
        </div>

        {sheets.isLoading ? (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-32 rounded-3xl bg-card animate-pulse" />
            ))}
          </div>
        ) : (sheets.data?.length ?? 0) === 0 ? (
          <EmptyState onCreate={() => setOpen(true)} />
        ) : (
          <div className="space-y-4">
            {sheets.data!.map((s) => (
              <SheetCard key={s.id} sheet={s} transactions={allTx} currency={currency} />
            ))}
          </div>
        )}
      </div>

      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-6 w-14 h-14 bg-primary text-primary-foreground rounded-full flex items-center justify-center shadow-2xl shadow-primary/40 z-30 active:scale-95 transition-transform"
        aria-label="New sheet"
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>

      <NewSheetModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="text-center py-16">
      <p className="font-semibold mb-1">No sheets yet</p>
      <p className="text-sm text-muted-foreground mb-4">
        Create your first sheet to start tracking.
      </p>
      <button
        onClick={onCreate}
        className="px-5 h-12 rounded-2xl bg-primary text-primary-foreground font-semibold"
      >
        Create sheet
      </button>
    </div>
  );
}

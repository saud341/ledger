"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Tag, Calendar, NotebookPen } from "lucide-react";
import { TopBar } from "@/components/shell/TopBar";
import { AmountPad } from "./AmountPad";
import { CategoryPickerSheet } from "@/components/categories/CategoryPickerSheet";
import {
  useCategories,
  useCreateTransaction,
  useDeleteTransaction,
  useProfile,
  useUpdateTransaction,
} from "@/lib/query/hooks";
import { formatCurrency, parseAmountToCents } from "@/lib/format";
import { iconFor } from "@/lib/icons";
import type { Transaction } from "@/lib/supabase/types";

export function TransactionForm({
  sheetId,
  existing,
}: {
  sheetId: string;
  existing?: Transaction;
}) {
  const router = useRouter();
  const cats = useCategories();
  const profile = useProfile();
  const currency = profile.data?.currency ?? "USD";

  const [kind, setKind] = useState<"expense" | "income">(existing?.kind ?? "expense");
  const [amount, setAmount] = useState<string>(
    existing ? (existing.amount_cents / 100).toFixed(2).replace(/\.00$/, "") : "",
  );
  const [categoryId, setCategoryId] = useState<string | null>(existing?.category_id ?? null);
  const [note, setNote] = useState<string>(existing?.note ?? "");
  const [date, setDate] = useState<string>(
    (existing?.occurred_at ?? new Date().toISOString()).slice(0, 10),
  );
  const [pickerOpen, setPickerOpen] = useState(false);

  const create = useCreateTransaction();
  const update = useUpdateTransaction();
  const remove = useDeleteTransaction();

  const category = useMemo(
    () => (categoryId ? (cats.data ?? []).find((c) => c.id === categoryId) : undefined),
    [cats.data, categoryId],
  );
  const CatIcon = iconFor(category?.icon);
  const cents = parseAmountToCents(amount || "0");

  async function save() {
    if (cents <= 0) return;
    if (existing) {
      await update.mutateAsync({
        id: existing.id,
        kind,
        amount_cents: cents,
        category_id: categoryId,
        note: note || null,
        occurred_at: new Date(date).toISOString(),
      });
    } else {
      await create.mutateAsync({
        sheet_id: sheetId,
        kind,
        amount_cents: cents,
        category_id: categoryId,
        note: note || null,
        occurred_at: new Date(date).toISOString(),
      });
    }
    router.back();
  }

  async function del() {
    if (!existing) return;
    if (!confirm("Delete this transaction?")) return;
    await remove.mutateAsync(existing.id);
    router.back();
  }

  return (
    <>
      <TopBar
        title={existing ? "Edit transaction" : "New transaction"}
        back
        rightAction={
          existing ? (
            <button
              onClick={del}
              className="text-sm font-semibold text-destructive px-3 h-9 rounded-full"
            >
              Delete
            </button>
          ) : null
        }
      />

      <div className="flex-1 flex flex-col px-6 pt-2 pb-4">
        <div className="flex bg-secondary rounded-2xl p-1 mb-5">
          {(["expense", "income"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold capitalize transition-all ${
                kind === k ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <div className="text-center my-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
            Amount
          </p>
          <p className="text-5xl font-bold tabular-nums tracking-tight">
            {amount
              ? formatCurrency(cents, currency)
              : formatCurrency(0, currency)}
          </p>
        </div>

        <div className="space-y-2 my-4">
          <button
            onClick={() => setPickerOpen(true)}
            className="w-full flex items-center gap-3 bg-card border border-border rounded-2xl px-4 h-14 active:scale-[0.99]"
          >
            {category ? (
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `${category.color}22`, color: category.color }}
              >
                <CatIcon size={18} />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-secondary text-muted-foreground flex items-center justify-center">
                <Tag size={18} />
              </div>
            )}
            <span className="font-medium flex-1 text-left">
              {category?.name ?? "Choose category"}
            </span>
          </button>

          <div className="flex items-center gap-3 bg-card border border-border rounded-2xl px-4 h-14">
            <NotebookPen size={18} className="text-muted-foreground" />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note (optional)"
              className="flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </div>

          <div className="flex items-center gap-3 bg-card border border-border rounded-2xl px-4 h-14">
            <Calendar size={18} className="text-muted-foreground" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="flex-1 bg-transparent outline-none"
            />
          </div>
        </div>

        <div className="mt-auto">
          <AmountPad value={amount} onChange={setAmount} />
          <button
            onClick={save}
            disabled={cents <= 0 || create.isPending || update.isPending}
            className="mt-3 w-full h-14 rounded-2xl bg-primary text-primary-foreground font-semibold text-base active:scale-[0.98] disabled:opacity-60"
          >
            {existing ? "Save" : "Add transaction"}
          </button>
        </div>
      </div>

      <CategoryPickerSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        kind={kind}
        onPick={(c) => {
          setCategoryId(c.id);
          setPickerOpen(false);
        }}
      />
    </>
  );
}

"use client";

import Link from "next/link";
import type { Category, Transaction } from "@/lib/supabase/types";
import { formatSigned } from "@/lib/format";
import { iconFor } from "@/lib/icons";

export function TxRow({
  tx,
  category,
  currency,
  href,
}: {
  tx: Transaction;
  category: Category | undefined;
  currency: string;
  href?: string;
}) {
  const Icon = iconFor(category?.icon);
  const color = category?.color ?? "#94a3b8";
  const Wrapper: React.ElementType = href ? Link : "div";
  const wrapperProps = href ? { href } : {};
  return (
    <Wrapper
      {...wrapperProps}
      className="w-full flex items-center gap-3 py-3 px-1 active:bg-secondary/40 rounded-xl"
    >
      <div
        className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: `${color}22`, color }}
      >
        <Icon size={20} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-[15px] truncate">{category?.name ?? "Uncategorized"}</p>
        {tx.note ? (
          <p className="text-xs text-muted-foreground truncate">{tx.note}</p>
        ) : null}
      </div>
      <p
        className={`font-semibold tabular-nums ${tx.kind === "income" ? "text-emerald-400" : "text-foreground"}`}
      >
        {formatSigned(tx.amount_cents, tx.kind, currency)}
      </p>
    </Wrapper>
  );
}

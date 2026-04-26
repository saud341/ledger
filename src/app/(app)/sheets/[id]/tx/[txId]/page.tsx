"use client";

import { useParams } from "next/navigation";
import { TransactionForm } from "@/components/tx/TransactionForm";
import { useTransaction } from "@/lib/query/hooks";
import { TopBar } from "@/components/shell/TopBar";

export default function EditTxPage() {
  const { id, txId } = useParams<{ id: string; txId: string }>();
  const tx = useTransaction(txId);

  if (tx.isLoading) {
    return (
      <>
        <TopBar back title="Edit transaction" />
        <div className="px-6 pt-4 space-y-3">
          <div className="h-12 bg-card rounded-2xl animate-pulse" />
          <div className="h-12 bg-card rounded-2xl animate-pulse" />
        </div>
      </>
    );
  }
  if (!tx.data) {
    return (
      <>
        <TopBar back title="Not found" />
        <div className="px-6 pt-6 text-muted-foreground">Transaction not found.</div>
      </>
    );
  }
  return <TransactionForm sheetId={id} existing={tx.data} />;
}

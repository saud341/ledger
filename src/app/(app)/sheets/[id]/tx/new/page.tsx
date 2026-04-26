"use client";

import { useParams } from "next/navigation";
import { TransactionForm } from "@/components/tx/TransactionForm";

export default function NewTxPage() {
  const { id } = useParams<{ id: string }>();
  return <TransactionForm sheetId={id} />;
}

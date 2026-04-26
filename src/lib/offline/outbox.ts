"use client";

import { get, set, del } from "idb-keyval";
import type { QueryClient } from "@tanstack/react-query";
import { getSupabase } from "@/lib/supabase/client";
import { qk } from "@/lib/query/keys";

const OUTBOX_KEY = "ledger-outbox-v1";

type Table = "sheets" | "categories" | "transactions" | "profiles";
type Op = "insert" | "update" | "delete";

export interface OutboxEntry {
  id: string;
  table: Table;
  op: Op;
  payload: Record<string, unknown> | object;
  createdAt: number;
  attempts: number;
}

async function readOutbox(): Promise<OutboxEntry[]> {
  return ((await get<OutboxEntry[]>(OUTBOX_KEY)) ?? []) as OutboxEntry[];
}

async function writeOutbox(entries: OutboxEntry[]) {
  if (entries.length === 0) await del(OUTBOX_KEY);
  else await set(OUTBOX_KEY, entries);
}

export async function enqueue(entry: Omit<OutboxEntry, "id" | "createdAt" | "attempts">) {
  const next: OutboxEntry = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    attempts: 0,
  };
  const list = await readOutbox();
  list.push(next);
  await writeOutbox(list);
}

export async function outboxSize() {
  return (await readOutbox()).length;
}

let draining = false;

export async function drainOutbox(qc: QueryClient): Promise<void> {
  if (draining) return;
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  draining = true;
  try {
    const sb = getSupabase();
    let list = await readOutbox();
    const remaining: OutboxEntry[] = [];
    for (const entry of list) {
      try {
        if (entry.op === "insert") {
          const { error } = await sb.from(entry.table).insert(entry.payload as never);
          if (error) throw error;
        } else if (entry.op === "update") {
          const { id, ...rest } = entry.payload as { id: string };
          const { error } = await sb
            .from(entry.table)
            .update(rest as never)
            .eq("id", id);
          if (error) throw error;
        } else if (entry.op === "delete") {
          const { id } = entry.payload as { id: string };
          const { error } = await sb.from(entry.table).delete().eq("id", id);
          if (error) throw error;
        }
      } catch (err) {
        entry.attempts += 1;
        if (entry.attempts < 5) remaining.push(entry);
        else console.warn("[outbox] dropping entry after 5 attempts", entry, err);
      }
    }
    await writeOutbox(remaining);
    qc.invalidateQueries({ queryKey: qk.sheets });
    qc.invalidateQueries({ queryKey: qk.categories });
    qc.invalidateQueries({ queryKey: qk.transactionsAll });
    qc.invalidateQueries({ queryKey: qk.profile });
  } finally {
    draining = false;
  }
}

let started = false;
export function startOutboxDrain(qc: QueryClient) {
  if (started || typeof window === "undefined") return;
  started = true;
  const run = () => void drainOutbox(qc);
  window.addEventListener("online", run);
  window.addEventListener("focus", run);
  run();
  setInterval(run, 30_000);
}

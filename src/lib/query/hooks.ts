"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { getSupabase } from "@/lib/supabase/client";
import type { Category, Profile, Sheet, Transaction } from "@/lib/supabase/types";
import { enqueue } from "@/lib/offline/outbox";
import { qk } from "./keys";

const isNetworkError = (err: unknown) => {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  const msg = (err as { message?: string } | null)?.message ?? "";
  return /failed to fetch|networkerror|load failed|timeout/i.test(msg);
};

// ============ profile ============
export function useProfile() {
  return useQuery<Profile | null>({
    queryKey: qk.profile,
    queryFn: async () => {
      const sb = getSupabase();
      const { data: u } = await sb.auth.getUser();
      if (!u.user) return null;
      const { data, error } = await sb.from("profiles").select("*").eq("id", u.user.id).maybeSingle();
      if (error) throw error;
      return data ?? null;
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<Profile> & { id: string }) => {
      const sb = getSupabase();
      try {
        const { error } = await sb.from("profiles").update(patch).eq("id", patch.id);
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        await enqueue({ table: "profiles", op: "update", payload: patch });
      }
    },
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: qk.profile });
      const prev = qc.getQueryData<Profile | null>(qk.profile);
      if (prev) qc.setQueryData(qk.profile, { ...prev, ...patch });
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.profile, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.profile }),
  });
}

// ============ sheets ============
export function useSheets() {
  return useQuery<Sheet[]>({
    queryKey: qk.sheets,
    queryFn: async () => {
      const sb = getSupabase();
      const { data, error } = await sb
        .from("sheets")
        .select("*")
        .eq("archived", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSheet(id: string | undefined) {
  return useQuery<Sheet | null>({
    queryKey: ["sheet", id],
    enabled: !!id,
    queryFn: async () => {
      const sb = getSupabase();
      const { data, error } = await sb.from("sheets").select("*").eq("id", id!).maybeSingle();
      if (error) throw error;
      return data ?? null;
    },
  });
}

export function useCreateSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; color?: string }) => {
      const sb = getSupabase();
      const { data: u } = await sb.auth.getUser();
      if (!u.user) throw new Error("Not signed in");
      const row: Sheet = {
        id: crypto.randomUUID(),
        user_id: u.user.id,
        name: input.name,
        color: input.color ?? "#10b981",
        archived: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      try {
        const { error } = await sb.from("sheets").insert(row);
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        await enqueue({ table: "sheets", op: "insert", payload: row });
      }
      return row;
    },
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: qk.sheets });
      const prev = qc.getQueryData<Sheet[]>(qk.sheets) ?? [];
      return { prev };
    },
    onSuccess: (row) => {
      qc.setQueryData<Sheet[]>(qk.sheets, (old) => [row, ...(old ?? [])]);
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.sheets, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.sheets }),
  });
}

export function useUpdateSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: { id: string } & Partial<Sheet>) => {
      const sb = getSupabase();
      const { id, ...rest } = patch;
      try {
        const { error } = await sb.from("sheets").update(rest).eq("id", id);
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        await enqueue({ table: "sheets", op: "update", payload: patch });
      }
    },
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: qk.sheets });
      const prev = qc.getQueryData<Sheet[]>(qk.sheets);
      if (prev) {
        qc.setQueryData<Sheet[]>(
          qk.sheets,
          prev.map((s) => (s.id === patch.id ? { ...s, ...patch } : s)),
        );
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.sheets, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.sheets }),
  });
}

export function useDeleteSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const sb = getSupabase();
      try {
        const { error } = await sb.from("sheets").delete().eq("id", id);
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        await enqueue({ table: "sheets", op: "delete", payload: { id } });
      }
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: qk.sheets });
      const prev = qc.getQueryData<Sheet[]>(qk.sheets);
      if (prev) qc.setQueryData<Sheet[]>(qk.sheets, prev.filter((s) => s.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.sheets, ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: qk.sheets });
      qc.invalidateQueries({ queryKey: qk.transactionsAll });
    },
  });
}

// ============ categories ============
export function useCategories() {
  return useQuery<Category[]>({
    queryKey: qk.categories,
    queryFn: async () => {
      const sb = getSupabase();
      const { data, error } = await sb
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; icon: string; color: string; kind?: Category["kind"] }) => {
      const sb = getSupabase();
      const { data: u } = await sb.auth.getUser();
      if (!u.user) throw new Error("Not signed in");
      const row: Category = {
        id: crypto.randomUUID(),
        user_id: u.user.id,
        name: input.name,
        icon: input.icon,
        color: input.color,
        kind: input.kind ?? "expense",
        sort_order: 999,
        created_at: new Date().toISOString(),
      };
      try {
        const { error } = await sb.from("categories").insert(row);
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        await enqueue({ table: "categories", op: "insert", payload: row });
      }
      return row;
    },
    onSuccess: (row) =>
      qc.setQueryData<Category[]>(qk.categories, (old) => [...(old ?? []), row]),
    onSettled: () => qc.invalidateQueries({ queryKey: qk.categories }),
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: { id: string } & Partial<Category>) => {
      const sb = getSupabase();
      const { id, ...rest } = patch;
      try {
        const { error } = await sb.from("categories").update(rest).eq("id", id);
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        await enqueue({ table: "categories", op: "update", payload: patch });
      }
    },
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: qk.categories });
      const prev = qc.getQueryData<Category[]>(qk.categories);
      if (prev) {
        qc.setQueryData<Category[]>(
          qk.categories,
          prev.map((c) => (c.id === patch.id ? { ...c, ...patch } : c)),
        );
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.categories, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.categories }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const sb = getSupabase();
      try {
        const { error } = await sb.from("categories").delete().eq("id", id);
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        await enqueue({ table: "categories", op: "delete", payload: { id } });
      }
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: qk.categories });
      const prev = qc.getQueryData<Category[]>(qk.categories);
      if (prev) qc.setQueryData<Category[]>(qk.categories, prev.filter((c) => c.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.categories, ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: qk.categories });
      qc.invalidateQueries({ queryKey: qk.transactionsAll });
    },
  });
}

// ============ transactions ============
export function useTransactions(sheetId?: string) {
  return useQuery<Transaction[]>({
    queryKey: qk.transactions(sheetId),
    queryFn: async () => {
      const sb = getSupabase();
      let q = sb.from("transactions").select("*").order("occurred_at", { ascending: false });
      if (sheetId) q = q.eq("sheet_id", sheetId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useTransaction(id: string | undefined) {
  return useQuery<Transaction | null>({
    queryKey: ["transaction", id],
    enabled: !!id,
    queryFn: async () => {
      const sb = getSupabase();
      const { data, error } = await sb.from("transactions").select("*").eq("id", id!).maybeSingle();
      if (error) throw error;
      return data ?? null;
    },
  });
}

export function useCreateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      sheet_id: string;
      category_id: string | null;
      kind: Transaction["kind"];
      amount_cents: number;
      note?: string | null;
      occurred_at?: string;
    }) => {
      const sb = getSupabase();
      const { data: u } = await sb.auth.getUser();
      if (!u.user) throw new Error("Not signed in");
      const now = new Date().toISOString();
      const row: Transaction = {
        id: crypto.randomUUID(),
        user_id: u.user.id,
        sheet_id: input.sheet_id,
        category_id: input.category_id,
        kind: input.kind,
        amount_cents: input.amount_cents,
        note: input.note ?? null,
        occurred_at: input.occurred_at ?? now,
        created_at: now,
        updated_at: now,
      };
      try {
        const { error } = await sb.from("transactions").insert(row);
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        await enqueue({ table: "transactions", op: "insert", payload: row });
      }
      return row;
    },
    onSuccess: (row) => {
      qc.setQueryData<Transaction[]>(qk.transactions(row.sheet_id), (old) =>
        [row, ...(old ?? [])],
      );
      qc.setQueryData<Transaction[]>(qk.transactionsAll, (old) =>
        [row, ...(old ?? [])],
      );
    },
    onSettled: (row) => {
      qc.invalidateQueries({ queryKey: qk.transactionsAll });
      if (row) qc.invalidateQueries({ queryKey: qk.transactions(row.sheet_id) });
    },
  });
}

export function useUpdateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: { id: string } & Partial<Transaction>) => {
      const sb = getSupabase();
      const { id, ...rest } = patch;
      try {
        const { error } = await sb.from("transactions").update(rest).eq("id", id);
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        await enqueue({ table: "transactions", op: "update", payload: patch });
      }
    },
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: qk.transactionsAll });
      const all = qc.getQueryData<Transaction[]>(qk.transactionsAll);
      if (all) {
        qc.setQueryData<Transaction[]>(
          qk.transactionsAll,
          all.map((t) => (t.id === patch.id ? { ...t, ...patch } : t)),
        );
      }
      return { all };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.all) qc.setQueryData(qk.transactionsAll, ctx.all);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.transactionsAll }),
  });
}

export function useDeleteTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const sb = getSupabase();
      try {
        const { error } = await sb.from("transactions").delete().eq("id", id);
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        await enqueue({ table: "transactions", op: "delete", payload: { id } });
      }
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: qk.transactionsAll });
      const all = qc.getQueryData<Transaction[]>(qk.transactionsAll);
      if (all) qc.setQueryData<Transaction[]>(qk.transactionsAll, all.filter((t) => t.id !== id));
      return { all };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.all) qc.setQueryData(qk.transactionsAll, ctx.all);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.transactionsAll }),
  });
}

export function invalidateAll(qc: QueryClient) {
  qc.invalidateQueries();
}

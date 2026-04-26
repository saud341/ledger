"use client";

import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

let _singleton: ReturnType<typeof createClient> | null = null;
export function getSupabase() {
  if (!_singleton) _singleton = createClient();
  return _singleton;
}

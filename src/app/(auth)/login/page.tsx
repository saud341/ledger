"use client";

import { useState } from "react";
import { Wallet, Mail, Loader2 } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errMsg, setErrMsg] = useState<string>("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setStatus("sending");
    setErrMsg("");
    const sb = getSupabase();
    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ||
      (typeof window !== "undefined" ? window.location.origin : "");
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${origin}/auth/callback` },
    });
    if (error) {
      setStatus("error");
      setErrMsg(error.message);
    } else {
      setStatus("sent");
    }
  }

  return (
    <main className="min-h-[100dvh] flex flex-col p-6 safe-top">
      <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full">
        <div className="mb-12">
          <div className="w-14 h-14 rounded-2xl bg-primary/15 text-primary flex items-center justify-center mb-6">
            <Wallet size={28} strokeWidth={2.4} />
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-2">Ledger</h1>
          <p className="text-muted-foreground text-base leading-relaxed">
            Track every dollar across every sheet.
            <br />
            Built to feel as good as it looks.
          </p>
        </div>

        {status === "sent" ? (
          <div className="rounded-2xl bg-card border border-border p-5">
            <p className="font-semibold mb-1">Check your inbox</p>
            <p className="text-sm text-muted-foreground">
              We sent a magic link to <span className="text-foreground font-medium">{email}</span>. Tap it on
              this device to sign in.
            </p>
          </div>
        ) : (
          <form onSubmit={send} className="space-y-3">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email</span>
              <div className="mt-2 relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                  className="w-full bg-secondary border border-border rounded-2xl pl-11 pr-4 h-14 text-base outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </label>
            <button
              type="submit"
              disabled={status === "sending"}
              className="w-full h-14 rounded-2xl bg-primary text-primary-foreground font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
            >
              {status === "sending" ? <Loader2 size={18} className="animate-spin" /> : null}
              {status === "sending" ? "Sending…" : "Send magic link"}
            </button>
            {status === "error" ? (
              <p className="text-sm text-destructive">{errMsg}</p>
            ) : (
              <p className="text-xs text-muted-foreground text-center pt-2">
                We'll email you a sign-in link. No password needed.
              </p>
            )}
          </form>
        )}
      </div>
    </main>
  );
}

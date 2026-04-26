"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Mail, DollarSign, Wifi, WifiOff } from "lucide-react";
import { TopBar } from "@/components/shell/TopBar";
import { useProfile, useUpdateProfile } from "@/lib/query/hooks";
import { getSupabase } from "@/lib/supabase/client";
import { outboxSize } from "@/lib/offline/outbox";

const CURRENCIES = ["USD", "EUR", "GBP", "MYR", "SGD", "CAD", "AUD", "JPY", "INR", "CNY"];

export default function ProfilePage() {
  const router = useRouter();
  const profile = useProfile();
  const update = useUpdateProfile();
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    let mounted = true;
    const refresh = () => {
      outboxSize().then((n) => mounted && setPending(n));
      setOnline(typeof navigator === "undefined" ? true : navigator.onLine);
    };
    refresh();
    const id = setInterval(refresh, 5000);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    return () => {
      mounted = false;
      clearInterval(id);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
    };
  }, []);

  async function signOut() {
    await getSupabase().auth.signOut();
    router.replace("/login");
  }

  return (
    <>
      <TopBar title="Profile" />
      <div className="px-6 pt-2 space-y-5">
        <div className="bg-card border border-border rounded-3xl p-5">
          <div className="flex items-center gap-3 mb-1">
            <Mail size={16} className="text-muted-foreground" />
            <p className="text-sm">{profile.data?.email ?? "—"}</p>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            Currency
          </p>
          <div className="bg-card border border-border rounded-3xl px-3">
            {CURRENCIES.map((c, i) => (
              <button
                key={c}
                onClick={() =>
                  profile.data && update.mutate({ id: profile.data.id, currency: c })
                }
                className={`w-full flex items-center justify-between py-3 px-2 ${
                  i > 0 ? "border-t border-border/50" : ""
                }`}
              >
                <span className="flex items-center gap-3">
                  <DollarSign size={16} className="text-muted-foreground" />
                  <span className="font-medium">{c}</span>
                </span>
                {profile.data?.currency === c ? (
                  <span className="w-2 h-2 rounded-full bg-primary" />
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-card border border-border rounded-3xl p-4 flex items-center gap-3">
          {online ? <Wifi size={18} className="text-emerald-400" /> : <WifiOff size={18} className="text-muted-foreground" />}
          <div className="flex-1 text-sm">
            <p className="font-semibold">{online ? "Connected" : "Offline"}</p>
            <p className="text-xs text-muted-foreground">
              {pending > 0
                ? `${pending} change${pending === 1 ? "" : "s"} pending sync`
                : "All changes synced"}
            </p>
          </div>
        </div>

        <button
          onClick={signOut}
          className="w-full h-13 py-3.5 rounded-2xl bg-secondary font-semibold flex items-center justify-center gap-2"
        >
          <LogOut size={18} />
          Sign out
        </button>

        <p className="text-center text-xs text-muted-foreground pt-2">Ledger · v0.1</p>
      </div>
    </>
  );
}

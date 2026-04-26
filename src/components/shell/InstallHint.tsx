"use client";

import { useEffect, useState } from "react";
import { X, Share } from "lucide-react";

const KEY = "ledger-install-hint-dismissed";

export function InstallHint() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem(KEY)) return;
    const ua = window.navigator.userAgent;
    const isiOS = /iPhone|iPad|iPod/.test(ua) && !/CriOS|FxiOS/.test(ua);
    const standalone =
      // @ts-expect-error iOS-only
      window.navigator.standalone === true ||
      window.matchMedia("(display-mode: standalone)").matches;
    if (isiOS && !standalone) {
      const t = setTimeout(() => setShow(true), 4000);
      return () => clearTimeout(t);
    }
  }, []);

  if (!show) return null;

  return (
    <div className="fixed bottom-24 inset-x-4 z-50 rounded-2xl bg-card border border-border shadow-2xl p-4 flex gap-3 items-start animate-in slide-in-from-bottom">
      <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center text-primary flex-shrink-0">
        <Share size={20} />
      </div>
      <div className="flex-1 text-sm">
        <p className="font-semibold mb-0.5">Install Ledger</p>
        <p className="text-muted-foreground text-xs">
          Tap <Share size={12} className="inline mx-0.5" /> then "Add to Home Screen" for the full app experience.
        </p>
      </div>
      <button
        className="text-muted-foreground"
        onClick={() => {
          localStorage.setItem(KEY, "1");
          setShow(false);
        }}
        aria-label="Dismiss"
      >
        <X size={18} />
      </button>
    </div>
  );
}

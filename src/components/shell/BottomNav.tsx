"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BarChart3, Layers, User } from "lucide-react";
import { cn } from "@/lib/format";

const TABS = [
  { href: "/", label: "Sheets", icon: Home, match: (p: string) => p === "/" || p.startsWith("/sheets") },
  { href: "/stats", label: "Stats", icon: BarChart3, match: (p: string) => p.startsWith("/stats") },
  { href: "/categories", label: "Categories", icon: Layers, match: (p: string) => p.startsWith("/categories") },
  { href: "/profile", label: "Profile", icon: User, match: (p: string) => p.startsWith("/profile") },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 pb-safe-bottom bg-background/85 backdrop-blur-xl border-t border-border/40">
      <ul className="flex justify-around max-w-md mx-auto px-2 pt-2">
        {TABS.map((t) => {
          const active = t.match(path);
          const Icon = t.icon;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                className={cn(
                  "flex flex-col items-center gap-1 px-4 py-1.5 rounded-2xl transition-colors",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                <Icon size={22} strokeWidth={active ? 2.5 : 2} />
                <span className="text-[10px] font-semibold tracking-wide">{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

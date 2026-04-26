"use client";

import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

export function TopBar({
  title,
  subtitle,
  back = false,
  rightAction,
}: {
  title?: string;
  subtitle?: string;
  back?: boolean;
  rightAction?: ReactNode;
}) {
  const router = useRouter();
  return (
    <header className="safe-top sticky top-0 z-40 bg-background/85 backdrop-blur-xl border-b border-border/40">
      <div className="h-14 px-4 flex items-center gap-2">
        {back ? (
          <button
            onClick={() => router.back()}
            className="-ml-2 w-10 h-10 flex items-center justify-center rounded-full active:bg-secondary"
            aria-label="Back"
          >
            <ChevronLeft size={24} />
          </button>
        ) : (
          <div className="w-2" />
        )}
        <div className="flex-1 min-w-0">
          {title ? <h1 className="text-base font-semibold truncate">{title}</h1> : null}
          {subtitle ? <p className="text-xs text-muted-foreground truncate">{subtitle}</p> : null}
        </div>
        {rightAction ?? null}
      </div>
    </header>
  );
}

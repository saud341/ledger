import type { ReactNode } from "react";

export function MobileShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-background text-foreground">
      {children}
    </div>
  );
}

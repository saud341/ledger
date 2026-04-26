import type { ReactNode } from "react";
import { MobileShell } from "@/components/shell/MobileShell";
import { BottomNav } from "@/components/shell/BottomNav";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <MobileShell>
      <div className="flex-1 flex flex-col pb-24">{children}</div>
      <BottomNav />
    </MobileShell>
  );
}

"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/shell/Sheet";
import { COLORS } from "@/lib/icons";
import { useCreateSheet } from "@/lib/query/hooks";

export function NewSheetModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const create = useCreateSheet();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await create.mutateAsync({ name: name.trim(), color });
    setName("");
    onClose();
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="New sheet">
      <form onSubmit={submit} className="space-y-5 pt-2">
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Daily Expenses"
            className="mt-2 w-full bg-secondary border border-border rounded-2xl px-4 h-13 py-3.5 outline-none focus:border-primary/60"
          />
        </label>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Color</p>
          <div className="grid grid-cols-6 gap-3">
            {COLORS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setColor(c)}
                className="w-10 h-10 rounded-xl border-2 transition-all"
                style={{
                  backgroundColor: c,
                  borderColor: color === c ? "white" : "transparent",
                  transform: color === c ? "scale(1.06)" : "none",
                }}
                aria-label={c}
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={create.isPending}
          className="w-full h-13 py-3.5 rounded-2xl bg-primary text-primary-foreground font-semibold active:scale-[0.98] disabled:opacity-60"
        >
          Create sheet
        </button>
      </form>
    </BottomSheet>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { TopBar } from "@/components/shell/TopBar";
import { useDeleteSheet, useSheet, useUpdateSheet } from "@/lib/query/hooks";
import { COLORS } from "@/lib/icons";

export default function SheetSettingsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const sheet = useSheet(id);
  const update = useUpdateSheet();
  const remove = useDeleteSheet();

  const [name, setName] = useState("");
  const [color, setColor] = useState(COLORS[0]);

  useEffect(() => {
    if (sheet.data) {
      setName(sheet.data.name);
      setColor(sheet.data.color);
    }
  }, [sheet.data]);

  async function save() {
    await update.mutateAsync({ id, name: name.trim(), color });
    router.back();
  }

  async function del() {
    if (!confirm("Delete this sheet and all its transactions? This can't be undone.")) return;
    await remove.mutateAsync(id);
    router.replace("/");
  }

  return (
    <>
      <TopBar
        title="Sheet settings"
        back
        rightAction={
          <button
            onClick={save}
            disabled={!name.trim() || update.isPending}
            className="text-sm font-semibold text-primary disabled:opacity-50"
          >
            Save
          </button>
        }
      />

      <div className="px-6 pt-4 space-y-5">
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-2 w-full bg-card border border-border rounded-2xl px-4 h-13 py-3.5 outline-none"
          />
        </label>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Color</p>
          <div className="grid grid-cols-6 gap-3">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className="w-10 h-10 rounded-xl border-2"
                style={{ backgroundColor: c, borderColor: color === c ? "white" : "transparent" }}
                aria-label={c}
              />
            ))}
          </div>
        </div>

        <div className="pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Created</p>
          <p className="text-sm">
            {sheet.data ? new Date(sheet.data.created_at).toLocaleString() : "—"}
          </p>
        </div>

        <button
          onClick={del}
          className="w-full mt-6 h-13 py-3.5 rounded-2xl bg-destructive/15 text-destructive font-semibold flex items-center justify-center gap-2"
        >
          <Trash2 size={18} />
          Delete sheet
        </button>
      </div>
    </>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { TopBar } from "@/components/shell/TopBar";
import { BottomSheet } from "@/components/shell/Sheet";
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useTransactions,
  useUpdateCategory,
} from "@/lib/query/hooks";
import type { Category } from "@/lib/supabase/types";
import { ICON_NAMES, ICONS, COLORS, iconFor } from "@/lib/icons";

export default function CategoriesPage() {
  const cats = useCategories();
  const tx = useTransactions();
  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    (tx.data ?? []).forEach((t) => {
      if (!t.category_id) return;
      m.set(t.category_id, (m.get(t.category_id) ?? 0) + 1);
    });
    return m;
  }, [tx.data]);

  return (
    <>
      <TopBar
        title="Categories"
        rightAction={
          <button
            onClick={() => setCreating(true)}
            className="text-sm font-semibold text-primary px-3 h-9 flex items-center gap-1"
          >
            <Plus size={16} /> New
          </button>
        }
      />

      <div className="px-6 pt-2 pb-6">
        {cats.isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 bg-card rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : (
          <ul className="space-y-2">
            {(cats.data ?? []).map((c) => {
              const Icon = iconFor(c.icon);
              return (
                <li key={c.id}>
                  <button
                    onClick={() => setEditing(c)}
                    className="w-full flex items-center gap-3 bg-card border border-border rounded-2xl px-3 h-14 active:scale-[0.99]"
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${c.color}22`, color: c.color }}
                    >
                      <Icon size={18} />
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="font-semibold text-sm truncate">{c.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {c.kind} · {counts.get(c.id) ?? 0} transactions
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {editing ? (
        <CategoryEditor
          category={editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {creating ? (
        <CategoryEditor onClose={() => setCreating(false)} />
      ) : null}
    </>
  );
}

function CategoryEditor({
  category,
  onClose,
}: {
  category?: Category;
  onClose: () => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [icon, setIcon] = useState(category?.icon ?? ICON_NAMES[0]);
  const [color, setColor] = useState(category?.color ?? COLORS[0]);
  const [kind, setKind] = useState<Category["kind"]>(category?.kind ?? "expense");

  const create = useCreateCategory();
  const update = useUpdateCategory();
  const remove = useDeleteCategory();

  async function save() {
    if (!name.trim()) return;
    if (category) {
      await update.mutateAsync({ id: category.id, name: name.trim(), icon, color, kind });
    } else {
      await create.mutateAsync({ name: name.trim(), icon, color, kind });
    }
    onClose();
  }

  async function del() {
    if (!category) return;
    if (!confirm("Delete this category? Existing transactions will become uncategorized.")) return;
    await remove.mutateAsync(category.id);
    onClose();
  }

  return (
    <BottomSheet open onClose={onClose} title={category ? "Edit category" : "New category"}>
      <div className="space-y-4 pt-1 pb-2">
        <input
          autoFocus={!category}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Category name"
          className="w-full bg-secondary border border-border rounded-2xl px-4 h-12 outline-none"
        />

        <div className="flex bg-secondary rounded-2xl p-1">
          {(["expense", "income", "both"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize ${
                kind === k ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Color</p>
          <div className="grid grid-cols-6 gap-2">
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

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Icon</p>
          <div className="grid grid-cols-7 gap-2 max-h-48 overflow-y-auto scrollbar-hide pr-1">
            {ICON_NAMES.map((n) => {
              const Icon = ICONS[n];
              const sel = icon === n;
              return (
                <button
                  key={n}
                  onClick={() => setIcon(n)}
                  className={`aspect-square rounded-xl flex items-center justify-center ${
                    sel ? "ring-2 ring-primary" : "bg-secondary"
                  }`}
                  style={sel ? { backgroundColor: `${color}22`, color } : undefined}
                  aria-label={n}
                >
                  <Icon size={18} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          {category ? (
            <button
              onClick={del}
              className="px-4 h-12 rounded-2xl bg-destructive/15 text-destructive font-semibold flex items-center gap-2"
            >
              <Trash2 size={16} />
            </button>
          ) : null}
          <button
            onClick={save}
            disabled={!name.trim()}
            className="flex-1 h-12 rounded-2xl bg-primary text-primary-foreground font-semibold disabled:opacity-60"
          >
            {category ? "Save" : "Create"}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}

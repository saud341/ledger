"use client";

import { useMemo, useState } from "react";
import { Search, Plus } from "lucide-react";
import { BottomSheet } from "@/components/shell/Sheet";
import { useCategories, useCreateCategory } from "@/lib/query/hooks";
import type { Category } from "@/lib/supabase/types";
import { ICONS, ICON_NAMES, COLORS, iconFor } from "@/lib/icons";

export function CategoryPickerSheet({
  open,
  onClose,
  onPick,
  kind,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (cat: Category) => void;
  kind: "expense" | "income";
}) {
  const cats = useCategories();
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);

  const visible = useMemo(() => {
    const list = (cats.data ?? []).filter(
      (c) => c.kind === "both" || c.kind === kind,
    );
    if (!search) return list;
    const s = search.toLowerCase();
    return list.filter((c) => c.name.toLowerCase().includes(s));
  }, [cats.data, kind, search]);

  return (
    <BottomSheet open={open} onClose={onClose} title="Choose category">
      {creating ? (
        <NewCategoryForm
          kind={kind}
          onCancel={() => setCreating(false)}
          onCreated={(c) => {
            setCreating(false);
            onPick(c);
          }}
        />
      ) : (
        <>
          <div className="relative mb-3">
            <Search
              size={16}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="w-full bg-secondary border border-border rounded-2xl pl-10 pr-4 h-11 outline-none"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {visible.map((c) => {
              const Icon = iconFor(c.icon);
              return (
                <button
                  key={c.id}
                  onClick={() => onPick(c)}
                  className="aspect-square bg-secondary rounded-2xl p-3 flex flex-col items-center justify-center gap-2 active:scale-[0.97]"
                >
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center"
                    style={{ backgroundColor: `${c.color}22`, color: c.color }}
                  >
                    <Icon size={22} />
                  </div>
                  <span className="text-xs font-medium text-center line-clamp-2">{c.name}</span>
                </button>
              );
            })}
            <button
              onClick={() => setCreating(true)}
              className="aspect-square border-2 border-dashed border-border rounded-2xl p-3 flex flex-col items-center justify-center gap-2 text-muted-foreground active:scale-[0.97]"
            >
              <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center">
                <Plus size={22} />
              </div>
              <span className="text-xs font-medium">New</span>
            </button>
          </div>
        </>
      )}
    </BottomSheet>
  );
}

function NewCategoryForm({
  kind,
  onCancel,
  onCreated,
}: {
  kind: "expense" | "income";
  onCancel: () => void;
  onCreated: (c: Category) => void;
}) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(ICON_NAMES[0]);
  const [color, setColor] = useState(COLORS[0]);
  const create = useCreateCategory();

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        const cat = await create.mutateAsync({ name: name.trim(), icon, color, kind });
        onCreated(cat);
      }}
      className="space-y-4 pt-1"
    >
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Category name"
        className="w-full bg-secondary border border-border rounded-2xl px-4 h-12 outline-none"
      />
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Color</p>
        <div className="grid grid-cols-6 gap-2">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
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
        <div className="grid grid-cols-7 gap-2 max-h-44 overflow-y-auto scrollbar-hide pr-1">
          {ICON_NAMES.map((n) => {
            const Icon = ICONS[n];
            const sel = icon === n;
            return (
              <button
                key={n}
                type="button"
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
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 h-12 rounded-2xl bg-secondary font-semibold"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={create.isPending}
          className="flex-1 h-12 rounded-2xl bg-primary text-primary-foreground font-semibold disabled:opacity-60"
        >
          Create
        </button>
      </div>
    </form>
  );
}

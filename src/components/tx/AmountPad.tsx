"use client";

import { Delete } from "lucide-react";

const KEYS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  [".", "0", "back"],
];

export function AmountPad({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  function press(k: string) {
    if (k === "back") {
      onChange(value.slice(0, -1));
      return;
    }
    if (k === ".") {
      if (value.includes(".")) return;
      if (!value) return onChange("0.");
      return onChange(value + ".");
    }
    // digit
    if (value === "0") return onChange(k);
    // limit decimals to 2
    const [, dec] = value.split(".");
    if (dec && dec.length >= 2) return;
    onChange(value + k);
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {KEYS.flat().map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => press(k)}
          className="h-14 rounded-2xl bg-secondary text-2xl font-semibold active:bg-accent active:scale-[0.97] transition-transform flex items-center justify-center"
        >
          {k === "back" ? <Delete size={22} /> : k}
        </button>
      ))}
    </div>
  );
}

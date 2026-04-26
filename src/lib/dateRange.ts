export type RangeKey = "today" | "week" | "month" | "year" | "all" | "custom";

export interface DateRange {
  start: Date | null;
  end: Date | null;
  label: string;
  key: RangeKey;
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export function rangeFor(key: RangeKey, custom?: { start: Date; end: Date }): DateRange {
  const now = new Date();
  switch (key) {
    case "today":
      return { key, start: startOfDay(now), end: endOfDay(now), label: "Today" };
    case "week": {
      const d = new Date(now);
      const day = (d.getDay() + 6) % 7;
      d.setDate(d.getDate() - day);
      return { key, start: startOfDay(d), end: endOfDay(now), label: "This week" };
    }
    case "month": {
      const d = new Date(now.getFullYear(), now.getMonth(), 1);
      return {
        key,
        start: startOfDay(d),
        end: endOfDay(now),
        label: now.toLocaleDateString(undefined, { month: "long", year: "numeric" }),
      };
    }
    case "year": {
      const d = new Date(now.getFullYear(), 0, 1);
      return { key, start: startOfDay(d), end: endOfDay(now), label: String(now.getFullYear()) };
    }
    case "all":
      return { key, start: null, end: null, label: "All time" };
    case "custom":
      return {
        key,
        start: custom ? startOfDay(custom.start) : null,
        end: custom ? endOfDay(custom.end) : null,
        label: custom
          ? `${custom.start.toLocaleDateString()} – ${custom.end.toLocaleDateString()}`
          : "Custom",
      };
  }
}

export function inRange(iso: string, range: DateRange) {
  if (!range.start && !range.end) return true;
  const t = new Date(iso).getTime();
  if (range.start && t < range.start.getTime()) return false;
  if (range.end && t > range.end.getTime()) return false;
  return true;
}

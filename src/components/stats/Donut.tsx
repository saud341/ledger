"use client";

import { formatCurrency } from "@/lib/format";

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function arcPath(cx: number, cy: number, rOut: number, rIn: number, startAngle: number, endAngle: number) {
  const startOuter = polarToCartesian(cx, cy, rOut, endAngle);
  const endOuter = polarToCartesian(cx, cy, rOut, startAngle);
  const startInner = polarToCartesian(cx, cy, rIn, endAngle);
  const endInner = polarToCartesian(cx, cy, rIn, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? 0 : 1;
  return [
    "M", startOuter.x, startOuter.y,
    "A", rOut, rOut, 0, largeArc, 0, endOuter.x, endOuter.y,
    "L", endInner.x, endInner.y,
    "A", rIn, rIn, 0, largeArc, 1, startInner.x, startInner.y,
    "Z",
  ].join(" ");
}

export interface DonutSlice {
  id: string;
  label: string;
  amountCents: number;
  color: string;
}

export function Donut({
  data,
  totalCents,
  centerLabel = "TOTAL",
  subLabel,
  currency = "USD",
}: {
  data: DonutSlice[];
  totalCents: number;
  centerLabel?: string;
  subLabel?: string;
  currency?: string;
}) {
  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const rOut = 110;
  const rIn = 70;
  const rLabel = (rOut + rIn) / 2;
  const gap = data.length > 1 ? 1.2 : 0;

  const total = data.reduce((s, d) => s + d.amountCents, 0) || 1;

  let cumulative = 0;
  const segments = data.map((d) => {
    const pct = (d.amountCents / total) * 100;
    const start = (cumulative / 100) * 360;
    const end = ((cumulative + pct) / 100) * 360;
    cumulative += pct;
    const mid = (start + end) / 2;
    const labelPos = polarToCartesian(cx, cy, rLabel, mid);
    return { ...d, pct, start: start + gap / 2, end: end - gap / 2, labelPos };
  });

  return (
    <div className="relative flex items-center justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {data.length === 0 ? (
          <circle cx={cx} cy={cy} r={(rOut + rIn) / 2} fill="none" stroke="hsl(var(--secondary))" strokeWidth={rOut - rIn} />
        ) : (
          segments.map((seg, i) => (
            <path
              key={i}
              d={arcPath(cx, cy, rOut, rIn, seg.start, seg.end)}
              fill={seg.color}
              style={{ transition: "all 0.5s ease" }}
            />
          ))
        )}
        {segments
          .filter((s) => s.pct >= 6)
          .map((seg, i) => (
            <text
              key={`l-${i}`}
              x={seg.labelPos.x}
              y={seg.labelPos.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#ffffff"
              fontSize={seg.pct >= 20 ? 16 : 13}
              fontWeight={700}
              style={{ letterSpacing: "-0.01em" }}
            >
              {Math.round(seg.pct)}%
            </text>
          ))}
        <text
          x={cx}
          y={cy - 14}
          textAnchor="middle"
          dominantBaseline="central"
          fill="hsl(var(--muted-foreground))"
          fontSize={10}
          fontWeight={700}
          style={{ letterSpacing: "0.12em" }}
        >
          {centerLabel}
        </text>
        <text
          x={cx}
          y={cy + 8}
          textAnchor="middle"
          dominantBaseline="central"
          fill="hsl(var(--foreground))"
          fontSize={20}
          fontWeight={700}
          style={{ letterSpacing: "-0.02em" }}
        >
          {formatCurrency(totalCents, currency)}
        </text>
        {subLabel ? (
          <text
            x={cx}
            y={cy + 28}
            textAnchor="middle"
            dominantBaseline="central"
            fill="hsl(var(--muted-foreground))"
            fontSize={10}
            fontWeight={500}
          >
            {subLabel}
          </text>
        ) : null}
      </svg>
    </div>
  );
}

/** Nice step multipliers for axis ticks (0/40/80, 0/30/60, 0/4,000/8,000, 0/8/16 in Figma). */
const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10] as const;

/**
 * Top of a 0-based value axis split into `intervals` equal steps, each a nice number, so the
 * largest value fits. 70 with 2 steps → 80 (0/40/80); 53.2 → 60 (0/30/60).
 */
export function niceMax(value: number, intervals = 2): number {
  if (!(value > 0)) return intervals;
  const raw = value / intervals;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = NICE_STEPS.find((n) => n * magnitude >= raw) ?? 10;
  return Number((step * magnitude * intervals).toPrecision(12));
}

/** Evenly spaced ticks from 0 to max: ticksTo(80) → [0, 40, 80]. */
export function ticksTo(max: number, intervals = 2): number[] {
  return Array.from({ length: intervals + 1 }, (_, i) =>
    Number(((max / intervals) * i).toPrecision(12)),
  );
}

/** Percent with at most one decimal: 15 → "15%", 3.1 → "3.1%", 94.25 → "94.3%". */
export function formatPercent(value: number): string {
  return `${value.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}%`;
}

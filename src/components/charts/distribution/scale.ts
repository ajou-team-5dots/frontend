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

/**
 * niceMax for an axis written with the values' own `decimals` digits: a top whose steps need a
 * finer digit (0.3 → 0.15 with 1 digit, 0.03 → 0.015 with 2) moves up to the next nice top
 * (0.4 → 0.2, 0.04 → 0.02), so every tick is exact in those digits and reads like the value
 * labels (#110 review). niceMax itself is unchanged for the other charts.
 */
export function niceMaxIn(value: number, decimals: number, intervals = 2): number {
  // Nothing above 0: 1 when the values have digits (Figma 315:630 "0.00 · 0.50 · 1.00"), else
  // niceMax's 2 (0 · 1 · 2).
  if (!(value > 0)) return decimals > 0 ? 1 : niceMax(value, intervals);
  const unit = 10 ** -decimals;
  const exact = (n: number) => Math.abs(Math.round(n / unit) * unit - n) < unit * 1e-6;
  let top = niceMax(value, intervals);
  // NICE_STEPS reaches an exact step within a few tries (every power of ten is exact).
  for (let i = 0; i < NICE_STEPS.length && !exact(top / intervals); i += 1) {
    top = niceMax(top * (1 + 1e-9), intervals);
  }
  return top;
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

/**
 * Number with exactly `digits` decimals and thousands separators, like the analysis dashboard's
 * fmt(v, d): formatFixed(0, 1) → "0.0", formatFixed(1539, 0) → "1,539", formatFixed(0.07, 2) →
 * "0.07".
 */
export function formatFixed(value: number, digits: number): string {
  return value.toLocaleString('ko-KR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** Step of niceTop: 1, 2, 2.5, 5 or 10 × a power of ten near max / intervals. */
export function niceStep(max: number, intervals: number): number {
  if (!(max > 0)) return 1;
  const raw = max / intervals;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const m = raw / magnitude;
  let step = 10;
  if (m <= 1) step = 1;
  else if (m <= 2) step = 2;
  else if (m <= 2.5) step = 2.5;
  else if (m <= 5) step = 5;
  return step * magnitude;
}

/**
 * Top of an axis the way the analysis dashboard rounds it (ui.js nice): the step is 1, 2, 2.5,
 * 5 or 10 × a power of ten for `intervals` steps, and the top is the next step at or above max.
 * niceTop(7.77, 2) → 10 (step 5), niceTop(30.3, 2) → 40.
 */
export function niceTop(max: number, intervals: number): number {
  if (!(max > 0)) return 1;
  const step = niceStep(max, intervals);
  return Number((step * Math.ceil(max / step - 1e-9)).toPrecision(12));
}

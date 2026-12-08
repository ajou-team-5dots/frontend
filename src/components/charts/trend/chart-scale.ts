/** Rounds a raw step up to 1, 2, 2.5 or 5 × 10^k (the steps axes use: 500, 2, 2,500, 5). */
function niceStep(raw: number): number {
  if (raw <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / magnitude;
  if (fraction <= 1) return magnitude;
  if (fraction <= 2) return 2 * magnitude;
  if (fraction <= 2.5) return 2.5 * magnitude;
  if (fraction <= 5) return 5 * magnitude;
  return 10 * magnitude;
}

/**
 * Value-axis ticks from 0 that cover `max` in `segments` equal steps, e.g. (1161, 3) → 0, 500,
 * 1,000, 1,500. Two axes with the same segment count share one set of grid lines.
 */
export function niceTicks(max: number, segments: number): number[] {
  const step = niceStep(max / segments);
  return Array.from({ length: segments + 1 }, (_, i) => i * step);
}

/**
 * Value-axis ticks: an explicit max is split into equal steps as given (80 → 0, 40, 80);
 * otherwise the data max is rounded up with niceTicks.
 */
export function axisTicks(max: number | undefined, dataMax: number, segments: number): number[] {
  if (max == null) return niceTicks(dataMax, segments);
  return Array.from({ length: segments + 1 }, (_, i) => (max * i) / segments);
}

/**
 * Which dates get an x label: every step-th date and always the last one, about `count` labels
 * (a label too close before the last is dropped). With `count` or fewer dates, all of them.
 */
export function labelDates(dates: readonly string[], count: number): string[] {
  const step = Math.max(1, Math.ceil((dates.length - 1) / Math.max(1, count - 1)));
  const last = dates.length - 1;
  return dates.filter((_, i) => i === last || (i % step === 0 && last - i >= step / 2));
}

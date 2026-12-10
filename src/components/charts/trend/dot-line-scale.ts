/** Axis steps in percent, smallest first (Figma 326:1120 uses 0–25% by 5). */
export const RATE_STEPS = [5, 10, 20, 25] as const;
/** Most intervals the axis shows before a wider step is used. */
export const MAX_INTERVALS = 6;
/** A rate never goes past 100%, so neither does the axis. */
export const RATE_CEILING = 100;

export interface RateScale {
  /** Highest tick (the domain top). */
  top: number;
  ticks: number[];
  /** True when the top was cut at 100%: the label room above the points comes from the margin. */
  capped: boolean;
}

/**
 * Y scale of the dot line chart. Each step leaves at least half a step above the highest rate
 * (room for the value label); the smallest step that keeps the axis at six intervals or fewer
 * wins. Rates up to 27.5% keep the Figma 5% step unchanged. The top stops at 100%.
 */
export function rateScale(maxRate: number): RateScale {
  const max = Math.max(0, maxRate);
  const step =
    RATE_STEPS.find(
      (candidate) =>
        Math.min(RATE_CEILING, candidate * Math.ceil(max / candidate + 0.5)) / candidate <=
        MAX_INTERVALS,
    ) ?? RATE_STEPS[RATE_STEPS.length - 1];
  const uncapped = step * Math.ceil(max / step + 0.5);
  const top = Math.min(RATE_CEILING, uncapped);
  return {
    top,
    ticks: Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step),
    capped: uncapped > top,
  };
}

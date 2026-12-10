import { niceStep } from '../distribution/scale';

/** Intervals the hub's nice() aims for (ui.js nice(max, n = 4)). */
const NICE_INTERVALS = 4;
/** A rate never goes past 100%, so neither does the axis. */
const RATE_CEILING = 100;
/** The hub never draws the axis below 5% (dungeon.js deathLine: Math.max(5, ...rates)). */
const RATE_FLOOR = 5;
/** Room above the highest point (dungeon.js deathLine: × 1.15). */
const HEADROOM = 1.15;

export interface RateScale {
  /** Highest tick (the domain top). */
  top: number;
  step: number;
  ticks: number[];
  /**
   * True when 100% cut the headroom: the highest point can sit at the top, so the value label
   * needs room from the plot margin instead.
   */
  capped: boolean;
}

/**
 * Y scale of the stage death-rate chart, as the analysis hub draws it (dungeon.js deathLine:
 * `UI.nice(Math.min(100, Math.max(5, ...rates) * 1.15))`; ui.js nice: step 1, 2, 2.5, 5 or 10 ×
 * 10^k for about four intervals, top = the next step at or above the target, ticks from 0).
 */
export function rateScale(maxRate: number): RateScale {
  const wanted = Math.max(RATE_FLOOR, maxRate) * HEADROOM;
  const target = Math.min(RATE_CEILING, wanted);
  const step = niceStep(target, NICE_INTERVALS);
  const top = Number((step * Math.ceil(target / step - 1e-9)).toPrecision(12));
  return {
    top,
    step,
    ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) =>
      Number((i * step).toPrecision(12)),
    ),
    capped: wanted > RATE_CEILING,
  };
}

/**
 * Decimals of a tick label from the step (ui.js tickFmt: 0 for steps of 1 or more, 1 for 0.1 or
 * more, else 2): a 2.5 step prints "2.5%".
 */
export function tickDecimals(step: number): number {
  let digits = 0;
  while (digits < 3 && Math.abs(step * 10 ** digits - Math.round(step * 10 ** digits)) > 1e-9) {
    digits += 1;
  }
  return digits;
}

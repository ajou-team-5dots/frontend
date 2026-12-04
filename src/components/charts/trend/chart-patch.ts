/** A patch (or event) on the time axis: a dashed vertical line at that date. */
export interface ChartPatch {
  date: string;
  /** Text above the line, e.g. "패치 11/13". Omit for a bare line. */
  label?: string;
}

/** Inclusive date range drawn as a light blue band (the queried days inside a 7-day fill). */
export interface ChartDateRange {
  from: string;
  to: string;
}

import type { MarkerShape } from '@/components/foundation/marker';
import { BORDER_WIDTH, DATAVIZ, RADIUS, SPACE, TYPOGRAPHY } from '@/styles/tokens';

/** One series (or category) in a chart: legend/tooltip label, fill/stroke color, legend marker. */
export interface ChartSeries {
  label: string;
  /** A Data Viz CSS var from DATAVIZ, e.g. DATAVIZ.dungeon.forest. */
  color: string;
  marker?: MarkerShape;
}

/** Series keyed by the data key a chart uses (the shadcn ChartConfig shape, without shadcn). */
export type ChartConfig = Record<string, ChartSeries>;

/** Dungeons. Marker shapes follow the Figma legend (forest=circle, rock=square, ...). */
export const DUNGEON_SERIES = {
  forest: { label: '숲', color: DATAVIZ.dungeon.forest, marker: 'circle' },
  rock: { label: '바위산', color: DATAVIZ.dungeon.rock, marker: 'square' },
  mine: { label: '광산', color: DATAVIZ.dungeon.mine, marker: 'diamond' },
  nether: { label: '네더', color: DATAVIZ.dungeon.nether, marker: 'triangle' },
} as const satisfies ChartConfig;

/** Run play style (100% stacked bars). */
export const ACTIVITY_SERIES = {
  gather: { label: '수집 위주', color: DATAVIZ.activity.gather, marker: 'bar' },
  mixed: { label: '섞임', color: DATAVIZ.activity.mixed, marker: 'bar' },
  combat: { label: '전투 위주', color: DATAVIZ.activity.combat, marker: 'bar' },
} as const satisfies ChartConfig;

/** Monster role. */
export const ROLE_SERIES = {
  normal: { label: '일반', color: DATAVIZ.role.normal, marker: 'circle' },
  mid: { label: '중간 보스', color: DATAVIZ.role.mid, marker: 'circle' },
  boss: { label: '보스', color: DATAVIZ.role.boss, marker: 'circle' },
} as const satisfies ChartConfig;

/** Encounter outcome. */
export const OUTCOME_SERIES = {
  kill: { label: '처치', color: DATAVIZ.outcome.kill, marker: 'bar' },
  death: { label: '사망', color: DATAVIZ.outcome.death, marker: 'bar' },
  unresolved: { label: '미처치', color: DATAVIZ.outcome.unresolved, marker: 'bar' },
} as const satisfies ChartConfig;

/**
 * Which seq-teal steps (1-based) to use for n ordered bins, as the Figma variable notes them
 * (viz/seq-teal, 12-15): 3 bins 2·4·6, 4 bins 2·4·5·6, 5 bins 2–6, and all 6 in the grouped
 * stacked column (326:1165).
 */
const SEQ_TEAL_STEPS: Record<number, readonly number[]> = {
  3: [2, 4, 6],
  4: [2, 4, 5, 6],
  5: [2, 3, 4, 5, 6],
  6: [1, 2, 3, 4, 5, 6],
};

/** seq-gold is only used with all 4 steps (grouped stacked column 326:1165). */
const SEQ_GOLD_STEPS: Record<number, readonly number[]> = {
  4: [1, 2, 3, 4],
};

/** The rule with the closest bin count (ties go to the larger count). */
function nearestRule(rules: Record<number, readonly number[]>, count: number): readonly number[] {
  const counts = Object.keys(rules).map(Number);
  const best = counts.reduce((a, b) => {
    const da = Math.abs(a - count);
    const db = Math.abs(b - count);
    return db < da || (db === da && b > a) ? b : a;
  });
  return rules[best];
}

/** count steps spread evenly over a rule, keeping its lightest and darkest ends. */
function spreadSteps(steps: readonly number[], count: number): number[] {
  if (count === 1) return [steps[steps.length - 1]];
  return Array.from(
    { length: count },
    (_, i) => steps[Math.round((i * (steps.length - 1)) / (count - 1))],
  );
}

/**
 * Colors for n ordered bins, light to dark (low to high), on the steps of SEQ_TEAL_STEPS.
 *
 * Each chart fixes its bin count, so call it with a documented count: seq-teal 3–6, seq-gold 4.
 * Any other count does not throw (a chart must still render); it spreads the nearest rule's
 * steps evenly, which can repeat colors above 6. A dev-only throw is not possible here because
 * process.env is only allowed under src/server (lint rule n/no-process-env).
 */
export function sequentialColors(scale: 'teal' | 'gold', count: number): string[] {
  if (count <= 0) return [];
  const rules = scale === 'teal' ? SEQ_TEAL_STEPS : SEQ_GOLD_STEPS;
  const steps = rules[count] ?? spreadSteps(nearestRule(rules, count), count);
  const palette = scale === 'teal' ? DATAVIZ.seqTeal : DATAVIZ.seqGold;
  return steps.map((step) => palette[step - 1]);
}

/**
 * Builds a ChartConfig for ordered bins (sequential scale), keyed by the given data keys.
 * Non-ordered extras such as "다음 없음" should use DATAVIZ.emphasis.muted instead.
 */
export function sequentialSeries(
  scale: 'teal' | 'gold',
  bins: readonly { key: string; label: string }[],
): ChartConfig {
  const colors = sequentialColors(scale, bins.length);
  return Object.fromEntries(
    bins.map((bin, i) => [bin.key, { label: bin.label, color: colors[i], marker: 'bar' }]),
  );
}

/**
 * Label ink on a filled shape: light text on seq-teal 5–6 and on activity/combat (Figma: its
 * label is text/on-action), dark text everywhere else.
 */
export type ChartInk = 'dark' | 'light';

const LIGHT_INK_FILLS: readonly string[] = [
  DATAVIZ.seqTeal[4],
  DATAVIZ.seqTeal[5],
  DATAVIZ.activity.combat,
];

export function inkFor(fill: string): ChartInk {
  return LIGHT_INK_FILLS.includes(fill) ? 'light' : 'dark';
}

/** Every string leaf of a nested const object or tuple. */
type LeafValues<T> = T extends string
  ? T
  : T extends readonly (infer U)[]
    ? LeafValues<U>
    : { [K in keyof T]: LeafValues<T[K]> }[keyof T];

/** Any Data Viz color var, e.g. 'var(--ak-viz-dungeon-forest)'. */
export type DataVizColor = LeafValues<typeof DATAVIZ>;

/**
 * Tailwind text color class for each Data Viz color, for parts drawn in currentColor (Marker).
 * Literal strings so Tailwind generates them. Typed by DataVizColor, so a Data Viz token added
 * or renamed in tokens.json without a row here fails typecheck (pnpm check).
 */
const VIZ_TEXT_CLASS: Record<DataVizColor, string> = {
  'var(--ak-viz-dungeon-forest)': 'text-ak-viz-dungeon-forest',
  'var(--ak-viz-dungeon-rock)': 'text-ak-viz-dungeon-rock',
  'var(--ak-viz-dungeon-mine)': 'text-ak-viz-dungeon-mine',
  'var(--ak-viz-dungeon-nether)': 'text-ak-viz-dungeon-nether',
  'var(--ak-viz-activity-gather)': 'text-ak-viz-activity-gather',
  'var(--ak-viz-activity-mixed)': 'text-ak-viz-activity-mixed',
  'var(--ak-viz-activity-combat)': 'text-ak-viz-activity-combat',
  'var(--ak-viz-activity-compare-gather)': 'text-ak-viz-activity-compare-gather',
  'var(--ak-viz-activity-compare-mixed)': 'text-ak-viz-activity-compare-mixed',
  'var(--ak-viz-activity-compare-combat)': 'text-ak-viz-activity-compare-combat',
  'var(--ak-viz-role-normal)': 'text-ak-viz-role-normal',
  'var(--ak-viz-role-mid)': 'text-ak-viz-role-mid',
  'var(--ak-viz-role-boss)': 'text-ak-viz-role-boss',
  'var(--ak-viz-outcome-kill)': 'text-ak-viz-outcome-kill',
  'var(--ak-viz-outcome-death)': 'text-ak-viz-outcome-death',
  'var(--ak-viz-outcome-unresolved)': 'text-ak-viz-outcome-unresolved',
  'var(--ak-viz-period-current)': 'text-ak-viz-period-current',
  'var(--ak-viz-period-compare-fill)': 'text-ak-viz-period-compare-fill',
  'var(--ak-viz-period-compare-ink)': 'text-ak-viz-period-compare-ink',
  'var(--ak-viz-period-compare-text)': 'text-ak-viz-period-compare-text',
  'var(--ak-viz-seq-teal-1)': 'text-ak-viz-seq-teal-1',
  'var(--ak-viz-seq-teal-2)': 'text-ak-viz-seq-teal-2',
  'var(--ak-viz-seq-teal-3)': 'text-ak-viz-seq-teal-3',
  'var(--ak-viz-seq-teal-4)': 'text-ak-viz-seq-teal-4',
  'var(--ak-viz-seq-teal-5)': 'text-ak-viz-seq-teal-5',
  'var(--ak-viz-seq-teal-6)': 'text-ak-viz-seq-teal-6',
  'var(--ak-viz-seq-gray-1)': 'text-ak-viz-seq-gray-1',
  'var(--ak-viz-seq-gray-2)': 'text-ak-viz-seq-gray-2',
  'var(--ak-viz-seq-gray-3)': 'text-ak-viz-seq-gray-3',
  'var(--ak-viz-seq-gray-4)': 'text-ak-viz-seq-gray-4',
  'var(--ak-viz-seq-gray-5)': 'text-ak-viz-seq-gray-5',
  'var(--ak-viz-seq-gray-6)': 'text-ak-viz-seq-gray-6',
  'var(--ak-viz-seq-gold-1)': 'text-ak-viz-seq-gold-1',
  'var(--ak-viz-seq-gold-2)': 'text-ak-viz-seq-gold-2',
  'var(--ak-viz-seq-gold-3)': 'text-ak-viz-seq-gold-3',
  'var(--ak-viz-seq-gold-4)': 'text-ak-viz-seq-gold-4',
  'var(--ak-viz-diverging-increase-fill)': 'text-ak-viz-diverging-increase-fill',
  'var(--ak-viz-diverging-increase-ink)': 'text-ak-viz-diverging-increase-ink',
  'var(--ak-viz-diverging-decrease-fill)': 'text-ak-viz-diverging-decrease-fill',
  'var(--ak-viz-diverging-decrease-ink)': 'text-ak-viz-diverging-decrease-ink',
  'var(--ak-viz-diverging-neutral-ink)': 'text-ak-viz-diverging-neutral-ink',
  'var(--ak-viz-change-increase-1)': 'text-ak-viz-change-increase-1',
  'var(--ak-viz-change-increase-2)': 'text-ak-viz-change-increase-2',
  'var(--ak-viz-change-increase-3)': 'text-ak-viz-change-increase-3',
  'var(--ak-viz-change-decrease-1)': 'text-ak-viz-change-decrease-1',
  'var(--ak-viz-change-decrease-2)': 'text-ak-viz-change-decrease-2',
  'var(--ak-viz-change-decrease-3)': 'text-ak-viz-change-decrease-3',
  'var(--ak-viz-change-none)': 'text-ak-viz-change-none',
  'var(--ak-viz-emphasis-value)': 'text-ak-viz-emphasis-value',
  'var(--ak-viz-emphasis-reference)': 'text-ak-viz-emphasis-reference',
  'var(--ak-viz-emphasis-band)': 'text-ak-viz-emphasis-band',
  'var(--ak-viz-emphasis-muted)': 'text-ak-viz-emphasis-muted',
  'var(--ak-viz-emphasis-selection)': 'text-ak-viz-emphasis-selection',
  'var(--ak-viz-attack-usage)': 'text-ak-viz-attack-usage',
  'var(--ak-viz-attack-damage)': 'text-ak-viz-attack-damage',
  'var(--ak-viz-annotation-patch)': 'text-ak-viz-annotation-patch',
  'var(--ak-viz-axis-grid)': 'text-ak-viz-axis-grid',
  'var(--ak-viz-axis-baseline)': 'text-ak-viz-axis-baseline',
  'var(--ak-viz-axis-label)': 'text-ak-viz-axis-label',
  'var(--ak-viz-track)': 'text-ak-viz-track',
  'var(--ak-viz-low-sample)': 'text-ak-viz-low-sample',
  'var(--ak-viz-flow-node-enter)': 'text-ak-viz-flow-node-enter',
  'var(--ak-viz-flow-node-direct)': 'text-ak-viz-flow-node-direct',
  'var(--ak-viz-flow-node-mine)': 'text-ak-viz-flow-node-mine',
  'var(--ak-viz-flow-node-fight)': 'text-ak-viz-flow-node-fight',
  'var(--ak-viz-flow-node-death)': 'text-ak-viz-flow-node-death',
  'var(--ak-viz-flow-node-exit)': 'text-ak-viz-flow-node-exit',
  'var(--ak-viz-flow-link-enter)': 'text-ak-viz-flow-link-enter',
  'var(--ak-viz-flow-link-direct)': 'text-ak-viz-flow-link-direct',
  'var(--ak-viz-flow-link-mine)': 'text-ak-viz-flow-link-mine',
  'var(--ak-viz-flow-link-fight)': 'text-ak-viz-flow-link-fight',
  'var(--ak-viz-flow-link-death)': 'text-ak-viz-flow-link-death',
  'var(--ak-viz-flow-link-exit)': 'text-ak-viz-flow-link-exit',
  'var(--ak-viz-flow-rise-enter)': 'text-ak-viz-flow-rise-enter',
  'var(--ak-viz-flow-rise-direct)': 'text-ak-viz-flow-rise-direct',
  'var(--ak-viz-flow-rise-mine)': 'text-ak-viz-flow-rise-mine',
  'var(--ak-viz-flow-rise-fight)': 'text-ak-viz-flow-rise-fight',
  'var(--ak-viz-flow-rise-death)': 'text-ak-viz-flow-rise-death',
  'var(--ak-viz-flow-rise-exit)': 'text-ak-viz-flow-rise-exit',
  'var(--ak-viz-flow-rise)': 'text-ak-viz-flow-rise',
  'var(--ak-viz-flow-fall)': 'text-ak-viz-flow-fall',
  'var(--ak-viz-flow-a-node)': 'text-ak-viz-flow-a-node',
  'var(--ak-viz-flow-a-link-start)': 'text-ak-viz-flow-a-link-start',
  'var(--ak-viz-flow-a-link-end)': 'text-ak-viz-flow-a-link-end',
  'var(--ak-viz-sankey-legacy-gather)': 'text-ak-viz-sankey-legacy-gather',
  'var(--ak-viz-sankey-legacy-combat)': 'text-ak-viz-sankey-legacy-combat',
  'var(--ak-viz-sankey-legacy-muted)': 'text-ak-viz-sankey-legacy-muted',
  'var(--ak-viz-sankey-legacy-unresolved)': 'text-ak-viz-sankey-legacy-unresolved',
  'var(--ak-viz-sankey-legacy-death)': 'text-ak-viz-sankey-legacy-death',
  'var(--ak-viz-sankey-legacy-baseline)': 'text-ak-viz-sankey-legacy-baseline',
  'var(--ak-viz-sankey-legacy-text-primary)': 'text-ak-viz-sankey-legacy-text-primary',
  'var(--ak-viz-sankey-legacy-text-secondary)': 'text-ak-viz-sankey-legacy-text-secondary',
  'var(--ak-viz-sankey-legacy-text-tertiary)': 'text-ak-viz-sankey-legacy-text-tertiary',
};

function isDataVizColor(color: string): color is DataVizColor {
  return Object.hasOwn(VIZ_TEXT_CLASS, color);
}

/** Text color class for a Data Viz color; undefined for any other color (no class applied). */
export function vizTextClass(color: string): string | undefined {
  return isDataVizColor(color) ? VIZ_TEXT_CLASS[color] : undefined;
}

/** Below this many encounters (or runs) a value is low-sample: low-sample color or hollow dot. */
export const LOW_SAMPLE_MIN = 30;

export function isLowSample(sampleSize: number | null | undefined): boolean {
  return sampleSize != null && sampleSize < LOW_SAMPLE_MIN;
}

/** Reads a numeric field from a recharts datum (payload is untyped in recharts). */
export function readNumber(datum: unknown, key: string): number | undefined {
  if (typeof datum !== 'object' || datum === null) return undefined;
  const value: unknown = Reflect.get(datum, key);
  return typeof value === 'number' ? value : undefined;
}

/** Thousands separators, as on every axis and tooltip (1,500). */
export function formatCount(value: number): string {
  return value.toLocaleString('ko-KR');
}

/**
 * Plot geometry shared by all charts. The Figma component nodes win over the document page:
 * Y Axis 327:1177 insets the plot 4 at top and bottom and runs the grid to the right edge
 * (document 298:583 says top 8 · right 8). y labels sit in a 48 column (40 label + 8 gap).
 */
export const CHART_GEOMETRY = {
  margin: { top: SPACE['4'], right: 0, bottom: SPACE['4'], left: 0 },
  yAxisWidth: SPACE['48'],
  tickGap: SPACE['8'],
  /** x label row height: Figma X Axis Labels 327:1182 frame (20). It sits tickGap under the axis. */
  xAxisHeight: SPACE['20'],
  barRadius: RADIUS.xs,
  /** Minimum segment width that fits an inside label (100% stacked bars). */
  stackLabelMinWidth: SPACE['32'],
  /** Low-sample segments: the label chip is 4 wider on each side, so 40 (Figma 327:1140). */
  stackChipMinWidth: SPACE['40'],
  /**
   * Multi-line chart: the first and last point sit 14 inside the plot (Figma 326:842: grid 44,
   * first point 58), so their centered x labels stay in the chart. No 14 token: 12 + 2.
   */
  pointInset: SPACE['12'] + SPACE['2'],
  /**
   * Small multiples: points 16 inside each panel. Figma 326:984 draws 10 on the left and 19 on
   * the right (no token, uneven), so one token on both sides.
   */
  smallMultiplePointInset: SPACE['16'],
  /** Patch line: label above the line, 4 apart. */
  patchLabelGap: SPACE['4'],
  /**
   * Half the AK/Caption line box (9). SVG labels are centered (dominant-baseline central) on
   * the middle of the 18 line box Figma draws, so the half-leading lands as in Figma instead of
   * the glyphs sinking 1.25 with an edge baseline.
   */
  captionHalfLine: TYPOGRAPHY.caption.lineHeight / 2,
  /** margin.top a chart needs for patch labels: AK/Caption line height + 4 (= 22). */
  patchMarginTop: TYPOGRAPHY.caption.lineHeight + SPACE['4'],
  /** Reference line: label right of the line, 6 apart. */
  referenceLabelGap: SPACE['6'],
  /** Bar value label sits 4 above the bar. */
  barLabelGap: SPACE['4'],
  /** margin.top a bar chart needs for value labels over the tallest bar (= 22). */
  barLabelMarginTop: TYPOGRAPHY.caption.lineHeight + SPACE['4'],
} as const;

/** Reference and patch lines are dashed 4/3 (Figma 298:561). */
export const DASH_PATTERN = '4 3';

/**
 * The compare period B's line in every 03.8 기간 비교 chart (Figma 1451:11026 · 1451:11475 ·
 * 1451:11967): 2 wide, dashed 6 on 4 off, in viz/period/compare-ink. Hard values in Figma (no
 * stroke token); border-width/thick has the 2.
 */
export const COMPARE_LINE = { width: BORDER_WIDTH.thick, dash: '6 4' } as const;

/**
 * B's patch line in the 03.8 charts: 1px compare-ink dashed 2/3 (Figma 1451:11007 · 1451:11436
 * "patch line · 비교 11.17"), finer than Chart Part / Patch Line's 4/3 (DASH_PATTERN) that A's
 * patches keep.
 */
export const COMPARE_PATCH_DASH = '2 3';

/** Charts never animate on update (issue #11 common rule). Spread into every recharts series. */
export const NO_ANIMATION = { isAnimationActive: false } as const;

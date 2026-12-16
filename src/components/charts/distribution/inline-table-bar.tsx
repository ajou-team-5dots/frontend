'use client';

import { CHART_GEOMETRY, formatCount, isLowSample } from '@/components/charts/parts/chart-config';
import { useMarkTooltip, type MarkTooltipMarkProps } from '@/components/charts/parts/mark-tooltip';
import { PeriodBarRect } from '@/components/charts/parts/period-bar';
import { ChartTooltipContent, type ChartTooltipRow } from '@/components/charts/parts/tooltip';
import { PeriodChip } from '@/components/charts/parts/period-chip';
import { LegendItem } from '@/components/display/legend-item';
import { Table, TableBody } from '@/components/display/table';
import { cn } from '@/lib/utils';
import { COLOR, DATAVIZ, SPACE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';
import { useElementWidth } from '@/hooks/use-element-width';

import { estimateLabelWidth } from '../parts/stack-segment';
import { formatFixed, niceTop } from './scale';

/** One attack type of the monster. Shares and rates are %. */
export interface InlineTableBarRow {
  key: string;
  /** AK/Label/L-Strong, e.g. "근접 공격". */
  label: string;
  /** Casts ("시전 n회"). Under 30 the hit rate reads "시전 적음(n번)" (no bar). */
  casts: number;
  /**
   * Hits. 0: the hit rate reads "맞힌 기록 없음" and the damage per hit "–"; 1–29: the damage
   * per hit reads "명중 적음(n번)" (monster.js m6). No bar either way.
   */
  hits: number;
  /** Share of all casts of this monster. */
  useShare: number | null;
  /** Share of all damage this monster dealt. */
  damageShare: number | null;
  /** null without casts (an ability not used in the compare period): "–", no bar. */
  hitRate: number | null;
  /** Median hit rate of the comparison group; null when there is none ("비교 대상 없음"). */
  hitRateNormal: number | null;
  /** Damage per hit, % of the player's max HP. null without hits ("–"). */
  damagePerHit: number | null;
  /** Median damage per hit of the comparison group; null when there is none. */
  damagePerHitNormal: number | null;
  /**
   * The medians come from every attack kind, since fewer than 3 of the same kind were left to
   * compare. The cells write "중앙값 n%" only (Figma 309:313) and the section's footnote says it;
   * in a table that mixes same-kind and every-kind medians these cells add "*" (#106).
   */
  normalFromAllKinds?: boolean;
}

interface InlineTableBarProps {
  /** Accessible name of the chart (role="figure"), e.g. "공격 종류별 사용 · 피해 · 명중". */
  label: string;
  rows: readonly InlineTableBarRow[];
  /**
   * The same abilities over the compare period B, one per row in the same order (B's own
   * medians). With it the table draws the period comparison (Figma 1451:12595): an A line and a
   * B line per ability, each with its Period Chip.
   */
  compareRows?: readonly InlineTableBarRow[] | null;
  /** Right end of the hit-rate track. Default 100: a rate column runs 0–100% (monster.js m6). */
  hitRateMax?: number;
  /**
   * Right end of the damage-per-hit track. Default as monster.js m6: a nice number (1 · 2 · 2.5
   * · 5 × 10ⁿ, 2 steps) at or above the column's largest value or median × 1.05, at least 5.
   */
  damagePerHitMax?: number;
  /**
   * `compact` (default): the component frame (326:1832, 700 wide). `wide`: the monster screen's
   * full-width section (Figma 315:768, 1602 wide): columns 353 / 547 / 353 / rest, 16-high bars on
   * a 353 pair track and 192 rate tracks, the median in one line, rows about 76 high.
   */
  layout?: InlineTableBarLayout;
  className?: string;
}

export type InlineTableBarLayout = 'compact' | 'wide';

interface LayoutGeometry {
  barHeight: number;
  pairWidth: number;
  trackWidth: number;
  tickHeight: number;
}

const GEOMETRY: Record<InlineTableBarLayout, LayoutGeometry> = {
  compact: { barHeight: 18, pairWidth: 120, trackWidth: 80, tickHeight: 28 },
  // Figma 315:768: track 353 × 16 (pair), 192.5 × 16 (rates), median tick 2 × 26.
  wide: { barHeight: 16, pairWidth: 353, trackWidth: 192, tickHeight: 26 },
};

// Figma 326:1832: bars 18 high on a viz/track (all corners radius/xs, the value bar only on its
// right end). Use/damage pair track 120 wide; hit-rate and damage tracks 80 wide with the
// comparison median as a 2×28 tick (5 above and below the track).
const BAR_HEIGHT = 18;
const TICK_WIDTH = 2;
const DAMAGE_TOP_MIN = 5;
const DAMAGE_HEADROOM = 1.05;
/** Empty state keeps the Figma Plot height. */
const PLOT_HEIGHT = 241;

/** Bar from x 0, only the right end rounded (radius/xs); the square cap covers the left corners. */
function EndRoundedBar({
  width,
  y = 0,
  fill,
  height = BAR_HEIGHT,
}: {
  width: number;
  y?: number;
  fill: string;
  height?: number;
}) {
  if (width <= 0) return null;
  const r = CHART_GEOMETRY.barRadius;
  return (
    <>
      <rect y={y} width={width} height={height} rx={r} fill={fill} data-part="bar" />
      <rect y={y} width={Math.min(r, width)} height={height} fill={fill} />
    </>
  );
}

function Track({
  width,
  y = 0,
  height = BAR_HEIGHT,
}: {
  width: number;
  y?: number;
  height?: number;
}) {
  return (
    <rect
      y={y}
      width={width}
      height={height}
      rx={CHART_GEOMETRY.barRadius}
      fill={DATAVIZ.track}
      data-part="track"
    />
  );
}

function PairBar({
  share,
  fill,
  geometry,
  width: pairWidth = geometry.pairWidth,
}: {
  share: number | null;
  fill: string;
  geometry: LayoutGeometry;
  /** Track width when the column is narrower than Figma's (see wideTracks). */
  width?: number;
}) {
  const { barHeight } = geometry;
  const width = share == null ? 0 : (Math.min(Math.max(share, 0), 100) / 100) * pairWidth;
  return (
    <svg width={pairWidth} height={barHeight} aria-hidden className="shrink-0">
      <Track width={pairWidth} height={barHeight} />
      <EndRoundedBar width={width} fill={fill} height={barHeight} />
    </svg>
  );
}

/** "중앙값 n%" (Figma 309:313), or "비교 대상 없음". */
const medianText = (median: number | null) =>
  median == null ? '비교 대상 없음' : `중앙값 ${formatFixed(median, 1)}%`;

/**
 * Where the medians a table shows come from: none shown, the same kind only, every kind only, or
 * both mixed (A and B lines together). Only a mixed table marks its every-kind cells (#106).
 */
export type MedianSources = 'none' | 'same' | 'all' | 'mixed';

export function medianSources(rows: readonly InlineTableBarRow[]): MedianSources {
  const shown = rows.filter((row) => row.hitRateNormal != null || row.damagePerHitNormal != null);
  const all = shown.filter((row) => row.normalFromAllKinds === true).length;
  if (shown.length === 0) return 'none';
  if (all === 0) return 'same';
  return all === shown.length ? 'all' : 'mixed';
}

/** The B row drawn beside A's i-th row: B's i-th when its ability (key) matches, else none. */
function matchedCompare(
  rows: readonly InlineTableBarRow[],
  compareRows: readonly InlineTableBarRow[],
  i: number,
): InlineTableBarRow | undefined {
  return compareRows[i]?.key === rows[i]?.key ? compareRows[i] : undefined;
}

/**
 * The lines a table draws: none without A rows (an empty state instead), every A row, and with B
 * (the period table) each B row matched to its A row. An unmatched B row is not drawn.
 */
function drawnLines(
  rows: readonly InlineTableBarRow[],
  compareRows?: readonly InlineTableBarRow[] | null,
): InlineTableBarRow[] {
  if (!compareRows || rows.length === 0) return [...rows];
  return rows.flatMap((row, i) => {
    const compare = matchedCompare(rows, compareRows, i);
    return compare ? [row, compare] : [row];
  });
}

/**
 * Where the medians of the lines a table draws come from (drawnLines). The table's "*" and the
 * section's footnote both read this, so they never judge different rows (#107 review).
 */
export function drawnMedianSources(
  rows: readonly InlineTableBarRow[],
  compareRows?: readonly InlineTableBarRow[] | null,
): MedianSources {
  return medianSources(drawnLines(rows, compareRows));
}

/** The mark of an every-kind median in a mixed table; the footnote explains it. */
const ALL_KINDS_MARK = '*';

/**
 * "중앙값 n%", with "*" when it is an every-kind median in a mixed table (`starred`). The star is
 * hidden from screen readers, which read "(모든 기술 중앙값)" instead.
 */
function MedianText({ median, starred }: { median: number | null; starred: boolean }) {
  return (
    <>
      {medianText(median)}
      {median != null && starred && (
        <>
          <span aria-hidden>{ALL_KINDS_MARK}</span>
          <span className="sr-only"> (모든 기술 중앙값)</span>
        </>
      )}
    </>
  );
}

interface TrackValueProps {
  /** Which column, for tests and Design Mode. */
  column: 'hit-rate' | 'damage-per-hit';
  /** null: no value ("–", no bar). */
  value: number | null;
  normal: number | null;
  /** An every-kind median in a mixed table: "*" (see MedianText). */
  starred: boolean;
  max: number;
  /** Text read instead of the value (no bar), e.g. "명중 적음(12번)"; null shows the value. */
  note: string | null;
  layout: InlineTableBarLayout;
  /** Track width when the column is narrower than Figma's (see wideTracks). */
  trackWidth?: number;
}

/** Hit-rate note as monster.js m6: no casts "–", no hits, then under 30 casts. */
function hitRateNote(row: InlineTableBarRow): string | null {
  if (row.casts === 0) return '–';
  if (row.hits === 0) return '맞힌 기록 없음';
  return isLowSample(row.casts) ? `시전 적음(${formatCount(row.casts)}번)` : null;
}

/** Damage-per-hit note as monster.js m6: "–" without hits, "명중 적음(n번)" under 30. */
function damageNote(row: InlineTableBarRow): string | null {
  if (row.hits === 0) return '–';
  return isLowSample(row.hits) ? `명중 적음(${formatCount(row.hits)}번)` : null;
}

/** The three value columns of an ability, each a tooltip mark. */
const TOOLTIP_COLUMNS = ['share', 'hit-rate', 'damage-per-hit'] as const;
type TooltipColumn = (typeof TOOLTIP_COLUMNS)[number];

const percentText = (value: number | null) => (value == null ? '–' : `${formatFixed(value, 1)}%`);

/** A rate as its cell writes it (the note under 30 casts or hits), with the count behind it. */
function rateTooltipValue(row: InlineTableBarRow, column: 'hit-rate' | 'damage-per-hit') {
  const hit = column === 'hit-rate';
  const note = hit ? hitRateNote(row) : damageNote(row);
  if (note != null) return note;
  const value = hit ? row.hitRate : row.damagePerHit;
  return `${percentText(value)} · ${hit ? '시전' : '명중'} ${formatCount(hit ? row.casts : row.hits)}회`;
}

/** The same-grade median, "(모든 기술)" when it comes from every attack kind (#106). */
function medianTooltipValue(row: InlineTableBarRow, column: 'hit-rate' | 'damage-per-hit') {
  const median = column === 'hit-rate' ? row.hitRateNormal : row.damagePerHitNormal;
  if (median == null) return '비교 대상 없음';
  return `${percentText(median)}${row.normalFromAllKinds ? ' (모든 기술)' : ''}`;
}

/**
 * A cell's tooltip (Figma Tooltip Type=Data): the ability and column, then its values as the
 * cells write them, with the casts or hits behind them; with B, A's then B's.
 */
function CellTooltip({
  row,
  compare,
  column,
}: {
  row: InlineTableBarRow;
  /** B's line of the ability (period table); undefined without one. */
  compare?: InlineTableBarRow;
  column: TooltipColumn;
}) {
  const lines = compare
    ? ([
        ['조회 A', row],
        ['비교 B', compare],
      ] as const)
    : ([['', row]] as const);
  const name = (base: string, period: string) => (period ? `${base} · ${period}` : base);
  const rows: ChartTooltipRow[] = [];
  if (column === 'share') {
    (['use', 'damage'] as const).forEach((kind) => {
      lines.forEach(([period, line], i) => {
        const use = kind === 'use';
        const share = use ? line.useShare : line.damageShare;
        rows.push({
          key: `${kind}-${i}`,
          label: name(use ? '사용 비중' : '피해 비중', period),
          value: use
            ? `${percentText(share)} · 시전 ${formatCount(line.casts)}회`
            : percentText(share),
          color: i > 0 ? DATAVIZ.period.compareInk : DATAVIZ.attack[use ? 'usage' : 'damage'],
          marker: 'bar',
        });
      });
    });
  } else {
    lines.forEach(([period, line], i) => {
      rows.push({
        key: `value-${i}`,
        label: name(column === 'hit-rate' ? '명중률' : '맞은 한 번의 피해', period),
        value: rateTooltipValue(line, column),
        color: i > 0 ? DATAVIZ.period.compareInk : DATAVIZ.period.current,
        marker: 'bar',
      });
    });
    lines.forEach(([period, line], i) => {
      rows.push({
        key: `median-${i}`,
        label: name('동등급 중앙값', period),
        value: medianTooltipValue(line, column),
        color: DATAVIZ.emphasis.reference,
        marker: 'tick',
      });
    });
  }
  const heads: Record<TooltipColumn, string> = {
    share: '사용 · 피해 비중',
    'hit-rate': '명중률',
    'damage-per-hit': '맞은 한 번의 피해',
  };
  return <ChartTooltipContent title={`${row.label} · ${heads[column]}`} rows={rows} />;
}

/** Chart root with one tab stop for its cells' tooltips (useMarkTooltip). */
const FOCUSABLE_ROOT = 'relative rounded-md outline-hidden focus-visible:shadow-ak-focus-ring';

/** Props for a value cell's hover target. */
type CellMarkProps = (
  column: TooltipColumn,
) => MarkTooltipMarkProps & { 'data-tooltip-column': TooltipColumn };

/** Track + value bar + median tick, the value 8 right, "중앙값 n%" 8 under it. */
function TrackValue({
  column,
  value,
  normal,
  starred,
  max,
  note,
  layout,
  trackWidth = GEOMETRY[layout].trackWidth,
}: TrackValueProps) {
  const { tickHeight, barHeight } = GEOMETRY[layout];
  const trackTop = (tickHeight - barHeight) / 2;
  const wide = layout === 'wide';
  const scale = (v: number) => (max > 0 ? (Math.min(Math.max(v, 0), max) / max) * trackWidth : 0);
  const shown = note == null ? value : null;
  return (
    // Wide (Figma 315:784–788): value 12 right of the track (AK/Label/M-Strong), the median line 6
    // under the tick.
    <div className={cn('flex flex-col', wide ? 'gap-ak-6' : 'gap-ak-8')}>
      <div className={cn('flex items-center', wide ? 'gap-ak-12' : 'gap-ak-8')}>
        <svg
          width={trackWidth}
          height={tickHeight}
          data-column={column}
          aria-hidden
          className="shrink-0"
        >
          <Track width={trackWidth} y={trackTop} height={barHeight} />
          {shown != null && (
            <EndRoundedBar
              y={trackTop}
              width={scale(shown)}
              fill={DATAVIZ.period.current}
              height={barHeight}
            />
          )}
          {normal != null && (
            <rect
              x={scale(normal) - TICK_WIDTH / 2}
              width={TICK_WIDTH}
              height={tickHeight}
              fill={DATAVIZ.emphasis.reference}
              data-part="tick"
            />
          )}
        </svg>
        {/* A note reads in place of the value: AK/Label/S-Strong text/secondary (4.5:1). */}
        <span
          className={cn(
            wide && shown != null ? 'text-ak-label-m-strong' : 'text-ak-label-s-strong',
            shown == null ? 'text-ak-text-secondary' : 'text-ak-text-primary',
          )}
        >
          {note ?? (shown == null ? '–' : `${formatFixed(shown, 1)}%`)}
        </span>
      </div>
      {/* "중앙값 n%" as the period table (Figma 309:313, #106): the footnote says where the
          medians come from. */}
      <span className="text-ak-caption text-ak-text-secondary">
        <MedianText median={normal} starred={starred} />
      </span>
    </div>
  );
}

/** The wide columns as shares of the table (Figma 315:768): name 2/9, pair 17/50, hit rate 2/9. */
const WIDE_PAIR_SHARE = 17 / 50;
const WIDE_HIT_SHARE = 2 / 9;
/** The damage column is the rest after name, pair and hit rate (about 0.2156). */
const WIDE_DAMAGE_SHARE = 1 - WIDE_HIT_SHARE - WIDE_PAIR_SHARE - WIDE_HIT_SHARE;

/**
 * Wide tracks for the table's width: Figma's 353 pair and 192 rate tracks while the columns have
 * room beside their text, shorter in a narrower section (at least 40). The rate track is one
 * width for both rate columns, so it fits the narrower one (damage, the rest). The text beside a
 * track is estimated from the rows: "사용 · 피해 n%" (AK/Label/S-Strong) after the pair track,
 * the value or note (AK/Label/M-Strong) after a rate track, each 12 away.
 */
export function wideTracks(tableWidth: number, rows: readonly InlineTableBarRow[] = []) {
  const { pairWidth, trackWidth } = GEOMETRY.wide;
  if (tableWidth <= 0) return { pair: pairWidth, rate: trackWidth };
  const fit = (room: number, most: number) =>
    Math.round(Math.min(most, Math.max(SPACE['40'], room)));
  const widest = (texts: readonly string[], size: number) =>
    Math.max(0, ...texts.map((text) => estimateLabelWidth(text, size)));
  const share = (value: number | null) => (value == null ? '–' : `${formatFixed(value, 1)}%`);
  const pairText = widest(
    rows.flatMap((row) => [`사용 ${share(row.useShare)}`, `피해 ${share(row.damageShare)}`]),
    TYPOGRAPHY.label.sStrong.fontSize,
  );
  const rateText = widest(
    rows.flatMap((row) => [
      hitRateNote(row) ?? share(row.hitRate),
      damageNote(row) ?? share(row.damagePerHit),
    ]),
    TYPOGRAPHY.label.mStrong.fontSize,
  );
  const rateColumn = tableWidth * Math.min(WIDE_HIT_SHARE, WIDE_DAMAGE_SHARE);
  return {
    pair: fit(tableWidth * WIDE_PAIR_SHARE - SPACE['12'] - pairText, pairWidth),
    rate: fit(rateColumn - SPACE['12'] - rateText, trackWidth),
  };
}

/** Column head: AK/Label/S-Strong name over an AK/Caption definition, both text/secondary. */
function HeadCell({ label, sub, wide }: { label: string; sub: string; wide: boolean }) {
  return (
    <th
      scope="col"
      // Wide (Figma 968:12345): the head text 38 high, its line 8 under it (46).
      className={cn(
        'p-ak-0 text-left align-top font-normal',
        wide ? 'pb-ak-8' : 'pt-ak-6 pb-ak-16',
      )}
    >
      <span className="flex flex-col gap-ak-2 text-ak-text-secondary">
        <span className="text-ak-label-s-strong">{label}</span>
        <span className="text-ak-caption">{sub}</span>
      </span>
    </th>
  );
}

// Figma rows: bars and tracks start 19–20 under the line, the name 17; 20 and 16 (Figma 오타 판단).
const CELL = 'p-ak-0 pt-ak-20 pb-ak-16 align-top';
const NAME_CELL = 'p-ak-0 py-ak-16 align-top';
// Wide (Figma 315:768): bars 16–18 under the line, the rate column's median line ending 8 above
// the next line (rows about 76).
const WIDE_CELL = 'p-ak-0 pt-ak-16 pb-ak-8 align-top';
const WIDE_NAME_CELL = 'p-ak-0 pt-ak-16 pb-ak-8 align-top';
const LINE = 'border-b-(length:--ak-border-width-thin) border-ak-viz-axis-grid';

// ---------- 기간 비교: 표 속 미니 막대 (Figma 1451:12595) ----------

// Tracks 170 × 14 (viz/track, square), the median tick 2 × 22 with a 1px bg/surface edge; A's
// line 30 under the row line, B's 32 under A's, the next row line 30 under B's. Hard values in
// Figma (no token). Narrower than Figma's 1602 the tracks give way (periodTracks).
const P_TRACK_WIDTH = 170;
const P_BAR_HEIGHT = 14;
const P_TICK_HEIGHT = 22;
const P_TICK_EDGE = 1;

/** A 170 track with the period's bar (and the median tick). */
function PeriodTrack({
  period,
  value,
  max,
  color,
  median,
  column,
  width = P_TRACK_WIDTH,
}: {
  period: 'A' | 'B';
  value: number | null;
  max: number;
  color?: string;
  median?: number | null;
  column: string;
  width?: number;
}) {
  const scale = (v: number) => (max > 0 ? (Math.min(Math.max(v, 0), max) / max) * width : 0);
  // The svg is the bar's box; the tick runs 4 past it above and below (overflow visible), so the
  // line's 20 text box sets the row height as in Figma.
  const barTop = 0;
  const tickTop = (P_BAR_HEIGHT - P_TICK_HEIGHT) / 2;
  return (
    <svg
      width={width}
      height={P_BAR_HEIGHT}
      data-column={column}
      data-period={period}
      aria-hidden
      className="shrink-0 overflow-visible"
    >
      <rect y={barTop} width={width} height={P_BAR_HEIGHT} fill={DATAVIZ.track} data-part="track" />
      {value != null && (
        <PeriodBarRect
          period={period}
          y={barTop}
          width={scale(value)}
          height={P_BAR_HEIGHT}
          color={color}
        />
      )}
      {median != null && (
        <g data-part="tick">
          <rect
            x={scale(median) - TICK_WIDTH / 2 - P_TICK_EDGE}
            y={tickTop - P_TICK_EDGE}
            width={TICK_WIDTH + P_TICK_EDGE * 2}
            height={P_TICK_HEIGHT + P_TICK_EDGE * 2}
            fill={COLOR.bg.surface}
          />
          <rect
            x={scale(median) - TICK_WIDTH / 2}
            y={tickTop}
            width={TICK_WIDTH}
            height={P_TICK_HEIGHT}
            fill={DATAVIZ.emphasis.reference}
          />
        </g>
      )}
    </svg>
  );
}

/** A value: A AK/Label/S-Strong text/primary, B AK/Body/S compare-text; a note in text/secondary. */
function PeriodValue({
  period,
  text,
  note = false,
  className,
}: {
  period: 'A' | 'B';
  text: string;
  note?: boolean;
  className?: string;
}) {
  let tone = 'text-ak-body-s text-ak-viz-period-compare-text';
  if (note) tone = 'text-ak-caption text-ak-text-secondary';
  else if (period === 'A') tone = 'text-ak-label-s-strong text-ak-text-primary';
  // A note ("명중 적음(25번)") may wrap at its space in a narrow column; a value stays one line.
  return (
    <span className={cn(note ? 'min-w-0' : 'shrink-0 whitespace-nowrap', tone, className)}>
      {text}
    </span>
  );
}

function PeriodShare({
  period,
  share,
  color,
  trackWidth,
}: {
  period: 'A' | 'B';
  /** null: no share (no bar, "–"). */
  share: number | null;
  color: string;
  trackWidth: number;
}) {
  return (
    // Figma: track, 8, the value in a 60 box; the damage track starts 260 after the use track.
    // Narrower, the two boxes share the column (each at most 260).
    <div className="flex max-w-65 min-w-0 flex-1 items-center gap-ak-8">
      <PeriodTrack
        period={period}
        value={share}
        max={100}
        color={period === 'A' ? color : undefined}
        column="share"
        width={trackWidth}
      />
      <PeriodValue period={period} text={share == null ? '–' : `${formatFixed(share, 1)}%`} />
    </div>
  );
}

function PeriodRate({
  period,
  column,
  value,
  note,
  median,
  starred,
  max,
  trackWidth,
}: {
  period: 'A' | 'B';
  column: 'hit-rate' | 'damage-per-hit';
  value: number | null;
  note: string | null;
  median: number | null;
  /** An every-kind median in a mixed table: "*" (see MedianText). */
  starred: boolean;
  max: number;
  trackWidth: number;
}) {
  const shown = note == null ? value : null;
  return (
    // Figma: track, 8, the value in a 48 box, 4, "중앙값 n%". The median wraps at its space
    // rather than run past a narrow column.
    <div className="flex items-center gap-ak-8">
      <PeriodTrack
        period={period}
        value={shown}
        max={max}
        median={median}
        color={DATAVIZ.period.current}
        column={column}
        width={trackWidth}
      />
      <span className="flex min-w-0 items-center gap-ak-4">
        <PeriodValue
          period={period}
          note={note != null}
          text={note ?? (shown == null ? '–' : `${formatFixed(shown, 1)}%`)}
          className="min-w-12"
        />
        <span className="min-w-0 text-ak-caption text-ak-text-secondary">
          <MedianText median={median} starred={starred} />
        </span>
      </span>
    </div>
  );
}

/** Name 190 and casts 163 (Figma at 1602); the three data columns share the rest 547 : 353 : 349. */
const P_FIXED_COLUMNS = 190 + 163;
const P_DATA_COLUMNS = [547, 353, 349] as const;
const P_DATA_TOTAL = P_DATA_COLUMNS[0] + P_DATA_COLUMNS[1] + P_DATA_COLUMNS[2];
/** The value box beside a share track (Figma 60) and the 8 before it. */
const P_SHARE_TEXT = 60 + SPACE['8'];
/** Shortest track: below it the rate text wraps instead. */
const P_TRACK_MIN = SPACE['40'];

/**
 * Room a rate column's text needs beside its track: 8, the widest value (at least the 48 box; a
 * note like "명중 적음(25번)" by its widest word, it wraps at its space), 4 and the widest
 * "중앙값 n%" (estimated, a little over the real width).
 */
function rateTextRoom(
  rows: readonly InlineTableBarRow[],
  read: (row: InlineTableBarRow) => {
    value: number | null;
    note: string | null;
    median: number | null;
  },
): number {
  // A mixed table's every-kind medians carry "*" (MedianText).
  const mixed = medianSources(rows) === 'mixed';
  const widths = rows.map((row) => {
    const { value, note, median } = read(row);
    const valueText = note ?? (value == null ? '–' : `${formatFixed(value, 1)}%`);
    const valueWidth =
      note == null
        ? estimateLabelWidth(valueText, TYPOGRAPHY.body.s.fontSize)
        : Math.max(
            ...note.split(' ').map((word) => estimateLabelWidth(word, TYPOGRAPHY.caption.fontSize)),
          );
    const mark = mixed && row.normalFromAllKinds === true ? ALL_KINDS_MARK : '';
    return {
      value: valueWidth,
      median: estimateLabelWidth(`${medianText(median)}${mark}`, TYPOGRAPHY.caption.fontSize),
    };
  });
  const value = Math.max(SPACE['48'], ...widths.map((w) => w.value));
  const median = Math.max(0, ...widths.map((w) => w.median));
  return SPACE['8'] + value + SPACE['4'] + median;
}

interface PeriodColumns {
  /** Data column widths (shares, hit rate, damage); undefined before the table is measured. */
  columns?: readonly [number, number, number];
  shareTrack: number;
  hitTrack: number;
  damageTrack: number;
}

/**
 * Column widths and track widths for the table's width. At Figma's 1602 the columns are 547 /
 * 353 / rest and every track 170; narrower, the data columns keep their ratio of what the name
 * and casts leave and each track takes what its column leaves beside its text (rateTextRoom;
 * 170 at most; 40 at least: under that the median wraps). One width per column (A and B and
 * every ability), so the bars stay comparable.
 */
export function periodTracks(
  tableWidth: number,
  rows: readonly InlineTableBarRow[] = [],
): PeriodColumns {
  const track = (room: number) => Math.round(Math.min(P_TRACK_WIDTH, Math.max(P_TRACK_MIN, room)));
  if (tableWidth <= 0) {
    return { shareTrack: P_TRACK_WIDTH, hitTrack: P_TRACK_WIDTH, damageTrack: P_TRACK_WIDTH };
  }
  const rest = Math.max(0, tableWidth - P_FIXED_COLUMNS);
  const share = (rest * P_DATA_COLUMNS[0]) / P_DATA_TOTAL;
  const hit = (rest * P_DATA_COLUMNS[1]) / P_DATA_TOTAL;
  const damage = rest - share - hit;
  return {
    columns: [share, hit, damage],
    shareTrack: track(Math.min(share / 2, 260) - P_SHARE_TEXT),
    hitTrack: track(
      hit -
        rateTextRoom(rows, (row) => ({
          value: row.hitRate,
          note: hitRateNote(row),
          median: row.hitRateNormal,
        })),
    ),
    damageTrack: track(
      damage -
        rateTextRoom(rows, (row) => ({
          value: row.damagePerHit,
          note: damageNote(row),
          median: row.damagePerHitNormal,
        })),
    ),
  };
}

const P_LINE = 'border-b-(length:--ak-border-width-thin) border-ak-viz-axis-grid';

/** One period's line of an ability: casts, shares, hit rate, damage per hit. */
function PeriodLine({
  period,
  row,
  damageTop,
  hitTop,
  name,
  last,
  withChip,
  tracks,
  mixed,
  cellMark,
}: {
  period: 'A' | 'B';
  row: InlineTableBarRow;
  /** Hover targets of the three value cells (their tooltips). */
  cellMark: CellMarkProps;
  damageTop: number;
  hitTop: number;
  tracks: PeriodColumns;
  /** The ability name cell (A's line only), spanning both lines. */
  name?: { label: string; rowSpan: number };
  /** The last line of the ability: the row line goes under it. */
  last: boolean;
  withChip: boolean;
  /** The table mixes same-kind and every-kind medians: every-kind cells get "*". */
  mixed: boolean;
}) {
  // A's 20 line box 19 under the row line (bars centered 29 under it), B's 12 under A's, the next
  // row line 20 under the last (Figma 92 between row lines). 19 has no token: Tailwind 4.75.
  const pad = cn(period === 'A' ? 'pt-4.75' : 'pt-ak-12', last ? 'pb-ak-20' : 'pb-ak-0');
  const cell = cn('p-ak-0 align-middle', pad);
  return (
    <tr className={last ? P_LINE : undefined} data-period={period}>
      {name && (
        <th
          scope="row"
          rowSpan={name.rowSpan}
          className={cn('p-ak-0 text-left align-middle font-normal', P_LINE)}
        >
          <span className="text-ak-label-m-strong text-ak-text-primary">{name.label}</span>
        </th>
      )}
      <td className={cell}>
        <span className="flex items-center gap-ak-4">
          {withChip && <PeriodChip period={period} />}
          <span
            className={cn(
              'text-ak-body-s whitespace-nowrap',
              period === 'A' ? 'text-ak-text-primary' : 'text-ak-viz-period-compare-text',
            )}
          >
            시전 {formatCount(row.casts)}회
          </span>
        </span>
      </td>
      <td className={cell} {...cellMark('share')}>
        <div className="flex items-center">
          <PeriodShare
            period={period}
            share={row.useShare}
            color={DATAVIZ.attack.usage}
            trackWidth={tracks.shareTrack}
          />
          <PeriodShare
            period={period}
            share={row.damageShare}
            color={DATAVIZ.attack.damage}
            trackWidth={tracks.shareTrack}
          />
        </div>
      </td>
      <td className={cell} {...cellMark('hit-rate')}>
        <PeriodRate
          period={period}
          column="hit-rate"
          value={row.hitRate}
          note={hitRateNote(row)}
          median={row.hitRateNormal}
          starred={mixed && row.normalFromAllKinds === true}
          max={hitTop}
          trackWidth={tracks.hitTrack}
        />
      </td>
      <td className={cell} {...cellMark('damage-per-hit')}>
        <PeriodRate
          period={period}
          column="damage-per-hit"
          value={row.damagePerHit}
          note={damageNote(row)}
          median={row.damagePerHitNormal}
          starred={mixed && row.normalFromAllKinds === true}
          max={damageTop}
          trackWidth={tracks.damageTrack}
        />
      </td>
    </tr>
  );
}

/**
 * Figma Chart / 기간 비교 / 표 속 미니 막대 (1451:12595): per ability an A line and a B line
 * (Period Chip), each with its casts, the shares of casts and damage on 170 tracks (100%), the
 * hit rate (0–100%) and the damage of one hit (0–the column's top, "막대 끝 = n%") with that
 * period's same-grade median as a tick and written beside. Rows from under 30 casts or hits read
 * the note in place of the value (no bar), as the single-period table.
 */
function PeriodInlineTableBar({
  label,
  rows,
  compareRows,
  hitRateMax,
  damagePerHitMax,
  className,
}: Omit<InlineTableBarProps, 'layout' | 'compareRows'> & {
  compareRows: readonly InlineTableBarRow[];
}) {
  const hitTop = hitRateMax ?? 100;
  const damages = [...rows, ...compareRows].flatMap((row) =>
    [row.damagePerHit, row.damagePerHitNormal].filter((v): v is number => v != null),
  );
  const damageTop =
    damagePerHitMax ?? niceTop(Math.max(DAMAGE_TOP_MIN, ...damages) * DAMAGE_HEADROOM, 2);
  const [figureRef, figureWidth] = useElementWidth<HTMLDivElement>();
  // Widths and the "*" from the lines drawn (an unmatched B row is not).
  const tracks = periodTracks(figureWidth, drawnLines(rows, compareRows));
  const mixed = drawnMedianSources(rows, compareRows) === 'mixed';
  const [shareColumn, hitColumn, damageColumn] = tracks.columns ?? [];
  // Every line drawn (A, then B when matched), each with its ability's A and B rows.
  const lines = rows.flatMap(
    (row, i): { row: InlineTableBarRow; compare?: InlineTableBarRow }[] => {
      const compare = matchedCompare(rows, compareRows, i);
      return compare
        ? [
            { row, compare },
            { row, compare },
          ]
        : [{ row, compare }];
    },
  );
  const tip = useMarkTooltip(lines.length * TOOLTIP_COLUMNS.length, (i) => {
    const line = lines[Math.floor(i / TOOLTIP_COLUMNS.length)];
    return (
      <CellTooltip
        row={line.row}
        compare={line.compare}
        column={TOOLTIP_COLUMNS[i % TOOLTIP_COLUMNS.length]}
      />
    );
  });
  const cellMark =
    (line: number): CellMarkProps =>
    (column) => ({
      ...tip.markProps(line * TOOLTIP_COLUMNS.length + TOOLTIP_COLUMNS.indexOf(column)),
      'data-tooltip-column': column,
    });
  return (
    <div
      ref={figureRef}
      role="figure"
      aria-label={label}
      className={cn('flex flex-col gap-ak-12', FOCUSABLE_ROOT, className)}
      {...tip.rootProps}
    >
      <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
        <LegendItem label="사용 비중" markerClassName="text-ak-viz-attack-usage" />
        <LegendItem label="피해 비중" markerClassName="text-ak-viz-attack-damage" />
        <LegendItem label="동등급 중앙값" shape="tick" />
        <span className="text-ak-body-s whitespace-nowrap text-ak-text-secondary">
          적음 = 시전·명중 30회 미만
        </span>
      </div>
      <Table className="table-fixed">
        {/* Figma at 1602: name 190 (chip at 190), casts 163 (to 353), shares 547 (to 900),
            hit rate 353 (to 1253), damage the rest; the wide columns as exact shares of 1602
            until the table is measured, then as their share of what name and casts leave (a
            measured width: no class for it, so the col's width attribute). */}
        <colgroup>
          <col className="w-47.5" />
          <col className="w-40.75" />
          <col className={shareColumn == null ? 'w-547/1602' : undefined} width={shareColumn} />
          <col className={hitColumn == null ? 'w-353/1602' : undefined} width={hitColumn} />
          <col width={damageColumn} />
        </colgroup>
        <thead className={P_LINE}>
          <tr>
            <HeadCell label="공격 종류" sub="시전 횟수" wide />
            <th aria-hidden className="p-ak-0" />
            <HeadCell label="사용 · 피해 비중" sub="이 몬스터 전체 = 100%" wide />
            <HeadCell label="명중률" sub="맞힌 시전 ÷ 시전" wide />
            <HeadCell
              label="맞은 한 번의 피해"
              sub={`플레이어 최대 HP 중 % · 막대 끝 = ${formatFixed(damageTop, 0)}%`}
              wide
            />
          </tr>
        </thead>
        <TableBody>
          {rows.flatMap((row, i) => {
            // B pairs with A by ability: a B row of another ability is dropped (A line only).
            const compare = matchedCompare(rows, compareRows, i);
            const line = lines.findIndex((item) => item.row === row);
            return [
              <PeriodLine
                key={`${row.key}-A`}
                period="A"
                row={row}
                damageTop={damageTop}
                hitTop={hitTop}
                name={{ label: row.label, rowSpan: compare ? 2 : 1 }}
                last={!compare}
                withChip={compare != null}
                tracks={tracks}
                mixed={mixed}
                cellMark={cellMark(line)}
              />,
              ...(compare
                ? [
                    <PeriodLine
                      key={`${row.key}-B`}
                      period="B"
                      row={compare}
                      damageTop={damageTop}
                      hitTop={hitTop}
                      last
                      withChip
                      tracks={tracks}
                      mixed={mixed}
                      cellMark={cellMark(line + 1)}
                    />,
                  ]
                : []),
            ];
          })}
        </TableBody>
      </Table>
      {tip.tooltip}
    </div>
  );
}

/**
 * Figma Chart / 분포와 비교 / 표 속 미니 막대 (326:1832): per attack type, the share of casts
 * and of damage as a bar pair on a 120 track (100%), then hit rate and damage per hit on an 80
 * track whose end is the column's common scale, each with the comparison median as a tick and
 * written under it. Its own frame in Figma: columns 170 / 230 / 160 / rest without cell padding,
 * heads in two lines, viz/axis/grid lines under the head and every row. Rates from under 30
 * casts or hits read "시전 적음(n번)" / "명중 적음(n번)" with no bar, no hits "맞힌 기록 없음" and "–"
 * (monster.js m6; Figma draws the short "적음").
 */
export function InlineTableBar({
  label,
  rows,
  compareRows,
  hitRateMax,
  damagePerHitMax,
  layout = 'compact',
  className,
}: InlineTableBarProps) {
  const [figureRef, figureWidth] = useElementWidth<HTMLDivElement>();
  const tip = useMarkTooltip(rows.length * TOOLTIP_COLUMNS.length, (i) => (
    <CellTooltip
      row={rows[Math.floor(i / TOOLTIP_COLUMNS.length)]}
      column={TOOLTIP_COLUMNS[i % TOOLTIP_COLUMNS.length]}
    />
  ));
  const cellMark =
    (rowIndex: number): CellMarkProps =>
    (column) => ({
      ...tip.markProps(rowIndex * TOOLTIP_COLUMNS.length + TOOLTIP_COLUMNS.indexOf(column)),
      'data-tooltip-column': column,
    });
  if (compareRows && rows.length > 0) {
    return (
      <PeriodInlineTableBar
        label={label}
        rows={rows}
        compareRows={compareRows}
        hitRateMax={hitRateMax}
        damagePerHitMax={damagePerHitMax}
        className={className}
      />
    );
  }
  const wide = layout === 'wide';
  const mixed = drawnMedianSources(rows) === 'mixed';
  const geometry = GEOMETRY[layout];
  const cell = wide ? WIDE_CELL : CELL;
  const tracks = wide ? wideTracks(figureWidth, rows) : undefined;
  if (rows.length === 0) {
    return (
      <div role="figure" aria-label={label} className={cn('w-full', className)}>
        <EmptyState height={PLOT_HEIGHT} />
      </div>
    );
  }
  // Column scales: a rate column is fixed 0–100%; the amount column rounds up its largest.
  const hitTop = hitRateMax ?? 100;
  const damages = rows.flatMap((row) =>
    [row.damagePerHit, row.damagePerHitNormal].filter((v): v is number => v != null),
  );
  const damageTop =
    damagePerHitMax ?? niceTop(Math.max(DAMAGE_TOP_MIN, ...damages) * DAMAGE_HEADROOM, 2);
  return (
    <div
      ref={figureRef}
      role="figure"
      aria-label={label}
      className={cn('flex flex-col', wide ? 'gap-ak-12' : 'gap-ak-16', FOCUSABLE_ROOT, className)}
      {...tip.rootProps}
    >
      {/* "동등급 중앙값" is the Tick marker (viz/emphasis/reference); "적음" has no marker. */}
      <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
        <LegendItem label="사용 비중" markerClassName="text-ak-viz-attack-usage" />
        <LegendItem label="피해 비중" markerClassName="text-ak-viz-attack-damage" />
        <LegendItem label="동등급 중앙값" shape="tick" />
        <span className="text-ak-body-s whitespace-nowrap text-ak-text-secondary">
          적음 = 시전·명중 30회 미만
        </span>
      </div>
      <Table className="table-fixed">
        {/* Figma columns 170 / 230 / 160 / 140 at 700: no space token that large. Wide (315:768
            at 1602): 353 / 547 / 353 / rest, as shares so a narrower section keeps the layout. */}
        {wide ? (
          <colgroup>
            <col className="w-2/9" />
            <col className="w-17/50" />
            <col className="w-2/9" />
            <col />
          </colgroup>
        ) : (
          <colgroup>
            <col className="w-42.5" />
            <col className="w-57.5" />
            <col className="w-40" />
            <col />
          </colgroup>
        )}
        <thead className={LINE}>
          <tr>
            <HeadCell label="공격 종류" sub="시전 횟수" wide={wide} />
            <HeadCell label="사용 · 피해 비중" sub="이 몬스터 전체 = 100%" wide={wide} />
            <HeadCell label="명중률" sub="맞힌 시전 ÷ 시전" wide={wide} />
            <HeadCell label="맞은 한 번의 피해" sub="플레이어 최대 HP 중 %" wide={wide} />
          </tr>
        </thead>
        <TableBody>
          {rows.map((row, rowIndex) => (
            <tr key={row.key} className={LINE}>
              {/* Figma 오타 판단: the caption sits 11 under the name; 12. */}
              <th
                scope="row"
                className={cn(wide ? WIDE_NAME_CELL : NAME_CELL, 'text-left font-normal')}
              >
                {/* Wide (315:778–779): the caption 4 under the name. */}
                <span className={cn('flex flex-col', wide ? 'gap-ak-4' : 'gap-ak-12')}>
                  <span className="text-ak-label-l-strong text-ak-text-primary">{row.label}</span>
                  <span className="text-ak-caption text-ak-text-secondary">
                    시전 {formatCount(row.casts)}회
                  </span>
                </span>
              </th>
              <td className={cell} {...cellMark(rowIndex)('share')}>
                {/* Figma 오타 판단: the two bars are 10 apart; 8. Wide: 8, text 12 right. */}
                <div className="flex flex-col gap-ak-8">
                  <div className={cn('flex items-center', wide ? 'gap-ak-12' : 'gap-ak-8')}>
                    <PairBar
                      share={row.useShare}
                      fill={DATAVIZ.attack.usage}
                      geometry={geometry}
                      width={tracks?.pair}
                    />
                    <span className="text-ak-caption text-ak-text-primary">
                      사용 {row.useShare == null ? '–' : `${formatFixed(row.useShare, 1)}%`}
                    </span>
                  </div>
                  <div className={cn('flex items-center', wide ? 'gap-ak-12' : 'gap-ak-8')}>
                    <PairBar
                      share={row.damageShare}
                      fill={DATAVIZ.attack.damage}
                      geometry={geometry}
                      width={tracks?.pair}
                    />
                    <span className="text-ak-label-s-strong text-ak-text-primary">
                      피해 {row.damageShare == null ? '–' : `${formatFixed(row.damageShare, 1)}%`}
                    </span>
                  </div>
                </div>
              </td>
              <td className={cell} {...cellMark(rowIndex)('hit-rate')}>
                <TrackValue
                  column="hit-rate"
                  value={row.hitRate}
                  normal={row.hitRateNormal}
                  starred={mixed && row.normalFromAllKinds === true}
                  max={hitTop}
                  note={hitRateNote(row)}
                  layout={layout}
                  trackWidth={tracks?.rate}
                />
              </td>
              <td className={cell} {...cellMark(rowIndex)('damage-per-hit')}>
                <TrackValue
                  column="damage-per-hit"
                  value={row.damagePerHit}
                  normal={row.damagePerHitNormal}
                  starred={mixed && row.normalFromAllKinds === true}
                  max={damageTop}
                  note={damageNote(row)}
                  layout={layout}
                  trackWidth={tracks?.rate}
                />
              </td>
            </tr>
          ))}
        </TableBody>
      </Table>
      {tip.tooltip}
    </div>
  );
}

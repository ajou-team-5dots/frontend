import { CHART_GEOMETRY, formatCount, isLowSample } from '@/components/charts/parts/chart-config';
import { PeriodBarRect } from '@/components/charts/parts/period-bar';
import { PeriodChip } from '@/components/charts/parts/period-chip';
import { LegendItem } from '@/components/display/legend-item';
import { Table, TableBody } from '@/components/display/table';
import { cn } from '@/lib/utils';
import { COLOR, DATAVIZ } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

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
   * compare: the median line adds "· 모든 기술" (Figma 326:1832; monster.js m6 writes "(전체)").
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
}: {
  share: number | null;
  fill: string;
  geometry: LayoutGeometry;
}) {
  const { pairWidth, barHeight } = geometry;
  const width = share == null ? 0 : (Math.min(Math.max(share, 0), 100) / 100) * pairWidth;
  return (
    <svg width={pairWidth} height={barHeight} aria-hidden className="shrink-0">
      <Track width={pairWidth} height={barHeight} />
      <EndRoundedBar width={width} fill={fill} height={barHeight} />
    </svg>
  );
}

interface TrackValueProps {
  /** Which column, for tests and Design Mode. */
  column: 'hit-rate' | 'damage-per-hit';
  /** null: no value ("–", no bar). */
  value: number | null;
  normal: number | null;
  allKinds: boolean;
  max: number;
  /** Text read instead of the value (no bar), e.g. "명중 적음(12번)"; null shows the value. */
  note: string | null;
  layout: InlineTableBarLayout;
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

/** Track + value bar + median tick, the value 8 right, "비교 중앙값 n%" 8 under it. */
function TrackValue({ column, value, normal, allKinds, max, note, layout }: TrackValueProps) {
  const { trackWidth, tickHeight, barHeight } = GEOMETRY[layout];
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
      {/* Figma node: "비교 중앙값 n% ·" / "모든 기술" in two lines when the median comes from
          every kind (the description's "(전체)" differs; the node wins). */}
      <span
        className={cn(
          'flex text-ak-caption text-ak-text-secondary',
          wide ? 'flex-row gap-ak-4 whitespace-nowrap' : 'flex-col',
        )}
      >
        {normal == null ? (
          '비교 대상 없음'
        ) : (
          <>
            <span>{`비교 중앙값 ${formatFixed(normal, 1)}%${allKinds ? ' ·' : ''}`}</span>
            {allKinds && <span>모든 기술</span>}
          </>
        )}
      </span>
    </div>
  );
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
// Figma (no token).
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
}: {
  period: 'A' | 'B';
  value: number | null;
  max: number;
  color?: string;
  median?: number | null;
  column: string;
}) {
  const scale = (v: number) =>
    max > 0 ? (Math.min(Math.max(v, 0), max) / max) * P_TRACK_WIDTH : 0;
  // The svg is the bar's box; the tick runs 4 past it above and below (overflow visible), so the
  // line's 20 text box sets the row height as in Figma.
  const barTop = 0;
  const tickTop = (P_BAR_HEIGHT - P_TICK_HEIGHT) / 2;
  return (
    <svg
      width={P_TRACK_WIDTH}
      height={P_BAR_HEIGHT}
      data-column={column}
      data-period={period}
      aria-hidden
      className="shrink-0 overflow-visible"
    >
      <rect
        y={barTop}
        width={P_TRACK_WIDTH}
        height={P_BAR_HEIGHT}
        fill={DATAVIZ.track}
        data-part="track"
      />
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
  return <span className={cn('shrink-0 whitespace-nowrap', tone, className)}>{text}</span>;
}

function PeriodShare({
  period,
  share,
  color,
}: {
  period: 'A' | 'B';
  /** null: no share (no bar, "–"). */
  share: number | null;
  color: string;
}) {
  return (
    // Figma: track, 8, the value in a 60 box; the damage track starts 260 after the use track.
    <div className="flex w-65 items-center gap-ak-8">
      <PeriodTrack
        period={period}
        value={share}
        max={100}
        color={period === 'A' ? color : undefined}
        column="share"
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
  allKinds,
  max,
}: {
  period: 'A' | 'B';
  column: 'hit-rate' | 'damage-per-hit';
  value: number | null;
  note: string | null;
  median: number | null;
  allKinds: boolean;
  max: number;
}) {
  const shown = note == null ? value : null;
  let medianText = '비교 대상 없음';
  if (median != null)
    medianText = `중앙값 ${formatFixed(median, 1)}%${allKinds ? ' · 모든 기술' : ''}`;
  return (
    // Figma: track, 8, the value in a 48 box, 4, "중앙값 n%".
    <div className="flex items-center gap-ak-8">
      <PeriodTrack
        period={period}
        value={shown}
        max={max}
        median={median}
        color={DATAVIZ.period.current}
        column={column}
      />
      <span className="flex items-center gap-ak-4">
        <PeriodValue
          period={period}
          note={note != null}
          text={note ?? (shown == null ? '–' : `${formatFixed(shown, 1)}%`)}
          className="min-w-12"
        />
        <span className="text-ak-caption whitespace-nowrap text-ak-text-secondary">
          {medianText}
        </span>
      </span>
    </div>
  );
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
}: {
  period: 'A' | 'B';
  row: InlineTableBarRow;
  damageTop: number;
  hitTop: number;
  /** The ability name cell (A's line only), spanning both lines. */
  name?: { label: string; rowSpan: number };
  /** The last line of the ability: the row line goes under it. */
  last: boolean;
  withChip: boolean;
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
      <td className={cell}>
        <div className="flex items-center">
          <PeriodShare period={period} share={row.useShare} color={DATAVIZ.attack.usage} />
          <PeriodShare period={period} share={row.damageShare} color={DATAVIZ.attack.damage} />
        </div>
      </td>
      <td className={cell}>
        <PeriodRate
          period={period}
          column="hit-rate"
          value={row.hitRate}
          note={hitRateNote(row)}
          median={row.hitRateNormal}
          allKinds={row.normalFromAllKinds ?? false}
          max={hitTop}
        />
      </td>
      <td className={cell}>
        <PeriodRate
          period={period}
          column="damage-per-hit"
          value={row.damagePerHit}
          note={damageNote(row)}
          median={row.damagePerHitNormal}
          allKinds={row.normalFromAllKinds ?? false}
          max={damageTop}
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
  return (
    <div role="figure" aria-label={label} className={cn('flex flex-col gap-ak-12', className)}>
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
            hit rate 353 (to 1253), damage the rest; the wide columns as exact shares of 1602. */}
        <colgroup>
          <col className="w-47.5" />
          <col className="w-40.75" />
          <col className="w-547/1602" />
          <col className="w-353/1602" />
          <col />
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
            const compare = compareRows[i]?.key === row.key ? compareRows[i] : undefined;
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
                    />,
                  ]
                : []),
            ];
          })}
        </TableBody>
      </Table>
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
  const geometry = GEOMETRY[layout];
  const cell = wide ? WIDE_CELL : CELL;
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
      role="figure"
      aria-label={label}
      className={cn('flex flex-col', wide ? 'gap-ak-12' : 'gap-ak-16', className)}
    >
      {/* "비교 중앙값" is the Tick marker (viz/emphasis/reference); "적음" has no marker. */}
      <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
        <LegendItem label="사용 비중" markerClassName="text-ak-viz-attack-usage" />
        <LegendItem label="피해 비중" markerClassName="text-ak-viz-attack-damage" />
        <LegendItem label="비교 중앙값" shape="tick" />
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
          {rows.map((row) => (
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
              <td className={cell}>
                {/* Figma 오타 판단: the two bars are 10 apart; 8. Wide: 8, text 12 right. */}
                <div className="flex flex-col gap-ak-8">
                  <div className={cn('flex items-center', wide ? 'gap-ak-12' : 'gap-ak-8')}>
                    <PairBar share={row.useShare} fill={DATAVIZ.attack.usage} geometry={geometry} />
                    <span className="text-ak-caption text-ak-text-primary">
                      사용 {row.useShare == null ? '–' : `${formatFixed(row.useShare, 1)}%`}
                    </span>
                  </div>
                  <div className={cn('flex items-center', wide ? 'gap-ak-12' : 'gap-ak-8')}>
                    <PairBar
                      share={row.damageShare}
                      fill={DATAVIZ.attack.damage}
                      geometry={geometry}
                    />
                    <span className="text-ak-label-s-strong text-ak-text-primary">
                      피해 {row.damageShare == null ? '–' : `${formatFixed(row.damageShare, 1)}%`}
                    </span>
                  </div>
                </div>
              </td>
              <td className={cell}>
                <TrackValue
                  column="hit-rate"
                  value={row.hitRate}
                  normal={row.hitRateNormal}
                  allKinds={row.normalFromAllKinds ?? false}
                  max={hitTop}
                  note={hitRateNote(row)}
                  layout={layout}
                />
              </td>
              <td className={cell}>
                <TrackValue
                  column="damage-per-hit"
                  value={row.damagePerHit}
                  normal={row.damagePerHitNormal}
                  allKinds={row.normalFromAllKinds ?? false}
                  max={damageTop}
                  note={damageNote(row)}
                  layout={layout}
                />
              </td>
            </tr>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

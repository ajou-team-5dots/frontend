import { CHART_GEOMETRY, formatCount, isLowSample } from '@/components/charts/parts/chart-config';
import { LegendItem } from '@/components/display/legend-item';
import { Table, TableBody } from '@/components/display/table';
import { cn } from '@/lib/utils';
import { DATAVIZ } from '@/styles/tokens';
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
  useShare: number;
  /** Share of all damage this monster dealt. */
  damageShare: number;
  hitRate: number;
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
  share: number;
  fill: string;
  geometry: LayoutGeometry;
}) {
  const { pairWidth, barHeight } = geometry;
  const width = (Math.min(Math.max(share, 0), 100) / 100) * pairWidth;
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

/** Hit-rate note as monster.js m6: no hits first, then under 30 casts. */
function hitRateNote(row: InlineTableBarRow): string | null {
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
  hitRateMax,
  damagePerHitMax,
  layout = 'compact',
  className,
}: InlineTableBarProps) {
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
                      사용 {formatFixed(row.useShare, 1)}%
                    </span>
                  </div>
                  <div className={cn('flex items-center', wide ? 'gap-ak-12' : 'gap-ak-8')}>
                    <PairBar
                      share={row.damageShare}
                      fill={DATAVIZ.attack.damage}
                      geometry={geometry}
                    />
                    <span className="text-ak-label-s-strong text-ak-text-primary">
                      피해 {formatFixed(row.damageShare, 1)}%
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

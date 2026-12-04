import { CHART_GEOMETRY, formatCount, isLowSample } from '@/components/charts/parts/chart-config';
import { LegendItem } from '@/components/display/legend-item';
import { Table, TableBody, TableHeader } from '@/components/display/table';
import { TableCell } from '@/components/display/table-cell';
import { TableHeaderCell } from '@/components/display/table-header-cell';
import { TableRow } from '@/components/display/table-row';
import { cn } from '@/lib/utils';
import { DATAVIZ } from '@/styles/tokens';

import { ChartEmpty } from './chart-empty';
import { formatPercent } from './scale';

/** One attack type of the monster. Shares and rates are %. */
export interface InlineTableBarRow {
  key: string;
  /** AK/Label/L-Strong, e.g. "근접 공격". */
  label: string;
  /** Casts ("시전 n번"). Under 30 marks the hit rate as low-sample ("적음"). */
  casts: number;
  /** Hits. Under 30 marks the damage per hit as low-sample ("적음"). */
  hits: number;
  /** Share of all casts of this monster. */
  useShare: number;
  /** Share of all damage this monster dealt. */
  damageShare: number;
  hitRate: number;
  /** Median hit rate of the comparison group ("보통"). */
  hitRateNormal: number;
  /** Damage per hit, % of the player's max HP. */
  damagePerHit: number;
  /** Median damage per hit of the comparison group ("보통"). */
  damagePerHitNormal: number;
}

interface InlineTableBarProps {
  /** Accessible name of the chart (role="figure"), e.g. "공격 종류별 사용 · 피해 · 명중". */
  label: string;
  rows: readonly InlineTableBarRow[];
  /** Right end of the hit-rate track. Default 100: a rate column runs 0–100%. */
  hitRateMax?: number;
  /**
   * Right end of the damage-per-hit track. Default: the column's largest value (rows and their
   * comparison medians), since damage is an amount with no fixed top.
   */
  damagePerHitMax?: number;
  className?: string;
}

// Figma 326:1832: bars 14 high with a radius/xs right end; use/damage pair at 100% = 120 wide,
// tracks 80 wide with the comparison median as a 2×22 tick (4 above and below the track).
const BAR_HEIGHT = 14;
const PAIR_WIDTH = 120;
const TRACK_WIDTH = 80;
const TICK_WIDTH = 2;
const TICK_HEIGHT = 22;
const TRACK_TOP = (TICK_HEIGHT - BAR_HEIGHT) / 2;
/** Empty state keeps the Figma Plot height. */
const PLOT_HEIGHT = 190;

/** Bar from x 0, only the right end rounded (radius/xs); the square cap covers the left corners. */
function EndRoundedBar({ width, y = 0, fill }: { width: number; y?: number; fill: string }) {
  if (width <= 0) return null;
  const r = CHART_GEOMETRY.barRadius;
  return (
    <>
      <rect y={y} width={width} height={BAR_HEIGHT} rx={r} fill={fill} />
      <rect y={y} width={Math.min(r, width)} height={BAR_HEIGHT} fill={fill} />
    </>
  );
}

function PairBar({ share, fill }: { share: number; fill: string }) {
  const width = (Math.min(Math.max(share, 0), 100) / 100) * PAIR_WIDTH;
  return (
    <svg width={PAIR_WIDTH} height={BAR_HEIGHT} aria-hidden className="shrink-0">
      <EndRoundedBar width={width} fill={fill} />
    </svg>
  );
}

interface TrackValueProps {
  /** Which column, for tests and Design Mode. */
  column: 'hit-rate' | 'damage-per-hit';
  value: number;
  normal: number;
  max: number;
  lowSample: boolean;
}

/** Track (column scale) + value bar + median tick, value 8 right, "보통 n%" under it. */
function TrackValue({ column, value, normal, max, lowSample }: TrackValueProps) {
  const scale = (v: number) => (max > 0 ? (Math.min(Math.max(v, 0), max) / max) * TRACK_WIDTH : 0);
  return (
    <div className="flex flex-col gap-ak-6">
      <div className="flex items-center gap-ak-8">
        <svg
          width={TRACK_WIDTH}
          height={TICK_HEIGHT}
          data-column={column}
          aria-hidden
          className="shrink-0"
        >
          <rect
            y={TRACK_TOP}
            width={TRACK_WIDTH}
            height={BAR_HEIGHT}
            rx={CHART_GEOMETRY.barRadius}
            fill={DATAVIZ.track}
          />
          <EndRoundedBar
            y={TRACK_TOP}
            width={scale(value)}
            fill={lowSample ? DATAVIZ.lowSample : DATAVIZ.emphasis.value}
          />
          <rect
            x={scale(normal) - TICK_WIDTH / 2}
            width={TICK_WIDTH}
            height={TICK_HEIGHT}
            fill={DATAVIZ.emphasis.reference}
          />
        </svg>
        <span
          className={cn(
            'text-ak-label-s-strong',
            lowSample ? 'text-ak-text-secondary' : 'text-ak-text-primary',
          )}
        >
          {formatPercent(value)}
        </span>
        {lowSample && <span className="text-ak-caption text-ak-text-secondary">적음</span>}
      </div>
      <span className="text-ak-caption text-ak-text-secondary">보통 {formatPercent(normal)}</span>
    </div>
  );
}

/**
 * Figma Chart / 분포와 비교 / 표 속 미니 막대 (326:1832): per attack type, the share of casts
 * and of damage as a bar pair (100% = 120), then hit rate and damage per hit on a track whose
 * end is the column's common scale, each with the comparison median as a tick ("보통 n%").
 * Built from the #9 Table parts. Rates from under 30 casts or hits read "적음".
 */
export function InlineTableBar({
  label,
  rows,
  hitRateMax,
  damagePerHitMax,
  className,
}: InlineTableBarProps) {
  if (rows.length === 0) {
    return <ChartEmpty label={label} height={PLOT_HEIGHT} className={className} />;
  }
  // Column scales: a rate column is fixed 0–100%; an amount column ends at its largest value.
  const hitTop = hitRateMax ?? 100;
  const damageTop =
    damagePerHitMax ??
    Math.max(...rows.flatMap((row) => [row.damagePerHit, row.damagePerHitNormal]));
  return (
    <div role="figure" aria-label={label} className={cn('flex flex-col gap-ak-16', className)}>
      {/* Figma 오타 판단: the legend shows "보통" as a dashed Dash but the mark is a solid tick,
          so the legend uses the solid Line marker. */}
      <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
        <LegendItem label="사용 비중" markerClassName="text-ak-viz-seq-blue-3" />
        <LegendItem label="피해 비중" markerClassName="text-ak-viz-outcome-death" />
        <LegendItem
          label="보통 = 비교 집단 중앙값"
          shape="line"
          markerClassName="text-ak-viz-emphasis-reference"
        />
      </div>
      <Table>
        <TableHeader>
          <tr>
            <TableHeaderCell label="공격 종류" />
            <TableHeaderCell label="사용·피해 비중" />
            <TableHeaderCell label="명중률" />
            <TableHeaderCell label="맞은 한 번의 피해" />
          </tr>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            // Figma row 64 (Table Cell padding 8 + 48 content): set it so the row does not
            // shrink to the content box (63).
            <TableRow key={row.key} className="h-ak-64">
              {/* Row head: a th (the attack names the row) with the Table Cell box (#9 292:370:
                  height 48, 8 top/bottom, 12 sides), since TableCell only renders td. */}
              <th scope="row" className="h-ak-48 px-ak-12 py-ak-8 text-left font-normal">
                <div className="flex flex-col gap-ak-4">
                  <span className="text-ak-label-l-strong text-ak-text-primary">{row.label}</span>
                  <span className="text-ak-caption text-ak-text-secondary">
                    시전 {formatCount(row.casts)}번
                  </span>
                </div>
              </th>
              <TableCell>
                <div className="flex flex-col gap-ak-4">
                  <div className="flex items-center gap-ak-8">
                    <PairBar share={row.useShare} fill={DATAVIZ.seqBlue[2]} />
                    <span className="text-ak-caption text-ak-text-primary">
                      사용 {formatPercent(row.useShare)}
                    </span>
                  </div>
                  <div className="flex items-center gap-ak-8">
                    <PairBar share={row.damageShare} fill={DATAVIZ.outcome.death} />
                    <span className="text-ak-label-s-strong text-ak-text-primary">
                      피해 {formatPercent(row.damageShare)}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <TrackValue
                  column="hit-rate"
                  value={row.hitRate}
                  normal={row.hitRateNormal}
                  max={hitTop}
                  lowSample={isLowSample(row.casts)}
                />
              </TableCell>
              <TableCell>
                <TrackValue
                  column="damage-per-hit"
                  value={row.damagePerHit}
                  normal={row.damagePerHitNormal}
                  max={damageTop}
                  lowSample={isLowSample(row.hits)}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

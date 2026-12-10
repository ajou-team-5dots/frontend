'use client';

import { BarChart, XAxis, YAxis } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { Icon } from '@/components/foundation/icon';
import { Marker, type MarkerShape } from '@/components/foundation/marker';
import { cn } from '@/lib/utils';
import { SIZE } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import { ACTIVITY_SERIES, vizTextClass, type ChartConfig } from '../parts/chart-config';
import { ChartContainer } from '../parts/chart-container';
import { ChartStackSegment } from '../parts/stack-segment';
import { MISSING } from '../parts/tooltip';

/** One group (row): shares per category in percent, plus the runs behind them. */
export interface CategoricalShareRow {
  key: string;
  label: string;
  /** Row-head marker (dungeon shape), drawn in `color`. */
  marker?: MarkerShape;
  color?: string;
  /** Percent per series key over the query period (sums to 100). 0 draws no segment. */
  values: Readonly<Record<string, number>>;
  /**
   * Low-sample row, decided by the data layer (analysis home.js: classified runs in the
   * period under 30): every segment gets the hatch with its value in a chip, and the row name
   * turns text/tertiary.
   */
  lowSample: boolean;
  /** Classified runs per day (right column, "런/일"); null reads "–". */
  classifiedPerDay: number | null;
  /** Excluded (short, under 1 minute) runs per day; null reads "–". */
  excludedPerDay: number | null;
}

/** Bar height 40 (Figma 326:1330 rows) = size/control/lg. */
const BAR_HEIGHT = SIZE.control.lg;

/**
 * Row size. default: Figma's 40 bars 20 apart. compact: 32 bars 8 apart, for a card that has
 * less height than Figma's (the overview on a screen shorter than 1227; Figma has no such
 * variant). fit: the overview's rows, which follow the card row (--overview-share-* in
 * globals.css): compact at the row's minimum, the bars then the gaps growing back to Figma's by
 * Figma's height, and above it the gaps taking the growth (bars 40), so the table fills the
 * card. From CSS, so the server render already has them.
 */
export type CategoricalShareDensity = 'default' | 'compact' | 'fit';

/** The bar's box; the chart fills it (recharts measures it). */
const BAR_BOX: Record<CategoricalShareDensity, string> = {
  default: 'h-(--ak-size-control-lg)',
  compact: 'h-ak-32',
  fit: 'h-(--overview-share-bar)',
};

/**
 * Row Link height: Figma's 36 (size/control/md); compact 32, the bar's height, so the row is
 * the bar and nothing more (a 36 link would make every compact row 4 taller).
 */
const NAME_BOX: Record<CategoricalShareDensity, string> = {
  default: 'h-(--ak-size-control-md)',
  compact: 'h-ak-32',
  fit: 'h-(--overview-share-name)',
};

/** Space between the header and the first row: 8 (Figma Plot gap), plus growth in fit. */
const FIRST_GAP: Record<CategoricalShareDensity, string> = {
  default: 'pt-ak-8',
  compact: 'pt-ak-8',
  fit: 'pt-(--overview-share-gap-first)',
};

/** Space above rows after the first: 20 (Figma), 8 compact, plus growth in fit. */
const ROW_GAP: Record<CategoricalShareDensity, string> = {
  default: 'pt-ak-20',
  compact: 'pt-ak-8',
  fit: 'pt-(--overview-share-gap)',
};

/** A row with no share drawn (every category 0 or missing): "기록 없음" on screen and aloud. */
const NO_RECORD = '기록 없음';

const hasRecord = (row: CategoricalShareRow, series: ChartConfig) =>
  Object.keys(series).some((key) => (row.values[key] ?? 0) > 0);

/** Runs per day with one decimal, as the hub writes it (fmt(v, 1): 32 → "32.0"). */
const formatPerDay = (value: number | null) =>
  value == null
    ? MISSING
    : value.toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

interface ShareBarProps {
  row: CategoricalShareRow;
  lowSample: boolean;
  series: ChartConfig;
  formatShare: (value: number) => string;
  density: CategoricalShareDensity;
}

/**
 * One 100% bar: segments in series order, value inside when it fits (32, or 40 with a chip);
 * narrower segments show their value on hover (Figma 326:1330 draws no outside label there).
 */
function ShareBar({ row, lowSample, series, formatShare, density }: ShareBarProps) {
  const keys = Object.keys(series).filter((key) => (row.values[key] ?? 0) > 0);
  if (keys.length === 0) {
    return <p className="text-ak-caption text-ak-text-secondary">{NO_RECORD}</p>;
  }
  return (
    <div className={BAR_BOX[density]}>
      <BarChart
        responsive
        width="100%"
        height="100%"
        data={[{ label: row.label, ...row.values }]}
        layout="vertical"
        stackOffset="expand"
        barCategoryGap={0}
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        accessibilityLayer={false}
      >
        <XAxis type="number" hide domain={[0, 1]} />
        <YAxis type="category" dataKey="label" hide />
        {keys.map((key) => (
          <ChartStackSegment
            key={key}
            dataKey={key}
            fill={series[key].color}
            narrowLabel="none"
            lowSample={lowSample}
            formatValue={formatShare}
            formatTooltip={(value) => `${series[key].label} ${formatShare(value)}`}
          />
        ))}
      </BarChart>
    </div>
  );
}

interface RowNameProps {
  row: CategoricalShareRow;
  lowSample: boolean;
  onSelect?: (key: string) => void;
  density: CategoricalShareDensity;
}

/**
 * Figma Row Link (1043:13922): marker + name (AK/Label/L-Strong) + chevron 16, 36 tall, 6
 * padding and gaps, radius/sm. Hover: bg/surface-subtle and an underlined name. Low-sample rows
 * have the name in text/tertiary. Without onSelect, marker and name only (no link). Compact: 32
 * tall.
 */
function RowName({ row, lowSample, onSelect, density }: RowNameProps) {
  const content = (
    <>
      {row.marker && (
        <Marker shape={row.marker} className={row.color ? vizTextClass(row.color) : undefined} />
      )}
      <span
        className={cn(
          'text-ak-label-l-strong whitespace-nowrap',
          lowSample ? 'text-ak-text-tertiary' : 'text-ak-text-primary',
          onSelect && 'group-hover/row-link:underline',
        )}
      >
        {row.label}
      </span>
    </>
  );
  // Figma Row Link is 100 wide (no token: min-w-25 = 100), longer names grow it.
  const box = cn('flex min-w-25 items-center gap-ak-6 rounded-sm px-ak-6', NAME_BOX[density]);
  if (!onSelect) return <span className={box}>{content}</span>;
  return (
    <button
      type="button"
      aria-label={`${row.label} 상세`}
      onClick={() => onSelect(row.key)}
      className={cn(
        box,
        'group/row-link outline-hidden hover:bg-ak-bg-surface-subtle focus-visible:shadow-ak-focus-ring',
      )}
    >
      {content}
      <span className="text-ak-text-secondary">
        <Icon name="chevron-right" size={16} />
      </span>
    </button>
  );
}

interface CategoricalShareBarChartProps {
  /** Accessible name of the chart (also the table caption), e.g. "던전별 플레이 양상". */
  label: string;
  rows: readonly CategoricalShareRow[];
  /** Categories left to right. Default the run play styles (activity/gather·mixed·combat). */
  series?: ChartConfig;
  /** Header over the row names. */
  rowHeader?: string;
  /** Headers of the two value columns (each with the unit line under it). */
  classifiedHeader?: string;
  excludedHeader?: string;
  /** Unit line under each value header. */
  unit?: string;
  /** Legend item for hatched rows, last in the legend (Figma 1073:16918). Empty string: none. */
  lowSampleLabel?: string;
  /** Opens the row's detail: the row name becomes a Row Link (name + ›). */
  onSelectRow?: (key: string) => void;
  formatShare?: (value: number) => string;
  density?: CategoricalShareDensity;
}

/**
 * Figma Chart / 구성 / 100% 누적 가로 막대 · 범주형 (326:1330): per group (dungeon) the share of
 * each category over the query period in one 100% bar (40 tall, no radius, no gaps), rows 20
 * apart. Percent inside each segment (AK/Label/M-Strong); narrower segments show it on hover
 * (Hover Target Segment). Row head = Row Link (marker + name + ›). Right: classified and
 * excluded runs per day (AK/Body/M, 48 columns 16 apart, under "분류 런 · 런/일" headers). Rows
 * under 30 classified runs get the hatch with value chips and a text/tertiary name; the legend
 * ends with "표본 부족(분류한 런 30 미만)".
 */
export function CategoricalShareBarChart({
  label,
  rows,
  series = ACTIVITY_SERIES,
  rowHeader = '던전',
  classifiedHeader = '분류 런',
  excludedHeader = '제외 런',
  unit = '런/일',
  lowSampleLabel = '표본 부족(분류한 런 30 미만)',
  onSelectRow,
  formatShare = (value) => `${value}%`,
  density = 'default',
}: CategoricalShareBarChartProps) {
  const describe = (row: CategoricalShareRow) =>
    hasRecord(row, series)
      ? Object.entries(series)
          .map(([key, item]) => `${item.label} ${formatShare(row.values[key] ?? 0)}`)
          .join(', ')
      : NO_RECORD;
  const valueHead = (title: string) => (
    <th scope="col" className="w-ak-48 min-w-ak-48 p-ak-0 align-bottom">
      <span className="flex flex-col items-end gap-ak-2 text-right whitespace-nowrap text-ak-text-secondary">
        <span className="text-ak-label-s-strong">{title}</span>
        <span className="text-ak-caption">{unit}</span>
      </span>
    </th>
  );
  return (
    <ChartContainer config={series} label={label} className="flex flex-col gap-ak-16">
      <div className="flex flex-wrap gap-x-ak-16 gap-y-ak-8">
        {Object.entries(series).map(([key, item]) => (
          <LegendItem
            key={key}
            label={item.label}
            shape={item.marker ?? 'bar'}
            markerClassName={vizTextClass(item.color)}
          />
        ))}
        {lowSampleLabel && (
          <LegendItem
            label={lowSampleLabel}
            shape="bar"
            fill="hatch"
            markerClassName="text-ak-viz-axis-label"
          />
        )}
      </div>
      {rows.length === 0 ? (
        <EmptyState height={BAR_HEIGHT * 4} />
      ) : (
        <table className="w-full border-collapse">
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr>
              <th
                scope="col"
                colSpan={2}
                className="p-ak-0 text-left align-bottom text-ak-label-s-strong text-ak-text-secondary"
              >
                {rowHeader}
                <span className="sr-only"> · 구성 비율</span>
              </th>
              <td aria-hidden className="w-ak-24 min-w-ak-24 p-ak-0" />
              {valueHead(classifiedHeader)}
              <td aria-hidden className="w-ak-16 min-w-ak-16 p-ak-0" />
              {valueHead(excludedHeader)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const low = row.lowSample;
              // Header to rows 8 (Figma Plot gap), rows 20 apart (8 compact).
              const cell = cn('p-ak-0', i === 0 ? FIRST_GAP[density] : ROW_GAP[density]);
              return (
                <tr key={row.key} data-low-sample={low || undefined}>
                  <th scope="row" className={cn(cell, 'pr-ak-6 text-left')}>
                    <RowName row={row} lowSample={low} onSelect={onSelectRow} density={density} />
                  </th>
                  <td className={cn(cell, 'w-full')}>
                    <div aria-hidden>
                      <ShareBar
                        row={row}
                        lowSample={low}
                        series={series}
                        formatShare={formatShare}
                        density={density}
                      />
                    </div>
                    <span className="sr-only">
                      {describe(row)}
                      {low ? `, ${lowSampleLabel || '표본 부족'}` : ''}
                    </span>
                  </td>
                  <td aria-hidden className={cell} />
                  <td
                    className={cn(
                      cell,
                      'text-right text-ak-body-m whitespace-nowrap text-ak-text-primary',
                    )}
                  >
                    {formatPerDay(row.classifiedPerDay)}
                  </td>
                  <td aria-hidden className={cell} />
                  <td
                    className={cn(
                      cell,
                      'text-right text-ak-body-m whitespace-nowrap text-ak-text-secondary',
                    )}
                  >
                    {formatPerDay(row.excludedPerDay)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </ChartContainer>
  );
}

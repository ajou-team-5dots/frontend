'use client';

import { BarChart, XAxis, YAxis } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { Icon } from '@/components/foundation/icon';
import { Marker, type MarkerShape } from '@/components/foundation/marker';
import { SIZE, SPACE } from '@/styles/tokens';

import {
  ACTIVITY_SERIES,
  formatCount,
  isLowSample,
  vizTextClass,
  type ChartConfig,
} from '../parts/chart-config';
import { ChartContainer } from '../parts/chart-container';
import { ChartStackSegment } from '../parts/stack-segment';
import { ChartEmpty } from '../trend/chart-empty';

/** One group (row): shares per category in percent, plus the counts behind them. */
export interface CategoricalShareRow {
  key: string;
  label: string;
  /** Row-head marker (dungeon shape), drawn in `color`. */
  marker?: MarkerShape;
  color?: string;
  /** Percent per series key (sums to 100). 0 draws no segment. */
  values: Readonly<Record<string, number>>;
  /**
   * Classified runs (the denominator). Under 30 the bar segments dim to opacity/low-sample and
   * the row reads "표본 부족" (text/secondary); labels stay at full contrast.
   */
  classified: number;
  /** Runs left out of the classification. */
  excluded: number;
}

/** Bar height 36 (Figma 03.5 Spec 299:746) = size/control/md. */
const BAR_HEIGHT = SIZE.control.md;
/**
 * Room right of the bar for an outside label on a segment under 32 (connector 10 + gap 4 +
 * label ≈ 26): Figma's 1% label runs past the bar end (526) into the count column.
 */
const OUTSIDE_LABEL_ROOM = SPACE['48'];

interface ShareBarProps {
  row: CategoricalShareRow;
  /** Under 30 classified runs: segments fade to opacity/low-sample, labels stay opaque. */
  lowSample: boolean;
  series: ChartConfig;
  formatShare: (value: number) => string;
}

/** One 100% bar: segments in series order, label inside (or outside with a connector if narrow). */
function ShareBar({ row, lowSample, series, formatShare }: ShareBarProps) {
  const keys = Object.keys(series).filter((key) => (row.values[key] ?? 0) > 0);
  return (
    <BarChart
      responsive
      width="100%"
      height={BAR_HEIGHT}
      data={[{ label: row.label, ...row.values }]}
      layout="vertical"
      stackOffset="expand"
      barCategoryGap={0}
      margin={{ top: 0, right: OUTSIDE_LABEL_ROOM, bottom: 0, left: 0 }}
      accessibilityLayer={false}
    >
      <XAxis type="number" hide domain={[0, 1]} />
      <YAxis type="category" dataKey="label" hide />
      {keys.map((key) => (
        <ChartStackSegment
          key={key}
          dataKey={key}
          fill={series[key].color}
          narrowLabel="outside"
          lowSample={lowSample}
          formatValue={formatShare}
        />
      ))}
    </BarChart>
  );
}

interface CategoricalShareBarChartProps {
  /** Accessible name of the chart (also the table caption), e.g. "던전별 플레이 양상". */
  label: string;
  rows: readonly CategoricalShareRow[];
  /** Categories left to right. Default the run play styles (activity/gather·mixed·combat). */
  series?: ChartConfig;
  /** Column headers. */
  rowHeader?: string;
  countHeader?: string;
  /** Opens the row's detail; draws a chevron button at the row end (Figma → 상세). */
  onSelectRow?: (key: string) => void;
  formatShare?: (value: number) => string;
}

/**
 * Figma Chart / 구성 / 100% 누적 가로 막대 · 범주형 (326:1330): per group (dungeon) the share of
 * each category in one 100% bar (height 36, rows 12 apart, no radius, no gaps). Percent inside
 * each segment (AK/Label/M-Strong); a segment under 32 wide gets an outside label with a
 * connector. Row head = marker + name (AK/Label/L-Strong), right = "분류 / 제외" counts
 * (AK/Body/M) and a chevron to the detail. Rows under 30 classified runs dim their segments
 * and read "표본 부족".
 */
export function CategoricalShareBarChart({
  label,
  rows,
  series = ACTIVITY_SERIES,
  rowHeader = '던전',
  countHeader = '분류 / 제외',
  onSelectRow,
  formatShare = (value) => `${value}%`,
}: CategoricalShareBarChartProps) {
  const describe = (row: CategoricalShareRow) =>
    Object.entries(series)
      .map(([key, item]) => `${item.label} ${formatShare(row.values[key] ?? 0)}`)
      .join(', ');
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
      </div>
      {rows.length === 0 ? (
        <ChartEmpty height={BAR_HEIGHT * 4} />
      ) : (
        <table className="w-full border-collapse">
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="p-ak-0 text-left text-ak-label-s-strong text-ak-text-secondary"
              >
                {rowHeader}
              </th>
              <th scope="col">
                <span className="sr-only">구성 비율</span>
              </th>
              <th
                scope="col"
                className="text-right text-ak-label-s-strong whitespace-nowrap text-ak-text-secondary"
              >
                {countHeader}
              </th>
              {onSelectRow && (
                <th scope="col">
                  <span className="sr-only">상세</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const low = isLowSample(row.classified);
              return (
                <tr key={row.key}>
                  <th scope="row" className="pt-ak-12 text-left">
                    {/*
                      Figma 326:1330: bars start at 96 = space/48 × 2. The head is 48 wide plus
                      48 after it, so the column is 96 whatever the name; names overflow into
                      the 48 gap.
                    */}
                    <span className="mr-ak-48 flex w-ak-48 items-center gap-ak-6 whitespace-nowrap">
                      {row.marker && (
                        <Marker
                          shape={row.marker}
                          className={row.color ? vizTextClass(row.color) : undefined}
                        />
                      )}
                      <span className="text-ak-label-l-strong whitespace-nowrap text-ak-text-primary">
                        {row.label}
                      </span>
                    </span>
                  </th>
                  <td className="w-full pt-ak-12">
                    <div aria-hidden data-low-sample={low || undefined}>
                      <ShareBar
                        row={row}
                        lowSample={low}
                        series={series}
                        formatShare={formatShare}
                      />
                    </div>
                    <span className="sr-only">{describe(row)}</span>
                  </td>
                  <td className="pt-ak-12 text-right text-ak-body-m whitespace-nowrap text-ak-text-primary">
                    {low && (
                      <span className="mr-ak-8 text-ak-body-s text-ak-text-secondary">
                        표본 부족
                      </span>
                    )}
                    {`${formatCount(row.classified)} / ${formatCount(row.excluded)}`}
                  </td>
                  {onSelectRow && (
                    <td className="pt-ak-12 pr-ak-8 pl-ak-16">
                      <button
                        type="button"
                        aria-label={`${row.label} 상세`}
                        onClick={() => onSelectRow(row.key)}
                        className="flex size-(--ak-size-target-min) items-center justify-center rounded-sm text-ak-icon-secondary outline-hidden focus-visible:shadow-ak-focus-ring"
                      >
                        <Icon name="chevron-right" size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </ChartContainer>
  );
}

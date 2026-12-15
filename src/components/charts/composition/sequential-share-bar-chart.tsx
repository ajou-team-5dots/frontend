'use client';

import { BarChart, XAxis, YAxis } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { cn } from '@/lib/utils';
import { DATAVIZ, SIZE } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import { sequentialSeries, vizTextClass, type ChartConfig } from '../parts/chart-config';
import { ChartContainer } from '../parts/chart-container';
import { ChartStackSegment } from '../parts/stack-segment';
import { MISSING } from '../parts/tooltip';

/** An ordered bin (level range, armor slots, encounter count, time) or a non-ordered extra. */
export interface ShareBin {
  key: string;
  label: string;
  /**
   * A DATAVIZ color instead of the sequential step, for bins that are categories rather than an
   * order (던전 상세 309:101 런 유형: activity/gather · mixed · combat).
   */
  color?: string;
}

/** Head over the runs-per-day column (던전 상세 309:101 Column head "런 수" / "런/일"). */
export interface ShareColumnHead {
  title: string;
  unit: string;
}

/** The same row over the compare period B (Figma 1451:11206: the B bar under the A bar). */
export interface SequentialShareCompare {
  /** Percent per bin key over B (sums to 100). */
  values: Readonly<Record<string, number>>;
  /** Runs per day over B; null reads "–". */
  perDay: number | null;
  /** Under 30 runs over B: hatch + value chips. */
  lowSample: boolean;
}

/** One stage (row): percent per bin key (sums to 100) and the runs behind it. */
export interface SequentialShareRow {
  key: string;
  label: string;
  /** Percent per bin key over the query period (sums to 100). */
  values: Readonly<Record<string, number>>;
  /** Runs per day (right column, "7.1런/일"); null reads "–". */
  perDay: number | null;
  /**
   * Low-sample row, decided by the data layer (analysis dungeon.js: under 30 runs in the
   * period): hatch + value chips, name in text/tertiary.
   */
  lowSample: boolean;
  /**
   * The row over the compare period B. When any row has it the chart draws the two-period layout
   * (Figma 1451:11206); a row without it then shows its A bar only.
   */
  compare?: SequentialShareCompare;
}

const formatPerDay = (value: number | null) =>
  value == null ? MISSING : value.toLocaleString('ko-KR', { maximumFractionDigits: 1 });

/** Bar height 24 (Figma 03.5 Spec 299:844, dense detail bars) = size/target/min. */
const BAR_HEIGHT = SIZE.target.min;

/**
 * layout="detail" (던전 상세 309:101, Chart · 입장 시 레벨 310:421 and its siblings): bars 28 with
 * AK/Label/S-Strong values, 64 for the stage names and 89 for runs per day, the overall row's
 * divider 6 under its bar and 7 over the next, stage bars 10 apart and 10 under the last (Plot
 * 194 for 5 rows), legend row 12 above the plot.
 */
const DETAIL_BAR_HEIGHT = 28;

export type ShareBarLayout = 'compact' | 'detail';

interface ShareBarProps {
  row: SequentialShareRow;
  lowSample: boolean;
  config: ChartConfig;
  formatShare: (value: number) => string;
  detail: boolean;
  labelBins: boolean;
}

function ShareBar({ row, lowSample, config, formatShare, detail, labelBins }: ShareBarProps) {
  const keys = Object.keys(config).filter((key) => (row.values[key] ?? 0) > 0);
  return (
    <BarChart
      responsive
      width="100%"
      height={detail ? DETAIL_BAR_HEIGHT : BAR_HEIGHT}
      data={[{ label: row.label, ...row.values }]}
      layout="vertical"
      stackOffset="expand"
      barCategoryGap={0}
      margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
      accessibilityLayer={false}
    >
      <XAxis type="number" hide domain={[0, 1]} />
      <YAxis type="category" dataKey="label" hide />
      {/*
        AK/Caption inside (light on seq-teal 5–6). Under 32 wide no label at all: the Figma node
        (326:1417, 2단계 80–99 ≈ 27 wide) has none, outside or inside. The value is still read
        out in the row's screen-reader sentence (describe).
      */}
      {keys.map((key) => (
        <ChartStackSegment
          key={key}
          dataKey={key}
          fill={config[key].color}
          labelText={detail ? 'label-s-strong' : 'caption'}
          narrowLabel="none"
          lowSample={lowSample}
          formatValue={formatShare}
          formatWideValue={
            labelBins ? (value) => `${config[key].label} ${formatShare(value)}` : undefined
          }
          formatTooltip={(value) => `${config[key].label} ${formatShare(value)}`}
        />
      ))}
    </BarChart>
  );
}

interface SequentialShareBarChartProps {
  /** Accessible name of the chart (also the table caption), e.g. "입장 시 레벨". */
  label: string;
  /** Ordered bins, low to high: seq-teal 2·4·6 (3), 2·4·5·6 (4), 2–6 (5). */
  bins: readonly ShareBin[];
  /** Non-ordered bins after them (e.g. "다음 없음"), in viz/emphasis/muted. */
  extraBins?: readonly ShareBin[];
  /** Rows top to bottom; the first is the overall row ("전체") with a divider under it. */
  rows: readonly SequentialShareRow[];
  /** Line above the plot, e.g. "입장 시 레벨 · 입장 시점 기준 · 단계별 분포". */
  title?: string;
  /** Unit after the runs per day, "7.1런/일". */
  unit?: string;
  /** The stage picked elsewhere on the page gets a highlight outline (issue #12; 확인 필요). */
  selectedRowKey?: string;
  formatShare?: (value: number) => string;
  /**
   * Legend item for the hatched rows, last in the legend (Legend Item 291:114 rule; 던전 상세
   * 309:101 "표본 부족(30런 미만)"). Omit for none.
   */
  lowSampleLabel?: string;
  /**
   * Head over the right column, right of the legend (던전 상세 309:101): the column then shows the
   * number only ("7.1"), the unit being in the head.
   */
  columnHead?: ShareColumnHead;
  /** 'compact' (default) = the 326:1417 component; 'detail' = the 던전 상세 frame (310:421). */
  layout?: ShareBarLayout;
  /**
   * The bin's name before the share where the segment is wide enough, e.g. "101 이상 96%" (던전 상세
   * 310:421 · 310:493, 입장 시 레벨 · 방어구). Narrower segments show the share only.
   */
  labelBins?: boolean;
}

/**
 * Figma Chart / 구성 / 100% 누적 가로 막대 · 순차형 (326:1417): per stage, the share of each
 * ordered bin over the query period in one 100% bar (height 24, no radius, no gaps), seq-teal
 * light → dark = low → high (5 bins: seq-teal/2–6); non-ordered extras in viz/emphasis/muted.
 * Percent inside (AK/Caption, text/on-action on seq-teal 5–6), none under 32 wide (hover shows
 * it). Overall row first with a divider, runs per day on the right. Rows under 30 runs get the
 * hatch (Style=Subtle) with value chips and a text/tertiary name.
 */
export function SequentialShareBarChart({
  label,
  bins,
  extraBins = [],
  rows,
  title,
  unit = '런/일',
  selectedRowKey,
  formatShare = (value) => `${value}%`,
  lowSampleLabel,
  columnHead,
  layout = 'compact',
  labelBins = false,
}: SequentialShareBarChartProps) {
  const detail = layout === 'detail';
  const sequential = sequentialSeries('teal', bins);
  const config: ChartConfig = {
    ...Object.fromEntries(
      bins.map((bin) => [
        bin.key,
        bin.color ? { label: bin.label, color: bin.color, marker: 'bar' } : sequential[bin.key],
      ]),
    ),
    ...Object.fromEntries(
      extraBins.map((bin) => [
        bin.key,
        { label: bin.label, color: DATAVIZ.emphasis.muted, marker: 'bar' },
      ]),
    ),
  };
  const describe = (row: SequentialShareRow) =>
    Object.entries(config)
      .map(([key, item]) => `${item.label} ${formatShare(row.values[key] ?? 0)}`)
      .join(', ');
  return (
    <ChartContainer
      config={config}
      label={label}
      className={cn('flex flex-col', detail ? 'gap-ak-12' : 'gap-ak-16')}
    >
      <div className="flex items-end justify-between gap-ak-16">
        <div className="flex flex-wrap gap-x-ak-16 gap-y-ak-8">
          {Object.entries(config).map(([key, item]) => (
            <LegendItem
              key={key}
              label={item.label}
              shape="bar"
              markerClassName={vizTextClass(item.color)}
            />
          ))}
          {lowSampleLabel ? (
            <LegendItem
              label={lowSampleLabel}
              shape="bar"
              fill="hatch"
              markerClassName="text-ak-viz-period-current"
            />
          ) : null}
        </div>
        {columnHead ? (
          <div
            aria-hidden
            className="flex shrink-0 flex-col items-end gap-ak-2 text-right text-ak-caption whitespace-nowrap text-ak-text-secondary"
          >
            <span className="text-ak-label-s-strong">{columnHead.title}</span>
            <span>{columnHead.unit}</span>
          </div>
        ) : null}
      </div>
      {title && <p className="text-ak-label-s-strong text-ak-text-primary">{title}</p>}
      {rows.length === 0 ? (
        <EmptyState height={BAR_HEIGHT * 5} />
      ) : (
        <table className="w-full border-collapse">
          <caption className="sr-only">{label}</caption>
          <tbody>
            {rows.map((row, i) => {
              const isTotal = i === 0;
              const low = row.lowSample;
              const isLast = i === rows.length - 1;
              const cell = detail
                ? cn(
                    // Figma 310:421: divider 6 under the overall bar and 7 over the first stage
                    // (Tailwind 1.75, no token), stage bars 10 apart (8 + 2), 10 under the last.
                    i === 1 ? 'pt-1.75' : i > 1 && 'pt-ak-8',
                    i >= 1 && !isLast && 'pb-ak-2',
                    i >= 1 && isLast && 'pb-2.5',
                    isTotal &&
                      rows.length > 1 &&
                      'border-b-(length:--ak-border-width-thin) border-ak-viz-axis-grid pb-ak-6',
                  )
                : cn(
                    // Figma 326:1417: bars 10 apart (pitch 34) = space/8 above + space/2 below each
                    // stage row but the last. The overall row's divider sits in 4 + 1 + 4 (Figma
                    // 4.5 + 1 + 4.5, half pixels), so that one step is 33.
                    i === 1 ? 'pt-ak-4' : i > 1 && 'pt-ak-8',
                    i >= 1 && !isLast && 'pb-ak-2',
                    isTotal &&
                      rows.length > 1 &&
                      'border-b-(length:--ak-border-width-thin) border-ak-viz-axis-grid pb-ak-4',
                  );
              // Detail (310:421): the overall row and stages with enough runs in AK/Label/S-Strong,
              // low-sample stages in AK/Body/S text/tertiary.
              const strong = isTotal || (detail && !low);
              return (
                <tr key={row.key}>
                  <th
                    scope="row"
                    data-low-sample={low || undefined}
                    className={cn(
                      'text-left whitespace-nowrap',
                      // Detail: bars start 64 from the left (Figma), names in that column.
                      detail ? 'w-16 min-w-16' : 'pr-ak-32',
                      strong ? 'text-ak-label-s-strong' : 'text-ak-body-s',
                      low ? 'text-ak-text-tertiary' : 'text-ak-text-primary',
                      cell,
                    )}
                  >
                    {row.label}
                  </th>
                  <td className={cn('w-full', cell)}>
                    <div
                      aria-hidden
                      data-selected={row.key === selectedRowKey || undefined}
                      className={cn(
                        row.key === selectedRowKey &&
                          // A ring (box-shadow) rather than an outline: ChartContainer hides
                          // descendant outlines (**:outline-hidden) for its own focus ring.
                          'ring-(length:--ak-border-width-thick) ring-ak-border-selected',
                      )}
                    >
                      <ShareBar
                        row={row}
                        lowSample={low}
                        config={config}
                        formatShare={formatShare}
                        detail={detail}
                        labelBins={labelBins}
                      />
                    </div>
                    <span className="sr-only">
                      {describe(row)}
                      {row.key === selectedRowKey ? ', 선택한 단계' : ''}
                      {low ? ', 표본 부족' : ''}
                    </span>
                  </td>
                  <td
                    className={cn(
                      'text-right text-ak-caption whitespace-nowrap text-ak-text-secondary',
                      // Detail: the bar ends 89 before the right edge (Figma 700 of 789).
                      detail ? 'w-22.25 min-w-22.25' : 'pl-ak-32',
                      cell,
                    )}
                  >
                    {row.perDay == null
                      ? MISSING
                      : `${formatPerDay(row.perDay)}${columnHead ? '' : unit}`}
                    {columnHead ? <span className="sr-only">{columnHead.unit}</span> : null}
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

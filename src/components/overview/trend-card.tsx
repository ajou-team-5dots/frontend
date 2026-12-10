'use client';

import { useState } from 'react';

import { CHART_GEOMETRY, formatCount } from '@/components/charts/parts/chart-config';
import { MultiLineChart } from '@/components/charts/trend/multi-line-chart';
import { SegmentedControl } from '@/components/controls/segmented-control';
import { HeldHeight } from '@/components/feedback/held-height';
import { EmptyState } from '@/components/feedback/state-panel';
import { cn } from '@/lib/utils';
import type { TrendCardData, TrendMetric } from '@/server/data/overview-transform';

import { OverviewCard } from './overview-card';
import { CHART_BOX_BEFORE_HYDRATION, minContentHeight, OVERVIEW_CARDS } from './overview-layout';
import { useRowStretch } from './use-row-stretch';

const { title: TITLE, row: ROW } = OVERVIEW_CARDS.trend;

/** Figma 980:13201 Plot 351 (y axis 330 + date labels): the card reaches 588. */
const PLOT_HEIGHT = 351;
/**
 * A shorter screen takes from the plot, never below this. A safety net only: row 1's minimum
 * already stops the plot at 256.
 */
const PLOT_MIN = 200;

/**
 * Patch labels above the plot make the chart taller by this much (its top margin grows from 4 to
 * the caption line + 4), so the plot gives it back and the card keeps its height (no jump from the
 * skeleton when a period has a patch).
 */
const PATCH_LABEL_ROOM = CHART_GEOMETRY.patchMarginTop - CHART_GEOMETRY.margin.top;

const METRICS: readonly { value: TrendMetric; label: string }[] = [
  { value: 'enc', label: '교전 수' },
  { value: 'runs', label: '입장 수' },
  { value: 'death', label: '사망률' },
];

const isTrendMetric = (value: string): value is TrendMetric =>
  METRICS.some((metric) => metric.value === value);

const formatRate = (value: number) =>
  value.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface MetricText {
  /** Figma Axis title "지표 (단위)". */
  axisTitle: string;
  format: (value: number) => string;
  footnote: string;
  /** Hollow points (and their legend item) only where home.js marks small samples. */
  lowSampleLabel?: string;
}

/** Axis title, tooltip value and footnote per metric (home.js). */
const METRIC_TEXT: Record<TrendMetric, MetricText> = {
  enc: {
    axisTitle: '교전 수 (회)',
    format: (value) => `${formatCount(value)}회`,
    footnote: '교전 수 = 그날 시작한 던전 교전 수(2~5단계)',
  },
  runs: {
    axisTitle: '입장 수 (런)',
    format: (value) => `${formatCount(value)}런`,
    footnote: '입장 수 = 그날 시작한 던전 런 수(2~5단계)',
  },
  death: {
    axisTitle: '사망률 (교전 100번당)',
    format: (value) => `${formatRate(value)}(교전 100번당 사망)`,
    footnote: '사망률 = 그날 사망 ÷ 그날 교전 × 100(교전 100번당 사망) · 교전이 없는 날은 점 없음',
    lowSampleLabel: '표본 부족(그날 교전 30회 미만)',
  },
};

interface TrendCardProps {
  data: TrendCardData;
  className?: string;
}

/**
 * 던전별 전투 추이 (Figma 980:13084): one line per dungeon over the view's days. The segmented
 * control switches the metric on the data already loaded (no new request).
 */
export function TrendCard({ data, className }: TrendCardProps) {
  const [metric, setMetric] = useState<TrendMetric>('enc');
  const stretch = useRowStretch(ROW);
  const label = METRICS.find((item) => item.value === metric)?.label ?? '';
  const text = METRIC_TEXT[metric];
  return (
    <OverviewCard
      title={TITLE}
      subtitle="던전마다 교전 · 입장 · 사망이 언제 늘고 줄었나?"
      action={
        <SegmentedControl
          label="추이 지표"
          items={METRICS}
          value={metric}
          onValueChange={(next) => {
            if (isTrendMetric(next)) setMetric(next);
          }}
        />
      }
      footnote={text.footnote}
      className={className}
    >
      {data.empty ? (
        <HeldHeight height={minContentHeight('trend')}>
          <EmptyState />
        </HeldHeight>
      ) : (
        <div className={cn('flex flex-col', stretch === null && CHART_BOX_BEFORE_HYDRATION[ROW])}>
          <MultiLineChart
            label={TITLE}
            data={data.metrics[metric]}
            metricLabel={label}
            formatValue={text.format}
            patches={data.patches}
            axisTitle={text.axisTitle}
            lowSampleLabel={text.lowSampleLabel}
            plotHeight={
              Math.max(PLOT_MIN, PLOT_HEIGHT + (stretch ?? 0)) -
              (data.patches.some((patch) => patch.label) ? PATCH_LABEL_ROOM : 0)
            }
          />
        </div>
      )}
    </OverviewCard>
  );
}

'use client';

import { useState } from 'react';

import { formatCount } from '@/components/charts/parts/chart-config';
import { MultiLineChart } from '@/components/charts/trend/multi-line-chart';
import { SegmentedControl } from '@/components/controls/segmented-control';
import type { TrendCardData, TrendMetric } from '@/server/data/overview-transform';

import { OverviewCard } from './overview-card';

const TITLE = '던전별 전투 추이';

const METRICS: readonly { value: TrendMetric; label: string }[] = [
  { value: 'enc', label: '교전 수' },
  { value: 'runs', label: '입장 수' },
  { value: 'death', label: '사망률' },
];

const isTrendMetric = (value: string): value is TrendMetric =>
  METRICS.some((metric) => metric.value === value);

const formatRate = (value: number) =>
  value.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Tooltip value and footnote per metric (home.js). */
const METRIC_TEXT: Record<TrendMetric, { format: (value: number) => string; footnote: string }> = {
  enc: {
    format: (value) => `${formatCount(value)}회`,
    footnote: '교전 수 = 그날 시작한 던전 교전 수(2~5단계)',
  },
  runs: {
    format: (value) => `${formatCount(value)}런`,
    footnote: '입장 수 = 그날 시작한 던전 런 수(2~5단계)',
  },
  death: {
    format: (value) => `${formatRate(value)}(교전 100번당 사망)`,
    footnote:
      '사망률 = 그날 사망 ÷ 그날 교전 × 100(교전 100번당 사망) · 교전이 없는 날은 점 없음 · 속 빈 점 = 그날 교전 30회 미만',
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
  const label = METRICS.find((item) => item.value === metric)?.label ?? '';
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
      footnote={METRIC_TEXT[metric].footnote}
      className={className}
    >
      <MultiLineChart
        label={TITLE}
        data={data.metrics[metric]}
        metricLabel={label}
        formatValue={METRIC_TEXT[metric].format}
        patches={data.patches}
      />
    </OverviewCard>
  );
}

'use client';

import { formatFixed } from '@/components/charts/distribution/scale';
import { RangeDot, type RangeDotRow } from '@/components/charts/distribution/range-dot';
import { formatCount } from '@/components/charts/parts/chart-config';
import { SegmentedControl } from '@/components/controls/segmented-control';
import { ChartBlock } from '@/components/detail/chart-block';
import { DetailSection } from '@/components/detail/detail-section';
import { ScopeToggle } from '@/components/detail/scope-toggle';
import { StatusUpdating } from '@/components/display/status-updating';
import { EmptyState } from '@/components/feedback/state-panel';
import { useSearchParamUpdate } from '@/hooks/use-search-param-update';
import type { ComparisonPeers } from '@/server/data/monster-query';
import type { MonsterComparisonData } from '@/server/data/monster-transform';
import type { ComparisonMetricName } from '@/types/screen-api';

import { MONSTER_SECTIONS } from './monster-layout';

const { id, title, subtitle } = MONSTER_SECTIONS.comparison;

/** Value and scale text per metric as monster.js m2 and Figma 314:738 ("95.7회/일", "평균 197"). */
const FORMAT: Record<ComparisonMetricName, (value: number) => string> = {
  encPerDay: (value) => `${formatFixed(value, 1)}회/일`,
  death100: (value) => `${formatFixed(value, 2)}회`,
  killRate: (value) => `${formatFixed(value, 1)}%`,
  ttk: (value) => `${formatFixed(value, 1)}초`,
  level: (value) => formatCount(Math.round(value)),
};

/** Figma 314:738 Plot 400 (an empty comparison keeps it). */
const PLOT_HEIGHT = 400;

interface ComparisonSectionProps {
  data: MonsterComparisonData;
  /** The page's default group (grade from the sidebar, area from a dungeon): left out of the URL. */
  defaultPeers: ComparisonPeers;
}

/**
 * Figma Section · 다른 몬스터와의 차이 (309:284): the comparison group (same grade | same place),
 * then each metric's group range, mean and this monster. The group and 집계 기간 are this section's
 * own controls (URL `comparisonPeers`, `comparisonScope`).
 */
export function ComparisonSection({ data, defaultPeers }: ComparisonSectionProps) {
  const [pending, update] = useSearchParamUpdate();
  const rows: RangeDotRow[] = data.rows.map((row) => ({
    ...row,
    formatValue: FORMAT[row.key],
    formatScale: FORMAT[row.key],
  }));
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      actionLabel="집계 기간"
      action={
        <ScopeToggle
          value={data.scope}
          onValueChange={(scope) =>
            update({ comparisonScope: scope === 'period' ? undefined : scope })
          }
        />
      }
      status={pending ? <StatusUpdating /> : undefined}
      busy={pending}
      field={{
        label: '비교 집단',
        control: (
          <SegmentedControl
            label="비교 집단"
            items={[
              { value: 'grade', label: '동등급(모든 던전·단계)' },
              { value: 'area', label: data.areaPeersLabel, disabled: data.mePlace == null },
            ]}
            value={data.peers}
            onValueChange={(peers) =>
              update({ comparisonPeers: peers === defaultPeers ? undefined : peers })
            }
          />
        ),
      }}
      footnote="교전 수 = 일평균 · 처치 시간 = 혼자 처치한 교전의 중앙값 · 레벨 = 교전한 플레이어 레벨 중앙값 · 평균 대비 = (이 몬스터 − 평균) ÷ 평균 × 100"
    >
      <p className="text-ak-caption text-ak-text-secondary">{data.caption}</p>
      <ChartBlock
        title="지표별 비교 대상 범위 · 평균 · 이 몬스터"
        subtitle="지표마다 축이 다름 · 상단 핵심 수치(집계 범위 전체 합)와 값이 다를 수 있음"
      >
        {data.empty ? (
          <EmptyState
            title="비교할 몬스터가 없습니다"
            description="이 기간에는 교전 30회 이상인 비교 대상이 없습니다."
            height={PLOT_HEIGHT}
          />
        ) : (
          <RangeDot
            label="지표별 비교 대상 범위 · 평균 · 이 몬스터"
            rows={rows}
            selfLabel={data.selfLabel}
            selfHint={data.selfHint ?? undefined}
            valueHeading="이 몬스터 · 평균 대비"
          />
        )}
      </ChartBlock>
    </DetailSection>
  );
}

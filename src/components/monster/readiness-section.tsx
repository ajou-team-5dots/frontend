'use client';

import { formatFixed } from '@/components/charts/distribution/scale';
import { ReferenceColumn } from '@/components/charts/distribution/reference-column';
import { LOW_SAMPLE_MIN } from '@/components/charts/parts/chart-config';
import { SegmentedControl } from '@/components/controls/segmented-control';
import { ChartBlock } from '@/components/detail/chart-block';
import { DetailSection } from '@/components/detail/detail-section';
import { ScopeToggle } from '@/components/detail/scope-toggle';
import { LegendItem } from '@/components/display/legend-item';
import { StatusUpdating } from '@/components/display/status-updating';
import { EmptyState } from '@/components/feedback/state-panel';
import { useSearchParamUpdate } from '@/hooks/use-search-param-update';
import type { MonsterReadinessData, ReadinessMetric } from '@/server/data/monster-transform';

import { MONSTER_SECTIONS } from './monster-layout';

const { id, title, subtitle } = MONSTER_SECTIONS.readiness;

/** Figma Segmented Control 309:297 order: 레벨 · 방어구 · 무기. */
const AXES = [
  { value: 'level', label: '레벨' },
  { value: 'armor', label: '방어구' },
  { value: 'weapon', label: '무기' },
] as const;

/**
 * Figma 315:591 Plot 250: top grid at 18, baseline at 204, "n명" ending at 244. The chart draws
 * its top grid 8 below its top and its baseline 40 above its bottom, so it gets 236 between 8
 * above and 6 below (space tokens; no 10 token, so the top grid sits at 16, 2 above Figma) and
 * keeps the baseline at 204 and the block at 250.
 */
const PLOT_HEIGHT = 236;

interface ChartSpec {
  metric: ReadinessMetric;
  title: string;
  subtitle: (axis: string) => string;
  valueSuffix: string;
  decimals: number;
  max?: number;
  /** The monster's overall value as the dashed line (not on encounters, monster.js prep). */
  reference: boolean;
}

/** Figma 309:299 · 309:306, 2 × 2, values as monster.js prep (fmt 1 · 2 · 1 · 1). */
const CHARTS: readonly ChartSpec[] = [
  {
    metric: 'encPerDay',
    title: '교전 수',
    subtitle: (axis) => `${axis}별 교전 횟수(일평균)`,
    valueSuffix: '회/일',
    decimals: 1,
    reference: false,
  },
  {
    metric: 'death100',
    title: '100교전당 사망',
    subtitle: () => '플레이어 사망 ÷ 교전 × 100',
    valueSuffix: '',
    decimals: 2,
    reference: true,
  },
  {
    metric: 'killRate',
    title: '처치율',
    subtitle: () => '처치한 교전 ÷ 교전',
    valueSuffix: '%',
    decimals: 1,
    max: 100,
    reference: true,
  },
  {
    metric: 'dur',
    title: '지속 시간',
    subtitle: () => '교전 지속 시간 중앙값',
    valueSuffix: '초',
    decimals: 1,
    reference: true,
  },
];

interface ReadinessSectionProps {
  data: MonsterReadinessData;
  /** The page's 집계 범위, e.g. "모든 장소 · 전체 단계" (Figma 980:13056). */
  placeLabel: string;
}

/**
 * Figma Section · 플레이어의 준비 상태와 전투 결과 (309:294): per weapon tier, level band or armor
 * tier (URL `readinessBy`), encounters, deaths per 100, kill rate and duration, each with the
 * monster's overall value as a dashed line. One legend for the four charts.
 */
export function ReadinessSection({ data, placeLabel }: ReadinessSectionProps) {
  const [pending, update] = useSearchParamUpdate();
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
            update({ readinessScope: scope === 'period' ? undefined : scope })
          }
        />
      }
      status={pending ? <StatusUpdating /> : undefined}
      busy={pending}
      field={{
        label: '플레이어 조건',
        control: (
          <SegmentedControl
            label="플레이어 조건"
            items={AXES}
            value={data.by}
            onValueChange={(by) => update({ readinessBy: by === 'weapon' ? undefined : by })}
          />
        ),
      }}
      footnote="가로축 아래 숫자 = 그 기준으로 교전한 서로 다른 플레이어 수(기간 전체) · 5명 미만은 숫자 대신 '5명 미만'(백엔드가 적은 인원 수를 내보내지 않음)"
    >
      <p className="text-ak-caption text-ak-text-secondary">
        {`${data.axisLabel}별 전투 결과 · ${placeLabel} · ${data.scopeNote} · ${data.definition}`}
      </p>
      <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
        <LegendItem label={`${data.axisLabel}별 값`} markerClassName="text-ak-viz-emphasis-value" />
        <LegendItem label="이 몬스터 전체" shape="dash" />
        <LegendItem
          label={`표본 부족(교전 ${LOW_SAMPLE_MIN}회 미만)`}
          markerClassName="text-ak-viz-low-sample"
        />
      </div>
      {data.empty ? (
        <EmptyState
          title="이 기간에 교전 기록이 없습니다"
          description="조회 기간이나 집계 범위를 바꿔 보세요."
          height={(PLOT_HEIGHT + 14 + 58) * 2 + 20}
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-ak-24 gap-y-ak-20">
          {CHARTS.map((chart) => {
            const overall = data.overall[chart.metric];
            return (
              <ChartBlock
                key={chart.metric}
                title={chart.title}
                subtitle={chart.subtitle(data.axisLabel)}
              >
                <div className="pt-ak-8 pb-ak-6">
                  <ReferenceColumn
                    label={`${data.axisLabel}별 ${chart.title}`}
                    seriesLabel={chart.title}
                    data={data.charts[chart.metric]}
                    reference={
                      chart.reference && overall != null
                        ? {
                            value: overall,
                            label: `전체 ${formatFixed(overall, chart.decimals)}${chart.valueSuffix}`,
                          }
                        : undefined
                    }
                    referenceGutter={!chart.reference}
                    max={chart.max}
                    valueSuffix={chart.valueSuffix}
                    decimals={chart.decimals}
                    showLegend={false}
                    height={PLOT_HEIGHT}
                  />
                </div>
              </ChartBlock>
            );
          })}
        </div>
      )}
    </DetailSection>
  );
}

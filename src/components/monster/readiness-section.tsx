'use client';

import { formatFixed } from '@/components/charts/distribution/scale';
import { ReferenceColumn } from '@/components/charts/distribution/reference-column';
import { LOW_SAMPLE_MIN } from '@/components/charts/parts/chart-config';
import { SegmentedControl } from '@/components/controls/segmented-control';
import { ChartBlock } from '@/components/detail/chart-block';
import { DetailSection } from '@/components/detail/detail-section';
import { LegendItem } from '@/components/display/legend-item';
import { StatusUpdating } from '@/components/display/status-updating';
import { NoRecordNotice } from '@/components/feedback/no-record-notice';
import { EmptyState } from '@/components/feedback/state-panel';
import { useSearchParamUpdate } from '@/hooks/use-search-param-update';
import type { MonsterReadinessData, ReadinessMetric } from '@/server/data/monster-transform';

import { MONSTER_SECTIONS, NO_COMPARE_MESSAGE } from './monster-layout';

const { id, title, subtitle } = MONSTER_SECTIONS.readiness;

/** Figma Segmented Control 309:297 order: 레벨 · 방어구 · 무기. */
const AXES = [
  { value: 'level', label: '레벨' },
  { value: 'armor', label: '방어구' },
  { value: 'weapon', label: '무기' },
] as const;

/**
 * Figma 315:591 Plot 250: top grid at 18, baseline at 204, "n명" ending at 244. The chart draws
 * its top grid 8 below its top and its baseline 40 above its bottom, so it gets 234 between 10
 * above (Tailwind pt-2.5: no 10 token) and 6 below, which keeps the baseline at 204 and the block
 * at 250.
 */
const PLOT_HEIGHT = 234;

interface ChartSpec {
  metric: ReadinessMetric;
  title: string;
  subtitle: (axis: string) => string;
  valueSuffix: string;
  /**
   * Unit after the values when A and B stand side by side (Figma 315:587 "63.6", 315:667 "96.2%",
   * 315:708 "1.5초"): 회/일 is left to the subtitle so the two labels fit their 32 bars.
   */
  pairSuffix: string;
  decimals: number;
  /** Every tick in `decimals` digits (Figma 315:630 사망 "0.00 · 0.50 · 1.00"). */
  fixedTicks?: boolean;
  max?: number;
  /** The monster's overall value as the dashed line (not on encounters, monster.js prep). */
  reference: boolean;
}

/** Figma 309:299 · 309:306, 2 × 2, values as monster.js prep (fmt 1 · 2 · 1 · 1). */
const CHARTS: readonly ChartSpec[] = [
  {
    metric: 'encPerDay',
    title: '교전 수',
    subtitle: (axis) => `${axis}별 교전 횟수(회/일)`,
    valueSuffix: '회/일',
    pairSuffix: '',
    decimals: 1,
    reference: false,
  },
  {
    metric: 'death100',
    title: '100교전당 사망',
    subtitle: () => '플레이어 사망 ÷ 교전 × 100',
    valueSuffix: '',
    pairSuffix: '',
    decimals: 2,
    fixedTicks: true,
    reference: true,
  },
  {
    metric: 'killRate',
    title: '처치율',
    subtitle: () => '처치한 교전 ÷ 교전',
    valueSuffix: '%',
    pairSuffix: '%',
    decimals: 1,
    max: 100,
    reference: true,
  },
  {
    metric: 'dur',
    title: '지속 시간',
    subtitle: () => '교전 지속 시간 중앙값(초)',
    valueSuffix: '초',
    pairSuffix: '초',
    decimals: 1,
    reference: true,
  },
];

interface ReadinessSectionProps {
  data: MonsterReadinessData;
  /**
   * 플레이어 조건 when the URL has none (the page's parse default, 레벨 since #109): picking it
   * clears `readinessBy`, so the URL never holds the default.
   */
  defaultBy?: MonsterReadinessData['by'];
  /** The page's 집계 범위, e.g. "모든 장소 · 전체 단계" (Figma 980:13056). */
  placeLabel: string;
}

/**
 * Figma Section · 플레이어의 준비 상태와 전투 결과 (309:294): per weapon tier, level band or armor
 * tier (URL `readinessBy`), encounters, deaths per 100, kill rate and duration, A beside B per
 * group, with the view's overall value as the A color's solid line ("A 전체"). One legend for the
 * four charts. Without B (no record) A only, the overall as a dashed line, under the No-record
 * notice.
 */
export function ReadinessSection({ data, placeLabel, defaultBy = 'level' }: ReadinessSectionProps) {
  const [pending, update] = useSearchParamUpdate();
  const compare = data.compareCharts;
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      notice={compare ? undefined : <NoRecordNotice message={NO_COMPARE_MESSAGE} />}
      status={pending ? <StatusUpdating /> : undefined}
      busy={pending}
      // Figma Card Header Action=Segmented + Show action label (309:296): 플레이어 조건 at the
      // header's right end, not a field row in the body (#109).
      actionLabel="플레이어 조건"
      action={
        <SegmentedControl
          label="플레이어 조건"
          items={AXES}
          value={data.by}
          onValueChange={(by) => update({ readinessBy: by === defaultBy ? undefined : by })}
        />
      }
      // Figma Card Footnote 968:12115, then the data rule Figma leaves out (fewer than 5 players
      // are not sent by the backend; a designer check item, #109).
      footnote={
        compare
          ? "가로축 아래 숫자 = 그 기준으로 교전한 서로 다른 플레이어 수(기간 전체, 왼쪽 A · 오른쪽 B) · – = 그 기간에 교전 없음 · 5명 미만은 숫자 대신 '<5명'(백엔드가 적은 인원 수를 내보내지 않음)"
          : "가로축 아래 숫자 = 그 기준으로 교전한 서로 다른 플레이어 수(기간 전체) · – = 그 기간에 교전 없음 · 5명 미만은 숫자 대신 '5명 미만'(백엔드가 적은 인원 수를 내보내지 않음)"
      }
    >
      {/* Figma 980:13054: with B the periods are in the page header, so no "조회 기간 7일". */}
      <p className="text-ak-caption text-ak-text-secondary">
        {compare
          ? `${data.axisLabel}별 전투 결과 · ${placeLabel} · ${data.definition}`
          : `${data.axisLabel}별 전투 결과 · ${placeLabel} · ${data.scopeNote} · ${data.definition}`}
      </p>
      {compare ? (
        // Figma 315:573: the A overall line and the hatched low-sample swatch.
        <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
          <LegendItem
            label="조회 A 전체"
            shape="line"
            markerClassName="text-ak-viz-period-current"
          />
          <LegendItem
            label={`표본 부족(교전 ${LOW_SAMPLE_MIN}회 미만)`}
            fill="hatch"
            // Figma 315:578: the swatch in viz/axis/label (#456565), not the A color.
            markerClassName="text-ak-viz-axis-label"
          />
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
          <LegendItem
            label={`${data.axisLabel}별 값`}
            markerClassName="text-ak-viz-period-current"
          />
          <LegendItem label="이 몬스터 전체" shape="dash" />
          <LegendItem
            label={`표본 부족(교전 ${LOW_SAMPLE_MIN}회 미만)`}
            markerClassName="text-ak-viz-low-sample"
          />
        </div>
      )}
      {data.empty ? (
        <EmptyState
          title="이 기간에 교전 기록이 없습니다"
          description="조회 기간이나 집계 범위를 바꿔 보세요."
          height={(PLOT_HEIGHT + 16 + 58) * 2 + 20}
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
                <div className="pt-2.5 pb-ak-6">
                  <ReferenceColumn
                    label={`${data.axisLabel}별 ${chart.title}`}
                    seriesLabel={chart.title}
                    data={data.charts[chart.metric]}
                    compare={compare?.[chart.metric]}
                    reference={
                      chart.reference && overall != null
                        ? {
                            value: overall,
                            label: `${compare ? 'A 전체' : '전체'} ${formatFixed(overall, chart.decimals)}${chart.valueSuffix}`,
                          }
                        : undefined
                    }
                    referenceGutter={!chart.reference}
                    max={chart.max}
                    valueSuffix={compare ? chart.pairSuffix : chart.valueSuffix}
                    decimals={chart.decimals}
                    fixedTicks={chart.fixedTicks}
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

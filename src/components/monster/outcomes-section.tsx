'use client';

import { AnnotatedBar } from '@/components/charts/distribution/annotated-bar';
import { formatCount } from '@/components/charts/parts/chart-config';
import { GroupedHistogram } from '@/components/charts/distribution/grouped-histogram';
import { BarLineChart } from '@/components/charts/trend/bar-line-chart';
import { ChartBlock } from '@/components/detail/chart-block';
import { DetailSection, DetailSectionToggleRow } from '@/components/detail/detail-section';
import { ScopeToggle } from '@/components/detail/scope-toggle';
import { StatusUpdating } from '@/components/display/status-updating';
import { EmptyState } from '@/components/feedback/state-panel';
import { InfoTriggerHint } from '@/components/feedback/info-trigger-hint';
import { useSearchParamUpdate } from '@/hooks/use-search-param-update';
import type { MonsterOutcomesData } from '@/server/data/monster-transform';
import { DATAVIZ } from '@/styles/tokens';

import { MONSTER_SECTIONS } from './monster-layout';

const { id, title, subtitle } = MONSTER_SECTIONS.outcomes;

/**
 * Figma 314:549: legend, 12, Plot 304 (axis units 18 + 8 + chart 278). The chart puts 16 between
 * its legend and plot, so the plot gives back 4 and the block keeps Figma's 394.
 */
const DAILY_PLOT_HEIGHT = 274;
/** Figma 314:628: legend, 12, Plot 260; the chart's legend gap is 16, so 256 keeps 350. */
const DURATION_PLOT_HEIGHT = 256;

/** Hint of the judging order (monster.js footnote; the API order is not the judging order). */
const ORDER_HINT =
  '판정 순서: 사망 → 던전을 나감 → 위치 기록 없음 → 거리 이탈 → 다른 몬스터와 싸움 → 근처에 머묾';

interface OutcomesSectionProps {
  data: MonsterOutcomesData;
}

/**
 * Figma Section · 전투 결과와 최근 변화 (309:268): daily encounters and deaths per 100 (always the
 * view, padded to 7 days), then a toggle row whose 조회 기간 | 전체 날짜 applies to the two charts
 * under it only (URL `outcomesScope`, this section called again).
 */
export function OutcomesSection({ data }: OutcomesSectionProps) {
  const [pending, update] = useSearchParamUpdate();
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      busy={pending}
      footnote="교전이 없는 날은 점 없음 · 교전 수(막대)와 100교전당 사망(선)은 축이 다름"
    >
      <ChartBlock
        title="교전 수와 100교전당 사망"
        subtitle={`${data.dailyDays}일 추이 · 100교전당 사망 = 그날 플레이어 사망 ÷ 그날 교전 × 100`}
        action={
          <p className="pt-ak-2 text-ak-body-s whitespace-nowrap text-ak-text-secondary">
            {data.patchStatus}
          </p>
        }
      >
        {data.dailyEmpty ? (
          <EmptyState height={DAILY_PLOT_HEIGHT} />
        ) : (
          <BarLineChart
            label="교전 수와 100교전당 사망"
            data={data.daily}
            countLabel="교전 수"
            rateLabel="100교전당 사망"
            countUnit="(회)"
            rateUnit="(100교전당)"
            lowSampleLabel="표본 부족(그날 교전 30회 미만)"
            patches={data.patches}
            highlight={data.highlight ?? undefined}
            plotHeight={DAILY_PLOT_HEIGHT}
          />
        )}
      </ChartBlock>
      <DetailSectionToggleRow
        label="아래 두 그래프 집계 기간"
        status={pending ? <StatusUpdating /> : undefined}
        control={
          <ScopeToggle
            label="아래 두 그래프 집계 기간"
            value={data.scope}
            onValueChange={(scope) =>
              update({ outcomesScope: scope === 'period' ? undefined : scope })
            }
          />
        }
      />
      <div className="flex items-start gap-ak-24">
        <ChartBlock
          className="flex-1"
          title="처치 여부별 교전 지속 시간"
          subtitle={`각 집단에서 해당 시간 구간이 차지하는 비율 · ${data.scopeNote} · 3% 미만 구간은 마우스를 올려 확인`}
        >
          {data.durationEmpty ? (
            <EmptyState height={DURATION_PLOT_HEIGHT} />
          ) : (
            <GroupedHistogram
              label="처치 여부별 교전 지속 시간"
              bins={data.durationBins}
              groups={[
                { key: 'killed', label: '처치', color: DATAVIZ.period.current, ...data.killed },
                // Unkilled stays outcome/unresolved so the two groups read apart; F4 turns this
                // into A/B rows per group (12-15 colors).
                {
                  key: 'unkilled',
                  label: '미처치',
                  color: DATAVIZ.outcome.unresolved,
                  ...data.unkilled,
                },
              ]}
              medianUnit="초"
              labelMin={3}
              height={DURATION_PLOT_HEIGHT}
            />
          )}
        </ChartBlock>
        <ChartBlock
          className="flex-1"
          title="처치하지 못한 교전은 어떻게 끝났나?"
          titleAside={<InfoTriggerHint label="판정 순서" hint={ORDER_HINT} iconOnly />}
          subtitle={`미처치 교전 ${formatCount(data.unkilledCount)}회 = 100% · ${data.scopeNote}`}
        >
          {data.unkilledEnd.length === 0 ? (
            <EmptyState
              title="처치하지 못한 교전이 없습니다"
              description="이 기간의 교전은 모두 처치로 끝났습니다."
              height={320}
            />
          ) : (
            <AnnotatedBar
              label="처치하지 못한 교전은 어떻게 끝났나?"
              // 12-15 colors (Figma 1556:10502): every bar is the query period A (viz/period/current).
              rows={data.unkilledEnd.map((row) => ({ ...row, color: DATAVIZ.period.current }))}
            />
          )}
        </ChartBlock>
      </div>
    </DetailSection>
  );
}

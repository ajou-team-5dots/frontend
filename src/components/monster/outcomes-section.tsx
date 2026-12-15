'use client';

import { AnnotatedBar } from '@/components/charts/distribution/annotated-bar';
import { formatCount } from '@/components/charts/parts/chart-config';
import { GroupedHistogram } from '@/components/charts/distribution/grouped-histogram';
import { BarLineChart } from '@/components/charts/trend/bar-line-chart';
import { ChartBlock } from '@/components/detail/chart-block';
import { DetailSection } from '@/components/detail/detail-section';
import { NoRecordNotice } from '@/components/feedback/no-record-notice';
import { EmptyState } from '@/components/feedback/state-panel';
import { InfoTriggerHint } from '@/components/feedback/info-trigger-hint';
import type { MonsterOutcomesData } from '@/server/data/monster-transform';
import { DATAVIZ } from '@/styles/tokens';

import { MONSTER_SECTIONS, NO_COMPARE_MESSAGE } from './monster-layout';

const { id, title, subtitle } = MONSTER_SECTIONS.outcomes;

/**
 * Figma 314:549: legend, 12, Plot 304 (axis units 18 + 8 + chart 278). The chart puts 16 between
 * its legend and plot, so the plot gives back 4 and the block keeps Figma's 394.
 */
const DAILY_PLOT_HEIGHT = 274;
/**
 * Figma 1451:11475 Plot 322: axis units 18 + 8 + the chart 296 (top grid 6 under its top, the
 * baseline at 250, two date lines 8 under it).
 */
const COMPARE_DAILY_PLOT_HEIGHT = 296;
/** Figma 1451:11623 Plot: two rows of 18 + 18 + 114, 20 apart, bin names 8 + 18 (346). */
const DURATION_PLOT_HEIGHT = 346;

/** Hint of the judging order (monster.js footnote; the API order is not the judging order). */
const ORDER_HINT =
  '판정 순서: 사망 → 던전을 나감 → 위치 기록 없음 → 거리 이탈 → 다른 몬스터와 싸움 → 근처에 머묾';

interface OutcomesSectionProps {
  data: MonsterOutcomesData;
}

/**
 * Figma Section · 전투 결과와 최근 변화 (309:268): daily encounters and deaths per 100 (the view,
 * padded to 7 days) with the compare period B by Day N, then the duration by outcome and how
 * unkilled encounters ended, A beside B. Without B (no record) each chart draws A only, under the
 * No-record notice.
 */
export function OutcomesSection({ data }: OutcomesSectionProps) {
  const hasCompare = data.comparePeriod != null;
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      notice={hasCompare ? undefined : <NoRecordNotice message={NO_COMPARE_MESSAGE} />}
      footnote="교전이 없는 날은 점 없음 · 교전 수(막대)와 100교전당 사망(선)은 축이 다름"
    >
      <ChartBlock
        title="교전 수와 100교전당 사망"
        subtitle={
          hasCompare
            ? '날짜별(가로축 위 조회 A · 아래 비교 B) · 100교전당 사망 = 그날 플레이어 사망 ÷ 그날 교전 × 100'
            : `${data.dailyDays}일 추이 · 100교전당 사망 = 그날 플레이어 사망 ÷ 그날 교전 × 100`
        }
        action={
          <p className="pt-ak-2 text-ak-body-s whitespace-nowrap text-ak-text-secondary">
            {data.patchStatus}
          </p>
        }
      >
        {data.dailyEmpty ? (
          <EmptyState height={hasCompare ? COMPARE_DAILY_PLOT_HEIGHT : DAILY_PLOT_HEIGHT} />
        ) : (
          <BarLineChart
            label="교전 수와 100교전당 사망"
            data={data.daily}
            countLabel="교전 수"
            rateLabel="100교전당 사망"
            // Figma 1451:11475 names the axes with their units; 326:1049 (A only) the units alone.
            countUnit={hasCompare ? '교전 수(회)' : '(회)'}
            rateUnit={hasCompare ? '100교전당 사망(회)' : '(100교전당)'}
            lowSampleLabel="표본 부족(그날 교전 30회 미만)"
            patches={data.patches}
            comparePatches={data.comparePatches}
            highlight={data.highlight ?? undefined}
            plotHeight={hasCompare ? COMPARE_DAILY_PLOT_HEIGHT : DAILY_PLOT_HEIGHT}
          />
        )}
      </ChartBlock>
      <div className="flex items-start gap-ak-24">
        <ChartBlock
          className="flex-1"
          title="처치 여부별 교전 지속 시간"
          subtitle={
            hasCompare
              ? '기간 · 처치 여부마다 그 집단의 교전 = 100% · 3% 미만 구간은 마우스를 올려 확인'
              : `처치 여부마다 그 집단의 교전 = 100% · ${data.scopeNote} · 3% 미만 구간은 마우스를 올려 확인`
          }
        >
          {data.durationEmpty ? (
            <EmptyState height={DURATION_PLOT_HEIGHT} />
          ) : (
            <GroupedHistogram
              label="처치 여부별 교전 지속 시간"
              bins={data.durationBinLabels}
              rows={data.durationRows}
              // Issue #83 and Figma 1451:11623: 0–100% (0% · 50% · 100%) on both rows, whatever
              // the largest bin, so the rows and periods read on one fixed scale.
              max={100}
              medianUnit="초"
              labelMin={3}
            />
          )}
        </ChartBlock>
        <ChartBlock
          className="flex-1"
          title="처치하지 못한 교전은 어떻게 끝났나?"
          titleAside={<InfoTriggerHint label="판정 순서" hint={ORDER_HINT} iconOnly />}
          subtitle={
            data.compareUnkilledCount == null
              ? `미처치 교전 ${formatCount(data.unkilledCount)}회 = 100% · ${data.scopeNote}`
              : `미처치 교전 = 100% · 조회 A ${formatCount(data.unkilledCount)}회 · 비교 B ${formatCount(data.compareUnkilledCount)}회`
          }
        >
          {data.unkilledEnd.length === 0 ? (
            <EmptyState
              title="처치하지 못한 교전이 없습니다"
              description={
                hasCompare
                  ? '두 기간의 교전은 모두 처치로 끝났습니다.'
                  : '이 기간의 교전은 모두 처치로 끝났습니다.'
              }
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

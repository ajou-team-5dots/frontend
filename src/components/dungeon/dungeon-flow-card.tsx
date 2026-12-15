'use client';

import { SankeyChart } from '@/components/charts/composition/sankey-chart';
import { ChartBlock } from '@/components/detail/chart-block';
import { DetailSection } from '@/components/detail/detail-section';
import { NoRecordNotice } from '@/components/feedback/no-record-notice';
import { EmptyState } from '@/components/feedback/state-panel';
import { RunTypeInfo } from '@/components/overview/run-type-info';
import type { DungeonFlowCardData } from '@/server/data/dungeon-transform';

import {
  ENC_PER_RUN_BINS,
  RUN_TYPE_BINS,
  TO_FIRST_BINS,
  TO_NEXT_BINS,
  TO_NEXT_NONE,
} from './dungeon-bins';
import { DUNGEON_SECTIONS, NO_COMPARE_MESSAGE, SECTION_CHROME } from './dungeon-layout';
import { StageShare } from './stage-share';

const { id, title, subtitle, height } = DUNGEON_SECTIONS.flow;

const SANKEY_COLUMNS = ['입장', '첫 교전 전 행동', '첫 교전', '첫 교전 후 첫 행동'];

/**
 * A compare period whose sankey has no entered run (B had no run in the chosen stage): the
 * sankey draws A alone and says so in its block (the section's own notice is for no B at all).
 */
const NO_STAGE_COMPARE_MESSAGE = '비교 기간(B)에 이 단계 기록이 없어 조회 기간(A)만 보여 줍니다.';

interface DungeonFlowCardProps {
  data: DungeonFlowCardData;
  stage?: number;
}

/**
 * 활동과 전투 흐름 (Figma 309:167): run types and encounters per run by stage, the flow around
 * the first fight (the chosen stage, or every stage), then the time to the first fight and to the
 * next one, over the view period. With a compare period the four share charts add each stage's B
 * bar (03.8 100% 누적 가로 막대) and the sankey draws A's flow with the A − B change on it (03.8
 * 생키(흐름) 증감, Figma 1451:11350). Without B the section's notice says only A is shown.
 */
export function DungeonFlowCard({ data, stage }: DungeonFlowCardProps) {
  const scopeDays = `조회 기간 ${data.period.days}일`;
  // The sankey compares only when B's flows came (B's sankey had entered runs).
  const sankeyCompare = data.sankey?.links.some((link) => link.compareValue != null) ?? false;
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      notice={data.comparePeriod ? undefined : <NoRecordNotice message={NO_COMPARE_MESSAGE} />}
      footnote={
        data.comparePeriod
          ? `막대 = 차트마다 집계한 런을 100%로 표시 · 분류 런 = 1분 미만 짧은 런 제외 · 교전 횟수와 전투 간격은 교전이 있었던 런만 · A와 B 사이 선 = 같은 구간의 경계 · 런 수 = 각 기간 ${data.period.days}일 일평균 · 반올림해 합이 100%와 다를 수 있음`
          : `런 수 = ${scopeDays} 일평균`
      }
    >
      {data.empty ? (
        <EmptyState height={height - SECTION_CHROME - 20 - 31} />
      ) : (
        <>
          <div className="flex gap-ak-24">
            <StageShare
              title="런별 전투·수집 행동 비중"
              subtitle="단계별 100% · 전투 시간과 채굴 시간으로 나눈 런 유형"
              action={<RunTypeInfo />}
              bins={RUN_TYPE_BINS}
              rows={data.runType}
              stage={stage}
              columnTitle={data.comparePeriod ? '분류 런' : undefined}
              className="flex-1"
            />
            <StageShare
              title="런당 교전 횟수"
              subtitle="교전이 있었던 런에서의 횟수 분포"
              bins={ENC_PER_RUN_BINS}
              rows={data.encPerRun}
              stage={stage}
              className="flex-1"
            />
          </div>
          <ChartBlock
            title="첫 교전 전후의 플레이 흐름"
            subtitle={
              sankeyCompare
                ? '입장 런 = 100% · 변화 = 조회 − 비교(%p) · 띠에 마우스를 올리면 런 수와 일평균'
                : '입장 런 = 100% · 띠에 마우스를 올리면 런 수와 일평균'
            }
          >
            {data.comparePeriod && data.sankey && !sankeyCompare && (
              <NoRecordNotice message={NO_STAGE_COMPARE_MESSAGE} />
            )}
            {data.sankey ? (
              <SankeyChart
                label="첫 교전 전후의 플레이 흐름"
                nodes={data.sankey.nodes}
                links={data.sankey.links}
                columns={SANKEY_COLUMNS}
                days={data.period.days}
                compareDays={sankeyCompare ? data.comparePeriod?.days : undefined}
              />
            ) : (
              // The sankey's height: legend 20 + gap 12 + chart 408 (FLOW_GEOMETRY).
              <EmptyState height={440} />
            )}
          </ChartBlock>
          <div className="flex gap-ak-24">
            <StageShare
              title="입장부터 첫 전투까지"
              subtitle="입장 시각 → 첫 전투 시작 · 단계별 분포"
              bins={TO_FIRST_BINS}
              rows={data.toFirst}
              stage={stage}
              className="flex-1"
            />
            <StageShare
              title="첫 전투 뒤 다음 전투까지"
              subtitle="첫 전투 종료 → 다음 전투 시작 · 10초 안에 이어진 교전은 같은 전투 · 없으면 “다음 없음”"
              bins={TO_NEXT_BINS}
              extraBins={[TO_NEXT_NONE]}
              rows={data.toNext}
              stage={stage}
              className="flex-1"
            />
          </div>
        </>
      )}
    </DetailSection>
  );
}

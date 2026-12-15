'use client';

import { useOptimistic } from 'react';

import { RadialHeatmap } from '@/components/charts/matrix/radial-heatmap';
import { DotLineChart } from '@/components/charts/trend/dot-line-chart';
import { FilterChip } from '@/components/controls/filter-chip';
import { ChartBlock } from '@/components/detail/chart-block';
import { DetailSection } from '@/components/detail/detail-section';
import { LegendItem } from '@/components/display/legend-item';
import { StatusUpdating } from '@/components/display/status-updating';
import { InfoTriggerHint } from '@/components/feedback/info-trigger-hint';
import { NoRecordNotice } from '@/components/feedback/no-record-notice';
import { EmptyState } from '@/components/feedback/state-panel';
import { useSearchParamUpdate } from '@/hooks/use-search-param-update';
import { cn } from '@/lib/utils';
import type { DungeonDeathsCardData } from '@/server/data/dungeon-transform';
import type { Period } from '@/types/screen-api';

import { stageLabel } from './dungeon-bins';
import { DUNGEON_SECTIONS, NO_COMPARE_MESSAGE, SECTION_CHROME } from './dungeon-layout';

const { id, title, subtitle, height } = DUNGEON_SECTIONS.deaths;

/** Map stage chips (Figma Field · 지도 단계 1043:15827): stage 1 has no dungeon, always disabled. */
const MAP_CHIPS = [1, 2, 3, 4, 5] as const;

/** Info hint 위치 기준 (dungeon.js footnote: where an event is placed). */
const POSITION_HINT =
  '사건 위치 = 사건 직전 10초 안의 마지막 이동 기록입니다.\n이동 기록은 1초 간격으로 남습니다.';

const dots = (iso: string) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;
const span = ({ from, to }: Period) => (from === to ? dots(from) : `${dots(from)} – ${dots(to)}`);

/**
 * Footnote: the rings, then the records beyond the last ring (Figma 968:12096 "384블록 이상은 두
 * 기간 모두 0건 · 건수 = 각 기간 7일 합계"), or the view's alone without B.
 */
function deathsFootnote(data: DungeonDeathsCardData): string {
  const outside = (maps: DungeonDeathsCardData['maps']) =>
    maps.map((map) => `${map.label} ${map.outsideText}`).join(' · ');
  const allZero = (maps: DungeonDeathsCardData['maps']) =>
    maps.every((map) => map.outsideText === '0건');
  if (!data.compareMaps) return '고리 = 입구에서의 거리(블록) · 384블록 이상은 지도 아래 건수';
  const beyond =
    allZero(data.maps) && allZero(data.compareMaps)
      ? '384블록 이상은 두 기간 모두 0건'
      : `384블록 이상 = 조회 A ${outside(data.maps)} / 비교 B ${outside(data.compareMaps)}`;
  return `고리 = 입구에서의 거리(블록) · ${beyond} · 건수 = 각 기간 ${data.period.days}일 합계`;
}

interface DungeonDeathsCardProps {
  data: DungeonDeathsCardData;
  /** The page's stage (2~5): the map shows it and the other chips are disabled. */
  stage?: number;
  /** The map stage picked in the URL (every stage only). */
  mapStage?: number;
}

/**
 * 사망이 집중된 조건과 공간 (Figma 309:188): the share of runs with a death by stage (2~5단계, the
 * map's stage banded) and three maps around the dungeon entrance (movement · encounter start ·
 * death) for one stage, over the view period. With a compare period: B's rates as a dashed line
 * (03.8 단계별 점 선 그래프) and the maps 3×2, A's counts over A − B (03.8 방사형 히트맵 3×2). 지도 단계 (mapStage) calls only this section again. Without a stage or a picked map stage the backend shows the stage with the most
 * movement.
 */
export function DungeonDeathsCard({ data, stage, mapStage }: DungeonDeathsCardProps) {
  const [pending, update] = useSearchParamUpdate();
  // The picked chip shows at once; the maps follow when the section answers.
  const [shownChip, setShownChip] = useOptimistic(data.mapStage);
  const shown = data.mapStage;
  const { compareStages, compareMaps } = data;
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      notice={data.comparePeriod ? undefined : <NoRecordNotice message={NO_COMPARE_MESSAGE} />}
      status={pending ? <StatusUpdating /> : null}
      busy={pending}
      footnote={deathsFootnote(data)}
    >
      {data.empty ? (
        <EmptyState height={height - SECTION_CHROME - 20 - 31} />
      ) : (
        <div
          className={cn(
            'flex gap-ak-24',
            // With B the 3×2 maps need about 894 (three 251 scales and the 140 head): under 2xl
            // the rate chart goes above them instead of squeezing them past the page.
            compareStages ? 'flex-col 2xl:flex-row 2xl:items-start' : 'items-start',
          )}
        >
          <ChartBlock
            title="단계별 사망 경험 비율"
            subtitle="한 번 이상 사망한 런 ÷ 그 단계 전체 런"
            // Figma 1451:11967 beside the 3×2 maps: 520 wide (from 2xl; it gives way down to 300
            // before the maps do); without B the older 661.
            className={
              compareStages ? 'w-full 2xl:w-130 2xl:min-w-75 2xl:shrink' : 'w-165.25 shrink'
            }
          >
            <LegendItem
              label="표본 부족(30런 미만)"
              shape="circle"
              fill={compareStages ? 'faded' : 'hollow'}
              markerClassName="text-ak-viz-period-current"
            />
            <DotLineChart
              label="단계별 사망 경험 비율"
              data={data.stages}
              compareData={compareStages ?? undefined}
              highlightStage={stageLabel(shown)}
              plotHeight={compareStages ? 560 : 300}
            />
          </ChartBlock>
          <ChartBlock
            title="입구 기준 이동·교전·사망 위치"
            subtitle={
              <span className="flex items-center gap-ak-8">
                {compareMaps
                  ? '위 = 조회 기간 건수 · 아래 = 같은 칸의 조회 − 비교 · 가운데 = 던전 입구 · 위쪽 = 북쪽'
                  : '가운데 = 던전 입구 · 위쪽 = 북쪽 · 색 진하기는 지도별 최댓값 기준'}
                <InfoTriggerHint label="위치 기준" hint={POSITION_HINT} />
              </span>
            }
            // With B the 3×2 maps take the rest (their own minimum keeps them on the page). Without
            // B the maps' column keeps room for its content so a narrow screen shrinks the chart
            // on the left instead; from 2xl room for the chips and the note on one line (628).
            className={compareStages ? 'min-w-0 flex-1' : 'min-w-auto flex-1 2xl:min-w-157'}
          >
            <div className="flex flex-col items-start gap-ak-6">
              <span className="text-ak-label-xs-strong text-ak-text-secondary">지도 단계</span>
              {/* Under 2xl the note goes under the chips instead of pushing the page wider, and its
                  line stays (empty) when a stage is chosen, so the height does not depend on it. */}
              <div className="flex flex-col items-start gap-ak-8 2xl:flex-row 2xl:items-center 2xl:gap-ak-12">
                <div role="group" aria-label="지도 단계" className="flex items-center gap-ak-8">
                  {MAP_CHIPS.map((chip) => (
                    <FilterChip
                      key={chip}
                      pressed={chip === shownChip}
                      disabled={chip === 1 || (stage !== undefined && chip !== stage)}
                      onPressedChange={(pressed) => {
                        if (pressed && chip !== shownChip) {
                          update({ mapStage: chip }, () => setShownChip(chip));
                        }
                      }}
                    >
                      {stageLabel(chip)}
                    </FilterChip>
                  ))}
                </div>
                {stage === undefined && mapStage === undefined ? (
                  <span className="text-ak-caption text-ak-text-secondary">
                    {`이동 기록이 가장 많은 ${stageLabel(shown)}부터 보여 줍니다`}
                  </span>
                ) : (
                  <span aria-hidden className="invisible text-ak-caption 2xl:hidden">
                    {'\u00a0'}
                  </span>
                )}
              </div>
            </div>
            <RadialHeatmap
              label="입구 기준 이동·교전·사망 위치"
              maps={data.maps}
              layout="detail"
              scopeText={`${stageLabel(shown)} · 조회 기간 ${data.period.days}일 합계`}
              compareMaps={compareMaps ?? undefined}
              periodHeads={
                data.comparePeriod
                  ? {
                      view: { dates: span(data.period), note: `${data.period.days}일 · 칸별 건수` },
                      compare: {
                        dates: span(data.comparePeriod),
                        note: `${data.comparePeriod.days}일 · 증감 A − B`,
                      },
                    }
                  : undefined
              }
            />
          </ChartBlock>
        </div>
      )}
    </DetailSection>
  );
}

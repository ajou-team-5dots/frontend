'use client';

import { useOptimistic } from 'react';

import { RadialHeatmap } from '@/components/charts/matrix/radial-heatmap';
import { DotLineChart } from '@/components/charts/trend/dot-line-chart';
import { FilterChip } from '@/components/controls/filter-chip';
import { ChartBlock } from '@/components/detail/chart-block';
import { DetailSection } from '@/components/detail/detail-section';
import { ScopeToggle } from '@/components/detail/scope-toggle';
import { LegendItem } from '@/components/display/legend-item';
import { StatusUpdating } from '@/components/display/status-updating';
import { InfoTriggerHint } from '@/components/feedback/info-trigger-hint';
import { EmptyState } from '@/components/feedback/state-panel';
import { useSearchParamUpdate } from '@/hooks/use-search-param-update';
import type { DungeonDeathsCardData } from '@/server/data/dungeon-transform';

import { stageLabel } from './dungeon-bins';
import { DUNGEON_SECTIONS, SECTION_CHROME } from './dungeon-layout';
import { scopeText, useSectionScope } from './dungeon-scope';

const { id, title, subtitle, height } = DUNGEON_SECTIONS.deaths;

/** Map stage chips (Figma Field · 지도 단계 1043:15827): stage 1 has no dungeon, always disabled. */
const MAP_CHIPS = [1, 2, 3, 4, 5] as const;

/** Info hint 위치 기준 (dungeon.js footnote: where an event is placed). */
const POSITION_HINT =
  '사건 위치 = 사건 직전 10초 안의 마지막 이동 기록입니다.\n이동 기록은 1초 간격으로 남습니다.';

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
 * death) for one stage. 지도 단계 (mapStage) and the 집계 기간 toggle (deathsScope) call only this
 * section again. Without a stage or a picked map stage the backend shows the stage with the most
 * movement.
 */
export function DungeonDeathsCard({ data, stage, mapStage }: DungeonDeathsCardProps) {
  const scope = useSectionScope('deathsScope', data.scope);
  const [mapPending, update] = useSearchParamUpdate();
  const pending = scope.pending || mapPending;
  // The picked chip shows at once; the maps follow when the section answers.
  const [shownChip, setShownChip] = useOptimistic(data.mapStage);
  const shown = data.mapStage;
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      actionLabel="집계 기간"
      action={<ScopeToggle value={scope.scope} onValueChange={scope.setScope} />}
      status={pending ? <StatusUpdating /> : null}
      busy={pending}
      footnote="고리 = 입구에서의 거리(블록) · 384블록 이상은 지도 아래 건수"
    >
      {data.empty ? (
        <EmptyState height={height - SECTION_CHROME - 20 - 31} />
      ) : (
        <div className="flex items-start gap-ak-24">
          <ChartBlock
            title="단계별 사망 경험 비율"
            subtitle="한 번 이상 사망한 런 ÷ 그 단계 전체 런"
            className="w-165.25 shrink"
          >
            <LegendItem
              label="표본 부족(30런 미만)"
              shape="circle"
              fill="hollow"
              markerClassName="text-ak-viz-emphasis-value"
            />
            <DotLineChart
              label="단계별 사망 경험 비율"
              data={data.stages}
              highlightStage={stageLabel(shown)}
              plotHeight={300}
            />
          </ChartBlock>
          <ChartBlock
            title="입구 기준 이동·교전·사망 위치"
            subtitle={
              <span className="flex items-center gap-ak-8">
                가운데 = 던전 입구 · 위쪽 = 북쪽 · 색 진하기는 지도별 최댓값 기준
                <InfoTriggerHint label="위치 기준" hint={POSITION_HINT} />
              </span>
            }
            // The maps' column keeps room for its content so a narrow screen shrinks the chart on
            // the left instead of overflowing the page. From 2xl it keeps room for the chips and
            // the note on one line (628), so the section is 643 there and 685 at 1440 (the note
            // on its own line, the subtitle on two), the heights its skeleton holds.
            className="min-w-auto flex-1 2xl:min-w-157"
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
              scopeText={`${stageLabel(shown)} · ${scopeText(data.scope, data.period.days)} 합계`}
            />
          </ChartBlock>
        </div>
      )}
    </DetailSection>
  );
}

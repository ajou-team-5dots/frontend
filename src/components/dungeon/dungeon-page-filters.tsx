'use client';

import { useOptimistic } from 'react';
import { useSearchParams } from 'next/navigation';

import { Button } from '@/components/controls/button';
import { HintTooltip } from '@/components/display/tooltip';
import { DetailControlField } from '@/components/detail/detail-controls';
import { Select } from '@/components/filters/select';
import { useSearchParamUpdate } from '@/hooks/use-search-param-update';

import { DUNGEON_STAGES, stageLabel } from './dungeon-bins';
import { DUNGEON_PAGE_PARAMS, OLD_PAGE_PARAMS } from './dungeon-layout';

const ALL_STAGES = 'all';

const STAGE_OPTIONS = [
  { value: ALL_STAGES, label: '전체 단계' },
  ...DUNGEON_STAGES.map((stage) => ({ value: String(stage), label: stageLabel(stage) })),
];

/** Figma Reset hint (Detail Controls Hint=Reset 1433:9560), two sentences on two lines. */
const RESET_HINT =
  '던전 단계·몬스터 표 필터를 처음 상태로 되돌립니다.\n조회 기간과 비교 기간은 그대로입니다.';

interface DungeonPageFiltersProps {
  /** 2~5, undefined = every stage. */
  stage?: number;
}

/**
 * Figma Detail Controls Page=Dungeon (1433:9435) before the Calendar Button: 조건 초기화 (Button
 * Ghost), 12, then Field · 던전 단계 (caption, 8, Select 200). The stage goes to the URL (`stage`);
 * trend · flow · deaths · monsters are asked again (deaths shows its maps for it), players is not.
 * 조건 초기화 clears every page condition (stage, monster table filters; an old URL's section
 * scopes and map stage too) and keeps both periods; it is disabled when
 * all are at their default, and its hint (Hint=Reset, 1433:9478) opens under it, start-aligned.
 */
export function DungeonPageFilters({ stage }: DungeonPageFiltersProps) {
  const searchParams = useSearchParams();
  const [pending, update] = useSearchParamUpdate();
  // The picked stage shows at once; the sections follow when they answer.
  const [shownStage, setShownStage] = useOptimistic(stage);
  const changed = DUNGEON_PAGE_PARAMS.some((name) => searchParams.has(name));

  const changeStage = (value: string) =>
    update(
      // It is also the maps' stage (the 사망 section has no 지도 단계 of its own). An old URL's
      // section scopes and map stage go with the change, as with 조건 초기화.
      (params) => {
        if (value === ALL_STAGES) params.delete('stage');
        else params.set('stage', value);
        OLD_PAGE_PARAMS.forEach((name) => params.delete(name));
      },
      () => setShownStage(value === ALL_STAGES ? undefined : Number(value)),
    );
  // Every page condition goes, and an old URL's section scopes and map stage with them; the two
  // periods stay.
  const reset = () =>
    update(
      (params) =>
        [...DUNGEON_PAGE_PARAMS, ...OLD_PAGE_PARAMS].forEach((name) => params.delete(name)),
      () => setShownStage(undefined),
    );

  return (
    <div aria-busy={pending || undefined} className="flex items-center gap-ak-12">
      <HintTooltip text={RESET_HINT} align="start" disabled={!changed}>
        <Button
          variant="ghost"
          aria-disabled={!changed || undefined}
          onClick={changed ? reset : undefined}
        >
          조건 초기화
        </Button>
      </HintTooltip>
      <DetailControlField label="던전 단계">
        <Select
          label="던전 단계"
          options={STAGE_OPTIONS}
          value={shownStage === undefined ? ALL_STAGES : String(shownStage)}
          onValueChange={changeStage}
        />
      </DetailControlField>
    </div>
  );
}

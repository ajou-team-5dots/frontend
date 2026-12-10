'use client';

import { useOptimistic, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Button } from '@/components/controls/button';
import { HintTooltip } from '@/components/display/tooltip';
import { Select } from '@/components/filters/select';
import { PageHeaderField } from '@/components/layout/page-header';
import { periodParams, screenHref } from '@/lib/screen-links';

import { DUNGEON_STAGES, stageLabel } from './dungeon-bins';
import { DUNGEON_PAGE_PARAMS } from './dungeon-layout';

const ALL_STAGES = 'all';

const STAGE_OPTIONS = [
  { value: ALL_STAGES, label: '전체 단계' },
  ...DUNGEON_STAGES.map((stage) => ({ value: String(stage), label: stageLabel(stage) })),
];

/** Figma Reset hint (1030:4549), two sentences on two lines. */
const RESET_HINT =
  '던전 단계·섹션 집계 기간·몬스터 표 필터를\n처음 상태로 되돌립니다. 조회 기간은 그대로입니다.';

interface DungeonPageFiltersProps {
  /** 2~5, undefined = every stage. */
  stage?: number;
}

/**
 * Figma Page Header Page=Dungeon page filters (328:1216): 던전 단계 Select (200) and 조건 초기화
 * (Button Ghost). The stage goes to the URL (`stage`); trend · flow · deaths · monsters are asked
 * again, players is not. 조건 초기화 clears every page condition (stage, section scopes, map
 * stage, monster table filters) and keeps the view period; it is disabled when all are at their
 * default, and its hint (Hint=Reset, 1030:4540) opens under it, start-aligned.
 */
export function DungeonPageFilters({ stage }: DungeonPageFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  // The picked stage shows at once; the sections follow when they answer.
  const [shownStage, setShownStage] = useOptimistic(stage);
  const changed = DUNGEON_PAGE_PARAMS.some((name) => searchParams.has(name));

  const go = (href: string, optimistic?: () => void) =>
    startTransition(() => {
      optimistic?.();
      router.replace(href, { scroll: false });
    });
  const changeStage = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === ALL_STAGES) params.delete('stage');
    else params.set('stage', value);
    // The map stage only applies to every stage; a chosen stage shows its own map.
    params.delete('mapStage');
    const search = params.toString();
    go(search ? `${pathname}?${search}` : pathname, () =>
      setShownStage(value === ALL_STAGES ? undefined : Number(value)),
    );
  };
  const reset = () =>
    go(screenHref(pathname, periodParams(searchParams)), () => setShownStage(undefined));

  return (
    <div aria-busy={pending || undefined} className="flex items-end gap-ak-16">
      <PageHeaderField label="던전 단계">
        <Select
          label="던전 단계"
          options={STAGE_OPTIONS}
          value={shownStage === undefined ? ALL_STAGES : String(shownStage)}
          onValueChange={changeStage}
        />
      </PageHeaderField>
      <HintTooltip text={RESET_HINT} align="start" disabled={!changed}>
        <Button
          variant="ghost"
          aria-disabled={!changed || undefined}
          onClick={changed ? reset : undefined}
        >
          조건 초기화
        </Button>
      </HintTooltip>
    </div>
  );
}

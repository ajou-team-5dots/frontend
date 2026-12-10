'use client';

import { Select } from '@/components/filters/select';
import { useSearchParamUpdate } from '@/hooks/use-search-param-update';
import type { MonsterPlaceOption } from '@/server/data/monster-transform';

import { ALL_PLACES } from './monster-layout';

interface MonsterPlaceSelectProps {
  /** "all" = every place, "forest:5" = a place. */
  value: string;
  options: readonly MonsterPlaceOption[];
  /**
   * URL names of the place. /monsters/{id}: `area` and `stage`. From a dungeon `placeStage` (the
   * dungeon is the path and every option is one of its stages); `stage` stays the dungeon page's
   * stage, where the breadcrumb goes back to.
   */
  mode: 'place' | 'dungeon-stage';
  /** From a dungeon: the place `stage` alone gives; picking it removes `placeStage`. */
  baseValue?: string;
}

/**
 * Page Header 집계 범위 (Figma Select 291:164, 200 wide): which place the four sections add up.
 * Changing it rewrites the page URL; the sections are called again with the new place (the
 * monster info card is not: it has no place).
 */
export function MonsterPlaceSelect({ value, options, mode, baseValue }: MonsterPlaceSelectProps) {
  const [pending, update] = useSearchParamUpdate();
  return (
    <div aria-busy={pending || undefined}>
      <Select
        label="집계 범위"
        options={options}
        value={value}
        onValueChange={(next) => {
          const [area, stage] = next === ALL_PLACES ? [undefined, undefined] : next.split(':');
          if (mode === 'place') update({ area, stage });
          else update({ placeStage: next === baseValue ? undefined : stage });
        }}
      />
    </div>
  );
}

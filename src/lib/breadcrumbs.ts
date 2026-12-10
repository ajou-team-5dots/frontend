// Breadcrumb levels of the detail screens (Figma Breadcrumb 291:315). Only levels with a screen
// are links (메인, and the dungeon when a monster was opened from it); 던전 · 몬스터 · 분류 are
// Static text until list screens exist. Links keep the view period (screen-links.ts).

import type { BreadcrumbItem } from '@/components/layout/breadcrumb';
import type { DungeonId } from '@/types/screen-api';

import { dungeonHref, homeHref, type PeriodParams } from './screen-links';

/** 메인, linked. */
export const homeCrumb = (period: PeriodParams): BreadcrumbItem => ({
  label: '메인',
  href: homeHref(period),
});

interface DungeonTrailOptions {
  /**
   * The dungeon level links back to the dungeon page (a monster opened from it), on this stage
   * (undefined = every stage). Without it the dungeon is the current page.
   */
  back?: { stage?: number };
}

/**
 * 메인 › 던전 › {던전 이름} (Figma Depth=3). On the dungeon page the name is the current page; a
 * monster page opened from the dungeon passes `back` and adds the monster after it.
 */
export function dungeonTrail(
  dungeon: { id: DungeonId; name: string },
  period: PeriodParams,
  { back }: DungeonTrailOptions = {},
): BreadcrumbItem[] {
  return [
    homeCrumb(period),
    { label: '던전' },
    back
      ? { label: dungeon.name, href: dungeonHref(dungeon.id, period, back.stage) }
      : { label: dungeon.name },
  ];
}

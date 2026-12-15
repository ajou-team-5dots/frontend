'use client';

import { usePathname } from 'next/navigation';

import {
  Sidebar,
  type SidebarDungeon,
  type SidebarMonsterGroup,
} from '@/components/layout/sidebar';
import { usePeriodParams } from '@/hooks/use-period-params';
import { screenHref } from '@/lib/screen-links';

interface SidebarNavProps {
  dungeons: readonly SidebarDungeon[];
  monsterGroups: readonly SidebarMonsterGroup[];
}

const OVERVIEW = { label: '전체 대시보드', href: '/' };

/** A monster opened from a dungeon (/dungeons/{d}/monsters/{id}) is the sidebar's /monsters/{id}. */
const DUNGEON_MONSTER = /^\/dungeons\/[^/]+(\/monsters\/[^/]+)$/;

/** The sidebar item path of the current page. */
export const sidebarPath = (pathname: string) => DUNGEON_MONSTER.exec(pathname)?.[1] ?? pathname;

/**
 * The app's Sidebar, filled from /catalog, with the current page selected. Every item keeps the
 * two periods of the current URL (`to`, `days`, `compareTo`, `compareDays`); the current page's
 * href gets the same periods, so an item is selected when its path is the current path. A
 * monster opened from a dungeon selects that monster's item.
 */
export function SidebarNav({ dungeons, monsterGroups }: SidebarNavProps) {
  const pathname = usePathname();
  const period = usePeriodParams();
  const withPeriod = <T extends { href: string }>(item: T): T => ({
    ...item,
    href: screenHref(item.href, period),
  });
  return (
    <Sidebar
      overview={withPeriod(OVERVIEW)}
      dungeons={dungeons.map(withPeriod)}
      monsterGroups={monsterGroups.map((group) => ({
        ...group,
        monsters: group.monsters.map(withPeriod),
      }))}
      currentHref={screenHref(sidebarPath(pathname), period)}
    />
  );
}

/**
 * Suspense fallback: the empty Sidebar frame. It reads no URL data (path or search params): a
 * fallback is part of the static shell, and URL data there blocks the route (Next "Blocking
 * Route"). The current item shows once SidebarNav replaces it.
 */
export function SidebarNavFallback() {
  return <Sidebar overview={OVERVIEW} dungeons={[]} monsterGroups={[]} />;
}

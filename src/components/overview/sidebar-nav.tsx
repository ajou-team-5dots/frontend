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

/**
 * The app's Sidebar, filled from /catalog, with the current page selected. Every item keeps the
 * view period of the current URL (`to`, `days`); the current page's href gets the same period, so
 * an item is selected when its path is the current path.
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
      currentHref={screenHref(pathname, period)}
    />
  );
}

/** Suspense fallback: the empty Sidebar frame (no search params read here). */
export function SidebarNavFallback() {
  const pathname = usePathname();
  return <Sidebar overview={OVERVIEW} dungeons={[]} monsterGroups={[]} currentHref={pathname} />;
}

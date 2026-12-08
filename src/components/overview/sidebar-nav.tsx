'use client';

import { usePathname } from 'next/navigation';

import {
  Sidebar,
  type SidebarDungeon,
  type SidebarMonsterGroup,
} from '@/components/layout/sidebar';

interface SidebarNavProps {
  dungeons: readonly SidebarDungeon[];
  monsterGroups: readonly SidebarMonsterGroup[];
}

/** The app's Sidebar, filled from /catalog, with the current page selected. */
export function SidebarNav({ dungeons, monsterGroups }: SidebarNavProps) {
  const pathname = usePathname();
  return (
    <Sidebar
      overview={{ label: '전체 대시보드', href: '/' }}
      dungeons={dungeons}
      monsterGroups={monsterGroups}
      currentHref={pathname}
    />
  );
}

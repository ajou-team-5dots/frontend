import { getCatalog } from '@/server/data/catalog';

import { SidebarNav } from './sidebar-nav';

/** Sidebar filled from /catalog. Without the catalog it still shows 전체 대시보드. */
export async function AppSidebar() {
  const catalog = await getCatalog();
  return catalog.ok ? (
    <SidebarNav
      dungeons={catalog.data.sidebar.dungeons}
      monsterGroups={catalog.data.sidebar.monsterGroups}
    />
  ) : (
    <SidebarNav dungeons={[]} monsterGroups={[]} />
  );
}

/** Suspense fallback: the empty Sidebar frame. */
export function AppSidebarFallback() {
  return <SidebarNav dungeons={[]} monsterGroups={[]} />;
}

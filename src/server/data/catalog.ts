import 'server-only';

import type { SidebarDungeon, SidebarMonsterGroup } from '@/components/layout/sidebar';
import type { CatalogDates, CatalogMonster, CatalogResponse, DungeonId } from '@/types/screen-api';

import { CHART_DUNGEON, type DungeonNames } from './overview-transform';
import { getCatalogApi, type ScreenApiResult } from './screen-api';

/** What the app needs from GET /catalog: the data version, the date range and the names. */
export interface CatalogData {
  dataVersion: string;
  dates: CatalogDates;
  dungeonNames: DungeonNames;
  /**
   * Monsters with 30+ encounters by id: name, role, grade and places (20+ encounters, most
   * first). The monster screen names itself and picks its place from here without waiting for
   * GET /monsters/{id}. A Map, not a plain object: the id comes from the URL, and an object
   * would answer `constructor` or `__proto__` with Object's own members.
   */
  monsters: ReadonlyMap<string, CatalogMonster>;
  sidebar: {
    dungeons: SidebarDungeon[];
    monsterGroups: SidebarMonsterGroup[];
  };
}

/** Sidebar monster groups (Figma Sidebar): role → group. Boss summons are left out. */
const MONSTER_GROUPS = [
  { role: 'mob', label: '일반 몬스터', roleLabel: '일반' },
  { role: 'midboss', label: '중간 보스', roleLabel: '중간 보스' },
  { role: 'boss', label: '보스', roleLabel: '보스' },
] as const;

export function toCatalogData(catalog: CatalogResponse): CatalogData {
  const name = (id: DungeonId) => catalog.dungeons.find((dungeon) => dungeon.id === id)?.name ?? id;
  const names: DungeonNames = {
    forest: name('forest'),
    mountain: name('mountain'),
    mine: name('mine'),
    nether: name('nether'),
  };
  return {
    dataVersion: catalog.dataVersion,
    dates: catalog.dates,
    dungeonNames: names,
    monsters: new Map(catalog.monsters.map((monster) => [monster.id, monster])),
    sidebar: {
      dungeons: catalog.dungeons.map((dungeon) => ({
        label: dungeon.name,
        href: `/dungeons/${dungeon.id}`,
        kind: CHART_DUNGEON[dungeon.id],
      })),
      monsterGroups: MONSTER_GROUPS.map((group) => ({
        label: group.label,
        roleLabel: group.roleLabel,
        monsters: catalog.monsters
          .filter((monster) => monster.role === group.role)
          .map((monster) => ({ label: monster.name, href: `/monsters/${monster.id}` })),
      })),
    },
  };
}

/** GET /catalog, re-read every minute (cached in screen-api). */
export async function getCatalog(): Promise<ScreenApiResult<CatalogData>> {
  const result = await getCatalogApi<CatalogResponse>();
  return result.ok ? { ok: true, data: toCatalogData(result.data) } : result;
}

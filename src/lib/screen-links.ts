// Links between screens. The view period (`to`, `days`) follows every link (메인 ↔ 던전 ↔ 몬스터)
// so a screen opens on the period the user was looking at; a card's own controls (`flowScope`,
// `readinessBy` …) do not (SCREEN_API_GUIDE.md 5장 「프론트에서 부르는 법」 3: they are dropped when
// the dungeon or monster changes). Plain module: server pages and client components both use it.

import type { DungeonId } from '@/types/screen-api';

/** The four dungeon ids (SCREEN_API_GUIDE.md 5장 식별자), in /catalog order. */
export const DUNGEON_IDS = ['forest', 'mountain', 'mine', 'nether'] as const satisfies DungeonId[];

/** A URL segment or chart key that is a dungeon id. */
export const isDungeonId = (value: string): value is DungeonId =>
  (DUNGEON_IDS as readonly string[]).includes(value);

/** Query names of the view period, kept on every screen URL. */
export const PERIOD_PARAMS = ['to', 'days'] as const;

/** A page's `searchParams` (server) or `useSearchParams()` (client). */
export type SearchParamsLike =
  URLSearchParams | Readonly<Record<string, string | string[] | undefined>>;

/**
 * `to` and `days` as written in the URL. Not checked here: each page fits them into the data range
 * when it reads them (period.ts), and a link only carries them on. Missing = the page's default.
 */
export interface PeriodParams {
  to?: string;
  days?: string;
}

/** Other query values of a link; undefined values are left out. */
export type LinkQuery = Readonly<Record<string, string | number | undefined>>;

function readParam(search: SearchParamsLike, name: string): string | undefined {
  if (search instanceof URLSearchParams) return search.get(name) ?? undefined;
  const value = search[name];
  return Array.isArray(value) ? value[0] : value;
}

/** The period part of a URL's query. */
export function periodParams(search: SearchParamsLike): PeriodParams {
  return { to: readParam(search, 'to'), days: readParam(search, 'days') };
}

/** `pathname` + the period + `query`, e.g. `/dungeons/forest?to=2026-11-29&days=7&stage=3`. */
export function screenHref(pathname: string, period: PeriodParams, query: LinkQuery = {}): string {
  const params = new URLSearchParams();
  Object.entries({ ...period, ...query }).forEach(([name, value]) => {
    if (value !== undefined && value !== '') params.set(name, String(value));
  });
  const search = params.toString();
  return search ? `${pathname}?${search}` : pathname;
}

/** 메인 (전체 대시보드). */
export const homeHref = (period: PeriodParams) => screenHref('/', period);

/** 던전 상세. No `stage` = every stage. */
export const dungeonHref = (dungeon: DungeonId, period: PeriodParams, stage?: number) =>
  screenHref(`/dungeons/${dungeon}`, period, { stage });

/** 몬스터 상세 from the sidebar, the main screen or search (compared with the same grade). */
export const monsterHref = (monster: string, period: PeriodParams) =>
  screenHref(`/monsters/${encodeURIComponent(monster)}`, period);

/**
 * 몬스터 상세 from a dungeon (compared with the same place). `stage` is the dungeon page's stage
 * (none = every stage); the monster page picks the place by SCREEN_API_GUIDE.md 5장 9번.
 */
export const dungeonMonsterHref = (
  dungeon: DungeonId,
  monster: string,
  period: PeriodParams,
  stage?: number,
) => screenHref(`/dungeons/${dungeon}/monsters/${encodeURIComponent(monster)}`, period, { stage });

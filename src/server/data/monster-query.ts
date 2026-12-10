import 'server-only';

import { z } from 'zod';

import type { DungeonId, MonsterPlace, MonsterPlaceEnc } from '@/types/screen-api';

import type { SearchParamValue } from './period';

// Queries of the monster screen (SCREEN_API_GUIDE.md 5장 「입력 검증」, 「프론트에서 부르는 법」).
// The page URL holds the place (`area`·`stage` on /monsters/{id}, `stage` on the dungeon route)
// and each card's own control under the card's name (`outcomesScope`, `comparisonPeers`,
// `readinessBy` …). They are read here with the backend's rules before any card is called.

const DUNGEON_IDS = ['forest', 'mountain', 'mine', 'nether'] as const satisfies DungeonId[];

export const SCOPES = ['period', 'all'] as const;
export const PEERS = ['grade', 'area'] as const;
export const READINESS_BYS = ['weapon', 'level', 'armor'] as const;

export type CardScope = (typeof SCOPES)[number];
export type ComparisonPeers = (typeof PEERS)[number];
export type ReadinessDimension = (typeof READINESS_BYS)[number];

/** Same id rule as the backend; a well-formed id that does not exist is a 404 from the API. */
export const monsterIdSchema = z.string().regex(/^[a-z0-9_]{1,64}$/);

const areaSchema = z.enum(['field', 'unknown', ...DUNGEON_IDS]);

/** A place: `field` is stage 0, `unknown` stage 1, a dungeon stage 2–5 (backend rule). */
export const placeSchema = z
  .object({ area: areaSchema, stage: z.number().int() })
  .refine(({ area, stage }) => {
    if (area === 'field') return stage === 0;
    if (area === 'unknown') return stage === 1;
    return stage >= 2 && stage <= 5;
  });

const STAGE_TEXT = /^\d$/;
const firstValue = (value: SearchParamValue) => (Array.isArray(value) ? value[0] : value);

/** A stage written in the URL ("3"), or undefined. */
function stageOf(value: SearchParamValue): number | undefined {
  const text = firstValue(value);
  return text !== undefined && STAGE_TEXT.test(text) ? Number(text) : undefined;
}

function pick<T extends string>(values: readonly T[], value: SearchParamValue): T | undefined {
  const text = firstValue(value);
  return values.find((item) => item === text);
}

/**
 * The place of /monsters/{id}: `area` and `stage` from the URL, or null (every place) when either
 * is missing or the pair is not a place the API takes.
 */
export function parsePlaceParams(
  params: Readonly<Record<string, SearchParamValue>>,
): MonsterPlace | null {
  const parsed = placeSchema.safeParse({
    area: firstValue(params.area),
    stage: stageOf(params.stage),
  });
  return parsed.success ? parsed.data : null;
}

/** A dungeon page's stage (2–5) in the URL, or undefined (every stage). */
export function parseDungeonStage(value: SearchParamValue): number | undefined {
  const stage = stageOf(value);
  return stage !== undefined && stage >= 2 && stage <= 5 ? stage : undefined;
}

/**
 * The place of /dungeons/{dungeonId}/monsters/{id} (SCREEN_API_GUIDE.md 5장 9번). A stage in
 * the URL is that stage. Without one (the dungeon on 전체) the monster's stage with the most
 * encounters in this dungeon over all days (20 or more), or null (every place) when it has none
 * there. `places` come most encounters first (/catalog and GET /monsters/{id} both); with `enc`
 * the largest wins, and the first match wins a tie, as in the reference (period.js picks the
 * first maximum).
 */
export function resolveDungeonPlace(
  dungeon: DungeonId,
  stage: number | undefined,
  places: readonly (MonsterPlace | MonsterPlaceEnc)[],
): MonsterPlace | null {
  if (stage !== undefined) return { area: dungeon, stage };
  const here = places.filter((place) => place.area === dungeon);
  if (here.length === 0) return null;
  const encOf = (place: MonsterPlace | MonsterPlaceEnc) => ('enc' in place ? place.enc : 0);
  const top = here.reduce((best, place) => (encOf(place) > encOf(best) ? place : best));
  return { area: top.area, stage: top.stage };
}

/**
 * A place from a /monsters URL, kept only when the monster was fought there (its 20+ places):
 * any other place would only answer zeros, and every such pair would be one more cached call.
 * Otherwise null (every place).
 */
export function placeAmong(
  place: MonsterPlace | null,
  places: readonly MonsterPlace[],
): MonsterPlace | null {
  if (place == null) return null;
  return places.some((item) => item.area === place.area && item.stage === place.stage)
    ? place
    : null;
}

/** Card controls of the monster screen, from the page URL. */
export interface MonsterControls {
  outcomesScope: CardScope;
  comparisonScope: CardScope;
  comparisonPeers: ComparisonPeers;
  readinessScope: CardScope;
  readinessBy: ReadinessDimension;
  abilitiesScope: CardScope;
}

/** URL names of the card controls (all dropped when the monster changes). */
export const CONTROL_PARAMS = [
  'outcomesScope',
  'comparisonScope',
  'comparisonPeers',
  'readinessScope',
  'readinessBy',
  'abilitiesScope',
] as const satisfies (keyof MonsterControls)[];

/**
 * Card controls from the URL; a missing or unknown value is the default. The comparison group
 * defaults to the same grade from the sidebar, the main screen and search, and to the same place
 * when the monster was opened from a dungeon (`defaultPeers`).
 */
export function parseMonsterControls(
  params: Readonly<Record<string, SearchParamValue>>,
  defaultPeers: ComparisonPeers,
): MonsterControls {
  return {
    outcomesScope: pick(SCOPES, params.outcomesScope) ?? 'period',
    comparisonScope: pick(SCOPES, params.comparisonScope) ?? 'period',
    comparisonPeers: pick(PEERS, params.comparisonPeers) ?? defaultPeers,
    readinessScope: pick(SCOPES, params.readinessScope) ?? 'period',
    readinessBy: pick(READINESS_BYS, params.readinessBy) ?? 'weapon',
    abilitiesScope: pick(SCOPES, params.abilitiesScope) ?? 'period',
  };
}

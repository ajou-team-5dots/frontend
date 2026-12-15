import 'server-only';

import { z } from 'zod';

import type {
  MonsterAbilitiesResponse,
  MonsterComparisonResponse,
  MonsterInfoResponse,
  MonsterOutcomesResponse,
  MonsterPlace,
  MonsterReadinessResponse,
} from '@/types/screen-api';

import {
  type ComparisonPeers,
  monsterIdSchema,
  PEERS,
  placeSchema,
  READINESS_BYS,
  type ReadinessDimension,
} from './monster-query';
import {
  type MonsterAbilitiesData,
  type MonsterComparisonData,
  type MonsterInfoData,
  type MonsterKpi,
  type MonsterOutcomesData,
  type MonsterReadinessData,
  toAbilitiesCard,
  toComparisonCard,
  toMonsterInfo,
  toMonsterKpis,
  toOutcomesCard,
  toReadinessCard,
} from './monster-transform';
import type { DungeonNames } from './overview-transform';
import { difficultyQuerySchema, periodQuerySchema } from './period';
import { getScreenApi, INVALID_QUERY, mapResult, type ScreenApiResult } from './screen-api';

// One function per monster card (SCREEN_API_GUIDE.md 5장: 카드 하나 = 호출 하나), the same steps
// as overview.ts: an args interface with only that card's values (+ v), a zod check of the query,
// getScreenApi (cached, tagged 'screen-data', failures not kept), mapResult with a pure
// transform. The page reads the URL once and passes each card only what it uses, so changing one
// card's control calls that card alone. Every card adds up the view period (`scope` is never sent:
// the sections' 조회 기간 | 전체 날짜 toggles are gone, Figma 309:209).

/** GET /monsters/{monsterId}: no period. */
export interface MonsterInfoArgs {
  monsterId: string;
  v: string;
}

/** A card over the view period at a place (null = every place). */
export interface MonsterCardArgs {
  monsterId: string;
  to: string;
  days: number;
  /** dataVersion from /catalog. */
  v: string;
  place: MonsterPlace | null;
  /**
   * The compare period B (SCREEN_API_GUIDE.md 5장 「비교 기간」), both or neither; without them the
   * backend compares with the same days right before the view. Sent by the outcomes, readiness and
   * abilities cards only (다른 몬스터와의 차이 and the KPIs are the view's).
   */
  compareTo?: string;
  compareDays?: number;
}

export interface MonsterComparisonArgs extends MonsterCardArgs {
  peers: ComparisonPeers;
}

export interface MonsterReadinessArgs extends MonsterCardArgs {
  by: ReadinessDimension;
}

const cardQuerySchema = periodQuerySchema
  .extend({
    monsterId: monsterIdSchema,
    place: placeSchema.nullable(),
    peers: z.enum(PEERS).optional(),
    by: z.enum(READINESS_BYS).optional(),
    compareTo: difficultyQuerySchema.shape.compareTo,
    compareDays: difficultyQuerySchema.shape.compareDays,
  })
  .refine((query) => (query.compareTo === undefined) === (query.compareDays === undefined), {
    path: ['compareTo'],
  });

type CardQuery = z.infer<typeof cardQuerySchema>;

/** GET /monsters/{monsterId}: the id and the data version, same rules as the cards. */
const infoQuerySchema = z.object({
  monsterId: monsterIdSchema,
  v: periodQuerySchema.shape.v.unwrap(),
});

/** The checked query, or null when the backend would answer 400. */
function checked(args: MonsterCardArgs & Partial<Record<'peers' | 'by', string>>) {
  const parsed = cardQuerySchema.safeParse(args);
  return parsed.success ? parsed.data : null;
}

/** API query of a card: the view, the place (`area`+`stage`, none = every place), the version. */
const baseQuery = ({ to, days, v, place }: CardQuery) => ({
  to,
  days,
  area: place?.area,
  stage: place?.stage,
  v,
});

/** A card's query with the compare period B (outcomes, readiness, abilities). */
const comparedQuery = (query: CardQuery) => ({
  ...baseQuery(query),
  compareTo: query.compareTo,
  compareDays: query.compareDays,
});

const path = (monsterId: string, card = '') =>
  `/monsters/${encodeURIComponent(monsterId)}${card ? `/${card}` : ''}`;

/** 기본 정보 카드 (GET /monsters/{monsterId}): codex, drops, places. */
export async function getMonsterInfo(
  args: MonsterInfoArgs,
  names: DungeonNames,
): Promise<ScreenApiResult<MonsterInfoData>> {
  if (!infoQuerySchema.safeParse(args).success) return INVALID_QUERY;
  const result = await getScreenApi<MonsterInfoResponse>(path(args.monsterId), { v: args.v });
  return mapResult(result, (data) => toMonsterInfo(data, names));
}

/** GET /monsters/{id}/outcomes: the KPI row and the outcomes card share this one cached call. */
async function getOutcomes(
  args: MonsterCardArgs,
): Promise<ScreenApiResult<MonsterOutcomesResponse>> {
  const query = checked(args);
  if (!query) return INVALID_QUERY;
  return getScreenApi<MonsterOutcomesResponse>(
    path(args.monsterId, 'outcomes'),
    comparedQuery(query),
  );
}

/** 핵심 숫자 3개: `outcomes.summary`, always the view period. */
export async function getMonsterKpis(
  args: MonsterCardArgs,
): Promise<ScreenApiResult<MonsterKpi[]>> {
  return mapResult(await getOutcomes(args), toMonsterKpis);
}

/** 전투 결과와 최근 변화. */
export async function getOutcomesCard(
  args: MonsterCardArgs,
): Promise<ScreenApiResult<MonsterOutcomesData>> {
  return mapResult(await getOutcomes(args), toOutcomesCard);
}

/** Role and grade of the monster, for the comparison caption ("일반 · 강함(고대의) 몬스터의 …"). */
export interface RoleGrade {
  role: string | null;
  grade: string | null;
}

/** 다른 몬스터와의 차이. The same-place group compares at this monster's place (meArea·meStage). */
export async function getComparisonCard(
  args: MonsterComparisonArgs,
  monster: RoleGrade,
  names: DungeonNames,
): Promise<ScreenApiResult<MonsterComparisonData>> {
  const query = checked(args);
  if (!query) return INVALID_QUERY;
  const result = await getScreenApi<MonsterComparisonResponse>(path(args.monsterId, 'comparison'), {
    ...baseQuery(query),
    peers: query.peers,
  });
  return mapResult(result, (data) => toComparisonCard(data, monster, names));
}

/** 플레이어의 준비 상태와 전투 결과. */
export async function getReadinessCard(
  args: MonsterReadinessArgs,
): Promise<ScreenApiResult<MonsterReadinessData>> {
  const query = checked(args);
  if (!query) return INVALID_QUERY;
  const result = await getScreenApi<MonsterReadinessResponse>(path(args.monsterId, 'readiness'), {
    ...comparedQuery(query),
    by: query.by,
  });
  return mapResult(result, toReadinessCard);
}

/** 공격 패턴별 부담. */
export async function getAbilitiesCard(
  args: MonsterCardArgs,
): Promise<ScreenApiResult<MonsterAbilitiesData>> {
  const query = checked(args);
  if (!query) return INVALID_QUERY;
  const result = await getScreenApi<MonsterAbilitiesResponse>(
    path(args.monsterId, 'abilities'),
    comparedQuery(query),
  );
  return mapResult(result, toAbilitiesCard);
}

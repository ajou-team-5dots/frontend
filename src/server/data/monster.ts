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
  type CardScope,
  type ComparisonPeers,
  monsterIdSchema,
  PEERS,
  placeSchema,
  READINESS_BYS,
  type ReadinessDimension,
  SCOPES,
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
import { periodQuerySchema } from './period';
import { getScreenApi, INVALID_QUERY, mapResult, type ScreenApiResult } from './screen-api';

// One function per monster card (SCREEN_API_GUIDE.md 5장: 카드 하나 = 호출 하나), the same steps
// as overview.ts: an args interface with only that card's values (+ v), a zod check of the query,
// getScreenApi (cached, tagged 'screen-data', failures not kept), mapResult with a pure
// transform. The page reads the URL once and passes each card only what it uses, so changing one
// card's control calls that card alone.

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
}

export interface MonsterScopeArgs extends MonsterCardArgs {
  scope: CardScope;
}

export interface MonsterComparisonArgs extends MonsterScopeArgs {
  peers: ComparisonPeers;
}

export interface MonsterReadinessArgs extends MonsterScopeArgs {
  by: ReadinessDimension;
}

const cardQuerySchema = periodQuerySchema.extend({
  monsterId: monsterIdSchema,
  place: placeSchema.nullable(),
  scope: z.enum(SCOPES).optional(),
  peers: z.enum(PEERS).optional(),
  by: z.enum(READINESS_BYS).optional(),
});

type CardQuery = z.infer<typeof cardQuerySchema>;

/** GET /monsters/{monsterId}: the id and the data version, same rules as the cards. */
const infoQuerySchema = z.object({
  monsterId: monsterIdSchema,
  v: periodQuerySchema.shape.v.unwrap(),
});

/** The checked query, or null when the backend would answer 400. */
function checked(args: MonsterCardArgs & Partial<Record<'scope' | 'peers' | 'by', string>>) {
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

async function getOutcomes(
  args: MonsterScopeArgs,
): Promise<ScreenApiResult<MonsterOutcomesResponse>> {
  const query = checked(args);
  if (!query) return INVALID_QUERY;
  const { scope } = query;
  // `scope` is left out when it is the default, so the KPI row (always the view) and the card on
  // 조회 기간 share one cached call.
  return getScreenApi<MonsterOutcomesResponse>(path(args.monsterId, 'outcomes'), {
    ...baseQuery(query),
    scope: scope === 'all' ? 'all' : undefined,
  });
}

/** 핵심 숫자 3개: `outcomes.summary`, always the view period. */
export async function getMonsterKpis(
  args: MonsterCardArgs,
): Promise<ScreenApiResult<MonsterKpi[]>> {
  return mapResult(await getOutcomes({ ...args, scope: 'period' }), toMonsterKpis);
}

/**
 * 전투 결과와 최근 변화. `scope` applies to the duration and unkilled-end charts only;
 * `allDays` (days with data, /catalog) names their days on 전체 날짜.
 */
export async function getOutcomesCard(
  args: MonsterScopeArgs,
  allDays: number,
): Promise<ScreenApiResult<MonsterOutcomesData>> {
  return mapResult(await getOutcomes(args), (data) => toOutcomesCard(data, allDays));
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
    scope: query.scope,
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
    ...baseQuery(query),
    scope: query.scope,
    by: query.by,
  });
  return mapResult(result, toReadinessCard);
}

/** 공격 패턴별 부담. */
export async function getAbilitiesCard(
  args: MonsterScopeArgs,
): Promise<ScreenApiResult<MonsterAbilitiesData>> {
  const query = checked(args);
  if (!query) return INVALID_QUERY;
  const result = await getScreenApi<MonsterAbilitiesResponse>(path(args.monsterId, 'abilities'), {
    ...baseQuery(query),
    scope: query.scope,
  });
  return mapResult(result, toAbilitiesCard);
}

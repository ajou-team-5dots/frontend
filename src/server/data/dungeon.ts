import 'server-only';

import { z } from 'zod';

import type {
  DungeonDeathsResponse,
  DungeonFlowResponse,
  DungeonId,
  DungeonMonstersResponse,
  DungeonPlayersResponse,
  DungeonTrendResponse,
  Scope,
} from '@/types/screen-api';

import {
  type DungeonDeathsCardData,
  type DungeonFlowCardData,
  type DungeonMonstersCardData,
  type DungeonPlayersCardData,
  type DungeonTrendCardData,
  toDungeonDeathsCard,
  toDungeonFlowCard,
  toDungeonMonstersCard,
  toDungeonPlayersCard,
  toDungeonTrendCard,
} from './dungeon-transform';
import { periodQuerySchema, type SearchParamValue } from './period';
import { getScreenApi, INVALID_QUERY, mapResult, type ScreenApiResult } from './screen-api';

// One function per dungeon card (SCREEN_API_GUIDE.md 5장: 카드 하나 = 호출 하나). The page reads
// the URL once and passes each card only the values it uses, so a control inside one card (its
// scope, the map stage) changes only that card's cache key: the others are not asked again. The
// stage changes trend · flow · deaths · monsters, not players.

const DUNGEON_IDS = ['forest', 'mountain', 'mine', 'nether'] as const satisfies DungeonId[];
const stage = z.number().int().min(2).max(5);
const scope = z.enum(['period', 'all']);

/** Query of the dungeon card paths (backend zod: stage and mapStage 2~5, scope period|all). */
export const dungeonQuerySchema = periodQuerySchema.extend({
  dungeon: z.enum(DUNGEON_IDS),
  stage: stage.optional(),
  scope: scope.optional(),
  mapStage: stage.optional(),
});

// ---------- page URL ----------

/** Scope query name of each card in the page URL (5장 「프론트에서 부르는 법」 3). */
export const DUNGEON_SCOPE_PARAMS = {
  players: 'playersScope',
  flow: 'flowScope',
  deaths: 'deathsScope',
  monsters: 'monstersScope',
} as const;

export type DungeonScopeCard = keyof typeof DUNGEON_SCOPE_PARAMS;

export interface DungeonPageState {
  /** 2~5, undefined = every stage. */
  stage?: number;
  scopes: Record<DungeonScopeCard, Scope>;
  /** The map's stage when every stage is shown; undefined = the one with the most movement. */
  mapStage?: number;
}

const first = (value: SearchParamValue) => (Array.isArray(value) ? value[0] : value);
const stageParam = z
  .string()
  .regex(/^[2-5]$/)
  .transform(Number);

const readStage = (value: SearchParamValue) => {
  const parsed = stageParam.safeParse(first(value));
  return parsed.success ? parsed.data : undefined;
};
const readScope = (value: SearchParamValue): Scope => (first(value) === 'all' ? 'all' : 'period');

/** The dungeon page's own values in the URL; anything else falls back to the default. */
export function resolveDungeonState(
  params: Readonly<Record<string, SearchParamValue>>,
): DungeonPageState {
  return {
    stage: readStage(params.stage),
    scopes: {
      players: readScope(params[DUNGEON_SCOPE_PARAMS.players]),
      flow: readScope(params[DUNGEON_SCOPE_PARAMS.flow]),
      deaths: readScope(params[DUNGEON_SCOPE_PARAMS.deaths]),
      monsters: readScope(params[DUNGEON_SCOPE_PARAMS.monsters]),
    },
    mapStage: readStage(params.mapStage),
  };
}

// ---------- cards ----------

export interface DungeonCardArgs {
  dungeon: DungeonId;
  to: string;
  days: number;
  /** dataVersion from /catalog. */
  v: string;
}

export interface DungeonStageArgs extends DungeonCardArgs {
  stage?: number;
}

export interface DungeonScopeArgs extends DungeonCardArgs {
  scope: Scope;
}

export interface DungeonScopeStageArgs extends DungeonScopeArgs {
  stage?: number;
}

export interface DungeonDeathsArgs extends DungeonScopeStageArgs {
  /** Only when `stage` is undefined (the backend ignores it otherwise). */
  mapStage?: number;
}

async function getDungeonApi<T>(
  card: 'trend' | 'players' | 'flow' | 'deaths' | 'monsters',
  args: DungeonCardArgs & { stage?: number; scope?: Scope; mapStage?: number },
): Promise<ScreenApiResult<T>> {
  const query = dungeonQuerySchema.safeParse(args);
  if (!query.success) return INVALID_QUERY;
  const { dungeon, to, days, v, ...rest } = query.data;
  return getScreenApi<T>(`/dungeons/${dungeon}/${card}`, {
    to,
    days,
    stage: rest.stage,
    scope: rest.scope,
    mapStage: rest.stage === undefined ? rest.mapStage : undefined,
    v,
  });
}

/** 던전의 최근 변화 (no scope: always the view, filled back to 7 days). */
export async function getDungeonTrendCard(
  args: DungeonStageArgs,
): Promise<ScreenApiResult<DungeonTrendCardData>> {
  return mapResult(await getDungeonApi<DungeonTrendResponse>('trend', args), toDungeonTrendCard);
}

/** 입장한 플레이어 (every stage's rows; the stage does not change it). */
export async function getDungeonPlayersCard(
  args: DungeonScopeArgs,
): Promise<ScreenApiResult<DungeonPlayersCardData>> {
  return mapResult(
    await getDungeonApi<DungeonPlayersResponse>('players', args),
    toDungeonPlayersCard,
  );
}

/** 활동과 전투 흐름. */
export async function getDungeonFlowCard(
  args: DungeonScopeStageArgs,
): Promise<ScreenApiResult<DungeonFlowCardData>> {
  return mapResult(await getDungeonApi<DungeonFlowResponse>('flow', args), toDungeonFlowCard);
}

/** 사망이 집중된 조건과 공간. */
export async function getDungeonDeathsCard(
  args: DungeonDeathsArgs,
): Promise<ScreenApiResult<DungeonDeathsCardData>> {
  return mapResult(await getDungeonApi<DungeonDeathsResponse>('deaths', args), toDungeonDeathsCard);
}

/** 몬스터별 점검. */
export async function getDungeonMonstersCard(
  args: DungeonScopeStageArgs,
): Promise<ScreenApiResult<DungeonMonstersCardData>> {
  return mapResult(
    await getDungeonApi<DungeonMonstersResponse>('monsters', args),
    toDungeonMonstersCard,
  );
}

import 'server-only';

import { z } from 'zod';

import { DUNGEON_IDS } from '@/lib/screen-links';

import type {
  DungeonDeathsResponse,
  DungeonFlowResponse,
  DungeonId,
  DungeonMonstersResponse,
  DungeonPlayersResponse,
  DungeonTrendResponse,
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
// the URL once and passes each card only the values it uses, so a control inside one card (the
// map stage) changes only that card's cache key: the others are not asked again. The stage
// changes trend · flow · deaths · monsters, not players. Every card adds up the view period: the
// sections' 조회 기간 | 전체 날짜 toggles are gone (Figma 309:101), so `scope` is never sent and
// the backend uses its default (`period`).

const stage = z.number().int().min(2).max(5);

/**
 * Query of the dungeon card paths (backend zod: stage and mapStage 2~5; compareTo and
 * compareDays come together or not at all, SCREEN_API_GUIDE.md 5장 「비교 기간」).
 */
export const dungeonQuerySchema = periodQuerySchema
  .extend({
    dungeon: z.enum(DUNGEON_IDS),
    stage: stage.optional(),
    mapStage: stage.optional(),
    compareTo: periodQuerySchema.shape.to.optional(),
    compareDays: periodQuerySchema.shape.days.optional(),
  })
  .refine((query) => (query.compareTo === undefined) === (query.compareDays === undefined), {
    path: ['compareTo'],
  });

// ---------- page URL ----------

export interface DungeonPageState {
  /** 2~5, undefined = every stage. */
  stage?: number;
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
/**
 * The dungeon page's own values in the URL; anything else falls back to the default. An old URL's
 * section scopes (playersScope …) are ignored.
 */
export function resolveDungeonState(
  params: Readonly<Record<string, SearchParamValue>>,
): DungeonPageState {
  return { stage: readStage(params.stage), mapStage: readStage(params.mapStage) };
}

// ---------- cards ----------

export interface DungeonCardArgs {
  dungeon: DungeonId;
  to: string;
  days: number;
  /**
   * The compare period B picked in the URL (both or neither). Without them the backend compares
   * the same number of days right before the view.
   */
  compareTo?: string;
  compareDays?: number;
  /** dataVersion from /catalog. */
  v: string;
}

export interface DungeonStageArgs extends DungeonCardArgs {
  stage?: number;
}

export interface DungeonDeathsArgs extends DungeonStageArgs {
  /** Only when `stage` is undefined (the backend ignores it otherwise). */
  mapStage?: number;
}

async function getDungeonApi<T>(
  card: 'trend' | 'players' | 'flow' | 'deaths' | 'monsters',
  args: DungeonCardArgs & { stage?: number; mapStage?: number },
): Promise<ScreenApiResult<T>> {
  const query = dungeonQuerySchema.safeParse(args);
  if (!query.success) return INVALID_QUERY;
  const { dungeon, to, days, v, compareTo, compareDays, ...rest } = query.data;
  return getScreenApi<T>(`/dungeons/${dungeon}/${card}`, {
    to,
    days,
    compareTo,
    compareDays,
    stage: rest.stage,
    mapStage: rest.stage === undefined ? rest.mapStage : undefined,
    v,
  });
}

/** 던전의 최근 변화 (the view, filled back to 7 days). */
export async function getDungeonTrendCard(
  args: DungeonStageArgs,
): Promise<ScreenApiResult<DungeonTrendCardData>> {
  return mapResult(await getDungeonApi<DungeonTrendResponse>('trend', args), toDungeonTrendCard);
}

/** 입장한 플레이어 (every stage's rows; the stage does not change it). */
export async function getDungeonPlayersCard(
  args: DungeonCardArgs,
): Promise<ScreenApiResult<DungeonPlayersCardData>> {
  return mapResult(
    await getDungeonApi<DungeonPlayersResponse>('players', args),
    toDungeonPlayersCard,
  );
}

/** 활동과 전투 흐름. */
export async function getDungeonFlowCard(
  args: DungeonStageArgs,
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
  args: DungeonStageArgs,
): Promise<ScreenApiResult<DungeonMonstersCardData>> {
  return mapResult(
    await getDungeonApi<DungeonMonstersResponse>('monsters', args),
    toDungeonMonstersCard,
  );
}

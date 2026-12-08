import 'server-only';

import type { DifficultyResponse, OverviewResponse } from '@/types/screen-api';

import {
  type DifficultyCardData,
  type DungeonNames,
  type PlayCardData,
  type ProgressCardData,
  type TrendCardData,
  toDifficultyCard,
  toPlayCard,
  toProgressCard,
  toTrendCard,
} from './overview-transform';
import { difficultyQuerySchema, periodQuerySchema } from './period';
import { getScreenApi, INVALID_QUERY, mapResult, type ScreenApiResult } from './screen-api';

// One function per overview card (SCREEN_API_GUIDE.md 5장: 카드 하나 = 호출 하나). The page
// passes each card only the values it needs. Trend, progress and play share GET /overview: the
// cached call has the same key, so the backend is asked once per period and data version.
//
// The dungeon and monster screens follow the same steps in their own file (dungeon.ts,
// monster.ts): an args interface with only that card's values (+ v), a zod schema for the query
// (period.ts), getScreenApi(path, query) (cached, tagged 'screen-data', failures not kept),
// mapResult with a pure transform (unit tested on a real response), INVALID_QUERY on a bad query.

export interface PeriodArgs {
  to: string;
  days: number;
  /** dataVersion from /catalog. */
  v: string;
}

export interface DifficultyArgs extends PeriodArgs {
  compareTo?: string;
  compareDays?: number;
}

async function getOverview(args: PeriodArgs): Promise<ScreenApiResult<OverviewResponse>> {
  const query = periodQuerySchema.safeParse(args);
  if (!query.success) return INVALID_QUERY;
  const { to, days, v } = query.data;
  return getScreenApi<OverviewResponse>('/overview', { to, days, v });
}

/** 던전별 전투 추이. */
export async function getTrendCard(args: PeriodArgs): Promise<ScreenApiResult<TrendCardData>> {
  return mapResult(await getOverview(args), (data) => toTrendCard(data.trend));
}

/** 처치 · 채집 진행 현황. */
export async function getProgressCard(
  args: PeriodArgs,
): Promise<ScreenApiResult<ProgressCardData>> {
  return mapResult(await getOverview(args), (data) => toProgressCard(data.progress));
}

/** 던전별 플레이 양상. Dungeon names come from /catalog (the API gives ids only). */
export async function getPlayCard(
  args: PeriodArgs,
  names: DungeonNames,
): Promise<ScreenApiResult<PlayCardData>> {
  return mapResult(await getOverview(args), (data) => toPlayCard(data, names));
}

/** 특정 기간과 달라진 난이도. Without compareTo/compareDays the backend compares the days before. */
export async function getDifficultyCard(
  args: DifficultyArgs,
  names: DungeonNames,
): Promise<ScreenApiResult<DifficultyCardData>> {
  const query = difficultyQuerySchema.safeParse(args);
  if (!query.success) return INVALID_QUERY;
  const { to, days, v, compareTo, compareDays } = query.data;
  const result = await getScreenApi<DifficultyResponse>('/overview/difficulty', {
    to,
    days,
    compareTo,
    compareDays,
    v,
  });
  return mapResult(result, (data) => toDifficultyCard(data, names));
}

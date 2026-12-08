import 'server-only';

import type { DifficultyResponse, OverviewResponse } from '@/types/screen-api';

import type { GroupedStackDatum } from '@/components/charts/composition/grouped-stacked-column-stacks';
import {
  type DifficultyCardData,
  type DungeonNames,
  type PlayCardData,
  type TrendCardData,
  toDifficultyCard,
  toPlayCard,
  toProgressCard,
  toTrendCard,
} from './overview-transform';
import { difficultyQuerySchema, periodQuerySchema } from './period';
import { getScreenApi, type ScreenApiResult } from './screen-api';

// One function per overview card (SCREEN_API_GUIDE.md 5장: 카드 하나 = 호출 하나). The page
// passes each card only the values it needs. Trend, progress and play share GET /overview: the
// cached call has the same key, so the backend is asked once per period and data version.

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

const invalidQuery = {
  ok: false,
  error: { kind: 'bad-request', status: null, retryAfter: null },
} as const;

const mapResult = <T, U>(result: ScreenApiResult<T>, map: (data: T) => U): ScreenApiResult<U> =>
  result.ok ? { ok: true, data: map(result.data) } : result;

async function getOverview(args: PeriodArgs): Promise<ScreenApiResult<OverviewResponse>> {
  const query = periodQuerySchema.safeParse(args);
  if (!query.success) return invalidQuery;
  const { to, days, v } = query.data;
  return getScreenApi<OverviewResponse>('/overview', { to, days, v });
}

/** 던전별 전투 추이. */
export async function getTrendCard(args: PeriodArgs): Promise<ScreenApiResult<TrendCardData>> {
  return mapResult(await getOverview(args), (data) => toTrendCard(data.trend));
}

/** 처치 · 수집 진행 현황. */
export async function getProgressCard(
  args: PeriodArgs,
): Promise<ScreenApiResult<GroupedStackDatum[]>> {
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
  if (!query.success) return invalidQuery;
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

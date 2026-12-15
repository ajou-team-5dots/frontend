import 'server-only';

import { DUNGEON_SERIES, LOW_SAMPLE_MIN } from '@/components/charts/parts/chart-config';
import {
  GATHER_STACK,
  KILL_STACK,
  type GroupedStackDatum,
} from '@/components/charts/composition/grouped-stacked-column-stacks';
import type { CategoricalShareRow } from '@/components/charts/composition/categorical-share-bar-chart';
import { type ChangeCell, diffCellOf } from '@/components/charts/matrix/change-heatmap-table';
import type { ChartPatch } from '@/components/charts/trend/chart-patch';
import type { DungeonKey, DungeonTrendDatum } from '@/components/charts/trend/multi-line-chart';
import type {
  DifficultyCell,
  DifficultyMetric,
  DifficultyResponse,
  DungeonId,
  OverviewResponse,
  PatchEvent,
  Period,
} from '@/types/screen-api';

// Backend responses → the props the overview cards need. Pure functions (unit tested with real
// responses). Value rules follow the analysis dashboard (dashboard_v3/frontend/home.js):
// counts are per day as they come, the death rate is that day's value, a missing value is "–"
// (no point, no segment), and samples under 30 are marked.

export const DUNGEON_IDS = ['forest', 'mountain', 'mine', 'nether'] as const satisfies DungeonId[];

/** The chart parts call the mountain dungeon "rock" (Figma token viz/dungeon/rock). */
export const CHART_DUNGEON: Record<DungeonId, DungeonKey> = {
  forest: 'forest',
  mountain: 'rock',
  mine: 'mine',
  nether: 'nether',
};

export type DungeonNames = Readonly<Record<DungeonId, string>>;

/** "2026-11-23" → "11/23", the date label of the chart axes and tooltips. */
export const toAxisDate = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(8, 10)}`;

/** "2026-11-23" → "11.23", the date text of the period filters (Figma "11.23 – 11.29"). */
export const toDotDate = (iso: string) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;

// ---------- 던전별 전투 추이 ----------

export type TrendMetric = 'enc' | 'runs' | 'death';

export interface TrendCardData {
  /** One series set per metric of the card's segmented control. */
  metrics: Record<TrendMetric, DungeonTrendDatum[]>;
  patches: ChartPatch[];
  /** No encounter and no run in any dungeon on any day: the card shows the empty state. */
  empty: boolean;
}

/** Patches inside the axis, as dashed lines ("패치 11/17"); the label text stays in the title. */
export function toChartPatches(events: readonly PatchEvent[]): ChartPatch[] {
  return events.map((event) => ({
    date: toAxisDate(event.date),
    label: `패치 ${toAxisDate(event.date)}`,
  }));
}

export function toTrendCard(trend: OverviewResponse['trend']): TrendCardData {
  const series = (metric: TrendMetric): DungeonTrendDatum[] =>
    trend.days.map((day, i) => {
      const values: DungeonTrendDatum['values'] = {};
      const samples: NonNullable<DungeonTrendDatum['samples']> = {};
      DUNGEON_IDS.forEach((id) => {
        const kind = trend.kinds[id];
        const value = metric === 'death' ? kind.death[i] : kind[metric][i];
        // null (a day without encounters) draws no point: it is "–", not 0.
        if (value != null) values[CHART_DUNGEON[id]] = value;
        // Hollow points mark days under 30 encounters, on the death rate only (home.js).
        if (metric === 'death') {
          const [, encounters] = kind.deathN[i];
          samples[CHART_DUNGEON[id]] = encounters;
        }
      });
      return metric === 'death'
        ? { date: toAxisDate(day), values, samples }
        : { date: toAxisDate(day), values };
    });
  return {
    metrics: { enc: series('enc'), runs: series('runs'), death: series('death') },
    patches: toChartPatches(trend.events),
    empty: DUNGEON_IDS.every(
      (id) =>
        trend.kinds[id].enc.every((n) => n === 0) && trend.kinds[id].runs.every((n) => n === 0),
    ),
  };
}

// ---------- 처치 · 채집 진행 현황 ----------

export interface ProgressCardData {
  /** Per day: kills by place (field, stage 1–5) and mining by rarity, as counted that day. */
  days: GroupedStackDatum[];
  /** No kill and no mining on any day: the card shows the empty state. */
  empty: boolean;
}

export function toProgressCard(progress: OverviewResponse['progress']): ProgressCardData {
  const total = (rows: readonly (readonly number[])[]) =>
    rows.reduce((sum, row) => sum + row.reduce((a, b) => a + b, 0), 0);
  return {
    days: progress.days.map((day, i) => ({
      date: toAxisDate(day),
      values: { [KILL_STACK.key]: progress.kill[i], [GATHER_STACK.key]: progress.mine[i] },
    })),
    empty: total(progress.kill) + total(progress.mine) === 0,
  };
}

// ---------- 던전별 플레이 양상 ----------

export interface PlayCardData {
  /** The days the shares add up (the response period, cut at the first day). */
  days: number;
  rows: CategoricalShareRow[];
  /** No classified run in any dungeon: the card shows the empty state. */
  empty: boolean;
}

/** Shares per play style; null (no classified run) → no segments rather than 0% bars. */
function shares(pct: readonly number[] | null): Record<string, number> {
  if (!pct) return {};
  const [gather, mixed, combat] = pct;
  return { gather, mixed, combat };
}

export function toPlayCard(overview: OverviewResponse, names: DungeonNames): PlayCardData {
  return {
    days: overview.period.days,
    empty: DUNGEON_IDS.every((id) => overview.play.kinds[id].pct == null),
    rows: DUNGEON_IDS.map((id) => {
      const play = overview.play.kinds[id];
      const series = DUNGEON_SERIES[CHART_DUNGEON[id]];
      const [gather = 0, mixed = 0, combat = 0] = play.n;
      return {
        key: id,
        label: names[id],
        marker: series.marker,
        color: series.color,
        values: shares(play.pct),
        // home.js: rows with under 30 classified runs in the period are hatched.
        lowSample: gather + mixed + combat < LOW_SAMPLE_MIN,
        classifiedPerDay: play.classifiedPerDay,
        excludedPerDay: play.shortPerDay,
      };
    }),
  };
}

// ---------- 특정 기간과 달라진 난이도 ----------

export const DIFFICULTY_METRICS = [
  'death',
  'kill',
  'ttk',
  'hp',
] as const satisfies DifficultyMetric[];

export interface DifficultyCellData extends DifficultyCell {
  /** What the heatmap cell shows. */
  change: ChangeCell;
}

export interface DifficultyRowData {
  key: 'all' | DungeonId;
  label: string;
  /** Chart key of the row's dungeon, null for 던전 전체. */
  dungeon: DungeonKey | null;
  /**
   * Under 30 encounters (the death-rate cell's samples): the row name is muted. Both periods when
   * there is a compare period (API `low`), the view alone when there is none.
   */
  lowSample: boolean;
  cells: Record<DifficultyMetric, DifficultyCellData>;
}

export interface DifficultyCardData {
  period: Period;
  /** B (API `comparePeriod`); null when there is none (its days do not all have data). */
  comparePeriod: Period | null;
  rows: DifficultyRowData[];
  /** No value in the viewed period for any row or metric: the card shows the empty state. */
  empty: boolean;
}

/**
 * Unit and decimals of each metric's change (Figma 326:2077: %p · %p · 초 · %p). Death rate (per
 * 100 encounters, about 0.1–0.6) and HP loss (a few %) move in hundredths, so they keep the two
 * decimals their values are written with; a tenth would round most changes to 0.0. The widest
 * text is then "99.9%p" / "9.99%p", which the 88-wide compact badge holds.
 */
export const DIFFICULTY_CHANGE: Record<DifficultyMetric, { unit: string; digits: number }> = {
  death: { unit: '%p', digits: 2 },
  kill: { unit: '%p', digits: 1 },
  ttk: { unit: '초', digits: 1 },
  hp: { unit: '%p', digits: 2 },
};

/**
 * One cell: the backend's `diff` = view − cmp in the metric's unit (SCREEN_API_GUIDE, 12/15
 * contract; null when either side is missing). Not worked out again here. The smaller sample of
 * the two periods (API `low` = either under 30) gets the dashed border; without a compare period
 * there is no sample to judge, so no border (Figma 비교 기록 없음 1073:18033: plain "–").
 */
export function toChangeCell(
  cell: DifficultyCell,
  metric: DifficultyMetric,
  hasCompare = true,
): ChangeCell {
  const { unit, digits } = DIFFICULTY_CHANGE[metric];
  return diffCellOf(
    cell.diff,
    unit,
    digits,
    hasCompare ? Math.min(cell.nView, cell.nCmp) : undefined,
  );
}

export function toDifficultyCard(
  difficulty: DifficultyResponse,
  names: DungeonNames,
): DifficultyCardData {
  return {
    period: difficulty.period,
    comparePeriod: difficulty.comparePeriod,
    empty: difficulty.rows.every((row) =>
      DIFFICULTY_METRICS.every((metric) => row.cells[metric].view == null),
    ),
    rows: difficulty.rows.map((row) => {
      const hasCompare = difficulty.comparePeriod !== null;
      const withChange = (metric: DifficultyMetric): DifficultyCellData => ({
        ...row.cells[metric],
        change: toChangeCell(row.cells[metric], metric, hasCompare),
      });
      return {
        key: row.scope,
        label: row.scope === 'all' ? '던전 전체' : names[row.scope],
        dungeon: row.scope === 'all' ? null : CHART_DUNGEON[row.scope],
        lowSample: hasCompare ? row.cells.death.low : row.cells.death.nView < LOW_SAMPLE_MIN,
        cells: {
          death: withChange('death'),
          kill: withChange('kill'),
          ttk: withChange('ttk'),
          hp: withChange('hp'),
        },
      };
    }),
  };
}

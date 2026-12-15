import 'server-only';

import { formatCount } from '@/components/charts/parts/chart-config';
import type { FlowLink, FlowNode } from '@/components/charts/composition/sankey-chart';
import type {
  SequentialShareRow,
  ShareBin,
} from '@/components/charts/composition/sequential-share-bar-chart';
import type { RadialHeatmapMap } from '@/components/charts/matrix/radial-heatmap';
import type { StageRateDatum } from '@/components/charts/trend/dot-line-chart';
import type { ChartDateRange, ChartPatch } from '@/components/charts/trend/chart-patch';
import {
  ARMOR_BINS,
  ENC_PER_RUN_BINS,
  GRADE_LABELS,
  LEVEL_BINS,
  ROLE_LABELS,
  RUN_TYPE_BINS,
  stageLabel,
  TO_FIRST_BINS,
  TO_NEXT_BINS,
  TO_NEXT_NONE,
} from '@/components/dungeon/dungeon-bins';
import type {
  DungeonDeathsCompare,
  DungeonDeathsResponse,
  DungeonFlowResponse,
  DungeonMonstersResponse,
  DungeonPlayersResponse,
  DungeonTrendResponse,
  DungeonTrendSeries,
  PatchEvent,
  Period,
  StageBar,
  StageRunType,
} from '@/types/screen-api';

import { toAxisDate, toChartPatches, toDotDate } from './overview-transform';

// Backend dungeon card responses → the props the dungeon cards need. Pure functions (unit tested
// with real responses). Value rules follow the analysis dashboard (dashboard_v3/frontend/
// dungeon.js): stage rows are "전체" + 2~5단계, a row under 30 runs is hatched (`low` from the
// API), the right column is runs per day, a missing share (no runs) draws an empty bar.

// ---------- 던전의 최근 변화 ----------

/**
 * The compare period B of the trend, aligned by Day N with the view (SCREEN_API_GUIDE.md 5장
 * 「비교 기간」): Day N of B is index N − 1 here and in the view's arrays.
 */
export interface DungeonTrendCompareData {
  /** B's own days (MM/DD), not filled back to 7. */
  dates: string[];
  enc: number[];
  runs: number[];
  death: (number | null)[];
  encounters: number[];
  /** Patches inside B, at B's dates (MM/DD). */
  patches: ChartPatch[];
}

export interface DungeonTrendCardData {
  /**
   * The axis (MM/DD): the view, filled back to 7 days when shorter. With a compare period it is
   * the view's own days only (Day 1 = the view's first day), so Day N lines up with B's.
   */
  dates: string[];
  enc: number[];
  runs: number[];
  /** Deaths per 100 encounters; null on a day without encounters (no point). */
  death: (number | null)[];
  /** Encounters each day: under 30 draws the death-rate point faded. */
  encounters: number[];
  patches: ChartPatch[];
  /**
   * Header text: "조회 기간(11.23 – 11.29) 중 패치 없음" or the patches in the view; with B, both
   * periods ("조회 기간 중 패치 없음 · 비교 기간 11/17 패치: 레벨 상한 500", Figma 1436:8948).
   */
  patchNote: string;
  /** The view inside a padded 7-day axis (band); null when the axis is the view. */
  highlight: ChartDateRange | null;
  /** No encounter and no run on any day (of either period). */
  empty: boolean;
  comparePeriod: Period | null;
  compare: DungeonTrendCompareData | null;
}

const span = (period: Pick<Period, 'from' | 'to'>) =>
  `${toDotDate(period.from)} – ${toDotDate(period.to)}`;

/** "조회 기간 중 패치 없음" or "조회 기간 11/25 패치: 레벨 상한 500" (Figma 1436:8948). */
function periodPatchNote(name: string, events: readonly PatchEvent[]): string {
  if (events.length === 0) return `${name} 중 패치 없음`;
  return events
    .map((event) => `${name} ${toAxisDate(event.date)} 패치: ${event.label}`)
    .join(' · ');
}

const noRuns = (series: Pick<DungeonTrendSeries, 'enc' | 'runs'>) =>
  series.enc.every((n) => n === 0) && series.runs.every((n) => n === 0);

export function toDungeonTrendCard(trend: DungeonTrendResponse): DungeonTrendCardData {
  const inView = trend.events.filter((event) => event.date >= trend.period.from);
  const { compare } = trend;
  if (compare) {
    // Day N: the view from its first day (no 7-day fill), B as the backend gives it.
    const start = Math.max(0, trend.days.indexOf(trend.viewFrom));
    const view = <T>(values: readonly T[]) => values.slice(start);
    return {
      dates: view(trend.days).map(toAxisDate),
      enc: view(trend.enc),
      runs: view(trend.runs),
      death: view(trend.death),
      encounters: view(trend.deathN).map(([, encounters]) => encounters),
      patches: toChartPatches(inView),
      patchNote: `${periodPatchNote('조회 기간', inView)} · ${periodPatchNote('비교 기간', compare.events)}`,
      highlight: null,
      empty: noRuns({ enc: view(trend.enc), runs: view(trend.runs) }) && noRuns(compare),
      comparePeriod: trend.comparePeriod,
      compare: {
        dates: compare.days.map(toAxisDate),
        enc: compare.enc,
        runs: compare.runs,
        death: compare.death,
        encounters: compare.deathN.map(([, encounters]) => encounters),
        patches: toChartPatches(compare.events),
      },
    };
  }
  const dates = trend.days.map(toAxisDate);
  const padded = trend.days.indexOf(trend.viewFrom) > 0;
  const patchNote =
    inView.length === 0
      ? `조회 기간(${span(trend.period)}) 중 패치 없음`
      : inView.map((event) => `패치 ${toAxisDate(event.date)} ${event.label}`).join(' · ');
  return {
    dates,
    enc: trend.enc,
    runs: trend.runs,
    death: trend.death,
    encounters: trend.deathN.map(([, encounters]) => encounters),
    patches: toChartPatches(trend.events),
    patchNote,
    highlight: padded ? { from: toAxisDate(trend.viewFrom), to: dates[dates.length - 1] } : null,
    empty: noRuns(trend),
    comparePeriod: null,
    compare: null,
  };
}

// ---------- 단계별 100% 막대 (입장한 플레이어 · 활동과 전투 흐름) ----------

/** A stage row: "전체" (stage 0) or "N단계", shares by bin key. */
export interface StageShareRow extends SequentialShareRow {
  stage: number;
}

function shareValues(bins: readonly ShareBin[], pct: readonly number[] | null) {
  return Object.fromEntries(bins.map((bin, i) => [bin.key, pct?.[i] ?? 0]));
}

/** A stage's bar over one period (StageBar and StageRunType share these fields). */
type StageShareSource = Pick<StageBar, 'stage' | 'pct' | 'nPerDay' | 'low'>;

/**
 * Stage rows of the view, each with the same stage's B bar when there is a compare period (B has
 * the same stages: the backend builds both with the same function).
 */
function toStageRows(
  rows: readonly StageShareSource[],
  bins: readonly ShareBin[],
  compare?: readonly StageShareSource[] | null,
): StageShareRow[] {
  return rows.map((row) => {
    const other = compare?.find((item) => item.stage === row.stage);
    return {
      key: String(row.stage),
      stage: row.stage,
      label: stageLabel(row.stage),
      values: shareValues(bins, row.pct),
      perDay: row.nPerDay,
      lowSample: row.low,
      ...(other
        ? {
            compare: {
              values: shareValues(bins, other.pct),
              perDay: other.nPerDay,
              lowSample: other.low,
            },
          }
        : {}),
    };
  });
}

export interface DungeonPlayersCardData {
  period: Period;
  /** null when there is no compare period (the rows then have no `compare`). */
  comparePeriod: Period | null;
  level: StageShareRow[];
  armor: StageShareRow[];
  /** No run in any stage. */
  empty: boolean;
}

export function toDungeonPlayersCard(players: DungeonPlayersResponse): DungeonPlayersCardData {
  return {
    period: players.period,
    comparePeriod: players.comparePeriod,
    level: toStageRows(players.level, LEVEL_BINS, players.compare?.level),
    armor: toStageRows(players.armor, ARMOR_BINS, players.compare?.armor),
    empty:
      players.level.every((row) => row.n === 0) &&
      (players.compare?.level.every((row) => row.n === 0) ?? true),
  };
}

// ---------- 활동과 전투 흐름 ----------

export interface DungeonSankeyData {
  nodes: FlowNode[];
  links: FlowLink[];
}

export interface DungeonFlowCardData {
  period: Period;
  comparePeriod: Period | null;
  runType: StageShareRow[];
  encPerRun: StageShareRow[];
  toFirst: StageShareRow[];
  toNext: StageShareRow[];
  /** null when no run entered (no flow to draw). */
  sankey: DungeonSankeyData | null;
  empty: boolean;
}

/** Run type rows: the right column is classified runs per day (dungeon.js `rows`). */
function toRunTypeRows(
  rows: readonly StageRunType[],
  compare?: readonly StageRunType[] | null,
): StageShareRow[] {
  return toStageRows(rows, RUN_TYPE_BINS, compare);
}

/** Sankey states, named as Figma 1451:11350 writes them. */
export const SANKEY_NODES = {
  entry: { key: 'entry', label: '입장' },
  noMining: { key: 'noMining', label: '채굴 없이 교전' },
  mined: { key: 'mined', label: '채굴 후 교전' },
  leftEarly: { key: 'leftEarly', label: '무교전 퇴장' },
  first: { key: 'first', label: '첫 교전' },
  mining: { key: 'mining', label: '채굴' },
  next: { key: 'next', label: '다음 전투' },
  death: { key: 'death', label: '사망' },
  left: { key: 'left', label: '퇴장' },
} as const satisfies Record<string, FlowNode>;

type Sankey = DungeonFlowResponse['sankey'];

/** Runs per flow in the order of SANKEY_FLOWS. */
function flowRuns(sankey: Sankey): number[] {
  const [noMining = 0, mined = 0, leftEarly = 0] = sankey.pre;
  const [mining = 0, next = 0, left = 0, death = 0] = sankey.post;
  return [noMining, mined, leftEarly, noMining, mined, mining, next, death, left];
}

const SANKEY_FLOWS = [
  ['entry', 'noMining'],
  ['entry', 'mined'],
  ['entry', 'leftEarly'],
  ['noMining', 'first'],
  ['mined', 'first'],
  ['first', 'mining'],
  ['first', 'next'],
  ['first', 'death'],
  ['first', 'left'],
] as const;

/**
 * flow.sankey → states and flows: 입장 → (채굴 없이 교전 · 채굴 후 교전 · 무교전 퇴장) → 첫 교전 →
 * (채굴 · 다음 전투 · 사망 · 퇴장). pre = [fought straight away, fought after mining, never
 * fought], post = [mining, next fight, leave, death] (SCREEN_API_GUIDE.md 「배열 칸 순서」). With
 * the compare period's sankey (B) each flow also carries B's runs; a B without runs adds none.
 * null when no run entered in the view (no flow to draw).
 */
export function toSankey(sankey: Sankey, compare?: Sankey | null): DungeonSankeyData | null {
  if (sankey.entry === 0) return null;
  const view = flowRuns(sankey);
  const b = compare && compare.entry > 0 ? flowRuns(compare) : null;
  return {
    nodes: Object.values(SANKEY_NODES),
    links: SANKEY_FLOWS.map(([source, target], i) => ({
      source,
      target,
      value: view[i],
      ...(b ? { compareValue: b[i] } : {}),
    })),
  };
}

export function toDungeonFlowCard(flow: DungeonFlowResponse): DungeonFlowCardData {
  return {
    period: flow.period,
    comparePeriod: flow.comparePeriod,
    runType: toRunTypeRows(flow.runType, flow.compare?.runType),
    encPerRun: toStageRows(flow.encPerRun, ENC_PER_RUN_BINS, flow.compare?.encPerRun),
    toFirst: toStageRows(flow.toFirst, TO_FIRST_BINS, flow.compare?.toFirst),
    toNext: toStageRows(flow.toNext, [...TO_NEXT_BINS, TO_NEXT_NONE], flow.compare?.toNext),
    sankey: toSankey(flow.sankey, flow.compare?.sankey),
    empty:
      flow.runType.every((row) => row.n === 0) &&
      (flow.compare?.runType.every((row) => row.n === 0) ?? true),
  };
}

// ---------- 사망이 집중된 조건과 공간 ----------

export interface DungeonDeathsCardData {
  period: Period;
  comparePeriod: Period | null;
  /** Stages 2~5: runs with a death / runs. */
  stages: StageRateDatum[];
  /** The same stages over B; null without a compare period. */
  compareStages: StageRateDatum[] | null;
  /** The stage the maps show (the chosen stage, or the one with the most movement). */
  mapStage: number;
  maps: RadialHeatmapMap[];
  /** B's maps of the same stage (the backend keeps the view's `map.stage`); null without B. */
  compareMaps: RadialHeatmapMap[] | null;
  /** No run in any stage. */
  empty: boolean;
}

const MAP_LAYERS = ['이동 기록', '교전 시작', '사망'] as const;
const SECTORS = 12;
/** Rings inside the maps (0–32 · 32–128 · 128–256 · 256–384); ring 4 (384+) is counted under. */
const INNER_RINGS = 4;

function toStageRates(deathRuns: DungeonDeathsCompare['deathRuns']): StageRateDatum[] {
  return deathRuns
    .filter((row) => row.stage !== 0)
    .map((row) => ({ stage: stageLabel(row.stage), count: row.died, total: row.n }));
}

function toMaps(map: DungeonDeathsCompare['map']): RadialHeatmapMap[] {
  return MAP_LAYERS.map((label, layer) => ({
    key: `layer${layer}`,
    label,
    total: map.totals[layer] ?? 0,
    cells: Array.from({ length: INNER_RINGS }, (_, ring) =>
      (map.layers[layer] ?? []).slice(ring * SECTORS, (ring + 1) * SECTORS),
    ),
    outsideText: `${formatCount(map.outer[layer] ?? 0)}건`,
  }));
}

export function toDungeonDeathsCard(deaths: DungeonDeathsResponse): DungeonDeathsCardData {
  const { compare } = deaths;
  return {
    period: deaths.period,
    comparePeriod: deaths.comparePeriod,
    stages: toStageRates(deaths.deathRuns),
    compareStages: compare ? toStageRates(compare.deathRuns) : null,
    mapStage: deaths.map.stage,
    maps: toMaps(deaths.map),
    compareMaps: compare ? toMaps(compare.map) : null,
    empty:
      deaths.deathRuns.every((row) => row.n === 0) &&
      (compare?.deathRuns.every((row) => row.n === 0) ?? true),
  };
}

// ---------- 몬스터별 점검 ----------

/** A monster's values over B (A's row, matched by id); all null and low when not met in B. */
export interface DungeonMonsterCompareData {
  encPerDay: number | null;
  death100: number | null;
  ttk: number | null;
  hp: number | null;
  level: number | null;
  lowSample: boolean;
}

export interface DungeonMonsterRowData {
  monster: string;
  name: string;
  /** mob | midboss | boss, null when unknown (filters). */
  role: string | null;
  grade: string | null;
  /** "일반 · 강"; "–" when unknown. */
  roleGrade: string;
  encPerDay: number | null;
  death100: number | null;
  ttk: number | null;
  hp: number | null;
  level: number | null;
  lowSample: boolean;
  /** The same monster over B; null without a compare period. */
  compare: DungeonMonsterCompareData | null;
}

export interface DungeonMonstersCardData {
  period: Period;
  comparePeriod: Period | null;
  /** Most encounters first (as the API gives them). */
  rows: DungeonMonsterRowData[];
}

export function roleGradeLabel(role: string | null, grade: string | null): string {
  const roleText = role ? ROLE_LABELS[role] : undefined;
  const gradeText = grade ? GRADE_LABELS[grade] : undefined;
  if (!roleText) return '–';
  return gradeText ? `${roleText} · ${gradeText}` : roleText;
}

export function toDungeonMonstersCard(monsters: DungeonMonstersResponse): DungeonMonstersCardData {
  // B rows come in the view's order, one each (matched by id); find by id all the same.
  const compareOf = (monster: string): DungeonMonsterCompareData | null => {
    if (!monsters.compare) return null;
    const row = monsters.compare.rows.find((item) => item.monster === monster);
    if (!row) {
      return { encPerDay: 0, death100: null, ttk: null, hp: null, level: null, lowSample: true };
    }
    return {
      encPerDay: row.encPerDay,
      death100: row.death100,
      ttk: row.ttk,
      hp: row.hp,
      level: row.level,
      lowSample: row.low,
    };
  };
  return {
    period: monsters.period,
    comparePeriod: monsters.comparePeriod,
    rows: monsters.rows.map((row) => ({
      monster: row.monster,
      name: row.name,
      role: row.role,
      grade: row.grade,
      roleGrade: roleGradeLabel(row.role, row.grade),
      encPerDay: row.encPerDay,
      death100: row.death100,
      ttk: row.ttk,
      hp: row.hp,
      level: row.level,
      lowSample: row.low,
      compare: compareOf(row.monster),
    })),
  };
}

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
  DungeonDeathsResponse,
  DungeonFlowResponse,
  DungeonMonstersResponse,
  DungeonPlayersResponse,
  DungeonTrendResponse,
  Period,
  Scope,
  StageBar,
  StageRunType,
} from '@/types/screen-api';

import { toAxisDate, toChartPatches, toDotDate } from './overview-transform';

// Backend dungeon card responses → the props the dungeon cards need. Pure functions (unit tested
// with real responses). Value rules follow the analysis dashboard (dashboard_v3/frontend/
// dungeon.js): stage rows are "전체" + 2~5단계, a row under 30 runs is hatched (`low` from the
// API), the right column is runs per day, a missing share (no runs) draws an empty bar.

// ---------- 던전의 최근 변화 ----------

export interface DungeonTrendCardData {
  /** The axis (MM/DD): the view, filled back to 7 days when shorter. */
  dates: string[];
  enc: number[];
  runs: number[];
  /** Deaths per 100 encounters; null on a day without encounters (no point). */
  death: (number | null)[];
  /** Encounters each day: under 30 draws the death-rate point hollow. */
  encounters: number[];
  patches: ChartPatch[];
  /** Header text: "조회 기간(11.23 – 11.29) 중 패치 없음" or the patches in the view. */
  patchNote: string;
  /** The view inside a padded 7-day axis (band); null when the axis is the view. */
  highlight: ChartDateRange | null;
  /** No encounter and no run on any day. */
  empty: boolean;
}

const span = (period: Pick<Period, 'from' | 'to'>) =>
  `${toDotDate(period.from)} – ${toDotDate(period.to)}`;

export function toDungeonTrendCard(trend: DungeonTrendResponse): DungeonTrendCardData {
  const dates = trend.days.map(toAxisDate);
  const padded = trend.days.indexOf(trend.viewFrom) > 0;
  const inView = trend.events.filter((event) => event.date >= trend.period.from);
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
    empty: trend.enc.every((n) => n === 0) && trend.runs.every((n) => n === 0),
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

function toStageRows(rows: readonly StageBar[], bins: readonly ShareBin[]): StageShareRow[] {
  return rows.map((row) => ({
    key: String(row.stage),
    stage: row.stage,
    label: stageLabel(row.stage),
    values: shareValues(bins, row.pct),
    perDay: row.nPerDay,
    lowSample: row.low,
  }));
}

export interface DungeonPlayersCardData {
  scope: Scope;
  period: Period;
  level: StageShareRow[];
  armor: StageShareRow[];
  /** No run in any stage. */
  empty: boolean;
}

export function toDungeonPlayersCard(players: DungeonPlayersResponse): DungeonPlayersCardData {
  return {
    scope: players.scope,
    period: players.period,
    level: toStageRows(players.level, LEVEL_BINS),
    armor: toStageRows(players.armor, ARMOR_BINS),
    empty: players.level.every((row) => row.n === 0),
  };
}

// ---------- 활동과 전투 흐름 ----------

export interface DungeonSankeyData {
  nodes: FlowNode[];
  links: FlowLink[];
}

export interface DungeonFlowCardData {
  scope: Scope;
  period: Period;
  runType: StageShareRow[];
  encPerRun: StageShareRow[];
  toFirst: StageShareRow[];
  toNext: StageShareRow[];
  /** null when no run entered (no flow to draw). */
  sankey: DungeonSankeyData | null;
  empty: boolean;
}

/** Run type rows: the right column is classified runs per day (dungeon.js `rows`). */
function toRunTypeRows(rows: readonly StageRunType[]): StageShareRow[] {
  return rows.map((row) => ({
    key: String(row.stage),
    stage: row.stage,
    label: stageLabel(row.stage),
    values: shareValues(RUN_TYPE_BINS, row.pct),
    perDay: row.nPerDay,
    lowSample: row.low,
  }));
}

/** Sankey state keys; colors are the chart's (the card passes them with the legend). */
export const SANKEY_NODES = {
  entry: { key: 'entry', label: '입장', strong: true },
  noMining: { key: 'noMining', label: '채굴 없이' },
  mined: { key: 'mined', label: '채굴 후' },
  leftEarly: { key: 'leftEarly', label: '무교전 퇴장' },
  first: { key: 'first', label: '첫 교전', strong: true },
  mining: { key: 'mining', label: '채굴' },
  next: { key: 'next', label: '다음 전투' },
  death: { key: 'death', label: '사망' },
  left: { key: 'left', label: '퇴장' },
} as const satisfies Record<string, FlowNode>;

/**
 * flow.sankey → states and flows: 입장 → (채굴 없이 · 채굴 후 · 무교전 퇴장) → 첫 교전 → (채굴 ·
 * 다음 전투 · 사망 · 퇴장). pre = [fought straight away, fought after mining, never fought],
 * post = [mining, next fight, leave, death] (SCREEN_API_GUIDE.md 「배열 칸 순서」).
 */
export function toSankey(sankey: DungeonFlowResponse['sankey']): DungeonSankeyData | null {
  if (sankey.entry === 0) return null;
  const [noMining = 0, mined = 0, leftEarly = 0] = sankey.pre;
  const [mining = 0, next = 0, left = 0, death = 0] = sankey.post;
  return {
    nodes: Object.values(SANKEY_NODES),
    links: [
      { source: 'entry', target: 'noMining', value: noMining },
      { source: 'entry', target: 'mined', value: mined },
      { source: 'entry', target: 'leftEarly', value: leftEarly },
      { source: 'noMining', target: 'first', value: noMining },
      { source: 'mined', target: 'first', value: mined },
      { source: 'first', target: 'mining', value: mining },
      { source: 'first', target: 'next', value: next },
      { source: 'first', target: 'death', value: death },
      { source: 'first', target: 'left', value: left },
    ],
  };
}

export function toDungeonFlowCard(flow: DungeonFlowResponse): DungeonFlowCardData {
  return {
    scope: flow.scope,
    period: flow.period,
    runType: toRunTypeRows(flow.runType),
    encPerRun: toStageRows(flow.encPerRun, ENC_PER_RUN_BINS),
    toFirst: toStageRows(flow.toFirst, TO_FIRST_BINS),
    toNext: toStageRows(flow.toNext, [...TO_NEXT_BINS, TO_NEXT_NONE]),
    sankey: toSankey(flow.sankey),
    empty: flow.runType.every((row) => row.n === 0),
  };
}

// ---------- 사망이 집중된 조건과 공간 ----------

export interface DungeonDeathsCardData {
  scope: Scope;
  period: Period;
  /** Stages 2~5: runs with a death / runs. */
  stages: StageRateDatum[];
  /** The stage the maps show (the chosen stage, or the one with the most movement). */
  mapStage: number;
  maps: RadialHeatmapMap[];
  /** No run in any stage. */
  empty: boolean;
}

const MAP_LAYERS = ['이동 기록', '교전 시작', '사망'] as const;
const SECTORS = 12;
/** Rings inside the maps (0–32 · 32–128 · 128–256 · 256–384); ring 4 (384+) is counted under. */
const INNER_RINGS = 4;

export function toDungeonDeathsCard(deaths: DungeonDeathsResponse): DungeonDeathsCardData {
  const { map } = deaths;
  return {
    scope: deaths.scope,
    period: deaths.period,
    stages: deaths.deathRuns
      .filter((row) => row.stage !== 0)
      .map((row) => ({ stage: stageLabel(row.stage), count: row.died, total: row.n })),
    mapStage: map.stage,
    maps: MAP_LAYERS.map((label, layer) => ({
      key: `layer${layer}`,
      label,
      total: map.totals[layer] ?? 0,
      cells: Array.from({ length: INNER_RINGS }, (_, ring) =>
        (map.layers[layer] ?? []).slice(ring * SECTORS, (ring + 1) * SECTORS),
      ),
      outsideText: `${formatCount(map.outer[layer] ?? 0)}건`,
    })),
    empty: deaths.deathRuns.every((row) => row.n === 0),
  };
}

// ---------- 몬스터별 점검 ----------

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
}

export interface DungeonMonstersCardData {
  scope: Scope;
  period: Period;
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
  return {
    scope: monsters.scope,
    period: monsters.period,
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
    })),
  };
}

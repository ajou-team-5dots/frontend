import { ACTIVITY_SERIES } from '@/components/charts/parts/chart-config';
import type { ShareBin } from '@/components/charts/composition/sequential-share-bar-chart';

// Slot names of the dungeon detail charts, in the backend's array order (SCREEN_API_GUIDE.md
// 5장 「배열 칸 순서」; names as in the analysis dashboard_v3/frontend/dungeon.js). The API gives
// numbers only; the screen owns the names. Plain module: the data layer and the cards share it.

const bins = (labels: readonly string[], prefix: string): ShareBin[] =>
  labels.map((label, i) => ({ key: `${prefix}${i}`, label }));

/** players.level[].pct[5] */
export const LEVEL_BINS = bins(['1–49', '50–79', '80–99', '100', '101 이상'], 'level');

/** players.armor[].pct[3] */
export const ARMOR_BINS = bins(['없음', '일부 착용', '6칸 모두'], 'armor');

/** flow.runType[].pct[3]: the run play styles (activity colors, as on the main screen). */
export const RUN_TYPE_BINS: ShareBin[] = [
  { key: 'gather', label: ACTIVITY_SERIES.gather.label, color: ACTIVITY_SERIES.gather.color },
  { key: 'mixed', label: ACTIVITY_SERIES.mixed.label, color: ACTIVITY_SERIES.mixed.color },
  { key: 'combat', label: ACTIVITY_SERIES.combat.label, color: ACTIVITY_SERIES.combat.color },
];

/** flow.encPerRun[].pct[4] */
export const ENC_PER_RUN_BINS = bins(['1–5회', '6–20회', '21–50회', '51회 이상'], 'enc');

/** flow.toFirst[].pct[4] */
export const TO_FIRST_BINS = bins(['30초 이하', '30초–1분', '1–3분', '3분 초과'], 'first');

/** flow.toNext[].pct[5]: four ordered bins, then "다음 없음" (not ordered). */
export const TO_NEXT_BINS = bins(['10–30초', '30초–1분', '1–3분', '3분 초과'], 'next');
export const TO_NEXT_NONE: ShareBin = { key: 'next4', label: '다음 없음' };

/** Dungeon stages the screen shows (stage 1 runs cannot tell the dungeon apart). */
export const DUNGEON_STAGES = [2, 3, 4, 5] as const;

export type DungeonStage = (typeof DUNGEON_STAGES)[number];

export const stageLabel = (stage: number) => (stage === 0 ? '전체' : `${stage}단계`);

/** monsters.rows[].role / grade → "일반 · 강" (dungeon.js ROLE · TIER). */
export const ROLE_LABELS: Readonly<Record<string, string>> = {
  mob: '일반',
  midboss: '중간 보스',
  boss: '보스',
};
export const GRADE_LABELS: Readonly<Record<string, string>> = {
  weak: '약',
  medium: '중',
  strong: '강',
};

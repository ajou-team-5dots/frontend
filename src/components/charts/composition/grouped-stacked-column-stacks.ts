// Stack definitions and data shape for the grouped stacked column chart. A plain module (no
// 'use client'), so server code can import the constants and types without the chart.

import { DATAVIZ } from '@/styles/tokens';

/** One stacked column per date: ordered bins, light (bottom) to dark (top). */
export interface ColumnStack {
  key: string;
  /** Group name, e.g. "처치" (tooltip and totals). */
  label: string;
  /**
   * Legend group head on the dashboard card (Figma 1043:15010, "왼쪽 막대 · 몬스터 처치"), shown
   * with legend="titled". The component (326:1165) has no heads.
   */
  legendTitle?: string;
  /** Column head in the day's counts dialog (Figma 1043:15769 · 15796), e.g. "몬스터 처치(장소별)". */
  dialogTitle?: string;
  scale: 'teal' | 'gold';
  /**
   * The column's total row in the dashboard card's tooltip (Figma Hover · 11/23 1045:15933):
   * its name and its Bar marker color, e.g. "몬스터 처치" in viz/seq-teal-5.
   */
  total?: { label: string; color: string };
  /** Bin names, low to high. seq-teal takes 3–6 bins, seq-gold 4. */
  bins: readonly string[];
}

/** Kill progress by stage, seq-teal 1–6 (Figma 326:1165 left column). */
export const KILL_STACK: ColumnStack = {
  key: 'kill',
  label: '처치',
  legendTitle: '왼쪽 막대 · 몬스터 처치',
  dialogTitle: '몬스터 처치(장소별)',
  scale: 'teal',
  // Figma #03797a = viz/seq-teal-5.
  total: { label: '몬스터 처치', color: DATAVIZ.seqTeal[4] },
  bins: ['필드', '1단계', '2단계', '3단계', '4단계', '5단계'],
};

/**
 * Material gathering by rarity, seq-gold 1–4 (Figma 326:1165 right column). The term is the
 * plan's "채집" (Figma writes "수집"; user decision 12/09).
 */
export const GATHER_STACK: ColumnStack = {
  key: 'gather',
  label: '채집',
  legendTitle: '오른쪽 막대 · 재료 채집',
  dialogTitle: '재료 채집(희귀도별)',
  scale: 'gold',
  // Figma "재료 수집" #be8a2e = viz/seq-gold-3; 「채집」 as the legend and the analysis.
  total: { label: '재료 채집', color: DATAVIZ.seqGold[2] },
  bins: ['일반', '고급', '희귀', '유일'],
};

export interface GroupedStackDatum {
  /** MM/DD. */
  date: string;
  /** Per stack key, one count per bin (same order as the stack's bins). */
  values: Readonly<Record<string, readonly number[]>>;
}

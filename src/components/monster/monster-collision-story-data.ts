import type {
  MonsterComparisonData,
  MonsterOutcomesData,
  MonsterReadinessData,
} from '@/server/data/monster-transform';

import {
  STORY_COMPARISON,
  STORY_OUTCOMES_COMPARE,
  STORY_READINESS_COMPARE,
} from './monster-story-data';

// Value combinations whose labels collided on the production screens (12-15, #89), laid over
// the story data: the width stories check that every label stays clear of the others.

type ReadinessCharts = MonsterReadinessData['charts'];

/**
 * 처치율 A 98.5 · B 92.9 (철), A 100.0 · B 98.9 (금), A 97.8 · B 96.8 (다이아); every A count
 * hidden ("<5명") beside a B of "0명" (the x-axis pairs that ran into the next group).
 */
const killRate = (values: readonly (number | null)[], charts: ReadinessCharts) =>
  charts.killRate.map((datum, i) => ({ ...datum, value: values[i] ?? datum.value }));

const withPlayers = (charts: ReadinessCharts, players: number | null): ReadinessCharts => ({
  encPerDay: charts.encPerDay.map((datum) => ({ ...datum, players })),
  death100: charts.death100.map((datum) => ({ ...datum, players })),
  killRate: charts.killRate.map((datum) => ({ ...datum, players })),
  dur: charts.dur.map((datum) => ({ ...datum, players })),
});

const compareCharts = STORY_READINESS_COMPARE.compareCharts ?? STORY_READINESS_COMPARE.charts;

export const COLLIDING_READINESS: MonsterReadinessData = {
  ...STORY_READINESS_COMPARE,
  charts: withPlayers(
    {
      ...STORY_READINESS_COMPARE.charts,
      killRate: killRate([null, null, null, 98.5, 100, 97.8], STORY_READINESS_COMPARE.charts),
    },
    null,
  ),
  compareCharts: withPlayers(
    { ...compareCharts, killRate: killRate([null, null, null, 92.9, 98.9, 96.8], compareCharts) },
    0,
  ),
};

/** 처치 A 19% · B 20%, 49% · 42%, 7.8% · 5.5%; 미처치 A 75% · B 79%, 17% · 16%. */
export const COLLIDING_OUTCOMES: MonsterOutcomesData = {
  ...STORY_OUTCOMES_COMPARE,
  durationRows: STORY_OUTCOMES_COMPARE.durationRows.map((row, i) => {
    const pct =
      i === 0
        ? [
            [19, 49, 11, 11, 7.8, 2.2, 0, 0, 0],
            [20, 42, 18, 12, 5.5, 2.5, 0, 0, 0],
          ]
        : [
            [75, 17, 0, 8.3, 0, 0, 0, 0, 0],
            [79, 16, 0, 0.7, 0, 4.3, 0, 0, 0],
          ];
    return {
      ...row,
      current: { ...row.current, pct: pct[0] },
      compare: row.compare ? { ...row.compare, pct: pct[1] } : row.compare,
    };
  }),
};

/** 처치율 min 98.2 · max 100.0 (a band too short for both labels), 100교전당 사망 all 0. */
export const COLLIDING_COMPARISON: MonsterComparisonData = {
  ...STORY_COMPARISON,
  rows: STORY_COMPARISON.rows.map((row) => {
    if (row.key === 'killRate') {
      return { ...row, value: 98.2, range: { min: 98.2, mean: 99.4, max: 100 } };
    }
    if (row.key === 'death100') return { ...row, value: 0, range: { min: 0, mean: 0, max: 0 } };
    return row;
  }),
};

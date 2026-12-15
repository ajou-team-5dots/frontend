import { describe, expect, it } from 'vitest';

import type { CatalogResponse, DifficultyResponse, OverviewResponse } from '@/types/screen-api';

import catalogFixture from './__fixtures__/catalog.json';
import difficultyFixture from './__fixtures__/difficulty-2026-11-29-7d.json';
import overviewFixture from './__fixtures__/overview-2026-11-29-7d.json';
import { toCatalogData } from './catalog';
import {
  toChangeCell,
  toChartPatches,
  toDifficultyCard,
  toPlayCard,
  toProgressCard,
  toTrendCard,
} from './overview-transform';

// Fixtures are real backend answers (GET /overview and /overview/difficulty, to=2026-11-29,
// days=7; /catalog trimmed to one monster per role). Expected numbers match the analysis
// reference (dashboard_v3/backend/period.py home('11/29', 7)). The difficulty fixture's `diff`
// values are rewritten to the 12/15 contract (view − cmp, %p · 초), the rest as answered.
// JSON imports widen tuples ([deaths, encounters] → number[]), so the fixtures go through unknown.
const overview = overviewFixture as unknown as OverviewResponse;
const difficulty = difficultyFixture as DifficultyResponse;
const catalog = toCatalogData(catalogFixture as CatalogResponse);
const names = catalog.dungeonNames;

describe('toTrendCard', () => {
  const trend = toTrendCard(overview.trend);

  it('keeps each day as counted, with MM/DD dates and chart keys', () => {
    expect(trend.metrics.enc.map((day) => day.date)).toEqual([
      '11/23',
      '11/24',
      '11/25',
      '11/26',
      '11/27',
      '11/28',
      '11/29',
    ]);
    expect(trend.metrics.enc[0].values).toEqual({ forest: 1451, rock: 0, mine: 314, nether: 76 });
    expect(trend.metrics.runs[2].values.forest).toBe(23);
  });

  it('draws no death-rate point on a day without encounters, and marks samples', () => {
    const lastDay = trend.metrics.death[6];
    expect(lastDay.values.forest).toBeUndefined();
    expect(lastDay.samples?.forest).toBe(0);
    expect(trend.metrics.death[4].values.forest).toBe(1.5152);
    expect(trend.metrics.death[4].samples?.forest).toBe(66);
    // Encounter and run counts have no low-sample marks (home.js).
    expect(trend.metrics.enc[0].samples).toBeUndefined();
  });

  it('turns patches into dashed lines on the axis', () => {
    expect(trend.patches).toEqual([]);
    expect(toChartPatches([{ date: '2026-11-17', label: '대개편' }])).toEqual([
      { date: '11/17', label: '패치 11/17' },
    ]);
  });
});

describe('toProgressCard', () => {
  it('stacks kills by place and mining by rarity per day', () => {
    const progress = toProgressCard(overview.progress);
    expect(progress.empty).toBe(false);
    expect(progress.days[0]).toEqual({
      date: '11/23',
      values: { kill: [1, 0, 19, 484, 13, 1245], gather: [3432, 503, 806, 149] },
    });
  });
});

describe('empty periods', () => {
  it('flags a card with nothing to draw', () => {
    const zeros = (n: number) => Array.from({ length: 2 }, () => Array<number>(n).fill(0));
    expect(
      toProgressCard({ days: ['2026-10-12', '2026-10-13'], kill: zeros(6), mine: zeros(4) }).empty,
    ).toBe(true);
    const quiet = { enc: [0], runs: [0], death: [null], deathN: [[0, 0]] as [number, number][] };
    expect(
      toTrendCard({
        days: ['2026-10-12'],
        kinds: { forest: quiet, mountain: quiet, mine: quiet, nether: quiet },
        events: [],
      }).empty,
    ).toBe(true);
    expect(toTrendCard(overview.trend).empty).toBe(false);
    expect(toPlayCard(overview, names).empty).toBe(false);
    expect(toDifficultyCard(difficulty, names).empty).toBe(false);
  });
});

describe('toPlayCard', () => {
  it('gives shares, runs per day and the small-sample flag per dungeon', () => {
    const play = toPlayCard(overview, names);
    expect(play.days).toBe(7);
    expect(play.rows.map((row) => row.label)).toEqual(['숲', '바위산', '광산', '네더']);
    expect(play.rows[0]).toMatchObject({
      key: 'forest',
      marker: 'circle',
      values: { gather: 21.2766, mixed: 65.9574, combat: 12.766 },
      lowSample: false,
      classifiedPerDay: 6.7143,
      excludedPerDay: 0.4286,
    });
    // 11 classified runs (under 30): hatched row (home.js).
    expect(play.rows[3]).toMatchObject({ lowSample: true, classifiedPerDay: 1.5714 });
  });

  it('draws no segments when no run was classified', () => {
    const empty: OverviewResponse = {
      ...overview,
      play: {
        kinds: {
          ...overview.play.kinds,
          nether: { pct: null, n: [0, 0, 0, 4], classifiedPerDay: null, shortPerDay: 0.5714 },
        },
      },
    };
    expect(toPlayCard(empty, names).rows[3]).toMatchObject({
      values: {},
      lowSample: true,
      classifiedPerDay: null,
      excludedPerDay: 0.5714,
    });
  });
});

describe('difficulty cells', () => {
  it('writes the backend diff (view − cmp) in each metric unit: %p, 초', () => {
    const card = toDifficultyCard(difficulty, names);
    expect(card.comparePeriod).toEqual({ from: '2026-11-16', to: '2026-11-22', days: 7 });
    const [all] = card.rows;
    expect(all).toMatchObject({ label: '던전 전체', dungeon: null, lowSample: false });
    // diff -0.0409 → two decimals for the death rate (per 100 encounters).
    expect(all.cells.death.change).toEqual({
      direction: 'down',
      value: '0.04%p',
      encounters: 8920,
    });
    expect(all.cells.kill.change).toMatchObject({ direction: 'up', value: '1.2%p' });
    expect(all.cells.ttk.change).toMatchObject({ direction: 'up', value: '0.2초' });
    expect(all.cells.hp.change).toMatchObject({ direction: 'down', value: '0.55%p' });
    expect(card.rows[4].cells.death.change).toMatchObject({ direction: 'up', value: '0.20%p' });
    const mountain = card.rows[2];
    expect(mountain).toMatchObject({ key: 'mountain', label: '바위산', dungeon: 'rock' });
    // The same median kill time: 0 → zero, no arrow.
    expect(mountain.cells.ttk.change).toEqual({
      direction: 'zero',
      value: '0.0초',
      encounters: Math.min(mountain.cells.ttk.nView, mountain.cells.ttk.nCmp),
    });
  });

  it('uses the diff as given and never works it out again', () => {
    // A diff that is not view − cmp still shows as given (the backend owns the rule).
    const cell = { view: 10, cmp: 4, nView: 400, nCmp: 400, diff: 1.25, low: false };
    expect(toChangeCell(cell, 'kill')).toMatchObject({ direction: 'up', value: '1.3%p' });
    // A change that rounds to 0 at the metric's decimals is zero.
    expect(toChangeCell({ ...cell, diff: -0.004 }, 'death')).toMatchObject({
      direction: 'zero',
      value: '0.00%p',
    });
  });

  it('shows "–" without a compare value and marks small samples', () => {
    expect(
      toChangeCell({ view: 0.2, cmp: null, nView: 400, nCmp: 0, diff: null, low: true }, 'death'),
    ).toEqual({ direction: 'empty', encounters: 0 });
    const low = toChangeCell(
      { view: 1, cmp: 2, nView: 12, nCmp: 300, diff: -1, low: true },
      'kill',
    );
    expect(low).toEqual({ direction: 'down', value: '1.0%p', encounters: 12 });
  });

  it('without a compare period: every cell "–" with no sample border, names muted by A alone', () => {
    const none = {
      ...difficulty,
      comparePeriod: null,
      compare: null,
      rows: difficulty.rows.map((row) => ({
        ...row,
        cells: Object.fromEntries(
          Object.entries(row.cells).map(([metric, cell]) => [
            metric,
            { ...cell, cmp: null, nCmp: 0, diff: null, low: true },
          ]),
        ) as typeof row.cells,
      })),
    };
    const card = toDifficultyCard(none, names);
    expect(card.comparePeriod).toBeNull();
    expect(card.rows[0].cells.death.change).toEqual({ direction: 'empty', encounters: undefined });
    expect(card.rows.every((row) => !row.lowSample)).toBe(true);
  });
});

describe('toCatalogData', () => {
  it('fills the sidebar: dungeons with chart kinds, monsters by role without summons', () => {
    expect(catalog.dataVersion).toMatch(/^[0-9a-f]{12}$/);
    expect(catalog.sidebar.dungeons[1]).toEqual({
      label: '바위산',
      href: '/dungeons/mountain',
      kind: 'rock',
    });
    expect(catalog.sidebar.monsterGroups.map((group) => group.monsters.length)).toEqual([2, 1, 1]);
    expect(catalog.sidebar.monsterGroups[0].monsters[0]).toEqual({
      label: '각성한 균열 추적자',
      href: '/monsters/blink_imp',
    });
  });
});

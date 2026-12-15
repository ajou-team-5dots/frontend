import { describe, expect, it } from 'vitest';

import type {
  DungeonDeathsResponse,
  DungeonFlowResponse,
  DungeonMonstersResponse,
  DungeonPlayersResponse,
  DungeonTrendResponse,
} from '@/types/screen-api';

import deathsFixture from './__fixtures__/dungeon-forest-deaths-2026-11-29-7d.json';
import emptyStageDeathsFixture from './__fixtures__/dungeon-mountain-deaths-2026-10-20-1d.json';
import flowFixture from './__fixtures__/dungeon-forest-flow-2026-11-29-7d.json';
import monstersFixture from './__fixtures__/dungeon-forest-monsters-2026-11-29-7d.json';
import playersFixture from './__fixtures__/dungeon-forest-players-2026-11-29-7d.json';
import trendFixture from './__fixtures__/dungeon-forest-trend-2026-11-29-7d.json';
import compareTrendFixture from './__fixtures__/dungeon-forest-trend-compare-e2e-2026-11-03-1d.json';
import paddedTrendFixture from './__fixtures__/dungeon-nether-trend-s3-2026-11-18-3d.json';
import { dungeonQuerySchema, resolveDungeonState } from './dungeon';
import {
  roleGradeLabel,
  toDungeonDeathsCard,
  toDungeonFlowCard,
  toDungeonMonstersCard,
  toDungeonPlayersCard,
  toDungeonTrendCard,
  toSankey,
} from './dungeon-transform';

// Real backend answers (forest, 2026-11-23 – 11-29, every stage; nether 3단계 11-16 – 11-18).
// JSON infers `events: []` as never[], so the fixture goes through unknown.
const trend = trendFixture as unknown as DungeonTrendResponse;
const paddedTrend = paddedTrendFixture as DungeonTrendResponse;
const players = playersFixture as DungeonPlayersResponse;
const flow = flowFixture as DungeonFlowResponse;
const deaths = deathsFixture as DungeonDeathsResponse;
// 바위산 10/20 하루: 2단계와 5단계에 런이 없다(rate null).
const emptyStageDeaths = emptyStageDeathsFixture as DungeonDeathsResponse;
const monsters = monstersFixture as DungeonMonstersResponse;
// The backend e2e answer for 숲 11/03 (1 day) with its default B 11/02 (backend
// test/dungeons.e2e-spec.ts 「비교 기간 B」): the view's axis is 11/01–11/03, B is its own day only.
const compareTrend = compareTrendFixture as unknown as DungeonTrendResponse;
const B_PERIOD = { from: '2026-11-16', to: '2026-11-22', days: 7 };

describe('resolveDungeonState', () => {
  it('defaults to every stage and no map stage', () => {
    expect(resolveDungeonState({})).toEqual({ stage: undefined, mapStage: undefined });
  });

  it('reads the stage and the map stage, and ignores the old section scopes', () => {
    expect(
      resolveDungeonState({ stage: '3', flowScope: 'all', deathsScope: 'all', mapStage: '5' }),
    ).toEqual({ stage: 3, mapStage: 5 });
  });

  it('drops values the backend would reject', () => {
    const state = resolveDungeonState({ stage: '1', mapStage: '6', playersScope: 'view' });
    expect(state).toEqual({ stage: undefined, mapStage: undefined });
    expect(resolveDungeonState({ stage: ['4', '2'] }).stage).toBe(4);
    expect(resolveDungeonState({ stage: '03' }).stage).toBeUndefined();
  });
});

describe('toDungeonTrendCard', () => {
  it('keeps the daily values and marks low-sample death-rate days by encounters', () => {
    const card = toDungeonTrendCard(trend);
    expect(card.dates).toEqual(['11/23', '11/24', '11/25', '11/26', '11/27', '11/28', '11/29']);
    expect(card.enc).toEqual([1451, 603, 1531, 359, 66, 306, 0]);
    expect(card.runs).toEqual([12, 6, 23, 3, 2, 4, 0]);
    expect(card.death).toEqual([0, 0, 0, 0.2786, 1.5152, 0.3268, null]);
    expect(card.encounters).toEqual([1451, 603, 1531, 359, 66, 306, 0]);
    expect(card.highlight).toBeNull();
    expect(card.patchNote).toBe('조회 기간(11.23 – 11.29) 중 패치 없음');
    expect(card.empty).toBe(false);
  });

  it('bands the view inside a padded axis and names the patch in it', () => {
    const card = toDungeonTrendCard(paddedTrend);
    expect(card.dates).toHaveLength(7);
    expect(card.highlight).toEqual({ from: '11/16', to: '11/18' });
    expect(card.patches).toEqual([{ date: '11/17', label: '패치 11/17' }]);
    expect(card.patchNote).toBe('패치 11/17 대개편(레벨 상한 500·총기 등)');
  });

  it('is empty without encounters and runs', () => {
    const card = toDungeonTrendCard({
      ...trend,
      enc: trend.enc.map(() => 0),
      runs: trend.runs.map(() => 0),
    });
    expect(card.empty).toBe(true);
  });
});

describe('toDungeonPlayersCard', () => {
  it('maps stage rows to share bars with runs per day', () => {
    const card = toDungeonPlayersCard(players);
    expect(card.level.map((row) => row.label)).toEqual([
      '전체',
      '2단계',
      '3단계',
      '4단계',
      '5단계',
    ]);
    expect(card.level[0]).toMatchObject({
      key: '0',
      values: { level0: 4, level1: 0, level2: 0, level3: 0, level4: 96 },
      perDay: 7.1429,
      lowSample: false,
    });
    expect(card.armor[2]).toMatchObject({
      label: '3단계',
      values: { armor0: 0, armor1: 6.6667, armor2: 93.3333 },
      perDay: 4.2857,
      lowSample: false,
    });
    expect(card.level[1].lowSample).toBe(true);
    expect(card.empty).toBe(false);
  });

  it('draws an empty bar for a stage without runs', () => {
    const card = toDungeonPlayersCard({
      ...players,
      level: players.level.map((row) => ({ ...row, pct: null, n: 0, nPerDay: 0, low: true })),
    });
    expect(Object.values(card.level[0].values)).toEqual([0, 0, 0, 0, 0]);
    expect(card.empty).toBe(true);
  });
});

describe('toDungeonFlowCard', () => {
  it('uses classified runs per day for run types and keeps "다음 없음" last', () => {
    const card = toDungeonFlowCard(flow);
    expect(card.runType[0]).toMatchObject({
      values: { gather: 21.2766, mixed: 65.9574, combat: 12.766 },
      perDay: 6.7143,
    });
    expect(card.toNext[0].values).toEqual({ next0: 68, next1: 16, next2: 14, next3: 0, next4: 2 });
    expect(card.encPerRun[2]).toMatchObject({ label: '3단계', perDay: 4.2857, lowSample: false });
  });

  it('builds the sankey flows from pre and post', () => {
    const sankey = toSankey(flow.sankey);
    expect(sankey?.links).toEqual([
      { source: 'entry', target: 'noMining', value: 11 },
      { source: 'entry', target: 'mined', value: 39 },
      { source: 'entry', target: 'leftEarly', value: 0 },
      { source: 'noMining', target: 'first', value: 11 },
      { source: 'mined', target: 'first', value: 39 },
      { source: 'first', target: 'mining', value: 42 },
      { source: 'first', target: 'next', value: 8 },
      { source: 'first', target: 'death', value: 0 },
      { source: 'first', target: 'left', value: 0 },
    ]);
    expect(toSankey({ ...flow.sankey, entry: 0 })).toBeNull();
  });

  it('rebuilds entry and the fought share the backend sends from pre', () => {
    // The chart takes the entry runs as the sum of the flows out of 입장 (pre) and the hub's
    // share as the fought ones over them: both must be the backend's entry and foughtShare.
    const [noMining = 0, mined = 0] = flow.sankey.pre;
    const entry = flow.sankey.pre.reduce((total, runs) => total + runs, 0);
    expect(entry).toBe(flow.sankey.entry);
    expect(((noMining + mined) / entry) * 100).toBeCloseTo(
      flow.sankey.foughtShare ?? Number.NaN,
      1,
    );
    const links = toSankey(flow.sankey)?.links ?? [];
    expect(
      links.filter((link) => link.source === 'entry').reduce((t, link) => t + link.value, 0),
    ).toBe(flow.sankey.entry);
  });
});

describe('toDungeonDeathsCard', () => {
  it('keeps stages 2–5 and splits each layer into 4 rings of 12 sectors', () => {
    const card = toDungeonDeathsCard(deaths);
    expect(card.stages).toEqual([
      { stage: '2단계', count: 1, total: 3 },
      { stage: '3단계', count: 0, total: 30 },
      { stage: '4단계', count: 2, total: 9 },
      { stage: '5단계', count: 0, total: 8 },
    ]);
    expect(card.mapStage).toBe(3);
    expect(card.maps.map((map) => [map.label, map.total, map.outsideText])).toEqual([
      ['이동 기록', 14660, '0건'],
      ['교전 시작', 1714, '0건'],
      ['사망', 0, '0건'],
    ]);
    expect(card.maps[0].cells).toHaveLength(4);
    expect(card.maps[0].cells[1]).toEqual(deaths.map.layers[0].slice(12, 24));
    expect(card.empty).toBe(false);
  });
});

describe('toDungeonDeathsCard with a stage without runs', () => {
  it('passes 0/0 so the chart draws no point for that stage', () => {
    const card = toDungeonDeathsCard(emptyStageDeaths);
    expect(emptyStageDeaths.deathRuns.filter((row) => row.rate === null)).toHaveLength(2);
    expect(card.stages).toEqual([
      { stage: '2단계', count: 0, total: 0 },
      { stage: '3단계', count: 2, total: 2 },
      { stage: '4단계', count: 1, total: 10 },
      { stage: '5단계', count: 0, total: 0 },
    ]);
  });
});

describe('toDungeonMonstersCard', () => {
  it('keeps the API order and labels role · grade', () => {
    const card = toDungeonMonstersCard(monsters);
    expect(card.rows[0]).toMatchObject({
      name: '고대의 균열 추적자',
      roleGrade: '일반 · 강',
      encPerDay: 110.4286,
      death100: 0,
      ttk: 1.3,
      hp: 2.3998,
      level: 245,
      lowSample: false,
    });
    expect(card.rows).toHaveLength(monsters.rows.length);
  });

  it('labels unknown roles "–" and bosses without a grade', () => {
    expect(roleGradeLabel(null, null)).toBe('–');
    expect(roleGradeLabel('boss', 'boss')).toBe('보스');
    expect(roleGradeLabel('midboss', 'strong')).toBe('중간 보스 · 강');
  });
});

// The compare block is the card's core values over B, the same shape as the view's (backend
// 「비교 기간」: compare = the card asked with B's dates). These start from the real answers above
// as B and change a few values, so A and B differ where the test looks.

describe('dungeonQuerySchema', () => {
  const base = { dungeon: 'forest', to: '2026-11-29', days: 7 };
  it('takes compareTo and compareDays together or not at all', () => {
    expect(dungeonQuerySchema.safeParse(base).success).toBe(true);
    expect(
      dungeonQuerySchema.safeParse({ ...base, compareTo: '2026-11-22', compareDays: 7 }).success,
    ).toBe(true);
    expect(dungeonQuerySchema.safeParse({ ...base, compareTo: '2026-11-22' }).success).toBe(false);
    expect(dungeonQuerySchema.safeParse({ ...base, compareDays: 7 }).success).toBe(false);
    expect(
      dungeonQuerySchema.safeParse({ ...base, compareTo: '11/22', compareDays: 7 }).success,
    ).toBe(false);
  });
});

describe('toDungeonTrendCard with a compare period', () => {
  it('lines Day N up: the view from its first day, B its own days', () => {
    const card = toDungeonTrendCard(compareTrend);
    expect(card.dates).toEqual(['11/03']);
    expect(card.enc).toEqual([0]);
    expect(card.runs).toEqual([0]);
    expect(card.death).toEqual([null]);
    expect(card.highlight).toBeNull();
    expect(card.comparePeriod).toEqual({ from: '2026-11-02', to: '2026-11-02', days: 1 });
    expect(card.compare).toEqual({
      dates: ['11/02'],
      enc: [25],
      runs: [0],
      death: [8],
      encounters: [25],
      patches: [],
    });
    expect(card.patchNote).toBe('조회 기간 중 패치 없음 · 비교 기간 중 패치 없음');
    // The view has nothing that day, B has: still something to draw.
    expect(card.empty).toBe(false);
  });

  it('names the period of each patch', () => {
    const { comparePeriod, compare } = compareTrend;
    if (!comparePeriod || !compare) throw new Error('the fixture has a compare period');
    const card = toDungeonTrendCard({
      ...compareTrend,
      comparePeriod,
      compare: { ...compare, events: [{ date: '2026-11-02', label: '레벨 상한 500' }] },
    });
    expect(card.patchNote).toBe('조회 기간 중 패치 없음 · 비교 기간 11/02 패치: 레벨 상한 500');
    expect(card.compare?.patches).toEqual([{ date: '11/02', label: '패치 11/02' }]);
  });

  it('keeps the 7-day axis and its band without B', () => {
    const card = toDungeonTrendCard({ ...compareTrend, comparePeriod: null, compare: null });
    expect(card.dates).toEqual(['11/01', '11/02', '11/03']);
    expect(card.highlight).toEqual({ from: '11/03', to: '11/03' });
    expect(card.compare).toBeNull();
  });
});

describe('toDungeonPlayersCard with a compare period', () => {
  const compare = {
    level: players.level.map((row) =>
      row.stage === 3 ? { ...row, pct: [10, 20, 30, 40, 0], nPerDay: 1.5, n: 12, low: true } : row,
    ),
    armor: players.armor,
  };
  it("puts each stage's B bar on its row", () => {
    const card = toDungeonPlayersCard({ ...players, comparePeriod: B_PERIOD, compare });
    expect(card.comparePeriod).toEqual(B_PERIOD);
    const stage3 = card.level.find((row) => row.stage === 3);
    expect(stage3?.values).toEqual({ level0: 0, level1: 0, level2: 0, level3: 0, level4: 100 });
    expect(stage3?.compare).toEqual({
      values: { level0: 10, level1: 20, level2: 30, level3: 40, level4: 0 },
      perDay: 1.5,
      lowSample: true,
    });
    expect(card.armor[0].compare?.perDay).toBe(7.1429);
  });

  it('has no B bars without a compare period', () => {
    const card = toDungeonPlayersCard({ ...players, comparePeriod: null, compare: null });
    expect(card.comparePeriod).toBeNull();
    expect(card.level.every((row) => row.compare === undefined)).toBe(true);
  });
});

describe('toDungeonFlowCard with a compare period', () => {
  it('adds B to the four share charts', () => {
    const card = toDungeonFlowCard({
      ...flow,
      comparePeriod: B_PERIOD,
      compare: {
        runType: flow.runType.map((row) => ({ ...row, pct: [50, 25, 25], nPerDay: 3 })),
        encPerRun: flow.encPerRun,
        sankey: { ...flow.sankey, entry: 0 },
        toFirst: flow.toFirst,
        toNext: flow.toNext,
      },
    });
    expect(card.runType[0].compare).toEqual({
      values: { gather: 50, mixed: 25, combat: 25 },
      perDay: 3,
      lowSample: false,
    });
    expect(card.toNext[0].compare?.values).toEqual(card.toNext[0].values);
    // B's sankey has no runs here: the flows stay the view's alone.
    expect(card.sankey).toEqual(toSankey(flow.sankey));
  });

  it("gives each sankey flow B's runs", () => {
    const b = { ...flow.sankey, entry: 62, pre: [31, 27, 4], post: [30, 20, 2, 6] };
    const sankey = toSankey(flow.sankey, b);
    expect(
      sankey?.links.map((link) => [link.source, link.target, link.value, link.compareValue]),
    ).toEqual([
      ['entry', 'noMining', 11, 31],
      ['entry', 'mined', 39, 27],
      ['entry', 'leftEarly', 0, 4],
      ['noMining', 'first', 11, 31],
      ['mined', 'first', 39, 27],
      ['first', 'mining', 42, 30],
      ['first', 'next', 8, 20],
      ['first', 'death', 0, 6],
      ['first', 'left', 0, 2],
    ]);
    expect(sankey?.nodes.map((node) => node.label)).toEqual([
      '입장',
      '채굴 없이 교전',
      '채굴 후 교전',
      '무교전 퇴장',
      '첫 교전',
      '채굴',
      '다음 전투',
      '사망',
      '퇴장',
    ]);
  });
});

describe('toDungeonDeathsCard with a compare period', () => {
  it("gives B's stage rates and B's maps of the view's stage", () => {
    const layers = deaths.map.layers.map((layer) => layer.map((count) => count + 1));
    const card = toDungeonDeathsCard({
      ...deaths,
      comparePeriod: B_PERIOD,
      compare: {
        deathRuns: deaths.deathRuns.map((row) =>
          row.stage === 2 ? { ...row, died: 2, n: 8, rate: 25 } : row,
        ),
        map: { ...deaths.map, layers, totals: [100, 50, 4] },
      },
    });
    expect(card.compareStages?.[0]).toEqual({ stage: '2단계', count: 2, total: 8 });
    expect(card.compareStages).toHaveLength(4);
    expect(card.mapStage).toBe(3);
    expect(card.compareMaps?.map((map) => map.total)).toEqual([100, 50, 4]);
    expect(card.compareMaps?.[0].cells[0][0]).toBe((deaths.map.layers[0][0] ?? 0) + 1);
  });

  it('has no B without a compare period', () => {
    const card = toDungeonDeathsCard({ ...deaths, comparePeriod: null, compare: null });
    expect([card.comparePeriod, card.compareStages, card.compareMaps]).toEqual([null, null, null]);
  });
});

describe('toDungeonMonstersCard with a compare period', () => {
  it('matches B rows by monster and keeps "not met in B" as 0 and nulls', () => {
    const [first, second] = monsters.rows;
    const card = toDungeonMonstersCard({
      ...monsters,
      comparePeriod: B_PERIOD,
      compare: {
        rows: monsters.rows.map((row) =>
          row.monster === second.monster
            ? {
                monster: row.monster,
                encPerDay: 0,
                death100: null,
                ttk: null,
                hp: null,
                level: null,
                low: true,
              }
            : { ...row, encPerDay: 85.8 },
        ),
      },
    });
    expect(card.rows[0].monster).toBe(first.monster);
    expect(card.rows[0].compare).toMatchObject({ encPerDay: 85.8, ttk: 1.3, lowSample: false });
    expect(card.rows[1].compare).toEqual({
      encPerDay: 0,
      death100: null,
      ttk: null,
      hp: null,
      level: null,
      lowSample: true,
    });
  });

  it('has no B without a compare period', () => {
    const card = toDungeonMonstersCard({ ...monsters, comparePeriod: null, compare: null });
    expect(card.rows.every((row) => row.compare === null)).toBe(true);
  });
});

describe('compare rows matched by key, not by position', () => {
  it('matches B stages in any order and leaves a stage B lacks without a B bar', () => {
    const compare = {
      // Reversed, and without 5단계.
      level: [...players.level].reverse().filter((row) => row.stage !== 5),
      armor: players.armor,
    };
    const card = toDungeonPlayersCard({ ...players, comparePeriod: B_PERIOD, compare });
    card.level
      .filter((row) => row.stage !== 5)
      .forEach((row) => expect(row.compare?.values).toEqual(row.values));
    expect(card.level.find((row) => row.stage === 5)?.compare).toBeUndefined();
  });

  it('matches B monsters in any order and reads a missing one as not met in B', () => {
    const [first, second, ...rest] = monsters.rows;
    const card = toDungeonMonstersCard({
      ...monsters,
      comparePeriod: B_PERIOD,
      compare: {
        // B in another order and without the second monster.
        rows: [...rest, first].reverse().map((row) => ({
          monster: row.monster,
          encPerDay: row.encPerDay,
          death100: row.death100,
          ttk: row.ttk,
          hp: row.hp,
          level: row.level,
          low: row.low,
        })),
      },
    });
    expect(card.rows[0].compare?.encPerDay).toBe(first.encPerDay);
    expect(card.rows[1].monster).toBe(second.monster);
    expect(card.rows[1].compare).toEqual({
      encPerDay: 0,
      death100: null,
      ttk: null,
      hp: null,
      level: null,
      lowSample: true,
    });
    expect(card.rows[2].compare?.ttk).toBe(rest[0].ttk);
  });
});

describe('toDungeonTrendCard over several days', () => {
  // A 3 days (11/27–11/29) on a 7-day axis, B 3 days (11/20–11/22); a patch on Day 2 of each.
  const days = ['11-23', '11-24', '11-25', '11-26', '11-27', '11-28', '11-29'].map(
    (day) => `2026-${day}`,
  );
  const response: DungeonTrendResponse = {
    dataVersion: 'test',
    period: { from: '2026-11-27', to: '2026-11-29', days: 3 },
    days,
    viewFrom: '2026-11-27',
    enc: [1, 2, 3, 4, 50, 60, 70],
    runs: [1, 1, 1, 1, 5, 6, 7],
    death: [0, 0, 0, 0, 2, null, 1],
    deathN: [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 50],
      [0, 0],
      [1, 70],
    ],
    events: [{ date: '2026-11-28', label: '보스 체력 조정' }],
    comparePeriod: { from: '2026-11-20', to: '2026-11-22', days: 3 },
    compare: {
      days: ['2026-11-20', '2026-11-21', '2026-11-22'],
      enc: [40, 45, 55],
      runs: [4, 5, 6],
      death: [2.5, 0, null],
      deathN: [
        [1, 40],
        [0, 45],
        [0, 0],
      ],
      events: [{ date: '2026-11-21', label: '레벨 상한 500' }],
    },
  };

  it('puts Day N of both periods at the same index', () => {
    const card = toDungeonTrendCard(response);
    expect(card.dates).toEqual(['11/27', '11/28', '11/29']);
    expect(card.compare?.dates).toEqual(['11/20', '11/21', '11/22']);
    expect(card.enc).toEqual([50, 60, 70]);
    expect(card.compare?.enc).toEqual([40, 45, 55]);
    expect(card.death).toEqual([2, null, 1]);
    expect(card.compare?.death).toEqual([2.5, 0, null]);
    expect(card.encounters).toEqual([50, 0, 70]);
  });

  it('keeps both patches when they fall on the same Day N', () => {
    const card = toDungeonTrendCard(response);
    // Day 2: A's 11/28 and B's 11/21; the chart draws both at the view's 11/28.
    expect(card.patches).toEqual([{ date: '11/28', label: '패치 11/28' }]);
    expect(card.compare?.patches).toEqual([{ date: '11/21', label: '패치 11/21' }]);
    expect(card.dates.indexOf('11/28')).toBe(card.compare?.dates.indexOf('11/21'));
    expect(card.patchNote).toBe(
      '조회 기간 11/28 패치: 보스 체력 조정 · 비교 기간 11/21 패치: 레벨 상한 500',
    );
  });
});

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
import paddedTrendFixture from './__fixtures__/dungeon-nether-trend-s3-2026-11-18-3d.json';
import { resolveDungeonState } from './dungeon';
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

describe('resolveDungeonState', () => {
  it('defaults to every stage, the view period in every card and no map stage', () => {
    expect(resolveDungeonState({})).toEqual({
      stage: undefined,
      scopes: { players: 'period', flow: 'period', deaths: 'period', monsters: 'period' },
      mapStage: undefined,
    });
  });

  it('reads the stage, the card scopes and the map stage', () => {
    expect(
      resolveDungeonState({ stage: '3', flowScope: 'all', deathsScope: 'all', mapStage: '5' }),
    ).toEqual({
      stage: 3,
      scopes: { players: 'period', flow: 'all', deaths: 'all', monsters: 'period' },
      mapStage: 5,
    });
  });

  it('drops values the backend would reject', () => {
    const state = resolveDungeonState({ stage: '1', mapStage: '6', playersScope: 'view' });
    expect(state.stage).toBeUndefined();
    expect(state.mapStage).toBeUndefined();
    expect(state.scopes.players).toBe('period');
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

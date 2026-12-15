import { describe, expect, it } from 'vitest';

import type {
  CatalogResponse,
  MonsterAbilitiesResponse,
  MonsterComparisonResponse,
  MonsterInfoResponse,
  MonsterOutcomesResponse,
  MonsterReadinessResponse,
} from '@/types/screen-api';

import {
  STORY_ABILITIES,
  STORY_COMPARISON,
  STORY_INFO,
  STORY_KPIS,
  STORY_OUTCOMES,
  STORY_READINESS,
} from '@/components/monster/monster-story-data';

import catalogFixture from './__fixtures__/catalog.json';
import abilitiesFixture from './__fixtures__/monster-abilities-2026-11-29-7d.json';
import comparisonAreaFixture from './__fixtures__/monster-comparison-area-forest-5.json';
import comparisonFixture from './__fixtures__/monster-comparison-2026-11-29-7d.json';
import infoFixture from './__fixtures__/monster-info-rift_stalker_strong.json';
import outcomesCompareFixture from './__fixtures__/monster-outcomes-compare-small_zombie.json';
import outcomesFixture from './__fixtures__/monster-outcomes-2026-11-29-7d.json';
import readinessFixture from './__fixtures__/monster-readiness-2026-11-29-7d.json';
import readinessAEmptyFixture from './__fixtures__/monster-readiness-compare-a-empty.json';
import { toCatalogData } from './catalog';
import {
  placeLabel,
  placeOptions,
  READINESS_AXES,
  roleGradeLabel,
  toAbilitiesCard,
  toComparisonCard,
  toMonsterInfo,
  toMonsterKpis,
  toOutcomesCard,
  toReadinessCard,
} from './monster-transform';

// Fixtures are real backend answers for rift_stalker_strong (고대의 균열 추적자), every place,
// to=2026-11-29, days=7 (comparison also peers=area at 숲 5단계). Expected numbers match the
// analysis reference (dashboard_v3/backend/period.py monster(D, 'rift_stalker_strong', '전체',
// '11/29', 7)): kpi 180.2857 / 0 / 95.8796, m910 killed 1,210 · 95.8796% · 1.4 s, m11
// [0, 1, 35, 11, 5, 0], m2 units 15 (숲|5), m345 band 3 63.5714 / 96.1798 / 1.5.
// JSON imports widen literal unions, so the fixtures go through unknown.
const names = toCatalogData(catalogFixture as CatalogResponse).dungeonNames;
const info = infoFixture as unknown as MonsterInfoResponse;
const outcomes = outcomesFixture as unknown as MonsterOutcomesResponse;
const comparison = comparisonFixture as unknown as MonsterComparisonResponse;
const comparisonArea = comparisonAreaFixture as unknown as MonsterComparisonResponse;
const readiness = readinessFixture as unknown as MonsterReadinessResponse;
const abilities = abilitiesFixture as unknown as MonsterAbilitiesResponse;

describe('labels', () => {
  it('names role and grade as monster.js', () => {
    expect(roleGradeLabel('mob', 'strong')).toBe('일반 · 강함(고대의)');
    expect(roleGradeLabel('boss', 'boss')).toBe('보스');
    expect(roleGradeLabel(null, null)).toBe('–');
  });

  it('names places as monster.js PL', () => {
    expect(placeLabel(null, names)).toBe('모든 장소 · 전체 단계');
    expect(placeLabel({ area: 'field', stage: 0 }, names)).toBe('필드');
    expect(placeLabel({ area: 'unknown', stage: 1 }, names)).toBe('종류 모름 · 1단계');
    expect(placeLabel({ area: 'forest', stage: 5 }, names)).toBe('숲 · 5단계');
  });
});

describe('toMonsterInfo', () => {
  const data = toMonsterInfo(info, names);

  it('fills the three info columns (Figma 309:244)', () => {
    expect(data.roleGrade).toBe('일반 · 강함(고대의)');
    expect(data.roleGroup).toBe('일반 몬스터');
    expect(data.dropSummary).toBe('살아 있는 수지 · 생명의 포자 외 6');
    expect(data.dropRows).toHaveLength(8);
    expect(data.dropRows[0]).toEqual({
      name: '살아 있는 수지',
      value: '0.50개 (확률 49.9% × 1.0개)',
    });
    expect(data.dungeonSummary).toBe('숲 · 광산 · 네더');
    expect(data.placeRows[0]).toEqual({ name: '숲 · 5단계', value: '7,798회' });
  });

  it('writes codex values with the reference decimals', () => {
    // Attack interval: one decimal (1.6 → "1.6초", 2 → "2.0초"), unlike the hub's whole seconds.
    expect(
      toMonsterInfo({ ...info, codex: { ...info.codex, attackInterval: 1.6 } }, names).codexRows[2]
        ?.value,
    ).toBe('1.6초');
    expect(data.codexRows.map((row) => row.value)).toEqual([
      '156',
      '52',
      '2.0초',
      '1.3블록',
      '18블록',
      '26블록',
      '0.60',
    ]);
  });

  it('says so when a monster has no drops or dungeon', () => {
    const bare = toMonsterInfo(
      { ...info, drops: [], places: [{ area: 'field', stage: 0, enc: 40 }] },
      names,
    );
    expect(bare.dropSummary).toBe('기록 없음');
    expect(bare.dungeonSummary).toBe('필드');
  });

  it('offers every place first, then the monster places', () => {
    const options = placeOptions(info.places, names);
    expect(options[0]).toEqual({ value: 'all', label: '모든 장소 · 전체 단계' });
    expect(options[1]).toEqual({ value: 'forest:5', label: '숲 · 5단계' });
    expect(options.at(-1)).toEqual({ value: 'field:0', label: '필드' });
  });
});

describe('toMonsterKpis', () => {
  it('matches the Figma KPI row (180.3 회/일 · 0.00 회 · 95.9 %)', () => {
    expect(toMonsterKpis(outcomes)).toEqual([
      { label: '교전 수', value: '180.3', unit: '회/일', caption: '교전 1,262회 / 7일' },
      { label: '100교전당 사망', value: '0.00', unit: '회', caption: '사망 0회 / 교전 1,262회' },
      { label: '몬스터 처치율', value: '95.9', unit: '%', caption: '처치 1,210회 / 교전 1,262회' },
    ]);
  });

  it('shows "–" without encounters', () => {
    const none = { ...outcomes.summary, enc: 0, encPerDay: 0, death100: null, killRate: null };
    const kpis = toMonsterKpis({ ...outcomes, summary: none });
    expect(kpis.map((kpi) => kpi.value)).toEqual(['0.0', '–', '–']);
  });
});

describe('toOutcomesCard', () => {
  const data = toOutcomesCard(outcomes);

  it('keeps each day with MM/DD dates and no band on a 7-day view', () => {
    expect(data.daily[0]).toEqual({ date: '11/23', count: 472, rate: 0 });
    expect(data.dailyDays).toBe(7);
    expect(data.highlight).toBeNull();
    expect(data.patchStatus).toBe('조회 기간 중 패치 없음');
    // The fixture has no B (comparePeriod null): A only.
    expect(data.comparePeriod).toBeNull();
    expect(data.daily.every((day) => day.compareDate === undefined)).toBe(true);
    expect(data.comparePatches).toEqual([]);
    expect(data.durationRows.every((row) => row.compare === null)).toBe(true);
    expect(data.unkilledEnd.every((row) => row.compare === undefined)).toBe(true);
    expect(data.compareUnkilledCount).toBeNull();
  });

  it('bands the queried days when the axis was padded to 7 days', () => {
    const padded = toOutcomesCard({
      ...outcomes,
      period: { from: '2026-11-28', to: '2026-11-29', days: 2 },
      daily: {
        ...outcomes.daily,
        viewFrom: '2026-11-28',
        events: [{ date: '2026-11-24', label: '예시' }],
      },
    });
    expect(padded.highlight).toEqual({ from: '11/28', to: '11/29' });
    // A patch on the padded part is drawn but not "in the view".
    expect(padded.patchStatus).toBe('조회 기간 중 패치 없음');
  });

  it('splits durations by kill (m910) and unkilled ends in the API order (m11)', () => {
    expect(
      data.durationRows.map((row) => [row.label, row.current.count, row.current.median]),
    ).toEqual([
      ['처치', 1210, 1.4],
      ['미처치', 52, 0.3],
    ]);
    expect(data.durationRows.map((row) => row.current.pct[0])).toEqual([19.9174, 80.7692]);
    expect(data.durationBinLabels.at(-1)).toBe('60초 초과');
    expect(data.unkilledCount).toBe(52);
    expect(data.unkilledEnd.map((row) => [row.label, row.count])).toEqual([
      ['사망', 0],
      ['던전을 나감', 1],
      ['거리 이탈', 35],
      ['다른 몬스터와 싸움', 11],
      ['근처에 머묾', 5],
      ['위치 기록 없음', 0],
    ]);
    expect(data.scopeNote).toBe('조회 기간 7일');
  });

  it('has no unkilled rows when every encounter was killed', () => {
    const allKilled = toOutcomesCard({
      ...outcomes,
      unkilledEnd: { n: [0, 0, 0, 0, 0, 0], pct: null },
    });
    expect(allKilled.unkilledEnd).toEqual([]);
  });

  it('keeps "no value" for a group without encounters (median null → "–", not 0)', () => {
    const allKilled = toOutcomesCard({
      ...outcomes,
      duration: {
        killed: { n: 1262, share: 100, median: 1.4, pct: outcomes.duration.killed.pct },
        unkilled: { n: 0, share: 0, median: null, pct: null },
      },
      unkilledEnd: { n: [0, 0, 0, 0, 0, 0], pct: null },
    });
    expect(allKilled.durationRows[1].current).toEqual({
      count: 0,
      median: null,
      pct: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    });
  });

  it('names the view period only (the 전체 날짜 toggle is gone)', () => {
    expect(toOutcomesCard({ ...outcomes, scope: 'all' }).scopeNote).toBe('조회 기간 7일');
  });
});

describe('toOutcomesCard with the compare period B', () => {
  // Backend e2e (test/monsters.e2e-spec.ts 「비교 기간 B」): small_zombie, A = 11/03 (no
  // encounters, axis padded back to 11/01), B = 11/01 (all 30). The compare block is the e2e
  // expected value as is; the A part follows the e2e fixture (encounters on 11/01 only).
  const compared = outcomesCompareFixture as unknown as MonsterOutcomesResponse;
  const data = toOutcomesCard(compared);

  it('puts B Day N under A Day N, counting from viewFrom (not from the padded axis)', () => {
    expect(data.comparePeriod).toEqual({ from: '2026-11-01', to: '2026-11-01', days: 1 });
    expect(data.daily).toEqual([
      { date: '11/01', count: 30, rate: 6.6667 },
      { date: '11/02', count: 0, rate: null },
      {
        date: '11/03',
        count: 0,
        rate: null,
        compareDate: '11/01',
        compareCount: 30,
        compareRate: 6.6667,
      },
    ]);
    expect(data.highlight).toEqual({ from: '11/03', to: '11/03' });
    expect(data.patchStatus).toBe('조회 기간 중 패치 없음 · 비교 기간 중 패치 없음');
    // A has no encounters, B has: the chart still draws.
    expect(data.dailyEmpty).toBe(false);
  });

  it('gives each duration row B next to A, and B per unkilled end', () => {
    expect(data.durationRows[0]).toEqual({
      key: 'killed',
      label: '처치',
      current: { count: 0, median: null, pct: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
      compare: { count: 25, median: 2, pct: [0, 0, 20, 40, 40, 0, 0, 0, 0] },
    });
    expect(data.durationRows[1].compare).toEqual({
      count: 5,
      median: 4,
      pct: [0, 0, 0, 0, 100, 0, 0, 0, 0],
    });
    expect(data.durationEmpty).toBe(false);
    // A has no unkilled encounters but B has 5: the rows stay, A's share is no value (null,
    // "– · 0회"), not 0.0%.
    expect(data.unkilledEnd.map((row) => [row.label, row.share, row.count, row.compare])).toEqual([
      ['사망', null, 0, { share: 40, count: 2 }],
      ['던전을 나감', null, 0, { share: 20, count: 1 }],
      ['거리 이탈', null, 0, { share: 20, count: 1 }],
      ['다른 몬스터와 싸움', null, 0, { share: 0, count: 0 }],
      ['근처에 머묾', null, 0, { share: 20, count: 1 }],
      ['위치 기록 없음', null, 0, { share: 0, count: 0 }],
    ]);
    expect(data.unkilledCount).toBe(0);
    expect(data.compareUnkilledCount).toBe(5);
  });

  it('moves B patches to the A date of their Day N and names both periods in the status', () => {
    const week = { ...outcomes.daily, events: [{ date: '2026-11-17', label: '레벨 상한 500' }] };
    const withPatch = toOutcomesCard({
      ...outcomes,
      comparePeriod: { from: '2026-11-16', to: '2026-11-22', days: 7 },
      compare: {
        daily: {
          ...week,
          days: week.days.map((_, i) => `2026-11-${16 + i}`),
          viewFrom: '2026-11-16',
        },
        duration: outcomes.duration,
        unkilledEnd: outcomes.unkilledEnd,
      },
    });
    // Figma 1451:11475: "비교 B · 11/17 패치" on 11/24 (Day 2).
    expect(withPatch.comparePatches).toEqual([{ date: '11/24', label: '비교 B · 11/17 패치' }]);
    expect(withPatch.patchStatus).toBe(
      '조회 기간 중 패치 없음 · 비교 기간 11/17 패치: 레벨 상한 500',
    );
    expect(withPatch.daily[1]).toMatchObject({ date: '11/24', compareDate: '11/17' });
  });

  it('treats a response without compare keys (saved before B) as no B', () => {
    const old: Partial<MonsterOutcomesResponse> = { ...outcomes };
    delete old.comparePeriod;
    delete old.compare;
    expect(toOutcomesCard(old as MonsterOutcomesResponse).comparePeriod).toBeNull();
  });
});

describe('toComparisonCard', () => {
  const monster = { role: info.role, grade: info.grade };

  it('compares with the same grade at the busiest place (m2)', () => {
    const data = toComparisonCard(comparison, monster, names);
    expect(data.selfLabel).toBe('이 몬스터 · 숲 5단계');
    expect(data.areaPeersLabel).toBe('같은 장소(숲 · 5단계)의 모든 몬스터');
    expect(data.caption).toBe(
      '일반 · 강함(고대의) 몬스터의 장소별 기록 15건과 비교 · 교전 30회 미만 제외 · 조회 기간 7일',
    );
    expect(data.rows[0]).toEqual({
      key: 'encPerDay',
      label: '교전 수(일평균)',
      value: 95.7143,
      range: { min: 4.7143, mean: 23.6762, max: 57 },
      lowSample: false,
    });
    expect(data.rows.map((row) => row.key)).toEqual([
      'encPerDay',
      'death100',
      'killRate',
      'ttk',
      'level',
    ]);
    expect(data.empty).toBe(false);
  });

  it('names the place group when compared at a place', () => {
    const data = toComparisonCard(comparisonArea, monster, names);
    expect(data.peers).toBe('area');
    expect(data.caption.startsWith('숲 · 5단계의 모든 몬스터 기록')).toBe(true);
  });

  it('keeps all five rows when this monster has no value for one (no solo kill)', () => {
    const data = toComparisonCard(
      {
        ...comparison,
        me: { ...comparison.me, ttk: null },
        metrics: { ...comparison.metrics, ttk: null },
      },
      monster,
      names,
    );
    expect(data.rows).toHaveLength(5);
    expect(data.rows[3]).toMatchObject({ key: 'ttk', value: null, range: null });
  });

  it('is empty without units to compare', () => {
    const none = toComparisonCard(
      {
        ...comparison,
        units: 0,
        metrics: { encPerDay: null, death100: null, killRate: null, ttk: null, level: null },
      },
      monster,
      names,
    );
    expect(none.empty).toBe(true);
    expect(none.rows.every((row) => row.range === null)).toBe(true);
  });
});

describe('toReadinessCard', () => {
  const data = toReadinessCard(readiness);

  it('names weapon bands and keeps per-day encounters (m345)', () => {
    expect(data.axisLabel).toBe('무기');
    expect(data.charts.encPerDay.map((d) => d.group)).toEqual([
      '맨손',
      '나무',
      '돌',
      '철',
      '금',
      '다이아',
      '네더라이트',
    ]);
    expect(data.charts.encPerDay[3]).toEqual({
      group: '철',
      value: 63.5714,
      players: null,
      encounters: 445,
    });
    expect(data.charts.killRate[3].value).toBe(96.1798);
    expect(data.charts.dur[5]).toEqual({
      group: '다이아',
      value: 1.1,
      players: 6,
      encounters: 477,
    });
  });

  it('defines each axis as "기준 = …" for the caption (#109: 레벨 too)', () => {
    expect(READINESS_AXES.level.definition).toBe(
      '레벨 = 교전한 플레이어의 레벨 · 101 이상은 11/17 패치 뒤에만 나옴',
    );
    expect(READINESS_AXES.armor.definition).toMatch(/^방어구 = /);
    expect(READINESS_AXES.weapon.definition).toMatch(/^무기 = /);
  });

  it('draws a band without encounters as 0 per day and "–" for rates, 0 players', () => {
    expect(data.charts.encPerDay[0]).toEqual({
      group: '맨손',
      value: 0,
      players: 0,
      encounters: 0,
    });
    expect(data.charts.death100[0].value).toBeNull();
    expect(data.overall).toEqual({ encPerDay: 180.2857, death100: 0, killRate: 95.8796, dur: 1.4 });
    expect(data.empty).toBe(false);
  });
});

describe('toReadinessCard with the compare period B', () => {
  // The compare block is the card's own core over B's dates, so B's bands go through the same
  // mapping as A's (here the real A bands stand in as B's).
  it('maps B bands like A bands and keeps the reference A only', () => {
    const data = toReadinessCard({
      ...readiness,
      comparePeriod: { from: '2026-11-16', to: '2026-11-22', days: 7 },
      compare: { bands: readiness.bands },
    });
    expect(data.compareCharts).toEqual(data.charts);
    expect(data.overall).toEqual(readiness.overall);
  });

  // A with no encounter in any band, B with the real bands (the A fixture's): the card draws B
  // instead of the empty state.
  it('is not empty when only B has encounters', () => {
    const aEmpty = toReadinessCard(readinessAEmptyFixture as unknown as MonsterReadinessResponse);
    expect(aEmpty.empty).toBe(false);
    expect(aEmpty.charts.encPerDay.every((datum) => datum.encounters === 0)).toBe(true);
    expect(aEmpty.compareCharts?.encPerDay[3]).toEqual({
      group: '철',
      value: 63.5714,
      players: null,
      encounters: 445,
    });
    // Neither period has encounters: empty.
    expect(
      toReadinessCard({
        ...readinessAEmptyFixture,
        compare: { bands: readinessAEmptyFixture.bands },
      } as unknown as MonsterReadinessResponse).empty,
    ).toBe(true);
  });

  it('maps a B band without encounters and a B band with hidden players like A', () => {
    const b = toReadinessCard(
      readinessAEmptyFixture as unknown as MonsterReadinessResponse,
    ).compareCharts;
    // B 맨손: no encounters → 0 per day, "–" for the rates, 0 players (not "<5명").
    expect(b?.encPerDay[0]).toEqual({ group: '맨손', value: 0, players: 0, encounters: 0 });
    expect(b?.death100[0].value).toBeNull();
    expect(b?.killRate[0].value).toBeNull();
    expect(b?.dur[0].value).toBeNull();
    // B 철: 445 encounters but the API hides players under 5 (null → "<5명").
    expect(b?.killRate[3]).toEqual({ group: '철', value: 96.1798, players: null, encounters: 445 });
  });

  it('has no B charts without B', () => {
    expect(toReadinessCard(readiness).compareCharts).toBeNull();
  });
});

describe('toAbilitiesCard', () => {
  it('maps abilities to table rows with the all-kinds median flag (m6)', () => {
    const data = toAbilitiesCard(abilities);
    expect(data.rows[0]).toEqual({
      key: 'rift_stalker_strong_melee',
      label: '근접 공격',
      casts: 1539,
      hits: 441,
      useShare: 49.3269,
      damageShare: 91.3206,
      hitRate: 28.655,
      hitRateNormal: 28.8798,
      damagePerHit: 6.5745,
      damagePerHitNormal: 7.3667,
      normalFromAllKinds: true,
    });
    expect(data.scopeNote).toBe('조회 기간 7일');
    expect(data.compareRows).toBeNull();
  });

  it('maps B rows in A order with B medians; a row not used in B reads no hits', () => {
    const [melee, ...rest] = abilities.rows;
    // SCREEN_API_GUIDE.md: a row not used in B has use 0, hit 0 and null rates, its shares of
    // B's totals (0) and B's bench of that kind.
    const unused = {
      ...melee,
      use: 0,
      hit: 0,
      useShare: 0,
      dmgShare: 0,
      hitRate: null,
      pct: null,
      pct1: null,
      multiShare: null,
      evPerHit: null,
      bench: { ...melee.bench, hitRate: 30.4, pct: 7.8 },
    };
    const data = toAbilitiesCard({
      ...abilities,
      comparePeriod: { from: '2026-11-16', to: '2026-11-22', days: 7 },
      compare: { rows: [unused, ...rest] },
    });
    expect(data.compareRows).toHaveLength(data.rows.length);
    expect(data.compareRows?.[0]).toEqual({
      key: 'rift_stalker_strong_melee',
      label: '근접 공격',
      casts: 0,
      hits: 0,
      useShare: 0,
      damageShare: 0,
      hitRate: null,
      hitRateNormal: 30.4,
      damagePerHit: null,
      damagePerHitNormal: 7.8,
      normalFromAllKinds: true,
    });
    expect(data.compareRows?.slice(1)).toEqual(data.rows.slice(1));
  });
});

describe('story data (src/components/monster/monster-story-data.ts)', () => {
  // The stories show the transforms' output for these fixtures; a change to a transform must
  // update the story data too.
  it('is the transforms run on the fixtures', () => {
    expect(toMonsterInfo(info, names)).toEqual(STORY_INFO);
    expect(toMonsterKpis(outcomes)).toEqual(STORY_KPIS);
    expect(toOutcomesCard(outcomes)).toEqual(STORY_OUTCOMES);
    expect(toComparisonCard(comparison, { role: info.role, grade: info.grade }, names)).toEqual(
      STORY_COMPARISON,
    );
    expect(toReadinessCard(readiness)).toEqual(STORY_READINESS);
    expect(toAbilitiesCard(abilities)).toEqual(STORY_ABILITIES);
  });
});

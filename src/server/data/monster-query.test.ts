import { describe, expect, it } from 'vitest';

import type { CatalogResponse, MonsterPlaceEnc } from '@/types/screen-api';

import catalogFixture from './__fixtures__/catalog.json';
import { toCatalogData } from './catalog';

import {
  parseDungeonStage,
  placeAmong,
  parseMonsterControls,
  parsePlaceParams,
  resolveDungeonPlace,
} from './monster-query';

describe('parsePlaceParams', () => {
  it('reads a place the API takes', () => {
    expect(parsePlaceParams({ area: 'forest', stage: '5' })).toEqual({ area: 'forest', stage: 5 });
    expect(parsePlaceParams({ area: 'field', stage: '0' })).toEqual({ area: 'field', stage: 0 });
    expect(parsePlaceParams({ area: 'unknown', stage: '1' })).toEqual({
      area: 'unknown',
      stage: 1,
    });
  });

  it('falls back to every place on a half or malformed pair', () => {
    expect(parsePlaceParams({})).toBeNull();
    expect(parsePlaceParams({ area: 'forest' })).toBeNull();
    expect(parsePlaceParams({ stage: '3' })).toBeNull();
    expect(parsePlaceParams({ area: 'forest', stage: '1' })).toBeNull();
    expect(parsePlaceParams({ area: 'field', stage: '2' })).toBeNull();
    expect(parsePlaceParams({ area: 'moon', stage: '3' })).toBeNull();
    expect(parsePlaceParams({ area: 'forest', stage: '3.5' })).toBeNull();
    expect(parsePlaceParams({ area: 'forest', stage: '0x3' })).toBeNull();
  });
});

describe('parseDungeonStage', () => {
  it('takes stages 2–5 only', () => {
    expect(parseDungeonStage('3')).toBe(3);
    expect(parseDungeonStage(['4', '2'])).toBe(4);
    expect(parseDungeonStage('1')).toBeUndefined();
    expect(parseDungeonStage('6')).toBeUndefined();
    expect(parseDungeonStage(undefined)).toBeUndefined();
  });
});

describe('resolveDungeonPlace (SCREEN_API_GUIDE.md 5장 9번)', () => {
  // rift_stalker_strong /monsters places (all days, most encounters first).
  const places: MonsterPlaceEnc[] = [
    { area: 'forest', stage: 5, enc: 7798 },
    { area: 'mine', stage: 5, enc: 4350 },
    { area: 'forest', stage: 4, enc: 1713 },
    { area: 'mine', stage: 4, enc: 1560 },
    { area: 'nether', stage: 5, enc: 143 },
    { area: 'field', stage: 0, enc: 142 },
  ];

  it('uses the stage of the URL', () => {
    expect(resolveDungeonPlace('mine', 4, places)).toEqual({ area: 'mine', stage: 4 });
  });

  it('picks the stage with the most encounters in that dungeon on 전체', () => {
    expect(resolveDungeonPlace('forest', undefined, places)).toEqual({ area: 'forest', stage: 5 });
    expect(resolveDungeonPlace('nether', undefined, places)).toEqual({ area: 'nether', stage: 5 });
  });

  it('keeps the first of a tie, as the reference max()', () => {
    const tie: MonsterPlaceEnc[] = [
      { area: 'mine', stage: 3, enc: 50 },
      { area: 'mine', stage: 2, enc: 50 },
    ];
    expect(resolveDungeonPlace('mine', undefined, tie)).toEqual({ area: 'mine', stage: 3 });
  });

  it('opens every place when the monster has no 20+ place in the dungeon', () => {
    expect(resolveDungeonPlace('mountain', undefined, places)).toBeNull();
  });
});

describe('parseMonsterControls', () => {
  it('defaults every control, the group by route', () => {
    expect(parseMonsterControls({}, 'grade')).toEqual({
      outcomesScope: 'period',
      comparisonScope: 'period',
      comparisonPeers: 'grade',
      readinessScope: 'period',
      readinessBy: 'weapon',
      abilitiesScope: 'period',
    });
    expect(parseMonsterControls({}, 'area').comparisonPeers).toBe('area');
  });

  it('reads known values and drops unknown ones', () => {
    const controls = parseMonsterControls(
      { outcomesScope: 'all', comparisonPeers: 'grade', readinessBy: 'level', abilitiesScope: 'x' },
      'area',
    );
    expect(controls.outcomesScope).toBe('all');
    expect(controls.comparisonPeers).toBe('grade');
    expect(controls.readinessBy).toBe('level');
    expect(controls.abilitiesScope).toBe('period');
  });
});

describe('resolveDungeonPlace with /catalog places (no enc)', () => {
  it('takes the first place of the dungeon (most encounters first)', () => {
    const places = [
      { area: 'forest', stage: 5 },
      { area: 'mine', stage: 5 },
      { area: 'forest', stage: 4 },
    ] as const;
    expect(resolveDungeonPlace('forest', undefined, places)).toEqual({ area: 'forest', stage: 5 });
  });
});

describe('placeAmong', () => {
  const places = [
    { area: 'forest', stage: 5 },
    { area: 'field', stage: 0 },
  ] as const;

  it('keeps a place the monster was fought at', () => {
    expect(placeAmong({ area: 'forest', stage: 5 }, places)).toEqual({ area: 'forest', stage: 5 });
  });

  it('drops any other place to every place', () => {
    expect(placeAmong({ area: 'nether', stage: 2 }, places)).toBeNull();
    expect(placeAmong(null, places)).toBeNull();
  });
});

describe('catalog monster lookup by a URL id', () => {
  const { monsters } = toCatalogData(catalogFixture as CatalogResponse);

  it('finds a listed monster', () => {
    const [first] = (catalogFixture as CatalogResponse).monsters;
    expect(monsters.get(first.id)?.name).toBe(first.name);
  });

  // Well-formed ids that are Object's own members: not in /catalog, so the page asks
  // GET /monsters/{id} first and an unknown id becomes the not-found page (soft 404).
  it.each(['constructor', '__proto__', 'tostring', 'hasownproperty', 'valueof'])(
    'has no entry for %s',
    (id) => {
      expect(monsters.get(id)).toBeUndefined();
      expect(monsters.has(id)).toBe(false);
    },
  );
});

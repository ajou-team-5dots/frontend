import { describe, expect, it } from 'vitest';

import { dungeonTrail } from './breadcrumbs';
import {
  dungeonHref,
  dungeonMonsterHref,
  homeHref,
  isDungeonId,
  monsterHref,
  periodParams,
} from './screen-links';

const PERIOD = { to: '2026-11-15', days: '7' };
const PAIR = { ...PERIOD, compareTo: '2026-11-01', compareDays: '7' };
const PAIR_QUERY = 'to=2026-11-15&days=7&compareTo=2026-11-01&compareDays=7';

describe('periodParams', () => {
  it('reads to and days from URLSearchParams and drops the other values', () => {
    const search = new URLSearchParams('to=2026-11-15&days=7&stage=3&flowScope=all');
    expect(periodParams(search)).toEqual(PERIOD);
  });

  it('reads the first value of a page searchParams record', () => {
    expect(periodParams({ to: ['2026-11-15', '2026-11-01'], days: '7', stage: '3' })).toEqual(
      PERIOD,
    );
  });

  it('leaves a missing period out', () => {
    expect(periodParams({})).toStrictEqual({});
  });

  it('reads the compare period too, and nothing else', () => {
    const search = new URLSearchParams(`${PAIR_QUERY}&stage=3&playersScope=all&monstersQ=x`);
    expect(periodParams(search)).toStrictEqual(PAIR);
    expect(periodParams({ ...PAIR, flowScope: 'all' })).toStrictEqual(PAIR);
  });
});

describe('screen hrefs', () => {
  it('keep the period on every screen', () => {
    expect(homeHref(PERIOD)).toBe('/?to=2026-11-15&days=7');
    expect(dungeonHref('forest', PERIOD)).toBe('/dungeons/forest?to=2026-11-15&days=7');
    expect(monsterHref('small_zombie', PERIOD)).toBe('/monsters/small_zombie?to=2026-11-15&days=7');
  });

  it('add the dungeon stage when there is one', () => {
    expect(dungeonHref('mine', PERIOD, 3)).toBe('/dungeons/mine?to=2026-11-15&days=7&stage=3');
    expect(dungeonMonsterHref('forest', 'small_zombie', PERIOD, 4)).toBe(
      '/dungeons/forest/monsters/small_zombie?to=2026-11-15&days=7&stage=4',
    );
  });

  it('encode a monster id from the API in the path', () => {
    expect(monsterHref('a b?#', {})).toBe('/monsters/a%20b%3F%23');
    expect(dungeonMonsterHref('forest', '../x', {})).toBe('/dungeons/forest/monsters/..%2Fx');
  });

  it('keep the compare period on every screen (sidebar, breadcrumb, table rows)', () => {
    expect(homeHref(PAIR)).toBe(`/?${PAIR_QUERY}`);
    expect(dungeonHref('forest', PAIR, 3)).toBe(`/dungeons/forest?${PAIR_QUERY}&stage=3`);
    expect(monsterHref('small_zombie', PAIR)).toBe(`/monsters/small_zombie?${PAIR_QUERY}`);
    expect(dungeonMonsterHref('forest', 'small_zombie', PAIR, 4)).toBe(
      `/dungeons/forest/monsters/small_zombie?${PAIR_QUERY}&stage=4`,
    );
  });

  it('give a bare path without a period', () => {
    expect(homeHref({})).toBe('/');
    expect(dungeonHref('nether', {})).toBe('/dungeons/nether');
  });
});

describe('isDungeonId', () => {
  it('accepts the four dungeon ids only', () => {
    expect(['forest', 'mountain', 'mine', 'nether'].every(isDungeonId)).toBe(true);
    expect(isDungeonId('rock')).toBe(false);
    expect(isDungeonId('all')).toBe(false);
  });
});

describe('dungeonTrail', () => {
  it('keeps both periods on every link', () => {
    const forest = { id: 'forest', name: '숲' } as const;
    const trail = dungeonTrail(forest, PAIR, { back: { stage: 3 } });
    expect(trail[0].href).toBe(`/?${PAIR_QUERY}`);
    expect(trail[2].href).toBe(`/dungeons/forest?${PAIR_QUERY}&stage=3`);
  });

  const forest = { id: 'forest', name: '숲' } as const;

  it('is 메인 › 던전 › 숲 with only 메인 linked on the dungeon page', () => {
    expect(dungeonTrail(forest, PERIOD)).toEqual([
      { label: '메인', href: '/?to=2026-11-15&days=7' },
      { label: '던전' },
      { label: '숲' },
    ]);
  });

  it('links the dungeon back on the same stage from a monster page', () => {
    expect(dungeonTrail(forest, PERIOD, { back: { stage: 3 } })[2]).toEqual({
      label: '숲',
      href: '/dungeons/forest?to=2026-11-15&days=7&stage=3',
    });
    expect(dungeonTrail(forest, PERIOD, { back: {} })[2].href).toBe(
      '/dungeons/forest?to=2026-11-15&days=7',
    );
  });
});

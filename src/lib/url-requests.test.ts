import { beforeEach, describe, expect, it } from 'vitest';

import { baseSearch, nextSearch, resetRequests, settleSearch } from './url-requests';

const PATH = '/monsters/small_zombie';

/** One control's change, built the way the hook builds it (from the current URL). */
const click = (current: string, change: Parameters<typeof nextSearch>[2]) =>
  nextSearch(PATH, baseSearch(PATH, current), change);

beforeEach(() => resetRequests());

describe('changes in quick succession', () => {
  it('keeps both of two toggles pressed before the first URL shows', () => {
    const current = 'to=2026-11-29&days=7';
    expect(click(current, { outcomesScope: 'all' })).toBe('to=2026-11-29&days=7&outcomesScope=all');
    // The URL has not changed yet (still `current`).
    expect(click(current, { readinessScope: 'all' })).toBe(
      'to=2026-11-29&days=7&outcomesScope=all&readinessScope=all',
    );
  });

  it('keeps all of thirteen toggles', () => {
    const names = Array.from({ length: 13 }, (_, i) => `t${String(i)}`);
    let last = '';
    names.forEach((name) => {
      last = click('', { [name]: 'all' });
    });
    expect(names.every((name) => new URLSearchParams(last).get(name) === 'all')).toBe(true);
  });

  it('applies five steps of a function change on top of each other', () => {
    const step = (params: URLSearchParams) =>
      params.set('n', String(Number(params.get('n') ?? 0) + 1));
    let last = '';
    Array.from({ length: 5 }).forEach(() => {
      last = click('n=0', step);
    });
    expect(last).toBe('n=5');
  });
});

describe('settleSearch', () => {
  it('goes back to the current URL once the last request shows', () => {
    click('a=1', { b: '1' });
    click('a=1', { c: '1' });
    settleSearch(PATH, 'a=1&b=1');
    // The second is still on its way: a new change builds on it.
    expect(baseSearch(PATH, 'a=1&b=1')).toBe('a=1&b=1&c=1');
    settleSearch(PATH, 'a=1&b=1&c=1');
    expect(baseSearch(PATH, 'x=1')).toBe('x=1');
  });

  it('drops the requests when the URL changes from elsewhere (a link, Back)', () => {
    click('a=1', { b: '1' });
    settleSearch(PATH, 'z=9');
    expect(baseSearch(PATH, 'z=9')).toBe('z=9');
  });

  it('ignores requests made on another path', () => {
    click('a=1', { b: '1' });
    expect(baseSearch('/dungeons/forest', 'q=1')).toBe('q=1');
  });
});

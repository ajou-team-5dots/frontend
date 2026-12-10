import { beforeEach, describe, expect, it } from 'vitest';

import {
  baseSearch,
  finishRequest,
  hasRequests,
  nextSearch,
  resetRequests,
  settleSearch,
} from './url-requests';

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

describe('requests that never change the URL', () => {
  it('does not record a change that leaves the URL as it is', () => {
    expect(click('d=7', { t: undefined })).toBe('d=7');
    expect(hasRequests(PATH)).toBe(false);
  });

  it('forgets on → off once the transition ends, so an older URL is not built on later', () => {
    // On and off within 100 ms: the router shows only d=7 again, so no URL change settles it.
    click('d=7', { t: 'all' });
    const off = click('d=7', { t: undefined });
    expect(off).toBe('d=7');
    finishRequest(PATH, off);
    // Back to d=7&t=all later (Back): a change builds on that URL, not on d=7.
    settleSearch(PATH, 'd=7&t=all');
    expect(baseSearch(PATH, 'd=7&t=all')).toBe('d=7&t=all');
  });

  it('finds the last of two equal requests (on, off, on)', () => {
    click('d=7', { t: 'all' });
    click('d=7', { t: undefined });
    click('d=7', { t: 'all' });
    settleSearch(PATH, 'd=7&t=all');
    expect(hasRequests(PATH)).toBe(false);
  });
});

describe('a table write between two toggles', () => {
  it('can tell that a toggle is on its way', () => {
    expect(hasRequests(PATH)).toBe(false);
    click('d=7', { a: 'all' });
    // The table waits while this is true, so it writes on top of toggle A's URL.
    expect(hasRequests(PATH)).toBe(true);
    settleSearch(PATH, 'd=7&a=all');
    expect(hasRequests(PATH)).toBe(false);
    // Table writes q=x (history.replaceState), then toggle B builds on it with A kept.
    settleSearch(PATH, 'd=7&a=all&q=x');
    expect(click('d=7&a=all&q=x', { b: 'all' })).toBe('d=7&a=all&q=x&b=all');
  });
});

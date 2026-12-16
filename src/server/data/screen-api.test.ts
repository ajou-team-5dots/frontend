import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  isAllowedBaseUrl,
  parseRetryAfter,
  requestScreenApi,
  type ScreenApiErrorKind,
  settleCached,
  TIMEOUT_MS,
} from './screen-api';

const BASE = 'https://screen-api.test';
const KEY = 'test-key-not-a-secret';

describe('parseRetryAfter', () => {
  it('reads delta seconds and ignores anything else', () => {
    expect(parseRetryAfter('5')).toBe(5);
    expect(parseRetryAfter(' 30 ')).toBe(30);
    expect(parseRetryAfter(null)).toBeNull();
    expect(parseRetryAfter('Wed, 21 Oct 2026 07:28:00 GMT')).toBeNull();
    expect(parseRetryAfter('-1')).toBeNull();
  });
});

describe('requestScreenApi', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubEnv('API_BASE_URL', BASE);
    vi.stubEnv('API_KEY', KEY);
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('sends the key header and the query, and returns the body', async () => {
    fetchMock.mockResolvedValue(Response.json({ dataVersion: 'abc' }));
    const result = await requestScreenApi('/overview', { to: '2026-11-29', days: 7, v: undefined });

    expect(result).toEqual({ ok: true, data: { dataVersion: 'abc' } });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(`${BASE}/overview?to=2026-11-29&days=7`);
    expect(new Headers(init?.headers).get('x-api-key')).toBe(KEY);
    // A redirect fails the call instead of carrying the key to another host.
    expect(init?.redirect).toBe('error');
  });

  it.each([
    [400, 'bad-request'],
    [401, 'unauthorized'],
    [404, 'not-found'],
    [500, 'server'],
  ] as const)('maps status %i to %s', async (status, kind) => {
    fetchMock.mockResolvedValue(Response.json({ statusCode: status }, { status }));
    expect(await requestScreenApi('/catalog', {})).toEqual({
      ok: false,
      error: { kind, status, retryAfter: null },
    });
  });

  it('keeps Retry-After on a 503', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ statusCode: 503 }, { status: 503, headers: { 'retry-after': '5' } }),
    );
    expect(await requestScreenApi('/catalog', {})).toEqual({
      ok: false,
      error: { kind: 'unavailable', status: 503, retryAfter: 5 },
    });
  });

  it('turns a failed fetch into a network error', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    expect(await requestScreenApi('/catalog', {})).toEqual({
      ok: false,
      error: { kind: 'network', status: null, retryAfter: null },
    });
  });

  it('turns a refused redirect into a network error', async () => {
    // fetch rejects with a TypeError when redirect is 'error' and the backend answers 3xx.
    fetchMock.mockRejectedValue(new TypeError('unexpected redirect'));
    expect(await requestScreenApi('/catalog', {})).toEqual({
      ok: false,
      error: { kind: 'network', status: null, retryAfter: null },
    });
  });

  it('does not call an http backend outside next dev', async () => {
    vi.stubEnv('API_BASE_URL', 'http://screen-api.test');
    vi.stubEnv('NODE_ENV', 'production');
    expect(await requestScreenApi('/catalog', {})).toEqual({
      ok: false,
      error: { kind: 'config', status: null, retryAfter: null },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('calls an http backend under next dev', async () => {
    vi.stubEnv('API_BASE_URL', 'http://localhost:3011');
    vi.stubEnv('NODE_ENV', 'development');
    fetchMock.mockResolvedValue(Response.json({ ok: 1 }));
    expect(await requestScreenApi('/catalog', {})).toEqual({ ok: true, data: { ok: 1 } });
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://localhost:3011/catalog');
  });

  it('does not call the backend without a key', async () => {
    vi.stubEnv('API_KEY', '');
    expect(await requestScreenApi('/catalog', {})).toEqual({
      ok: false,
      error: { kind: 'config', status: null, retryAfter: null },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('isAllowedBaseUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('takes https always and http only under next dev', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(isAllowedBaseUrl('https://screen-api.test')).toBe(true);
    expect(isAllowedBaseUrl('http://screen-api.test')).toBe(false);
    expect(isAllowedBaseUrl('ftp://screen-api.test')).toBe(false);
    vi.stubEnv('NODE_ENV', 'test');
    expect(isAllowedBaseUrl('http://localhost:3011')).toBe(false);
    vi.stubEnv('NODE_ENV', 'development');
    expect(isAllowedBaseUrl('http://localhost:3011')).toBe(true);
    expect(isAllowedBaseUrl('ftp://screen-api.test')).toBe(false);
  });
});

describe('settleCached', () => {
  const fail = (kind: ScreenApiErrorKind) =>
    ({ ok: false, error: { kind, status: null, retryAfter: null } }) as const;
  const ok = { ok: true, data: 1 } as const;

  it('keeps a success and does not call again', async () => {
    const again = vi.fn(async () => ok);
    await expect(settleCached(async () => ok, again)).resolves.toBe(ok);
    expect(again).not.toHaveBeenCalled();
  });

  it.each(['not-found', 'bad-request', 'unauthorized', 'config'] as const)(
    'answers %s once',
    async (kind) => {
      const again = vi.fn(async () => ok);
      await expect(settleCached(async () => fail(kind), again)).resolves.toEqual(fail(kind));
      expect(again).not.toHaveBeenCalled();
    },
  );

  it.each(['network', 'unavailable', 'server'] as const)(
    'asks again uncached after a quick %s failure',
    async (kind) => {
      const again = vi.fn(async () => ok);
      await expect(settleCached(async () => fail(kind), again)).resolves.toBe(ok);
      expect(again).toHaveBeenCalledTimes(1);
    },
  );

  it('does not wait a second time after its own timeout', async () => {
    const again = vi.fn(async () => ok);
    const now = vi.spyOn(performance, 'now').mockReturnValueOnce(0).mockReturnValueOnce(TIMEOUT_MS);
    await expect(settleCached(async () => fail('network'), again)).resolves.toEqual(
      fail('network'),
    );
    expect(again).not.toHaveBeenCalled();
    now.mockRestore();
  });
});

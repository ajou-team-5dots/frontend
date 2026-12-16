import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

// Calls to the backend screen API (backend docs/SCREEN_API_GUIDE.md 5장 「프론트에서 부르는 법」).
// The browser never calls it: the key (x-api-key) is read here only and never reaches a client
// module. Every call goes through a cached function tagged 'screen-data'.

/** Why a card could not be filled. Each kind gets its own message in the card. */
export type ScreenApiErrorKind =
  | 'unauthorized' // 401: missing or wrong API key
  | 'unavailable' // 503: the backend has not read its tables yet (Retry-After)
  | 'bad-request' // 400: a query value the backend rejected
  | 'not-found' // 404
  | 'network' // no answer (backend down, timeout)
  | 'config' // API_BASE_URL or API_KEY is not set, or API_BASE_URL is not https
  | 'server'; // any other status

export interface ScreenApiError {
  kind: ScreenApiErrorKind;
  /** HTTP status, null when there was no response. */
  status: number | null;
  /** Seconds from Retry-After on a 503, else null. */
  retryAfter: number | null;
}

export type ScreenApiResult<T> = { ok: true; data: T } | { ok: false; error: ScreenApiError };

export type ScreenQuery = Readonly<Record<string, string | number | undefined>>;

/** A query that failed validation before the call (the backend would answer 400). */
export const INVALID_QUERY = {
  ok: false,
  error: { kind: 'bad-request', status: null, retryAfter: null },
} as const satisfies ScreenApiResult<never>;

/** Card data from a response; a failure passes through unchanged. */
export const mapResult = <T, U>(
  result: ScreenApiResult<T>,
  map: (data: T) => U,
): ScreenApiResult<U> => (result.ok ? { ok: true, data: map(result.data) } : result);

/** Cache lifetime of a failed call: not kept, so the next request asks again. */
const NOT_KEPT = { stale: 0, revalidate: 0, expire: 0 };

/**
 * A hung call is an error after 10 s. The backend answers from tables in memory: its slowest card
 * computes in about 0.2 s (SCREEN_API_GUIDE.md 4장: period.py monster 222 ms) and before the tables
 * are read it answers 503 at once, so 10 s is ample room for the network while a card waiting on a
 * stuck backend shows its error within 10 s (it was 15 s).
 */
export const TIMEOUT_MS = 10_000;

const failure = (
  kind: ScreenApiErrorKind,
  status: number | null = null,
  retryAfter: number | null = null,
): { ok: false; error: ScreenApiError } => ({ ok: false, error: { kind, status, retryAfter } });

const KIND_BY_STATUS: Partial<Record<number, ScreenApiErrorKind>> = {
  400: 'bad-request',
  401: 'unauthorized',
  404: 'not-found',
  503: 'unavailable',
};

/** Seconds in a Retry-After header (delta-seconds form only), else null. */
export function parseRetryAfter(header: string | null): number | null {
  if (header == null || !/^\d{1,6}$/.test(header.trim())) return null;
  return Number(header.trim());
}

/**
 * The backend is called over https only: the key (x-api-key) must not travel in clear text. Plain
 * http is allowed under `next dev` alone (NODE_ENV=development), for a backend or a mock on this
 * machine during local development; builds (production, Vercel Preview) never take it.
 */
export function isAllowedBaseUrl(baseUrl: string): boolean {
  if (baseUrl.startsWith('https://')) return true;
  return process.env.NODE_ENV === 'development' && baseUrl.startsWith('http://');
}

/** One uncached call. Exported for unit tests; screens use getScreenApi / getCatalogApi. */
export async function requestScreenApi<T>(
  path: string,
  query: ScreenQuery,
): Promise<ScreenApiResult<T>> {
  const baseUrl = process.env.API_BASE_URL;
  const apiKey = process.env.API_KEY;
  if (!baseUrl || !apiKey || !isAllowedBaseUrl(baseUrl)) return failure('config');

  const url = new URL(path, baseUrl);
  Object.entries(query).forEach(([name, value]) => {
    if (value !== undefined) url.searchParams.set(name, String(value));
  });

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { accept: 'application/json', 'x-api-key': apiKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      // A redirect is an error, not followed: following it would send x-api-key to another host.
      redirect: 'error',
    });
  } catch {
    // The error text can carry the URL; it is not passed on.
    return failure('network');
  }

  if (response.ok) {
    try {
      const body: unknown = await response.json();
      // The shape is the backend contract (src/types/screen-api.ts, copied from the backend).
      return { ok: true, data: body as T };
    } catch {
      return failure('server', response.status);
    }
  }
  const retryAfter =
    response.status === 503 ? parseRetryAfter(response.headers.get('retry-after')) : null;
  return failure(KIND_BY_STATUS[response.status] ?? 'server', response.status, retryAfter);
}

/**
 * The cached call. Next serves a stored entry and refreshes it in the background once its
 * revalidate time has passed (stale-while-revalidate), and a failure stored with a zero lifetime
 * was still served once more that way: after the backend came back, 다시 시도 showed the old error
 * and only the following request showed the data. So a failure is never trusted from here; see
 * getScreenApi.
 */
async function cachedScreenApi<T>(path: string, query: ScreenQuery): Promise<ScreenApiResult<T>> {
  'use cache';

  cacheTag('screen-data');
  const result = await requestScreenApi<T>(path, query);

  if (result.ok) cacheLife('hours');
  else cacheLife(NOT_KEPT);

  return result;
}

/** Failures a second call can fix (feedback/screen-api-error isRetryable): no answer, 503, other 5xx. */
const RETRY_KINDS: ReadonlySet<ScreenApiErrorKind> = new Set(['network', 'unavailable', 'server']);

/**
 * A failure that took this long was fetched by this request itself (a timed-out call), not read
 * from the cache, which answers at once: calling again would only double the wait.
 */
const OWN_TIMEOUT_MS = TIMEOUT_MS * 0.9;

/**
 * Ask again uncached only when the cached failure may be stale: a kind a second call can fix
 * (404 · 400 · 401 · config are answered once, so a made-up id costs one backend call), and not a
 * timeout this request has just waited for.
 */
export async function settleCached<T>(
  load: () => Promise<ScreenApiResult<T>>,
  again: () => Promise<ScreenApiResult<T>>,
): Promise<ScreenApiResult<T>> {
  const started = performance.now();
  const cached = await load();
  if (cached.ok || !RETRY_KINDS.has(cached.error.kind)) return cached;
  if (performance.now() - started >= OWN_TIMEOUT_MS) return cached;
  return again();
}

/**
 * GET a screen API path. Successful answers are cached for hours: card paths carry the data
 * version `v`, so a new version is a new cache key. A failure a second call can fix is asked again
 * uncached (settleCached), so 다시 시도 recovers as soon as the backend answers; the cached entry
 * is replaced in the background.
 */
export async function getScreenApi<T>(
  path: string,
  query: ScreenQuery,
): Promise<ScreenApiResult<T>> {
  return settleCached(
    () => cachedScreenApi<T>(path, query),
    () => requestScreenApi<T>(path, query),
  );
}

async function cachedCatalogApi<T>(): Promise<ScreenApiResult<T>> {
  'use cache';

  cacheTag('screen-data');
  const result = await requestScreenApi<T>('/catalog', {});

  cacheLife(result.ok ? { revalidate: 60 } : NOT_KEPT);

  return result;
}

/**
 * GET /catalog. Re-read every minute so a new data version shows up within 60 seconds. A failure
 * is settled as in getScreenApi.
 */
export async function getCatalogApi<T>(): Promise<ScreenApiResult<T>> {
  return settleCached(
    () => cachedCatalogApi<T>(),
    () => requestScreenApi<T>('/catalog', {}),
  );
}

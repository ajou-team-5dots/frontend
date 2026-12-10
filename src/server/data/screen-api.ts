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
  | 'config' // API_BASE_URL or API_KEY is not set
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

/** The backend answers in under a second once its tables are loaded; a hung call is an error. */
const TIMEOUT_MS = 15_000;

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

/** One uncached call. Exported for unit tests; screens use getScreenApi / getCatalogApi. */
export async function requestScreenApi<T>(
  path: string,
  query: ScreenQuery,
): Promise<ScreenApiResult<T>> {
  const baseUrl = process.env.API_BASE_URL;
  const apiKey = process.env.API_KEY;
  if (!baseUrl || !apiKey) return failure('config');

  const url = new URL(path, baseUrl);
  Object.entries(query).forEach(([name, value]) => {
    if (value !== undefined) url.searchParams.set(name, String(value));
  });

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { accept: 'application/json', 'x-api-key': apiKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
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

/**
 * GET a screen API path. Successful answers are cached for hours: card paths carry the data
 * version `v`, so a new version is a new cache key. A failure from the cache is asked again
 * uncached right away, so the answer is always this request's (다시 시도 recovers as soon as the
 * backend answers); the cached entry is replaced in the background.
 */
export async function getScreenApi<T>(
  path: string,
  query: ScreenQuery,
): Promise<ScreenApiResult<T>> {
  const cached = await cachedScreenApi<T>(path, query);
  return cached.ok ? cached : requestScreenApi<T>(path, query);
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
 * is asked again uncached, as in getScreenApi.
 */
export async function getCatalogApi<T>(): Promise<ScreenApiResult<T>> {
  const cached = await cachedCatalogApi<T>();
  return cached.ok ? cached : requestScreenApi<T>('/catalog', {});
}

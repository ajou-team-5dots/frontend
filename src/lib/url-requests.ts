// URLs a page asked the router for that it has not shown yet. Plain module (no React): the hook
// use-search-param-update.ts uses it, and it is unit tested.

export type SearchParamUpdate = Readonly<Record<string, string | number | undefined>>;

/** Values to set (undefined removes one), or a function that edits the next URL's params. */
export type SearchParamChange = SearchParamUpdate | ((params: URLSearchParams) => void);

/**
 * The URLs this page asked for that the router has not shown yet, oldest first. router.replace
 * runs in a transition, so neither useSearchParams nor window.location has the new URL until it
 * commits: a second change built from them within that time dropped the first (two section
 * toggles 100 ms apart left one in the URL; five "이전 기간" clicks moved one step). Each change
 * is built on the last URL asked for instead. Shared by every control on the page.
 */
let requested: { pathname: string; searches: string[] } | null = null;

/** The URL last settled: every control's hook sees the same change; only the first one counts. */
let settled = '';

/** The search a new change starts from: the last one asked for on this path, else the current. */
export function baseSearch(pathname: string, current: string): string {
  if (requested && requested.pathname === pathname) {
    return requested.searches[requested.searches.length - 1] ?? current;
  }
  return current;
}

/**
 * The URL the page shows now. Its own last request: done. One of its earlier requests: the rest
 * are still on their way. Anything else came from somewhere else (a link, Back): drop the chain.
 */
export function settleSearch(pathname: string, search: string) {
  const url = `${pathname}?${search}`;
  if (url === settled) return;
  settled = url;
  if (!requested) return;
  // The last match: the same URL can be asked for twice (on, off, on).
  const index = requested.pathname === pathname ? requested.searches.lastIndexOf(search) : -1;
  if (index === requested.searches.length - 1 || index === -1) requested = null;
  else requested = { pathname, searches: requested.searches.slice(index + 1) };
}

/** Builds the next search from `base` and records it as asked for (not when nothing changes). */
export function nextSearch(pathname: string, base: string, change: SearchParamChange): string {
  const params = new URLSearchParams(base);
  if (typeof change === 'function') change(params);
  else {
    Object.entries(change).forEach(([name, value]) => {
      if (value === undefined || value === '') params.delete(name);
      else params.set(name, String(value));
    });
  }
  const search = params.toString();
  // Asking for the URL it is built on changes nothing: no request to wait for.
  if (search === base) return search;
  requested = {
    pathname,
    searches: [...(requested?.pathname === pathname ? requested.searches : []), search],
  };
  return search;
}

/**
 * A request's navigation finished (the transition that asked for it ended): it and every request
 * before it are done, whether or not the URL changed. Covers what settleSearch cannot see: a
 * request whose URL equals the one shown (on then off before the first committed) never changes
 * the URL, so no effect settles it, and a later visit to an older URL would build on it.
 */
export function finishRequest(pathname: string, search: string) {
  if (!requested || requested.pathname !== pathname) return;
  const index = requested.searches.lastIndexOf(search);
  if (index === -1) return;
  const rest = requested.searches.slice(index + 1);
  requested = rest.length > 0 ? { pathname, searches: rest } : null;
}

/** Whether this path has requests the router has not shown yet. */
export function hasRequests(pathname: string): boolean {
  return requested !== null && requested.pathname === pathname;
}

/** Forgets every request (tests). */
export function resetRequests() {
  requested = null;
  settled = '';
}

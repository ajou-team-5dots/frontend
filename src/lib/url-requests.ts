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
  const index = requested.pathname === pathname ? requested.searches.indexOf(search) : -1;
  if (index === requested.searches.length - 1 || index === -1) requested = null;
  else requested = { pathname, searches: requested.searches.slice(index + 1) };
}

/** Builds the next search from `base` and records it as asked for. */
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
  requested = {
    pathname,
    searches: [...(requested?.pathname === pathname ? requested.searches : []), search],
  };
  return search;
}

/** Forgets every request (tests). */
export function resetRequests() {
  requested = null;
  settled = '';
}

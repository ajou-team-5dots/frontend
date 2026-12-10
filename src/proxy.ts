import { type NextRequest, NextResponse } from 'next/server';

import { isDungeonId } from '@/lib/screen-links';

// With Cache Components the page's prerendered shell starts the response with 200, so notFound()
// inside the page can only render the not-found UI (a soft 404). An unknown dungeon id is answered
// here instead, before any rendering: rewritten to a path no route serves, which renders the app's
// not-found page with HTTP 404 (Next docs, loading.js 「Status codes」: check the slug in Proxy).
//
// Monster ids are checked by form only (the backend rule ^[a-z0-9_]{1,64}$, on the raw path
// segment, so an encoded character fails too). A well-formed id the backend does not know stays a
// soft 404 (the page's not-found UI, status 200): Proxy should not fetch (Next docs), and a fixed
// list of ids in the app would 404 a monster the backend adds later.

/** A path no route serves: Next renders not-found.tsx for it with status 404. */
const NOT_FOUND_PATH = '/_unknown';

/** Backend monsterId rule (SCREEN_API_GUIDE.md 5장 식별자). */
const MONSTER_ID = /^[a-z0-9_]{1,64}$/;

/** Whether the path is one no route can serve: an unknown dungeon or a malformed monster id. */
export function isUnknownPath(pathname: string): boolean {
  const [, section, first, sub, second] = pathname.split('/');
  if (section === 'monsters') return first !== undefined && !MONSTER_ID.test(first);
  if (section !== 'dungeons' || first === undefined) return false;
  if (!isDungeonId(first)) return true;
  return sub === 'monsters' && second !== undefined && !MONSTER_ID.test(second);
}

export function proxy(request: NextRequest) {
  if (isUnknownPath(request.nextUrl.pathname)) {
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
  }
  return NextResponse.next();
}

export const config = {
  // The dungeon and monster detail paths (and the monster paths under a dungeon).
  matcher: ['/dungeons/:dungeonId', '/dungeons/:dungeonId/:rest*', '/monsters/:monsterId'],
};

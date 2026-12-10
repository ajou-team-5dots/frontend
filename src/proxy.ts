import { type NextRequest, NextResponse } from 'next/server';

import { isDungeonId } from '@/lib/screen-links';

// With Cache Components the page's prerendered shell starts the response with 200, so notFound()
// inside the page can only render the not-found UI (a soft 404). An unknown dungeon id is answered
// here instead, before any rendering: rewritten to a path no route serves, which renders the app's
// not-found page with HTTP 404 (Next docs, loading.js 「Status codes」: check the slug in Proxy).

/** A path no route serves: Next renders not-found.tsx for it with status 404. */
const NOT_FOUND_PATH = '/_unknown';

export function proxy(request: NextRequest) {
  const [, , dungeonId] = request.nextUrl.pathname.split('/');
  if (dungeonId !== undefined && !isDungeonId(dungeonId)) {
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Only the dungeon detail paths (and the monster paths under a dungeon).
  matcher: ['/dungeons/:dungeonId', '/dungeons/:dungeonId/:rest*'],
};

import { NextRequest } from 'next/server';
import {
  getRewrittenUrl,
  isRewrite,
  unstable_doesMiddlewareMatch as doesProxyMatch,
} from 'next/experimental/testing/server';
import { describe, expect, it } from 'vitest';

import nextConfig from '../next.config';
import { config, proxy } from './proxy';

// The 404 for an unknown dungeon comes from here: without the rewrite the page's prerendered shell
// answers 200 (Cache Components), so these cases keep that from coming back unnoticed.

const ORIGIN = 'http://localhost:3010';

const run = (path: string) => proxy(new NextRequest(`${ORIGIN}${path}`));

describe('proxy', () => {
  it.each([
    '/dungeons/bogus',
    '/dungeons/FOREST',
    '/dungeons/bogus.rsc',
    '/dungeons/bogus/monsters/x',
  ])('rewrites %s to the not-found path', (path) => {
    expect(doesProxyMatch({ config, nextConfig, url: path })).toBe(true);
    const response = run(path);
    expect(isRewrite(response)).toBe(true);
    expect(getRewrittenUrl(response)).toBe(`${ORIGIN}/_unknown`);
  });

  it.each([
    '/dungeons/forest',
    '/dungeons/nether?to=2026-11-29&days=7',
    '/dungeons/forest/monsters/x',
  ])('lets %s through', (path) => {
    expect(doesProxyMatch({ config, nextConfig, url: path })).toBe(true);
    const response = run(path);
    expect(isRewrite(response)).toBe(false);
    expect(getRewrittenUrl(response)).toBeNull();
  });

  it('does not run outside the dungeon and monster paths', () => {
    expect(doesProxyMatch({ config, nextConfig, url: '/' })).toBe(false);
  });

  it('runs on monster paths but lets a well-formed id through', () => {
    expect(doesProxyMatch({ config, nextConfig, url: '/monsters/small_zombie' })).toBe(true);
    const response = run('/monsters/small_zombie');
    expect(isRewrite(response)).toBe(false);
  });
});

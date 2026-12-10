import {
  getRewrittenUrl,
  unstable_doesMiddlewareMatch as doesProxyMatch,
} from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';

import { config, isUnknownPath, proxy } from './proxy';

// The monster branch of src/proxy.ts (the dungeon cases are in proxy.test.ts).
const run = (path: string) => getRewrittenUrl(proxy(new NextRequest(`http://localhost${path}`)));

describe('proxy: monster ids', () => {
  it('runs on both monster routes', () => {
    expect(doesProxyMatch({ config, url: '/monsters/rift_stalker_strong' })).toBe(true);
    expect(doesProxyMatch({ config, url: '/dungeons/forest/monsters/rift_stalker_strong' })).toBe(
      true,
    );
  });

  it('rewrites a malformed id to the 404 page', () => {
    expect(run('/monsters/BAD-ID')).toBe('http://localhost/_unknown');
    expect(run('/monsters/Rift_Stalker')).toBe('http://localhost/_unknown');
    expect(run('/monsters/%EB%AA%AC')).toBe('http://localhost/_unknown');
    expect(run('/monsters/BAD-ID.rsc')).toBe('http://localhost/_unknown');
    expect(run('/dungeons/forest/monsters/Bad.Id')).toBe('http://localhost/_unknown');
    expect(run(`/monsters/${'a'.repeat(65)}`)).toBe('http://localhost/_unknown');
  });

  it('lets well-formed ids through, known or not (an unknown one is the page soft 404)', () => {
    expect(run('/monsters/rift_stalker_strong')).toBeNull();
    expect(run('/dungeons/forest/monsters/rift_stalker_strong')).toBeNull();
    expect(run('/monsters/no_such_monster')).toBeNull();
    expect(isUnknownPath('/monsters/no_such_monster')).toBe(false);
  });
});

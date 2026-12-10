import { describe, expect, it } from 'vitest';

import { sidebarPath } from './sidebar-nav';

describe('sidebarPath', () => {
  it('selects the monster item for a monster opened from a dungeon', () => {
    expect(sidebarPath('/dungeons/forest/monsters/rift_stalker_strong')).toBe(
      '/monsters/rift_stalker_strong',
    );
  });

  it('keeps every other path', () => {
    expect(sidebarPath('/monsters/rift_stalker_strong')).toBe('/monsters/rift_stalker_strong');
    expect(sidebarPath('/dungeons/forest')).toBe('/dungeons/forest');
    expect(sidebarPath('/')).toBe('/');
  });
});

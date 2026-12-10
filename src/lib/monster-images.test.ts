import { existsSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import catalogFixture from '@/server/data/__fixtures__/catalog.json';

import { monsterImageSrc } from './monster-images';

const publicFile = (src: string) => path.join(import.meta.dirname, '../../public', src);

describe('monsterImageSrc', () => {
  it('maps common monsters by kind and grade', () => {
    expect(monsterImageSrc('rift_stalker_strong')).toBe(
      '/monsters/normal/rift_stalker_strong.webp',
    );
    expect(monsterImageSrc('abyss_beast_weak')).toBe('/monsters/normal/abyss_beast_weak.webp');
  });

  it('gives every stage of a boss the same avatar, but not its summons', () => {
    expect(monsterImageSrc('elderroot_stage_1')).toBe('/monsters/bosses/elderroot.webp');
    expect(monsterImageSrc('elderroot_stage_4')).toBe('/monsters/bosses/elderroot.webp');
    expect(monsterImageSrc('elderroot_core_stage_2')).toBeNull();
  });

  it('maps older ids to the monster they are (definitions.json loadoutId)', () => {
    expect(monsterImageSrc('small_zombie')).toBe('/monsters/normal/stone_effigy_weak.webp');
    expect(monsterImageSrc('abyss_colossus')).toBe('/monsters/normal/abyss_beast_strong.webp');
  });

  it('has no picture for an unknown id', () => {
    expect(monsterImageSrc('moon_slime')).toBeNull();
    // Object's own members are not monster ids.
    expect(monsterImageSrc('constructor')).toBeNull();
    expect(monsterImageSrc('__proto__')).toBeNull();
  });

  it('points only at files that exist', () => {
    const ids = (catalogFixture as { monsters: { id: string }[] }).monsters.map((m) => m.id);
    ids
      .map(monsterImageSrc)
      .filter((src): src is string => src != null)
      .forEach((src) => expect(existsSync(publicFile(src))).toBe(true));
  });
});

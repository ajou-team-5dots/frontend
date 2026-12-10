// Monster artwork in public/monsters (copied from the team's akkadia_encyclopedia
// assets/artwork/dungeon). One place maps a backend monster id to its picture:
// - common monsters `<kind>_<weak|medium|strong>` → normal/<id>.webp (27 pictures: 9 kinds × 3)
// - older ids of the same monsters (small_zombie, blink_imp …) → their picture, by the
//   encyclopedia's definitions.json `loadoutId` (LEGACY_IDS)
// - bosses `<boss>_stage_<n>` → bosses/<boss>.webp (every stage of a boss shares its avatar)
// Everything else (the boss summons Rootcore) has no picture and gets the Figma placeholder
// (Monster info 309:245). Plain module: server and client use it.

const NORMAL_KINDS = [
  'abyss_beast',
  'cragling',
  'effigy_javelineer',
  'iron_guardian',
  'relic_battery',
  'rift_stalker',
  'rootwalker',
  'sporepod',
  'stone_effigy',
] as const;

const GRADES = ['weak', 'medium', 'strong'] as const;

const BOSSES = ['cindermaw', 'cragheart', 'elderroot', 'stormcrest'] as const;

const NORMAL_IDS: readonly string[] = NORMAL_KINDS.flatMap((kind) =>
  GRADES.map((grade) => `${kind}_${grade}`),
);

/**
 * Ids the game kept from before the kinds were renamed → the common monster they are
 * (definitions.json `loadoutId`; ranged_zombie's loadout is effigy_javelin, named "Effigy
 * Javelineer", tier medium).
 */
const LEGACY_IDS: ReadonlyMap<string, string> = new Map([
  ['small_zombie', 'stone_effigy_weak'],
  ['melee_zombie', 'stone_effigy_medium'],
  ['ranged_zombie', 'effigy_javelineer_medium'],
  ['blink_imp', 'rift_stalker_medium'],
  ['rush_imp', 'cragling_medium'],
  ['volatile_imp', 'sporepod_medium'],
  ['abyss_colossus', 'abyss_beast_strong'],
  ['iron_colossus', 'iron_guardian_strong'],
]);

const BOSS_STAGE = /^([a-z]+)_stage_\d+$/;

/** Public path of the monster's picture, or null when there is none. */
export function monsterImageSrc(monsterId: string): string | null {
  const normal = LEGACY_IDS.get(monsterId) ?? monsterId;
  if (NORMAL_IDS.includes(normal)) return `/monsters/normal/${normal}.webp`;
  const boss = BOSS_STAGE.exec(monsterId)?.[1];
  if (boss && BOSSES.some((name) => name === boss)) return `/monsters/bosses/${boss}.webp`;
  return null;
}

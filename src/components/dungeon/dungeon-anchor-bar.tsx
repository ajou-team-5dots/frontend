import { DetailAnchorBar } from '@/components/detail/detail-anchor-bar';

import { DUNGEON_SECTION_KEYS, DUNGEON_SECTIONS } from './dungeon-layout';

const ITEMS = DUNGEON_SECTION_KEYS.map((key) => ({
  id: DUNGEON_SECTIONS[key].id,
  label: DUNGEON_SECTIONS[key].title,
}));

/** Anchor bar of 던전 상세 (Figma 309:134): the five sections, in page order. */
export function DungeonAnchorBar({ disabled = false }: { disabled?: boolean }) {
  return <DetailAnchorBar items={ITEMS} disabled={disabled} />;
}

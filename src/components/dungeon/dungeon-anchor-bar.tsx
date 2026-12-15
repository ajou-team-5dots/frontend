import type { ReactNode } from 'react';

import { DetailAnchorBar } from '@/components/detail/detail-anchor-bar';

import { DUNGEON_SECTION_KEYS, DUNGEON_SECTIONS } from './dungeon-layout';

const ITEMS = DUNGEON_SECTION_KEYS.map((key) => ({
  id: DUNGEON_SECTIONS[key].id,
  label: DUNGEON_SECTIONS[key].title,
}));

/** Anchor bar of 던전 상세 (Figma 309:134): the five sections, in page order. */
export function DungeonAnchorBar({
  disabled = false,
  controls,
}: {
  disabled?: boolean;
  /** The Detail Controls at the right end (조건 초기화, 던전 단계, Calendar Button). */
  controls?: ReactNode;
}) {
  return <DetailAnchorBar items={ITEMS} disabled={disabled} controls={controls} />;
}

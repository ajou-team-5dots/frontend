import type { ReactNode } from 'react';

import { DetailAnchorBar } from '@/components/detail/detail-anchor-bar';

import { MONSTER_SECTION_KEYS, MONSTER_SECTIONS } from './monster-layout';

const ITEMS = MONSTER_SECTION_KEYS.map((key) => ({
  id: MONSTER_SECTIONS[key].id,
  label: MONSTER_SECTIONS[key].title,
}));

/**
 * Figma Anchor bar of 몬스터 상세 (309:263): the shared DetailAnchorBar with the four sections.
 * Disabled while the page loads (Loading / 몬스터 상세 1104:8457).
 */
export function MonsterAnchorBar({
  disabled = false,
  controls,
}: {
  disabled?: boolean;
  /** The Detail Controls at the right end (집계 범위, Calendar Button). */
  controls?: ReactNode;
}) {
  return <DetailAnchorBar items={ITEMS} disabled={disabled} controls={controls} />;
}

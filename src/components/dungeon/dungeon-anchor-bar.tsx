'use client';

import { useState } from 'react';

import { AnchorTab } from '@/components/controls/anchor-tab';

import { DUNGEON_SECTION_KEYS, DUNGEON_SECTIONS } from './dungeon-layout';

interface DungeonAnchorBarProps {
  /** Figma State=Disabled while the page loads (1105:6345). */
  disabled?: boolean;
}

/**
 * Figma Anchor bar (309:134): the five section links under the Page Header, 32 apart, a 1px
 * border/subtle line under them. It scrolls with the page (not sticky); the tab last pressed is
 * Active (Anchor Tab 290:185), the first one at the start.
 */
export function DungeonAnchorBar({ disabled = false }: DungeonAnchorBarProps) {
  const [active, setActive] = useState<string>(DUNGEON_SECTIONS.trend.id);
  return (
    <nav
      aria-label="섹션 바로 가기"
      className="flex border-b-(length:--ak-border-width-thin) border-ak-border-subtle"
    >
      <div className="flex items-start gap-ak-32">
        {DUNGEON_SECTION_KEYS.map((key) => {
          const { id, title } = DUNGEON_SECTIONS[key];
          return (
            <AnchorTab
              key={key}
              href={`#${id}`}
              active={!disabled && active === id}
              disabled={disabled}
              onClick={() => setActive(id)}
            >
              {title}
            </AnchorTab>
          );
        })}
      </div>
    </nav>
  );
}

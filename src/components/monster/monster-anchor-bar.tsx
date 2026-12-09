'use client';

import { useEffect, useState } from 'react';

import { AnchorTab } from '@/components/controls/anchor-tab';

import { MONSTER_SECTION_KEYS, MONSTER_SECTIONS } from './monster-layout';

/** A section counts as in view once its top passes this line from the top of the screen. */
const IN_VIEW_LINE = 160;

/**
 * Figma Anchor bar (309:263): links to the four sections, 32 apart, over a 1px border/subtle
 * line. Not sticky (Figma: it scrolls with the page). The tab of the section in view is Active;
 * a click makes the clicked tab Active at once. While the page loads every tab is Disabled.
 */
export function MonsterAnchorBar({ disabled = false }: { disabled?: boolean }) {
  const [active, setActive] = useState<string>(MONSTER_SECTIONS.outcomes.id);

  useEffect(() => {
    if (disabled) return undefined;
    const update = () => {
      const passed = MONSTER_SECTION_KEYS.map((key) => MONSTER_SECTIONS[key].id).filter((id) => {
        const element = document.getElementById(id);
        return element != null && element.getBoundingClientRect().top <= IN_VIEW_LINE;
      });
      setActive(passed.at(-1) ?? MONSTER_SECTIONS.outcomes.id);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [disabled]);

  return (
    <nav
      aria-label="섹션 바로 가기"
      className="flex items-start gap-ak-32 border-b-(length:--ak-border-width-thin) border-ak-border-subtle"
    >
      {MONSTER_SECTION_KEYS.map((key) => {
        const { id, title } = MONSTER_SECTIONS[key];
        return (
          <AnchorTab
            key={key}
            href={`#${id}`}
            active={active === id}
            disabled={disabled}
            onClick={() => setActive(id)}
          >
            {title}
          </AnchorTab>
        );
      })}
    </nav>
  );
}

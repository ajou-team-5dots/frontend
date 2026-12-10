'use client';

import { useEffect, useRef, useState } from 'react';

import { AnchorTab } from '@/components/controls/anchor-tab';
import { SPACE } from '@/styles/tokens';

export interface DetailAnchorItem {
  /** The section's id (DetailSection `id`). */
  id: string;
  label: string;
}

interface DetailAnchorBarProps {
  items: readonly DetailAnchorItem[];
  /** Figma Anchor Tab State=Disabled while the page loads (Loading / 던전 상세 1105:6345). */
  disabled?: boolean;
}

/** Room between the bar and the section head it scrolled to (space/12). */
const SECTION_GAP = SPACE['12'];

/**
 * The section in view: the last one whose head passed the line under the bar. At the bottom of
 * the page the last sections cannot reach the line, so the last one whose head is on screen wins.
 */
function sectionInView(items: readonly DetailAnchorItem[], barHeight: number) {
  const line = barHeight + SECTION_GAP + 1;
  const heads = items.flatMap(({ id }) => {
    const element = document.getElementById(id);
    return element ? [{ id, top: element.getBoundingClientRect().top }] : [];
  });
  let current = items[0]?.id;
  heads.forEach(({ id, top }) => {
    if (top <= line) current = id;
  });
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
  if (atBottom) {
    heads.forEach(({ id, top }) => {
      if (top < window.innerHeight) current = id;
    });
  }
  return current;
}

/**
 * Figma Anchor bar (던전 상세 309:134; Anchor Tab 290:185): the section links of a detail page, 32
 * apart over a 1px border/subtle line (42 + 1). It sticks to the top of the window on
 * bg/canvas (user decision 12/10: the bar follows the scroll), so the cards under it do not show
 * through. A tab scrolls its section's head to 12 under the bar (smooth unless reduced motion)
 * without a #hash history entry, so Back still leaves the page; the active tab follows the scroll.
 */
export function DetailAnchorBar({ items, disabled = false }: DetailAnchorBarProps) {
  const [active, setActive] = useState(items[0]?.id);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (disabled) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      setActive(sectionInView(items, barRef.current?.offsetHeight ?? 0));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items, disabled]);

  const scrollTo = (id: string) => {
    const section = document.getElementById(id);
    if (!section) return;
    const barHeight = barRef.current?.offsetHeight ?? 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setActive(id);
    window.scrollTo({
      top: section.getBoundingClientRect().top + window.scrollY - barHeight - SECTION_GAP,
      behavior: reduce ? 'auto' : 'smooth',
    });
  };

  return (
    <nav
      ref={barRef}
      aria-label="섹션 바로 가기"
      data-slot="detail-anchor-bar"
      className="sticky top-0 z-10 flex border-b-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-canvas"
    >
      <div className="flex items-start gap-ak-32">
        {items.map((item) => (
          <AnchorTab
            key={item.id}
            href={`#${item.id}`}
            active={!disabled && active === item.id}
            disabled={disabled}
            onClick={(event) => {
              event.preventDefault();
              scrollTo(item.id);
            }}
          >
            {item.label}
          </AnchorTab>
        ))}
      </div>
    </nav>
  );
}

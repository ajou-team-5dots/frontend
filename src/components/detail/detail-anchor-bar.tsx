'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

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
  /**
   * Figma Controls at the right end (1433:10909): the page's Detail Controls (conditions and the
   * Calendar Button), bottom-aligned 10 above the line.
   */
  controls?: ReactNode;
}

/** Room between the bar and the section head it scrolled to (space/12). */
const SECTION_GAP = SPACE['12'];

/**
 * The section with this id on the bar's own page. With Cache Components, Next keeps pages seen
 * before in the DOM, hidden (React Activity, display: none) with the same section ids, so
 * document.getElementById can return a hidden copy whose top reads 0 (every tab then looks
 * passed and the last one lit up at the top of the page). Look inside the bar's <main> and never
 * take a box that is not rendered.
 */
function findSection(bar: HTMLElement | null, id: string): HTMLElement | undefined {
  const root: ParentNode = bar?.closest('main') ?? document;
  const matches = root.querySelectorAll<HTMLElement>(`#${CSS.escape(id)}`);
  return [...matches].find((element) => element.getClientRects().length > 0);
}

/**
 * What stays at the top of the window: the pinned top area that holds the bar (DetailTopBar), or
 * the bar itself. A section scrolls to 12 under it.
 */
function pinnedOf(bar: HTMLElement | null): HTMLElement | null {
  return bar?.closest<HTMLElement>('[data-slot="detail-top"]') ?? bar;
}

/**
 * The section in view: the last one whose head passed the line under the bar. At the bottom of
 * the page the last sections cannot reach the line, so the last one whose head is on screen wins.
 */
function sectionInView(items: readonly DetailAnchorItem[], bar: HTMLElement | null) {
  const line = (pinnedOf(bar)?.offsetHeight ?? 0) + SECTION_GAP + 1;
  const heads = items.flatMap(({ id }) => {
    const element = findSection(bar, id);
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
 * apart (42 high, bottom-aligned in a 52 row), and the page's Detail Controls at the right end. It
 * sits under the Page Header in the pinned top area (DetailTopBar, Figma 상단 고정 영역 159), whose
 * 1px border/subtle line runs under it. A tab scrolls its section's head to 12 under that area
 * (smooth unless reduced motion) without a #hash history entry, so Back still leaves the page; the
 * active tab follows the scroll.
 */
export function DetailAnchorBar({ items, disabled = false, controls }: DetailAnchorBarProps) {
  const [active, setActive] = useState(items[0]?.id);
  const barRef = useRef<HTMLElement>(null);

  // Activity hides a page by cleaning up its effects and runs them again when it shows (Back), so
  // the tab is worked out afresh then.
  useEffect(() => {
    if (disabled) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      setActive(sectionInView(items, barRef.current));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // Sections stream in and replace their skeletons, so the page's layout changes without a
    // scroll: work the tab out again whenever the bar's page changes size.
    const page = barRef.current?.closest('main');
    const observer = page ? new ResizeObserver(onScroll) : undefined;
    if (page) observer?.observe(page);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items, disabled]);

  const scrollTo = (id: string) => {
    const section = findSection(barRef.current, id);
    if (!section) return;
    const barHeight = pinnedOf(barRef.current)?.offsetHeight ?? 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setActive(id);
    window.scrollTo({
      top: section.getBoundingClientRect().top + window.scrollY - barHeight - SECTION_GAP,
      behavior: reduce ? 'auto' : 'smooth',
    });
  };

  // The tabs are the nav; the controls sit beside it in the same 52 row (Tailwind h-13: no token).
  // Where the row is too narrow for all the tabs and the controls (1366 and under), the tabs wrap
  // onto a second row rather than push the page sideways or hide behind a scroll: every section
  // stays one click away and the pinned area just grows (the scroll offsets read its height). The
  // two rows are 4 apart (space/4), so the first row's underline does not sit on the second.
  return (
    <div
      data-slot="detail-anchor-bar"
      className="flex min-h-13 items-end justify-between gap-ak-24"
    >
      <nav
        ref={barRef}
        aria-label="섹션 바로 가기"
        className="flex min-w-0 flex-wrap items-start gap-x-ak-32 gap-y-ak-4"
      >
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
      </nav>
      {/* Figma Controls: pb 10 (no space token: Tailwind scale). */}
      {controls ? <div className="flex shrink-0 items-end pb-2.5">{controls}</div> : null}
    </div>
  );
}

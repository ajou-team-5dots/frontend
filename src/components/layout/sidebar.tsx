'use client';

import { type ComponentProps, useEffect, useRef, useState } from 'react';

import { SearchField } from '@/components/filters/search-field';
import { Marker, type MarkerShape } from '@/components/foundation/marker';
import { cn } from '@/lib/utils';

import { NavGroup } from './nav-group';
import { NavItem } from './nav-item';
import { SearchResultItem } from './search-result-item';

export interface SidebarLink {
  label: string;
  href: string;
}

export type DungeonKind = 'forest' | 'rock' | 'mine' | 'nether';

export interface SidebarDungeon extends SidebarLink {
  /** Picks the marker shape and viz/dungeon color. */
  kind: DungeonKind;
}

export interface SidebarMonsterGroup {
  /** Nav Group label, e.g. "일반 몬스터". */
  label: string;
  /** Role shown under each search result, e.g. "일반". */
  roleLabel: string;
  monsters: readonly SidebarLink[];
}

// Dungeon markers as in the Figma sidebar: forest circle, rock square, mine diamond, nether
// triangle, each in its viz/dungeon color.
const DUNGEON_MARKERS: Record<DungeonKind, { shape: MarkerShape; className: string }> = {
  forest: { shape: 'circle', className: 'text-ak-viz-dungeon-forest' },
  rock: { shape: 'square', className: 'text-ak-viz-dungeon-rock' },
  mine: { shape: 'diamond', className: 'text-ak-viz-dungeon-mine' },
  nether: { shape: 'triangle', className: 'text-ak-viz-dungeon-nether' },
};

interface SidebarProps extends Omit<ComponentProps<'aside'>, 'children'> {
  /** Nav Item Top "전체 대시보드". */
  overview: SidebarLink;
  dungeons: readonly SidebarDungeon[];
  monsterGroups: readonly SidebarMonsterGroup[];
  /**
   * href of the current page (Figma Page). The matching item is Selected, and a monster's group
   * opens when the current page moves into it (it stays as the user left it otherwise).
   */
  currentHref?: string;
  /** Initial search text. Any text turns Figma Search=On. */
  defaultQuery?: string;
}

interface SearchResult extends SidebarLink {
  roleLabel: string;
}

/**
 * Figma Sidebar (328:1198): 244 wide (layout/sidebar-width) with a 1px border/subtle right edge,
 * padding 40 top · 24 bottom · 12 sides, blocks 4 apart. Brand, divider, 전체 대시보드, the dungeon
 * list, then the monster search. Typing in the search (Figma Search=On) swaps the monster groups
 * for the matching monsters; × or Esc clears it. ↑↓ move the active result and Enter opens it.
 * Items keep their Figma heights however many monsters there are: the monster groups (and the
 * search results) fill the rest of the sidebar and scroll inside it.
 *
 * Any story that renders the Sidebar (including screen assembly stories) needs the same a11y
 * setting as sidebar.stories.tsx: `a11y.config.rules: [{ id: 'color-contrast', selector:
 * '*:not([data-logotype])' }]`, so the AKKADIA logotype is the only element skipped.
 */
export function Sidebar({
  overview,
  dungeons,
  monsterGroups,
  currentHref,
  defaultQuery = '',
  className,
  ...props
}: SidebarProps) {
  const [query, setQuery] = useState(defaultQuery);
  // Monster groups are open/closed by the user. A group opens when the current page moves into it
  // (a monster of that group becomes current); leaving it does not close it, and other moves keep
  // what the user folded or unfolded. The sidebar stays mounted across pages (root layout), so this
  // is controlled state rather than defaultOpen, which may not change after the first render.
  const currentGroup = monsterGroups.find((group) =>
    group.monsters.some((monster) => monster.href === currentHref),
  )?.label;
  const [openGroups, setOpenGroups] = useState<ReadonlySet<string>>(
    () => new Set(currentGroup ? [currentGroup] : []),
  );
  const [enteredGroup, setEnteredGroup] = useState(currentGroup);
  if (currentGroup !== enteredGroup) {
    setEnteredGroup(currentGroup);
    if (currentGroup && !openGroups.has(currentGroup)) {
      setOpenGroups(new Set([...openGroups, currentGroup]));
    }
  }
  const toggleGroup = (label: string, open: boolean) => {
    const next = new Set(openGroups);
    if (open) next.add(label);
    else next.delete(label);
    setOpenGroups(next);
  };
  const [active, setActive] = useState(0);
  const searchRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const needle = query.trim().toLowerCase();
  const searching = needle !== '';
  const results: SearchResult[] = searching
    ? monsterGroups.flatMap((group) =>
        group.monsters
          .filter((monster) => monster.label.toLowerCase().includes(needle))
          .map((monster) => ({ ...monster, roleLabel: group.roleLabel })),
      )
    : [];
  const activeIndex = Math.min(active, Math.max(results.length - 1, 0));

  const changeQuery = (next: string) => {
    setQuery(next);
    setActive(0);
  };

  // Keys typed in the search field: Esc clears it, ↑↓ move the active result, Enter opens it.
  // The field is another bundle's component, so the keys are caught on its wrapper.
  const resultCount = results.length;
  useEffect(() => {
    const wrapper = searchRef.current;
    if (!wrapper) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      // Only keys typed in the input: the clear (×) button handles its own Enter and Space.
      if (!(event.target instanceof HTMLInputElement)) return;
      // Keys that confirm a Korean IME composition are not commands.
      if (event.isComposing) return;
      if (event.key === 'Escape') {
        setQuery('');
        setActive(0);
      } else if (event.key === 'ArrowDown' && resultCount > 0) {
        event.preventDefault();
        setActive((activeIndex + 1) % resultCount);
      } else if (event.key === 'ArrowUp' && resultCount > 0) {
        event.preventDefault();
        setActive((activeIndex - 1 + resultCount) % resultCount);
      } else if (event.key === 'Enter' && resultCount > 0) {
        event.preventDefault();
        resultsRef.current?.querySelectorAll('a')[activeIndex]?.click();
      }
    };
    wrapper.addEventListener('keydown', onKeyDown);
    return () => wrapper.removeEventListener('keydown', onKeyDown);
  }, [resultCount, activeIndex]);

  return (
    <aside
      className={cn(
        'flex h-full w-(--ak-layout-sidebar-width) shrink-0 flex-col gap-ak-4 border-r-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface px-ak-12 pt-ak-40 pb-ak-24',
        className,
      )}
      {...props}
    >
      <div className="flex flex-col items-start gap-ak-2 px-ak-12 pb-ak-20 whitespace-nowrap">
        {/* WCAG 1.4.3 logotype exception: text/brand stays as in Figma (1.9:1 on white, a hold in
            DESIGN_TOKENS.md), so story a11y settings skip color-contrast on [data-logotype]. */}
        <p data-logotype className="text-ak-title-card text-ak-text-brand">
          AKKADIA
        </p>
        <p className="text-ak-label-s text-ak-text-secondary">레벨 디자이너 대시보드</p>
      </div>
      <div className="px-ak-12">
        <hr className="border-t-(length:--ak-border-width-thin) border-ak-border-subtle" />
      </div>
      <nav aria-label="대시보드 탐색" className="flex min-h-0 flex-1 flex-col gap-ak-4">
        <NavItem
          level="top"
          href={overview.href}
          label={overview.label}
          selected={overview.href === currentHref}
        />
        <h2 className="shrink-0 px-ak-12 pt-ak-16 pb-ak-4 text-ak-label-s-strong text-ak-text-secondary">
          던전
        </h2>
        {dungeons.map((dungeon) => (
          <NavItem
            key={dungeon.href}
            level="item"
            href={dungeon.href}
            label={dungeon.label}
            selected={dungeon.href === currentHref}
            leading={
              <Marker
                shape={DUNGEON_MARKERS[dungeon.kind].shape}
                className={DUNGEON_MARKERS[dungeon.kind].className}
              />
            }
          />
        ))}
        <h2 className="shrink-0 px-ak-12 pt-ak-16 pb-ak-4 text-ak-label-s-strong text-ak-text-secondary">
          몬스터
        </h2>
        <div ref={searchRef} className="shrink-0">
          <SearchField
            context="sidebar"
            label="몬스터 검색"
            value={query}
            onValueChange={changeQuery}
            className="w-full"
          />
        </div>
        {/* Kept mounted while searching so each group remembers whether it was open. Scrolls when
            the groups are taller than the space left; the 4px negative margin + padding keeps the
            Figma positions and leaves room for the focus ring inside the scroll box. */}
        <div
          hidden={searching}
          className="-m-ak-4 flex min-h-0 flex-1 flex-col gap-ak-4 overflow-y-auto p-ak-4"
        >
          {monsterGroups.map((group) => (
            <NavGroup
              key={group.label}
              label={group.label}
              open={openGroups.has(group.label)}
              onOpenChange={(open) => toggleGroup(group.label, open)}
            >
              {group.monsters.map((monster) => (
                <NavItem
                  key={monster.href}
                  level="sub"
                  href={monster.href}
                  label={monster.label}
                  selected={monster.href === currentHref}
                  trailing={false}
                />
              ))}
            </NavGroup>
          ))}
        </div>
        {/* Always rendered so the live region exists before the first search; it is empty (and
            takes no space) while not searching. */}
        <div
          ref={resultsRef}
          className={cn(
            'flex min-h-0 flex-col gap-ak-2 overflow-y-auto',
            searching && '-mx-ak-4 flex-1 px-ak-4 pt-ak-8',
          )}
        >
          <p
            aria-live="polite"
            className={cn(
              'flex shrink-0 gap-ak-4 self-start pl-ak-12 text-ak-caption whitespace-nowrap',
              searching && 'pb-ak-4',
            )}
          >
            {searching ? (
              <>
                <span className="text-ak-text-secondary">검색 결과</span>
                <span className="text-ak-text-action">{results.length}</span>
              </>
            ) : null}
          </p>
          {results.map((result, index) => (
            <SearchResultItem
              key={result.href}
              href={result.href}
              name={result.label}
              roleLabel={result.roleLabel}
              query={query.trim()}
              active={index === activeIndex}
            />
          ))}
        </div>
      </nav>
    </aside>
  );
}

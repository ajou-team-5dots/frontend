import type { ComponentProps } from 'react';

import Link from 'next/link';

import { cn } from '@/lib/utils';

interface SearchResultItemProps extends Omit<ComponentProps<typeof Link>, 'children'> {
  /** Figma Name: the monster name (AK/Label/M, one line with an ellipsis). */
  name: string;
  /** Figma Role: 일반 · 중간 보스 · 보스 (AK/Caption). */
  roleLabel: string;
  /** The search text. Every match in the name is drawn in text/action. */
  query?: string;
  /** The item picked with ↑↓ in the result list. Looks like Figma State=Hover. */
  active?: boolean;
}

interface NamePart {
  start: number;
  text: string;
  match: boolean;
}

// Splits the name around every case-insensitive match of the query.
function splitName(name: string, query: string): NamePart[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [{ start: 0, text: name, match: false }];

  const haystack = name.toLowerCase();
  const parts: NamePart[] = [];
  let from = 0;
  let at = haystack.indexOf(needle, from);
  while (at !== -1) {
    if (at > from) parts.push({ start: from, text: name.slice(from, at), match: false });
    parts.push({ start: at, text: name.slice(at, at + needle.length), match: true });
    from = at + needle.length;
    at = haystack.indexOf(needle, from);
  }
  if (from < name.length) parts.push({ start: from, text: name.slice(from), match: false });
  return parts;
}

/**
 * Figma Search Result Item (395:1849): one row of the sidebar monster search. Name over role,
 * padding 8/12, radius 8 (radius/md). Hover or the ↑↓-active row = action/secondary-hover;
 * keyboard focus uses the AK/Focus/Ring. Matching text is text/action (the Figma component has
 * no highlight; the Sidebar instance overrides it).
 */
export function SearchResultItem({
  name,
  roleLabel,
  query = '',
  active = false,
  className,
  ...props
}: SearchResultItemProps) {
  return (
    <Link
      data-active={active ? '' : undefined}
      className={cn(
        'flex w-full min-w-0 shrink-0 items-center gap-ak-8 rounded-md px-ak-12 py-ak-8 outline-hidden transition-colors duration-150 ease-out hover:bg-ak-action-secondary-hover focus-visible:shadow-ak-focus-ring motion-reduce:transition-none data-active:bg-ak-action-secondary-hover',
        className,
      )}
      {...props}
    >
      <span className="flex min-w-0 flex-1 flex-col overflow-hidden whitespace-nowrap">
        <span className="truncate text-ak-label-m text-ak-text-primary">
          {splitName(name, query).map((part) =>
            part.match ? (
              <mark key={part.start} className="bg-transparent text-ak-text-action">
                {part.text}
              </mark>
            ) : (
              <span key={part.start}>{part.text}</span>
            ),
          )}
        </span>
        {/* The name stretches (Figma min-w-full) so it can truncate; the role hugs its text. */}
        <span className="self-start text-ak-caption text-ak-text-secondary">{roleLabel}</span>
      </span>
    </Link>
  );
}

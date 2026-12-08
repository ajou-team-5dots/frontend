import type { ComponentProps, ReactNode } from 'react';

import Link from 'next/link';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

interface RowLinkProps extends Omit<ComponentProps<typeof Link>, 'children'> {
  /** Figma Label (AK/Label/L-Strong), e.g. the dungeon name "숲". */
  label: string;
  /** Figma Marker: the dungeon Marker before the name (shape and viz/dungeon color). */
  marker?: ReactNode;
  /** Figma Sample=Low: a low-sample row; the name turns text/tertiary, the › stays. */
  lowSample?: boolean;
}

/**
 * Figma Row Link (1043:13922): a row name that goes to another screen, "marker + name ›". Height
 * 36, 6 sides, gap 6, radius/sm. Only the name is a link (a table cell click opens the cell
 * detail instead). Hover = bg/surface-subtle and a 1px underline 20 below the name's top (Figma
 * Underline rect). Default width is 100 in Figma; it fills the row label cell in the change
 * heatmap table, so set the width with className.
 */
export function RowLink({ label, marker, lowSample = false, className, ...props }: RowLinkProps) {
  return (
    <Link
      data-low-sample={lowSample ? '' : undefined}
      className={cn(
        'group/row-link inline-flex h-(--ak-size-control-md) min-w-0 shrink-0 items-center gap-ak-6 rounded-sm px-ak-6 outline-hidden transition-colors duration-150 ease-out hover:bg-ak-bg-surface-subtle focus-visible:shadow-ak-focus-ring motion-reduce:transition-none',
        className,
      )}
      {...props}
    >
      {marker}
      <span
        className={cn(
          'relative min-w-0 truncate text-ak-label-l-strong after:absolute after:inset-x-0 after:top-ak-20 after:hidden after:h-(--ak-border-width-thin) after:bg-current group-hover/row-link:after:block',
          lowSample ? 'text-ak-text-tertiary' : 'text-ak-text-primary',
        )}
      >
        {label}
      </span>
      <Icon name="chevron-right" size={16} className="shrink-0 text-ak-text-secondary" />
    </Link>
  );
}

import type { ComponentProps } from 'react';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

export type TableAlign = 'start' | 'end' | 'center';

const JUSTIFY: Record<TableAlign, string> = {
  start: 'justify-start',
  end: 'justify-end',
  center: 'justify-center',
};

interface TableHeaderCellProps extends Omit<ComponentProps<'th'>, 'children' | 'align'> {
  /** Figma Label (AK/Label/S-Strong). Always required: it names the column. */
  label: string;
  /**
   * Keep the label for screen readers only, for a column with no visible head such as the
   * action (chevron) column. Not a Figma variant.
   */
  hideLabel?: boolean;
  /** Figma Align. Number columns use end. */
  align?: TableAlign;
  /** Figma Sort. Only None and Desc exist in Figma (no Asc or hover yet). */
  sort?: 'none' | 'desc';
}

/**
 * Figma Table Header Cell (292:352): column head, height 40, 12 sides, 8 top/bottom. A sorted
 * column turns text/primary with an arrow-down and sets aria-sort. The line under the header
 * row comes from TableHeader.
 */
export function TableHeaderCell({
  label,
  align = 'start',
  sort = 'none',
  hideLabel = false,
  className,
  ...props
}: TableHeaderCellProps) {
  const sorted = sort === 'desc';
  return (
    <th
      scope="col"
      aria-sort={sorted ? 'descending' : undefined}
      className={cn('h-(--ak-size-control-lg) px-ak-12 py-ak-8', className)}
      {...props}
    >
      <span
        className={cn(
          'flex items-center gap-ak-4 text-ak-label-s-strong whitespace-nowrap',
          JUSTIFY[align],
          sorted ? 'text-ak-text-primary' : 'text-ak-text-secondary',
        )}
      >
        {hideLabel ? <span className="sr-only">{label}</span> : label}
        {sorted ? <Icon name="arrow-down" className="text-ak-icon-primary" /> : null}
      </span>
    </th>
  );
}

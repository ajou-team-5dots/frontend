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
  /** Figma Sort. Desc = largest first, Asc = smallest first. */
  sort?: 'none' | 'desc' | 'asc';
  /**
   * Makes the column sortable (number columns only, as in Figma): the whole cell is a button,
   * Hover = bg/surface-subtle, and Sort=None shows a faint arrow-down cue (icon/disabled).
   * Text columns and tables that do not sort leave it out, so no cue appears.
   */
  onSort?: () => void;
  /** Figma Sub label + Sub text: a second line (AK/Caption, text/secondary, 2 below), e.g. "일평균". */
  sub?: string;
}

const ALIGN_TEXT: Record<TableAlign, string> = {
  start: 'items-start text-left',
  end: 'items-end text-right',
  center: 'items-center text-center',
};

/**
 * Figma Table Header Cell (292:352): column head, at least 40 high, 12 sides, 8 top/bottom,
 * label–arrow gap 4. A sorted column turns text/primary with arrow-down (Desc) or arrow-up (Asc)
 * in icon/primary and sets aria-sort. The line under the header row comes from TableHeader.
 */
export function TableHeaderCell({
  label,
  align = 'start',
  sort = 'none',
  onSort,
  sub,
  hideLabel = false,
  className,
  ...props
}: TableHeaderCellProps) {
  const sorted = sort !== 'none';
  const sortable = onSort !== undefined;
  const content = (
    <>
      <span className={cn('flex flex-col gap-ak-2', ALIGN_TEXT[align])}>
        <span className="text-ak-label-s-strong">
          {hideLabel ? <span className="sr-only">{label}</span> : label}
        </span>
        {sub ? <span className="text-ak-caption text-ak-text-secondary">{sub}</span> : null}
      </span>
      {sorted ? (
        <Icon name={sort === 'asc' ? 'arrow-up' : 'arrow-down'} className="text-ak-icon-primary" />
      ) : null}
      {!sorted && sortable ? (
        // Figma Sort=None, State=Hover: "Sort cue" arrow-down in icon/disabled.
        <Icon
          name="arrow-down"
          className="hidden text-ak-icon-disabled group-hover/table-header-cell:block"
        />
      ) : null}
    </>
  );
  const rowClass = cn(
    'flex items-center gap-ak-4 whitespace-nowrap',
    JUSTIFY[align],
    sorted ? 'text-ak-text-primary' : 'text-ak-text-secondary',
  );
  let ariaSort: 'ascending' | 'descending' | undefined;
  if (sort === 'asc') ariaSort = 'ascending';
  if (sort === 'desc') ariaSort = 'descending';

  return (
    <th
      scope="col"
      aria-sort={ariaSort}
      className={cn(
        'group/table-header-cell h-(--ak-size-control-lg) px-ak-12 py-ak-8',
        sortable &&
          'relative transition-colors duration-150 ease-out hover:bg-ak-bg-surface-subtle motion-reduce:transition-none',
        className,
      )}
      {...props}
    >
      {sortable ? (
        // The button's ::after covers the whole cell, so a click anywhere in it sorts.
        <button
          type="button"
          onClick={onSort}
          className={cn(
            rowClass,
            'w-full cursor-pointer outline-hidden after:absolute after:inset-0 focus-visible:after:shadow-ak-focus-ring',
          )}
        >
          {content}
        </button>
      ) : (
        <span className={rowClass}>{content}</span>
      )}
    </th>
  );
}

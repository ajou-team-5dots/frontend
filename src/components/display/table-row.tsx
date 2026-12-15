import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

interface TableRowProps extends ComponentProps<'tr'> {
  /**
   * Figma State=Selected: bg/selected, and aria-current="true" so screen readers hear it.
   * Hover (bg/surface-subtle) comes from the pointer.
   */
  selected?: boolean;
  /**
   * Figma Sample=Low: fewer than 30 encounters. Only the cell text turns text/tertiary; the ›,
   * the line below and the row click stay.
   */
  lowSample?: boolean;
}

/**
 * Figma Table Row (292:401): height 48 with a border/subtle line below. Hover = bg/surface-subtle
 * (150ms) and the action › in icon/action, Selected = bg/selected, Sample=Low = faded text. When the whole row opens a detail, end it with an action
 * TableCell that has an href: its link covers the row, and keyboard focus on it draws
 * AK/Focus/Ring around the row (not in Figma; the design doc asks for it). The ring is on the
 * link's ::after, not on the <tr>, so border-collapse and the next row cannot hide it.
 */
export function TableRow({
  selected = false,
  lowSample = false,
  className,
  ...props
}: TableRowProps) {
  return (
    <tr
      data-selected={selected ? '' : undefined}
      data-low-sample={lowSample ? '' : undefined}
      aria-current={selected ? 'true' : undefined}
      className={cn(
        // The line on the cells (not the <tr>), so it also shows in a separate-borders table
        // (the 몬스터 점검 table: 48 cells + 1 line = Figma 49 rows).
        'group/table-row relative transition-colors duration-150 ease-out *:border-b-(length:--ak-border-width-thin) *:border-ak-border-subtle',
        selected ? 'bg-ak-bg-selected' : 'hover:bg-ak-bg-surface-subtle',
        className,
      )}
      {...props}
    />
  );
}

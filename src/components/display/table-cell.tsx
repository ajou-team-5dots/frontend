import type { ComponentProps } from 'react';

import Link from 'next/link';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

/** Figma Type. */
export type TableCellType = 'text' | 'number' | 'marker' | 'badge' | 'action';

// Inside a TableRow with lowSample the text and the action › turn text/low-sample (Figma
// Sample=Low, 12-15 colors), and the action › turns icon/action while the row is hovered
// (Figma State=Hover).
const LOW = 'group-data-low-sample/table-row:text-ak-text-low-sample';
const CONTENT: Record<TableCellType, string> = {
  text: cn('text-ak-body-m whitespace-nowrap text-ak-text-primary', LOW),
  number: cn('justify-end text-ak-body-m whitespace-nowrap text-ak-text-primary', LOW),
  marker: cn('text-ak-label-l-strong whitespace-nowrap text-ak-text-primary', LOW),
  badge: 'justify-center',
  action: cn(
    'justify-center text-ak-icon-secondary transition-colors duration-150 ease-out group-hover/table-row:text-ak-icon-action motion-reduce:transition-none',
    LOW,
  ),
};

interface TableCellBaseProps extends ComponentProps<'td'> {
  /**
   * Figma Type. text (AK/Body/M) · number (end-aligned) · marker (put a Marker and the
   * name in children, AK/Label/L-Strong) · badge (a ChangeBadge, centered) · action (chevron,
   * width 40).
   */
  type?: TableCellType;
}

interface TableCellLinkProps extends TableCellBaseProps {
  /**
   * action only: where the row goes. The link's ::after covers the whole row (inside a
   * TableRow) and draws AK/Focus/Ring on keyboard focus. Any other interactive element in the
   * same row (button, checkbox, link) sits under that cover, so give it `relative z-10`.
   */
  href: string;
  /** Accessible name of the link, e.g. "고대의 균열 추적자 상세". Required with href. */
  actionLabel: string;
}

interface TableCellPlainProps extends TableCellBaseProps {
  href?: undefined;
  actionLabel?: undefined;
}

/** With href the link needs a name, so href and actionLabel come together. */
type TableCellProps = TableCellLinkProps | TableCellPlainProps;

/**
 * Figma Table Cell (292:370): body cell, height 48, 12 sides (0 for action), 8 inside.
 * Background and lines come from the row.
 */
export function TableCell({
  type = 'text',
  href,
  actionLabel,
  className,
  children,
  ...props
}: TableCellProps) {
  const isAction = type === 'action';
  return (
    <td
      className={cn('h-ak-48 py-ak-8', isAction ? 'w-ak-40 px-ak-0' : 'px-ak-12', className)}
      {...props}
    >
      <div className={cn('flex items-center gap-ak-8', CONTENT[type])}>
        {isAction && href ? (
          <Link
            href={href}
            aria-label={actionLabel}
            className="flex items-center justify-center outline-hidden after:absolute after:inset-0 focus-visible:after:z-10 focus-visible:after:shadow-ak-focus-ring"
          >
            <Icon name="chevron-right" />
          </Link>
        ) : null}
        {isAction && !href ? <Icon name="chevron-right" /> : null}
        {isAction ? null : children}
      </div>
    </td>
  );
}

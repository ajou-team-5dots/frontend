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
 * Figma Table Cell (292:370): body cell, height 48 (49 with the row's line), 12 sides (0 for
 * action), 8 inside.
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
      // Figma Table Row 49 = the 48 cell + its 1px line, which TableRow puts on the cells: the
      // box is 49 with the line, 48 above it.
      className={cn('h-12.25 py-ak-8', isAction ? 'w-ak-40 px-ak-0' : 'px-ak-12', className)}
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

/** Direction of a change: A − B above 0 (increase-3), below 0 (decrease-3), 0 or unknown. */
export type TableChangeTone = 'increase' | 'decrease' | 'none';

const CHANGE_TONE: Record<TableChangeTone, string> = {
  increase: 'text-ak-viz-change-increase-3',
  decrease: 'text-ak-viz-change-decrease-3',
  none: 'text-ak-text-secondary',
};

interface TableCellChangeProps extends Omit<ComponentProps<'span'>, 'children'> {
  tone: TableChangeTone;
  /** Signed text, e.g. "+24.6", "−0.22", "0.0" or "–". */
  text: string;
  /**
   * The compare side has under 30 encounters (analysis period.js: low = nView < 30 || nCmp < 30):
   * the change turns text/low-sample like a low-sample row, and says so to screen readers. The
   * view side's low sample comes from the row (Table Row Sample=Low).
   */
  lowSample?: boolean;
}

/**
 * Figma Table Cell Type=Number change (1441:8533): the change after a number cell's value, 8
 * after it: AK/Caption in a 46 right-aligned box, increase-3 for +, decrease-3 for −,
 * text/secondary for none. A low-sample row turns it text/low-sample like the rest (Table Row /
 * 몬스터 점검 Sample=Low), and so does a low-sample compare side (`lowSample`). Put it in a
 * TableCell type="number" after the value.
 */
export function TableCellChange({
  tone,
  text,
  lowSample = false,
  className,
  ...props
}: TableCellChangeProps) {
  return (
    <span
      data-slot="table-cell-change"
      data-tone={tone}
      data-sample={lowSample ? 'low' : undefined}
      className={cn(
        'w-11.5 shrink-0 text-right text-ak-caption',
        lowSample ? 'text-ak-text-low-sample' : CHANGE_TONE[tone],
        LOW,
        className,
      )}
      {...props}
    >
      {text}
      <span className="sr-only"> 비교 B 대비</span>
      {lowSample ? <span className="sr-only"> (비교 B 표본 부족)</span> : null}
    </span>
  );
}

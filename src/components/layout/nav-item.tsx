import type { ComponentProps, ReactNode } from 'react';

import Link from 'next/link';

import { cva } from 'class-variance-authority';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

export type NavItemLevel = 'top' | 'item' | 'sub';

// Figma Nav Item (291:301). Top 48 (space/48) with a 20px icon and AK/Title/Nav; Item and Sub
// 40 (size/control/lg) with AK/Label/L. Padding 12 (Sub: 24 left), slot–label–chevron gap 8,
// radius 12. Selected = bg/selected + text/action; it keeps its background on hover.
const navItemVariants = cva(
  'flex w-full min-w-0 shrink-0 items-center gap-ak-8 rounded-lg pr-ak-12 outline-hidden transition-colors duration-150 ease-out focus-visible:shadow-ak-focus-ring motion-reduce:transition-none',
  {
    variants: {
      level: {
        top: 'h-ak-48 pl-ak-12',
        item: 'h-(--ak-size-control-lg) pl-ak-12',
        sub: 'h-(--ak-size-control-lg) pl-ak-24',
      },
      selected: {
        true: 'bg-ak-bg-selected text-ak-text-action',
        false: 'text-ak-text-primary hover:bg-ak-action-secondary-hover',
      },
    },
    compoundVariants: [
      { level: 'top', className: 'text-ak-title-nav' },
      { level: ['item', 'sub'], selected: false, className: 'text-ak-label-l' },
      { level: ['item', 'sub'], selected: true, className: 'text-ak-label-l-strong' },
    ],
    defaultVariants: { level: 'item', selected: false },
  },
);

interface NavItemProps extends Omit<ComponentProps<typeof Link>, 'children'> {
  /** Figma Level. Top = 전체 대시보드, Item = 던전, Sub = 몬스터 (inside a Nav Group). */
  level?: NavItemLevel;
  /** Figma Label. Long labels are cut with an ellipsis on one line. */
  label: string;
  /** Figma State=Selected: the current page. Also sets aria-current="page". */
  selected?: boolean;
  /**
   * Figma Leading: the 20×20 slot before the label. Top shows Icon/home unless set; Item takes a
   * dungeon Marker. Sub has no slot. Pass null to hide it.
   */
  leading?: ReactNode;
  /** Figma Trailing: chevron-right 16 after the label (Item and Sub only). */
  trailing?: boolean;
}

/**
 * Figma Nav Item: one sidebar link. Hover = action/secondary-hover; keyboard focus uses the
 * AK/Focus/Ring (the Figma Focus variant draws it with spread 0, so it does not show there).
 */
export function NavItem({
  level = 'item',
  label,
  selected = false,
  leading,
  trailing = true,
  className,
  ...props
}: NavItemProps) {
  const slot = level === 'top' && leading === undefined ? <Icon name="home" size={20} /> : leading;

  return (
    <Link
      aria-current={selected ? 'page' : undefined}
      className={cn(navItemVariants({ level, selected }), className)}
      {...props}
    >
      {level !== 'sub' && slot ? (
        <span
          className={cn(
            'flex size-(--ak-size-icon-md) shrink-0 items-center justify-center overflow-hidden',
            selected ? 'text-ak-icon-action' : 'text-ak-icon-primary',
          )}
        >
          {slot}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {level !== 'top' && trailing ? (
        <Icon
          name="chevron-right"
          size={16}
          className={cn('shrink-0', selected ? 'text-ak-icon-action' : 'text-ak-icon-secondary')}
        />
      ) : null}
    </Link>
  );
}

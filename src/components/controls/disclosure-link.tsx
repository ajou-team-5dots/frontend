'use client';

import { type ComponentProps, useState } from 'react';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

interface DisclosureLinkProps extends Omit<ComponentProps<'button'>, 'children' | 'type'> {
  /** Figma Label. Ends with "…보기" and says what opens, e.g. "HP · 공격력 등 백과 보기". */
  label: string;
  /** Figma Expanded (controlled). */
  expanded?: boolean;
  /** Initial Expanded when uncontrolled. */
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}

/**
 * Figma Disclosure Link (965:6392): a link-styled button that unfolds extra information. Icon
 * triangle-right (collapsed) / triangle-down (expanded) 16 in icon/action, gap 4, AK/Label/S
 * text/action, height 24 (2 top/bottom). Sets aria-expanded; point aria-controls at the panel.
 */
export function DisclosureLink({
  label,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  onClick,
  className,
  ...props
}: DisclosureLinkProps) {
  const [innerExpanded, setInnerExpanded] = useState(defaultExpanded);
  const isExpanded = expanded ?? innerExpanded;

  return (
    <button
      type="button"
      aria-expanded={isExpanded}
      onClick={(event) => {
        onClick?.(event);
        setInnerExpanded(!isExpanded);
        onExpandedChange?.(!isExpanded);
      }}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center gap-ak-4 rounded-xs py-ak-2 text-ak-label-s whitespace-nowrap text-ak-text-action outline-hidden focus-visible:shadow-ak-focus-ring',
        className,
      )}
      {...props}
    >
      <Icon
        name={isExpanded ? 'triangle-down' : 'triangle-right'}
        size={16}
        className="shrink-0 text-ak-icon-action"
      />
      {label}
    </button>
  );
}

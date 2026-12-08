import type { ComponentProps } from 'react';

import Link from 'next/link';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

interface TextLinkProps extends Omit<ComponentProps<typeof Link>, 'children'> {
  /** Figma Label, e.g. "바위산 상세 보기". */
  label: string;
}

/**
 * Figma Text Link (965:6404): a text link to another screen, e.g. "바위산 상세 보기 ›" under the
 * cell detail dialog. AK/Label/S text/action + chevron-right 16 (icon/action), gap 2, height 24
 * (2 top/bottom). Hover underlines the label. Dungeon names inside tables and charts use Row Link.
 */
export function TextLink({ label, className, ...props }: TextLinkProps) {
  return (
    <Link
      className={cn(
        'group/text-link inline-flex shrink-0 items-center gap-ak-2 rounded-xs py-ak-2 text-ak-label-s whitespace-nowrap text-ak-text-action outline-hidden focus-visible:shadow-ak-focus-ring',
        className,
      )}
      {...props}
    >
      <span className="group-hover/text-link:underline">{label}</span>
      <Icon name="chevron-right" size={16} className="shrink-0 text-ak-icon-action" />
    </Link>
  );
}

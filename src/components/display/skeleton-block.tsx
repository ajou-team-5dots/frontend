import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

/**
 * Figma Skeleton / Block (1104:6081): the plain loading box for places that are not charts.
 * bg/skeleton (white), radius/lg (12, same as a card), no text, icon or border. Size it to the
 * place it stands in. Hidden from screen readers; announce loading on the region instead
 * (aria-busy). Different from the empty/error panel (bg/surface-subtle with text).
 */
export function SkeletonBlock({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden
      data-slot="skeleton"
      className={cn('rounded-lg bg-ak-bg-skeleton', className)}
      {...props}
    />
  );
}

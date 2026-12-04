import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

type CardProps = ComponentProps<'div'>;

/**
 * Figma Card (292:224): the container for every analysis unit. bg/surface, 1px border/subtle,
 * radius/lg, 20 inside and 16 between header and content. Put a CardHeader and the chart (the
 * Figma Content slot) in as children. Width comes from the grid (3·4·6·8·12 columns), so set it
 * on the parent or with className.
 */
export function Card({ className, ...props }: CardProps) {
  return (
    <div
      data-slot="card"
      className={cn(
        'flex flex-col gap-ak-16 rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface p-ak-20',
        className,
      )}
      {...props}
    />
  );
}

import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { CardFootnote } from './card-footnote';

interface CardProps extends ComponentProps<'div'> {
  /**
   * Figma Footnote (BOOLEAN, off by default) + Footnote text: a Card Footnote at the very bottom,
   * e.g. "교전 수 = 그날 시작한 던전 교전 수(2~5단계)".
   */
  footnote?: ReactNode;
}

/**
 * Figma Card (292:224): the container for every analysis unit. bg/surface, 1px border/subtle,
 * radius/lg, 20 inside and 16 between header and content. Put a CardHeader and the chart (the
 * Figma Content slot) in as children. Width comes from the grid (3·4·6·8·12 columns), so set it
 * on the parent or with className.
 */
export function Card({ footnote, className, children, ...props }: CardProps) {
  return (
    <div
      data-slot="card"
      className={cn(
        'flex flex-col gap-ak-16 rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface p-ak-20',
        className,
      )}
      {...props}
    >
      {children}
      {footnote ? <CardFootnote>{footnote}</CardFootnote> : null}
    </div>
  );
}

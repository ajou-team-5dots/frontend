import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

/**
 * Figma Card Footnote (963:4177): the footnote at the bottom of a card or section. A 1px dashed
 * border/subtle divider (dash 4/4), 12 gap, then AK/Caption text/secondary that wraps. Items are
 * joined with " · " (definition · sample rule · how to use). A Card takes it through its
 * `footnote` prop; a plain section puts this component last at full width.
 */
export function CardFootnote({ className, children, ...props }: ComponentProps<'div'>) {
  return (
    <div data-slot="card-footnote" className={cn('flex flex-col gap-ak-12', className)} {...props}>
      <svg aria-hidden className="block h-(--ak-border-width-thin) w-full overflow-visible">
        <line
          x1="0"
          y1="0.5"
          x2="100%"
          y2="0.5"
          strokeWidth="1"
          strokeDasharray="4 4"
          className="stroke-ak-border-subtle"
        />
      </svg>
      <p className="text-ak-caption text-ak-text-secondary">{children}</p>
    </div>
  );
}

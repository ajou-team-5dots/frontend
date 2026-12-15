import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

// Plain <table> parts for the Figma Table Header Cell / Table Cell / Table Row. The shadcn
// table original cannot be restyled from outside src/components/ui, so these are native.

/** Full-width table. Column widths come from the cells (e.g. className="w-35" for 140). */
export function Table({ className, ...props }: ComponentProps<'table'>) {
  return <table className={cn('w-full border-collapse', className)} {...props} />;
}

/** Header row group. Figma: a 1px border/subtle line under the header row. */
export function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
  return (
    <thead
      className={cn(
        // On the header cells, so it also shows in a separate-borders table.
        '*:*:border-b-(length:--ak-border-width-thin) *:*:border-ak-border-subtle',
        className,
      )}
      {...props}
    />
  );
}

export function TableBody(props: ComponentProps<'tbody'>) {
  return <tbody {...props} />;
}

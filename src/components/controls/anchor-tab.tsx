import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

interface AnchorTabProps extends Omit<ComponentProps<'a'>, 'href'> {
  /** Section anchor, e.g. "#recent-changes". */
  href: string;
  /** Figma State=Active: the section currently in view (set by the page's scroll position). */
  active?: boolean;
}

/**
 * Figma Anchor Tab (290:185): one item of the sticky section nav on detail pages. A link to a
 * section on the same page, not a tab panel. Padding 12 top / 4 sides, label–underline gap 8,
 * 2px underline (border-width/thick): border/subtle on hover, action/primary when active.
 */
export function AnchorTab({ href, active = false, className, children, ...props }: AnchorTabProps) {
  return (
    <a
      href={href}
      aria-current={active ? 'location' : undefined}
      className={cn(
        'group/anchor-tab inline-flex shrink-0 flex-col items-center gap-ak-8 px-ak-4 pt-ak-12 text-center whitespace-nowrap outline-hidden transition-colors duration-150 ease-out focus-visible:shadow-ak-focus-ring motion-reduce:transition-none',
        active
          ? 'text-ak-label-m-strong text-ak-text-primary'
          : 'text-ak-label-m text-ak-text-secondary hover:text-ak-text-primary',
        className,
      )}
      {...props}
    >
      {children}
      <span
        aria-hidden
        className={cn(
          'w-full border-b-(length:--ak-border-width-thick) transition-colors duration-150 ease-out motion-reduce:transition-none',
          active
            ? 'border-ak-action-primary'
            : 'border-transparent group-hover/anchor-tab:border-ak-border-subtle',
        )}
      />
    </a>
  );
}

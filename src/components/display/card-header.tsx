import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface CardHeaderProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** Figma Title (AK/Title/Card). */
  title: ReactNode;
  /** Figma Subtitle: a question (AK/Body/S). Leave it out for Show subtitle=false. */
  subtitle?: ReactNode;
  /**
   * Figma Action: an InfoTrigger (Action=Info) or a Segmented Control (Action=Segmented).
   * Leave it out for Action=None. It is centered on the 36px title line.
   */
  action?: ReactNode;
  /**
   * Figma Show action label + Action label (Action=Segmented): a caption 8 before the action
   * (AK/Label/XS-Strong, text/secondary), e.g. "집계 기간" on the section toggle, so it reads as
   * this section's period and not the header's.
   */
  actionLabel?: string;
  /** Heading level of the title. 2 under the page h1; use 3 for a card inside a section. */
  headingLevel?: 2 | 3 | 4;
}

const HEADINGS = { 2: 'h2', 3: 'h3', 4: 'h4' } as const;

/**
 * Figma Card Header (292:223): card title + question subtitle + optional action on the right.
 * Title–subtitle 4, text–action 16. The title is an h2 by default (headingLevel). The text is
 * one line as in Figma, and wraps (by word) instead of being cut when the card is narrower.
 */
export function CardHeader({
  title,
  subtitle,
  action,
  actionLabel,
  headingLevel = 2,
  className,
  ...props
}: CardHeaderProps) {
  const Heading = HEADINGS[headingLevel];
  return (
    <div data-slot="card-header" className={cn('flex items-start gap-ak-16', className)} {...props}>
      <div className="flex min-w-0 flex-1 flex-col gap-ak-4 break-keep">
        <Heading className="text-ak-title-card text-ak-text-primary">{title}</Heading>
        {subtitle ? <p className="text-ak-body-s text-ak-text-secondary">{subtitle}</p> : null}
      </div>
      {action ? (
        <div className="flex h-(--ak-size-control-md) shrink-0 items-center gap-ak-8">
          {actionLabel ? (
            <span className="text-ak-label-xs-strong whitespace-nowrap text-ak-text-secondary">
              {actionLabel}
            </span>
          ) : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}

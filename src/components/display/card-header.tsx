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
}

/**
 * Figma Card Header (292:223): card title + question subtitle + optional action on the right.
 * Title–subtitle 4, text–action 16. The title is an h2; the text stays on one line.
 */
export function CardHeader({ title, subtitle, action, className, ...props }: CardHeaderProps) {
  return (
    <div data-slot="card-header" className={cn('flex items-start gap-ak-16', className)} {...props}>
      <div className="flex min-w-0 flex-1 flex-col gap-ak-4 overflow-clip whitespace-nowrap">
        <h2 className="text-ak-title-card text-ak-text-primary">{title}</h2>
        {subtitle ? <p className="text-ak-body-s text-ak-text-secondary">{subtitle}</p> : null}
      </div>
      {action ? (
        <div className="flex h-(--ak-size-control-md) shrink-0 items-center">{action}</div>
      ) : null}
    </div>
  );
}

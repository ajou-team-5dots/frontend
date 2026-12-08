import type { ReactNode } from 'react';

import { Card } from '@/components/display/card';
import { CardHeader } from '@/components/display/card-header';
import { cn } from '@/lib/utils';

interface OverviewCardProps {
  title: string;
  /** The card's question (or its compare period on the difficulty card). */
  subtitle?: ReactNode;
  /** Card Header Action: an InfoTrigger or a Segmented Control. */
  action?: ReactNode;
  /** Right of the Card Header, 8 apart (Figma: the difficulty card's Calendar Button). */
  aside?: ReactNode;
  /** Figma Card Footnote text. */
  footnote?: ReactNode;
  /** Grid placement (col-span). */
  className?: string;
  children: ReactNode;
}

/**
 * One card of the overview (Figma 전체 대시보드 338:603): Card + Card Header + content, with the
 * Card Footnote (dashed divider, AK/Caption) pushed to the bottom so cards in a row line up.
 */
export function OverviewCard({
  title,
  subtitle,
  action,
  aside,
  footnote,
  className,
  children,
}: OverviewCardProps) {
  const header = <CardHeader title={title} subtitle={subtitle} action={action} />;
  return (
    <section aria-label={title} className={cn('flex min-w-0 flex-col', className)}>
      <Card className="flex-1">
        {aside ? (
          <div className="flex items-start gap-ak-8">
            <div className="min-w-0 flex-1">{header}</div>
            {aside}
          </div>
        ) : (
          header
        )}
        {children}
        {footnote ? (
          <div className="flex flex-1 flex-col justify-end gap-ak-12">
            <hr className="border-t-(length:--ak-border-width-thin) border-dashed border-ak-border-subtle" />
            <p className="text-ak-caption text-ak-text-secondary">{footnote}</p>
          </div>
        ) : null}
      </Card>
    </section>
  );
}

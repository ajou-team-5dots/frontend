import type { ReactNode, Ref } from 'react';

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
  /** Figma Card Footnote text (Card `footnote`). */
  footnote?: ReactNode;
  /** The content slot is loading again (a control inside the card changed). */
  busy?: boolean;
  /** The content slot, focusable from script (ErrorState 다시 시도 moves focus here). */
  contentRef?: Ref<HTMLDivElement>;
  /** Grid placement (col-span). */
  className?: string;
  children: ReactNode;
}

/**
 * One card of the overview (Figma 전체 대시보드 338:603): Card + Card Header + content slot, and
 * the Card Footnote. The slot takes the free height so the footnote sits at the bottom and cards
 * in a row line up (Figma Card Footnote: fill, bottom-aligned).
 */
export function OverviewCard({
  title,
  subtitle,
  action,
  aside,
  footnote,
  busy,
  contentRef,
  className,
  children,
}: OverviewCardProps) {
  const header = <CardHeader title={title} subtitle={subtitle} action={action} />;
  return (
    <section aria-label={title} className={cn('flex min-w-0 flex-col', className)}>
      <Card footnote={footnote} className="flex-1">
        {aside ? (
          <div className="flex items-start gap-ak-8">
            <div className="min-w-0 flex-1">{header}</div>
            {aside}
          </div>
        ) : (
          header
        )}
        <div
          ref={contentRef}
          tabIndex={contentRef ? -1 : undefined}
          aria-busy={busy || undefined}
          className="flex flex-1 flex-col gap-ak-16 outline-hidden"
        >
          {children}
        </div>
      </Card>
    </section>
  );
}

/**
 * Keeps `height` for a state panel (empty, error) in the content slot, the way EmptyState does
 * for a plot: an invisible svg in the same grid cell, so the panel can still grow past it.
 */
export function HeldHeight({ height, children }: { height: number; children: ReactNode }) {
  return (
    <div className="grid w-full flex-1">
      <svg
        aria-hidden
        focusable="false"
        width={0}
        height={height}
        className="col-start-1 row-start-1"
      />
      <div className="col-start-1 row-start-1 flex">{children}</div>
    </div>
  );
}

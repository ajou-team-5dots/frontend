import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface ChartBlockProps {
  /** Figma Chart header title (AK/Title/Nav), e.g. "입장 시 레벨". */
  title: string;
  /** Figma Chart header subtitle (AK/Body/S text/secondary), e.g. "입장 시점 기준 · 단계별 분포". */
  subtitle?: ReactNode;
  /**
   * Right after the title, 4 apart and centered on the title line: e.g. an Info Trigger · Hint icon
   * (몬스터 상세 1043:13375).
   */
  titleAside?: ReactNode;
  /** Right end of the header, top-aligned: an Info Trigger (Figma "런 분류 기준"). */
  action?: ReactNode;
  /** Heading level of the title: 3 inside a DetailSection (its title is the h2). */
  headingLevel?: 3 | 4;
  /** Width in the section row (flex-1, a grid span). */
  className?: string;
  /** The chart: legend row and plot, 12 under the header. */
  children: ReactNode;
}

/**
 * Figma "Chart · …" frame inside a detail section (던전 상세 309:101, 몬스터 상세 309:209): a Chart
 * header (title AK/Title/Nav + subtitle AK/Body/S, 2 apart) and the chart 12 below it.
 */
export function ChartBlock({
  title,
  subtitle,
  titleAside,
  action,
  headingLevel = 3,
  className,
  children,
}: ChartBlockProps) {
  const Heading = headingLevel === 3 ? 'h3' : 'h4';
  return (
    <div data-slot="chart-block" className={cn('flex min-w-0 flex-col gap-ak-12', className)}>
      <div className="flex items-start gap-ak-16">
        <div className="flex min-w-0 flex-1 flex-col items-start gap-ak-2">
          {titleAside ? (
            <div className="flex items-center gap-ak-4">
              <Heading className="text-ak-title-nav text-ak-text-primary">{title}</Heading>
              {titleAside}
            </div>
          ) : (
            <Heading className="text-ak-title-nav text-ak-text-primary">{title}</Heading>
          )}
          {subtitle ? <p className="text-ak-body-s text-ak-text-secondary">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

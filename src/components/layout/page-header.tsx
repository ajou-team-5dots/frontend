import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { Breadcrumb, type BreadcrumbItem } from './breadcrumb';

interface PageHeaderProps extends Omit<ComponentProps<'header'>, 'title' | 'children'> {
  /** Page title (AK/Headline/Page), e.g. "전체 대시보드", "숲 던전". */
  title: string;
  /** Detail pages (Figma Page=Dungeon|Monster): the Breadcrumb above the title. */
  breadcrumb?: readonly BreadcrumbItem[];
  /**
   * Right end, bottom-aligned, 24 from the title block. Overview: the label "조회 기간/비교 기간"
   * and the Calendar Button Scope=조회·비교 기간 (OverviewPeriodFilter). Dungeon · Monster: the
   * Period Legend (조회 A · 비교 B with dates and days); their conditions and the Calendar Button
   * are in the Detail Controls at the right of the Anchor bar, not here.
   */
  filters?: ReactNode;
}

/**
 * Figma Page Header (328:1287): the top of each page's content area. Title block on the left
 * (breadcrumb, 4, title), the filters on the right, bottom-aligned, 24 apart. The width follows
 * the content area. Overview is 68 high; detail pages hug their content (20 + 4 + 54 = 78) and sit
 * with the Anchor bar in the pinned top area (DetailTopBar).
 */
export function PageHeader({ title, breadcrumb, filters, className, ...props }: PageHeaderProps) {
  // Figma Overview (328:1260) is a fixed h68 with no variable bound, so the overview (no
  // breadcrumb) reaches 68 from existing tokens: 4 top padding + a 64 row, content bottom-aligned.
  // Revisit if Figma switches it to hug or binds a variable.
  return (
    <header className={cn('w-full', !breadcrumb && 'pt-ak-4', className)} {...props}>
      <div className={cn('flex items-end gap-ak-24', !breadcrumb && 'min-h-ak-64')}>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-ak-4">
          {breadcrumb ? <Breadcrumb items={breadcrumb} /> : null}
          <h1 className="max-w-full truncate text-ak-headline-page text-ak-text-primary">
            {title}
          </h1>
        </div>
        {filters ? <div className="flex shrink-0 items-end">{filters}</div> : null}
      </div>
    </header>
  );
}

import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { Breadcrumb, type BreadcrumbItem } from './breadcrumb';

interface PageHeaderProps extends Omit<ComponentProps<'header'>, 'title' | 'children'> {
  /** Page title (AK/Headline/Page), e.g. "전체 대시보드", "숲 던전". */
  title: string;
  /** Detail pages (Figma Page=Dungeon|Monster): the Breadcrumb above the title. */
  breadcrumb?: readonly BreadcrumbItem[];
  /**
   * Detail pages: the page filter row under the title (Figma Page filters), 12 above it, items
   * 16 apart and bottom-aligned: PageHeaderField items, and on Dungeon the 조건 초기화 Ghost Button
   * (with its Reset hint).
   */
  pageFilters?: ReactNode;
  /** Right end, bottom-aligned: the global PageHeaderField 조회 기간 (Period Stepper) only. */
  filters?: ReactNode;
}

/**
 * Figma Page Header (328:1287): the top of each page's content area. Title block on the left
 * (breadcrumb, title, page filter row, 4 apart), the 조회 기간 field on the right, bottom-aligned,
 * 24 apart. No scope line under the title (the filter row and 조회 기간 show the same values).
 * The width follows the content area. Detail pages hug their content
 * (20 + 4 + 54 + 4 + 12 + 58 = 152).
 */
export function PageHeader({
  title,
  breadcrumb,
  pageFilters,
  filters,
  className,
  ...props
}: PageHeaderProps) {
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
          {pageFilters ? (
            <div className="flex items-end gap-ak-16 pt-ak-12">{pageFilters}</div>
          ) : null}
        </div>
        {filters ? (
          <div className={cn('flex shrink-0 items-end', breadcrumb ? 'gap-ak-16' : 'gap-ak-24')}>
            {filters}
          </div>
        ) : null}
      </div>
    </header>
  );
}

interface PageHeaderFieldProps {
  /** Field label above the control (AK/Label/XS-Strong), e.g. "비교 단위". */
  label: string;
  /** One control, 36 high. Give it the same accessible name as the label. */
  children: ReactNode;
}

/** One labelled filter in the Page Header: label, 6 gap, control (16 + 6 + 36 = 58). */
export function PageHeaderField({ label, children }: PageHeaderFieldProps) {
  return (
    <div className="flex flex-col items-start gap-ak-6">
      <span className="text-ak-label-xs-strong whitespace-nowrap text-ak-text-primary">
        {label}
      </span>
      {children}
    </div>
  );
}

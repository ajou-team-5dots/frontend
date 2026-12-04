import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { Breadcrumb, type BreadcrumbItem } from './breadcrumb';

interface PageHeaderProps extends Omit<ComponentProps<'header'>, 'title' | 'children'> {
  /** Page title (AK/Headline/Page), e.g. "전체 대시보드", "숲 던전". */
  title: string;
  /** Detail pages (Figma Page=Dungeon|Monster): the Breadcrumb above the title. */
  breadcrumb?: readonly BreadcrumbItem[];
  /** Detail pages: the scope caption under the title (AK/Body/S), e.g. "11.10 – 11.16 · 7일 · 전체 단계". */
  caption?: string;
  /** Right side, bottom-aligned: PageHeaderField items (and the Dungeon 초기화 Button). */
  filters?: ReactNode;
}

/**
 * Figma Page Header (328:1287): the top of each page's content area. Title block on the left
 * (breadcrumb, title, caption 4 apart), filters on the right, bottom-aligned, 24 apart. Filter
 * fields sit 24 apart on the overview (no breadcrumb) and 16 apart on detail pages, as in Figma.
 * The width follows the content area. Detail pages hug their content (20 + 4 + 54 + 4 + 20 = 102).
 */
export function PageHeader({
  title,
  breadcrumb,
  caption,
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
          {caption ? (
            <p className="max-w-full truncate text-ak-body-s text-ak-text-secondary">{caption}</p>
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

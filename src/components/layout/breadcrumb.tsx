import { Fragment, type ComponentProps } from 'react';

import Link from 'next/link';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

export interface BreadcrumbItem {
  label: string;
  /**
   * Link target for an upper level (text/action). Without it the level is Static: plain
   * text/secondary with no reaction, for levels that have no screen yet (던전, 몬스터, 분류).
   */
  href?: string;
}

interface BreadcrumbProps extends Omit<ComponentProps<'nav'>, 'children'> {
  /**
   * Levels from the top down; the last one is the current page. Figma Depth=2|3|4 is the length,
   * e.g. 메인 › 던전 › 숲 (Depth=3), 메인 › 몬스터 › 일반 › 고대의 균열 추적자 (Depth=4).
   */
  items: readonly BreadcrumbItem[];
}

/**
 * Figma Breadcrumb (291:315): where the page sits, shown right above the page title. AK/Label/S,
 * linked upper levels text/action, Static levels and the current page text/secondary,
 * chevron-right 16 (icon/secondary) separators, gap 4. Links have no hover in Figma; keyboard focus uses the AK/Focus/Ring.
 */
export function Breadcrumb({ items, className, ...props }: BreadcrumbProps) {
  const last = items.length - 1;

  return (
    <nav aria-label="현재 위치" className={cn('w-fit', className)} {...props}>
      <ol className="flex items-center gap-ak-4 text-ak-label-s whitespace-nowrap">
        {items.map((item, index) => (
          <Fragment key={`${item.href ?? ''}|${item.label}`}>
            {index > 0 ? (
              <li aria-hidden className="flex text-ak-icon-secondary">
                <Icon name="chevron-right" size={16} />
              </li>
            ) : null}
            <li className="flex">
              {index === last ? (
                <span aria-current="page" className="text-ak-text-secondary">
                  {item.label}
                </span>
              ) : null}
              {index !== last && item.href ? (
                <Link
                  href={item.href}
                  className="text-ak-text-action outline-hidden focus-visible:shadow-ak-focus-ring"
                >
                  {item.label}
                </Link>
              ) : null}
              {index !== last && !item.href ? (
                <span className="text-ak-text-secondary">{item.label}</span>
              ) : null}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

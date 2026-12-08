import type { ReactNode } from 'react';

import { Collapsible } from '@base-ui/react/collapsible';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

interface NavGroupProps extends Omit<Collapsible.Root.Props, 'className' | 'children' | 'render'> {
  /** Figma Label: the group heading, e.g. "일반 몬스터". */
  label: string;
  /** The group's links: Nav Item level="sub" (trailing={false}, as in Figma). */
  children: ReactNode;
  className?: string;
}

/**
 * Figma Nav Group (319:918): a sidebar list that folds open in place (no modal). The header row
 * (40, size/control/lg; padding 12; gap 8; AK/Label/L) toggles it. Its 16px icon/secondary chevron
 * is chevron-down when closed and chevron-up when open (no rotation; › is kept for "go to another
 * screen"). Figma Expanded=False|True maps to
 * defaultOpen/open. The header has no hover in Figma; keyboard focus uses the AK/Focus/Ring.
 */
export function NavGroup({ label, children, className, ...props }: NavGroupProps) {
  return (
    <Collapsible.Root className={cn('flex w-full min-w-0 shrink-0 flex-col', className)} {...props}>
      <Collapsible.Trigger className="group/nav-group flex h-(--ak-size-control-lg) w-full min-w-0 shrink-0 cursor-pointer items-center gap-ak-8 rounded-lg px-ak-12 text-left text-ak-label-l text-ak-text-primary outline-hidden focus-visible:shadow-ak-focus-ring">
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <Icon
          name="chevron-down"
          size={16}
          className="shrink-0 text-ak-icon-secondary group-data-panel-open/nav-group:hidden"
        />
        <Icon
          name="chevron-up"
          size={16}
          className="hidden shrink-0 text-ak-icon-secondary group-data-panel-open/nav-group:block"
        />
      </Collapsible.Trigger>
      <Collapsible.Panel className="flex w-full flex-col">{children}</Collapsible.Panel>
    </Collapsible.Root>
  );
}

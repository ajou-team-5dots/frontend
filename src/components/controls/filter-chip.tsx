import { Toggle } from '@base-ui/react/toggle';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

interface FilterChipProps extends Omit<Toggle.Props, 'className'> {
  className?: string;
}

/**
 * Figma Filter Chip (290:172): a pill toggle for search examples and filter values. Height 36,
 * padding 16, 1px border, AK/Label/S. Selected (aria-pressed) = bg/selected + border/selected,
 * text/action and a 16px check icon (icon/action) before the label.
 */
export function FilterChip({ className, children, ...props }: FilterChipProps) {
  return (
    <Toggle
      className={cn(
        'group/filter-chip inline-flex h-(--ak-size-control-md) shrink-0 cursor-pointer items-center justify-center gap-ak-4 rounded-(--ak-radius-full) border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface px-ak-16 text-ak-label-s whitespace-nowrap text-ak-text-primary outline-hidden transition-colors duration-150 ease-out focus-visible:shadow-ak-focus-ring enabled:not-data-pressed:hover:bg-ak-action-secondary-hover disabled:cursor-not-allowed disabled:bg-ak-bg-surface-subtle disabled:text-ak-text-disabled data-pressed:border-ak-border-selected data-pressed:bg-ak-bg-selected data-pressed:text-ak-text-action motion-reduce:transition-none',
        className,
      )}
      {...props}
    >
      <Icon
        name="check"
        size={16}
        className="hidden shrink-0 text-ak-icon-action group-data-pressed/filter-chip:block"
      />
      {children}
    </Toggle>
  );
}

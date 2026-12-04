'use client';

import { Select as SelectPrimitive } from '@base-ui/react/select';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

import { MenuItem } from './menu-item';
import { SelectMenu } from './select-menu';

// Figma Select (291:164). 200×36, radius 12, padding left 16 · right 12, 1px border/control,
// AK/Label/M, chevron-down 16 in icon/secondary. Open = border/selected + chevron-up.
// Hover is not applied while open or disabled (Figma Open and Disabled keep their own fill).
const TRIGGER_CLASS =
  'group/select inline-flex h-(--ak-size-control-md) w-50 shrink-0 cursor-pointer items-center justify-between gap-ak-8 rounded-lg border-(length:--ak-border-width-thin) border-ak-border-control bg-ak-bg-surface pr-ak-12 pl-ak-16 text-left text-ak-label-m whitespace-nowrap text-ak-text-primary transition-colors duration-150 ease-out outline-hidden select-none focus-visible:shadow-ak-focus-ring motion-reduce:transition-none not-data-disabled:not-data-popup-open:hover:bg-ak-action-secondary-hover data-disabled:cursor-not-allowed data-disabled:border-ak-border-subtle data-disabled:bg-ak-bg-surface-subtle data-disabled:text-ak-text-disabled data-popup-open:border-ak-border-selected';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps {
  /** Options shown in the Select Menu, in order. */
  options: readonly SelectOption[];
  /** Accessible name (aria-label). Required: the trigger shows only the value. */
  label: string;
  /** Selected value. Use with onValueChange (controlled). */
  value?: string;
  /** Initial value when uncontrolled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Figma State=Disabled. */
  disabled?: boolean;
  /** Open state. Use with onOpenChange (controlled). */
  open?: boolean;
  /** Initially open (Figma State=Open). */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Form field name. */
  name?: string;
  className?: string;
}

/**
 * Figma Select. Picks one value from a short list (dungeon stage, role, grade, aggregation).
 * Click opens the Select Menu 4px below; an item click, a second click or Esc closes it.
 */
export function Select({
  options,
  label,
  value,
  defaultValue,
  onValueChange,
  disabled,
  open,
  defaultOpen,
  onOpenChange,
  name,
  className,
}: SelectProps) {
  return (
    <SelectPrimitive.Root
      items={options}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next) => {
        if (next !== null) onValueChange?.(next);
      }}
      disabled={disabled}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => onOpenChange?.(next)}
      name={name}
    >
      <SelectPrimitive.Trigger aria-label={label} className={cn(TRIGGER_CLASS, className)}>
        <SelectPrimitive.Value className="min-w-0 truncate" />
        <SelectPrimitive.Icon className="flex shrink-0 text-ak-icon-secondary group-data-disabled/select:text-ak-icon-disabled">
          <Icon name="chevron-down" size={16} className="group-data-popup-open/select:hidden" />
          <Icon name="chevron-up" size={16} className="hidden group-data-popup-open/select:block" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectMenu>
        {options.map((option) => (
          <MenuItem
            key={option.value}
            value={option.value}
            label={option.label}
            disabled={option.disabled}
          />
        ))}
      </SelectMenu>
    </SelectPrimitive.Root>
  );
}

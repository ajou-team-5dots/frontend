import { useId } from 'react';

import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

interface CheckboxProps extends Omit<CheckboxPrimitive.Root.Props, 'className' | 'children'> {
  /** Figma Label (AK/Label/S). Clicking it toggles the box too. */
  label: string;
  className?: string;
}

/**
 * Figma Checkbox (290:159): an on/off option such as "패치 표시". Value Off/On/Mixed maps to
 * checked={false}/checked/indeterminate. Box 16, radius 4, 1.5 border/control (stroke/icon),
 * box–label gap 8, 14px check/minus icon. Hovering the label highlights the box.
 */
export function Checkbox({ label, id, indeterminate, className, ...props }: CheckboxProps) {
  const generatedId = useId();
  const checkboxId = id ?? generatedId;

  return (
    <label
      htmlFor={checkboxId}
      className={cn(
        'group/checkbox inline-flex cursor-pointer items-center gap-ak-8 text-ak-label-s whitespace-nowrap text-ak-text-primary has-data-disabled:cursor-not-allowed has-data-disabled:text-ak-text-disabled',
        className,
      )}
    >
      <CheckboxPrimitive.Root
        id={checkboxId}
        indeterminate={indeterminate}
        className="flex size-(--ak-size-icon-sm) shrink-0 items-center justify-center rounded-sm text-ak-icon-on-action outline-hidden transition-colors duration-150 ease-out focus-visible:shadow-ak-focus-ring data-indeterminate:bg-ak-action-primary group-hover/checkbox:data-indeterminate:not-data-disabled:bg-ak-action-primary-hover motion-reduce:transition-none data-checked:bg-ak-action-primary group-hover/checkbox:data-checked:not-data-disabled:bg-ak-action-primary-hover data-unchecked:border-(length:--ak-stroke-icon) data-unchecked:border-ak-border-control data-unchecked:bg-ak-bg-surface group-hover/checkbox:data-unchecked:not-data-disabled:bg-ak-action-secondary-hover data-disabled:text-ak-icon-disabled data-indeterminate:data-disabled:bg-ak-action-disabled data-checked:data-disabled:bg-ak-action-disabled data-unchecked:data-disabled:border-ak-border-subtle data-unchecked:data-disabled:bg-ak-bg-surface-subtle"
        {...props}
      >
        <CheckboxPrimitive.Indicator className="flex">
          {/* Figma scales the 16px icon down to 14 inside the box. */}
          <Icon name={indeterminate ? 'minus' : 'check'} size={16} className="size-3.5" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {label}
    </label>
  );
}

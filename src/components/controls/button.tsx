import type { ComponentProps } from 'react';

import { cva, type VariantProps } from 'class-variance-authority';

import { Icon } from '@/components/foundation/icon';
import type { IconName } from '@/components/foundation/icon-paths';
import { cn } from '@/lib/utils';

// Figma Button (288:181). Height 36, radius 12, padding 16, icon–label gap 8, AK/Label/M.
// Hover and pressed use enabled: so a disabled button keeps its disabled colors. aria-disabled
// gets the same look but stays focusable, so a Hint tooltip can explain why it is off.
const buttonVariants = cva(
  'inline-flex h-(--ak-size-control-md) shrink-0 cursor-pointer items-center justify-center gap-ak-8 rounded-lg px-ak-16 text-ak-label-m whitespace-nowrap outline-hidden transition-colors duration-150 ease-out focus-visible:shadow-ak-focus-ring disabled:cursor-not-allowed aria-disabled:cursor-not-allowed motion-reduce:transition-none',
  {
    variants: {
      variant: {
        primary:
          'bg-ak-action-primary text-ak-text-on-action enabled:not-aria-disabled:hover:bg-ak-action-primary-hover enabled:not-aria-disabled:active:bg-ak-action-primary-pressed disabled:bg-ak-action-disabled disabled:text-ak-text-disabled aria-disabled:bg-ak-action-disabled aria-disabled:text-ak-text-disabled',
        secondary:
          'border-(length:--ak-border-width-thin) border-ak-border-control bg-ak-bg-surface text-ak-text-primary enabled:not-aria-disabled:hover:bg-ak-action-secondary-hover enabled:not-aria-disabled:active:bg-ak-action-secondary-pressed disabled:border-ak-border-subtle disabled:bg-ak-bg-surface-subtle disabled:text-ak-text-disabled aria-disabled:border-ak-border-subtle aria-disabled:bg-ak-bg-surface-subtle aria-disabled:text-ak-text-disabled',
        ghost:
          'bg-transparent text-ak-text-action enabled:not-aria-disabled:hover:bg-ak-action-secondary-hover enabled:not-aria-disabled:active:bg-ak-action-secondary-pressed disabled:text-ak-text-disabled aria-disabled:text-ak-text-disabled',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

interface ButtonProps
  extends Omit<ComponentProps<'button'>, 'type'>, VariantProps<typeof buttonVariants> {
  /** "button" unless set, so a button never submits a form by accident. */
  type?: 'button' | 'submit';
  /** Figma Leading icon + Icon. A 16px icon before the label. */
  icon?: IconName;
}

/**
 * Figma Button. Primary = one per area, Secondary = ordinary actions (reset, retry),
 * Ghost = low emphasis (more). The leading icon stays icon/primary in every variant, as in Figma.
 */
export function Button({
  variant,
  icon,
  className,
  type,
  children,
  onClick,
  ...props
}: ButtonProps) {
  const ariaDisabled = props['aria-disabled'] === true || props['aria-disabled'] === 'true';
  return (
    <button
      type={type === 'submit' ? 'submit' : 'button'}
      className={cn(buttonVariants({ variant }), className)}
      onClick={(event) => {
        if (ariaDisabled) event.preventDefault();
        else onClick?.(event);
      }}
      {...props}
    >
      {icon ? <Icon name={icon} size={16} className="shrink-0 text-ak-icon-primary" /> : null}
      {children}
    </button>
  );
}

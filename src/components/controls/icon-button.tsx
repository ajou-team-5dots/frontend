import type { ComponentProps } from 'react';

import { cva, type VariantProps } from 'class-variance-authority';

import { Icon } from '@/components/foundation/icon';
import type { IconName } from '@/components/foundation/icon-paths';
import { cn } from '@/lib/utils';

// Figma Icon Button (288:242). 36×36, radius 12, 16px icon in icon/primary (icon/disabled when off).
// Tonal Hover (action/secondary-pressed) and Pressed (bg/surface-muted) share one value in Figma.
const iconButtonVariants = cva(
  'inline-flex size-(--ak-size-control-md) shrink-0 cursor-pointer items-center justify-center rounded-lg text-ak-icon-primary outline-hidden transition-colors duration-150 ease-out focus-visible:shadow-ak-focus-ring disabled:cursor-not-allowed disabled:text-ak-icon-disabled motion-reduce:transition-none',
  {
    variants: {
      variant: {
        outline:
          'border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface enabled:hover:bg-ak-action-secondary-hover enabled:active:bg-ak-action-secondary-pressed disabled:border-0 disabled:bg-ak-bg-surface-subtle',
        tonal:
          'bg-ak-bg-surface-subtle enabled:hover:bg-ak-action-secondary-pressed enabled:active:bg-ak-bg-surface-muted',
      },
    },
    defaultVariants: { variant: 'outline' },
  },
);

interface IconButtonProps
  extends
    Omit<ComponentProps<'button'>, 'type' | 'children' | 'aria-label'>,
    VariantProps<typeof iconButtonVariants> {
  /** "button" unless set, so a button never submits a form by accident. */
  type?: 'button' | 'submit';
  /** Figma Icon (instance swap). */
  icon: IconName;
  /** Accessible name (aria-label). Required: the button has no visible text. */
  label: string;
}

/**
 * Figma Icon Button. Outline = period step (previous/next; Disabled at the range edge),
 * Tonal = close a dialog.
 */
export function IconButton({ variant, icon, label, className, type, ...props }: IconButtonProps) {
  return (
    <button
      type={type === 'submit' ? 'submit' : 'button'}
      aria-label={label}
      className={cn(iconButtonVariants({ variant }), className)}
      {...props}
    >
      <Icon name={icon} size={16} />
    </button>
  );
}

'use client';

import type { ComponentProps, ReactNode } from 'react';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

// Built on Base UI directly: the shadcn dialog original does not pass @shadcn/lint here and
// cannot be restyled from outside src/components/ui. Base UI gives the modal behavior the
// Figma description asks for: focus trap, Esc to close, focus back to the opener.

/** Root. Pass `open`/`onOpenChange` to control it, or nothing to let the trigger toggle it. */
export const Dialog = DialogPrimitive.Root;

/** Opens the dialog. Usually `<DialogTrigger render={<InfoTrigger label="판정 기준" />} />`. */
export const DialogTrigger = DialogPrimitive.Trigger;

// Base UI also accepts className as a function of state; cn() cannot merge that, so these
// wrappers take a plain string.
interface DialogContentProps extends Omit<DialogPrimitive.Popup.Props, 'title' | 'className'> {
  className?: string;
  /** Figma title (AK/Title/Dialog). */
  title: ReactNode;
  /** Accessible name of the close button. */
  closeLabel?: string;
}

/**
 * Figma Dialog (292:312): criteria and cell-detail modal. Width 520 (max 600), radius/xl,
 * padding 20/24/24/24, Elevation/2 over overlay/scrim. Header = title + close (Icon Button
 * Tonal look), then the body (DialogDescription, DialogRow …) with 12 between blocks.
 * Opens in 200ms ease-out.
 */
export function DialogContent({
  title,
  closeLabel = '닫기',
  className,
  children,
  ...props
}: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-ak-overlay-scrim transition-opacity duration-200 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <DialogPrimitive.Popup
        className={cn(
          'fixed top-1/2 left-1/2 z-50 flex w-130 max-w-150 -translate-x-1/2 -translate-y-1/2 flex-col gap-ak-16 rounded-xl bg-ak-bg-surface px-ak-24 pt-ak-20 pb-ak-24 text-ak-text-primary shadow-ak-elevation-2 outline-hidden transition duration-200 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0',
          className,
        )}
        {...props}
      >
        <div className="flex h-(--ak-size-control-lg) items-center gap-ak-16">
          <DialogPrimitive.Title className="min-w-0 flex-1 text-ak-title-dialog text-ak-text-primary">
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Close
            aria-label={closeLabel}
            className="flex size-(--ak-size-control-md) shrink-0 cursor-pointer items-center justify-center rounded-lg bg-ak-bg-surface-subtle text-ak-icon-primary outline-hidden transition-colors duration-150 ease-out hover:bg-ak-action-secondary-pressed focus-visible:shadow-ak-focus-ring"
          >
            <Icon name="close" />
          </DialogPrimitive.Close>
        </div>
        <div className="flex flex-col gap-ak-12">{children}</div>
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}

/** Explanation paragraph under the title (AK/Body/M, text/primary). */
interface DialogDescriptionProps extends Omit<DialogPrimitive.Description.Props, 'className'> {
  className?: string;
}

export function DialogDescription({ className, ...props }: DialogDescriptionProps) {
  return (
    <DialogPrimitive.Description
      className={cn('text-ak-body-m text-ak-text-primary', className)}
      {...props}
    />
  );
}

interface DialogRowProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Key (AK/Body/M, text/secondary). */
  label: ReactNode;
  /** Value on the right (AK/Label/L-Strong, tabular numbers). */
  value: ReactNode;
}

/** Key–value row: height 44 with a border/subtle line on top. */
export function DialogRow({ label, value, className, ...props }: DialogRowProps) {
  return (
    <div
      className={cn(
        'flex h-(--ak-size-control-xl) items-center border-t-(length:--ak-border-width-thin) border-ak-border-subtle',
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1 text-ak-body-m text-ak-text-secondary">{label}</span>
      <span className="text-ak-label-l-strong whitespace-nowrap text-ak-text-primary tabular-nums">
        {value}
      </span>
    </div>
  );
}

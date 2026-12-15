'use client';

import { useId, useRef, type ComponentProps, type ReactNode } from 'react';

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

/** FocusOptions.focusVisible (Chrome, Firefox) is not in the TypeScript DOM types yet. */
interface FocusVisibleOptions extends FocusOptions {
  focusVisible?: boolean;
}

// Base UI also accepts className as a function of state; cn() cannot merge that, so these
// wrappers take a plain string.
interface DialogContentProps extends Omit<DialogPrimitive.Popup.Props, 'title' | 'className'> {
  className?: string;
  /** Figma title (AK/Title/Dialog), e.g. "바위산 · 처치율". */
  title: ReactNode;
  /** Figma Overline above the title (AK/Caption, text/secondary), e.g. the table name. */
  overline?: ReactNode;
  /** Accessible name of the close button. */
  closeLabel?: string;
}

/**
 * Figma Dialog (292:312): criteria and cell-detail modal. Width 520 (max 600), radius/xl,
 * 1px border/subtle, padding 20/24/24/24, Elevation/2 over overlay/scrim. Header = overline +
 * title (gap 4) and close (Icon Button Tonal look), 12 below: top-aligned with an overline
 * (1061:7649), centered on the 36 close without one (1061:7652 · 7655, 1043:15765); then the body
 * (DialogDescription, DialogRow …, DialogFooter) with no gap: rows carry their own lines.
 * Opens in 200ms ease-out. Focus goes to the close button; its ring shows only when the dialog
 * was opened from the keyboard (the Figma frame has no ring). Pass initialFocus to override.
 */
export function DialogContent({
  title,
  overline,
  closeLabel = '닫기',
  className,
  children,
  initialFocus,
  ...props
}: DialogContentProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // The overline describes the dialog (e.g. which table the cell is from).
  const overlineId = useId();
  const described = overline ? { 'aria-describedby': overlineId } : {};
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-ak-overlay-scrim transition-opacity duration-200 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <DialogPrimitive.Popup
        className={cn(
          // A dialog taller than the window scrolls inside itself, never the page, and keeps
          // space/24 to the window's top and bottom (--dialog-max-height in globals.css).
          'fixed top-1/2 left-1/2 z-50 flex max-h-(--dialog-max-height) w-130 max-w-150 -translate-x-1/2 -translate-y-1/2 flex-col overflow-y-auto overscroll-contain rounded-xl border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface px-ak-24 pt-ak-20 pb-ak-24 text-ak-text-primary shadow-ak-elevation-2 outline-hidden transition duration-200 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0',
          className,
        )}
        initialFocus={
          initialFocus ??
          ((openType) => {
            const close = closeRef.current;
            if (!close) return true;
            const options: FocusVisibleOptions = {
              preventScroll: true,
              focusVisible: openType === 'keyboard',
            };
            requestAnimationFrame(() => close.focus(options));
            return false;
          })
        }
        {...described}
        {...props}
      >
        <div className={cn('flex gap-ak-16 pb-ak-12', overline ? 'items-start' : 'items-center')}>
          <div className="flex min-w-0 flex-1 flex-col items-start gap-ak-4">
            {overline ? (
              <p id={overlineId} className="text-ak-caption text-ak-text-secondary">
                {overline}
              </p>
            ) : null}
            <DialogPrimitive.Title className="w-full text-ak-title-dialog text-ak-text-primary">
              {title}
            </DialogPrimitive.Title>
          </div>
          <DialogPrimitive.Close
            ref={closeRef}
            aria-label={closeLabel}
            className="flex size-(--ak-size-control-md) shrink-0 cursor-pointer items-center justify-center rounded-lg bg-ak-bg-surface-subtle text-ak-icon-primary outline-hidden transition-colors duration-150 ease-out hover:bg-ak-action-secondary-pressed focus-visible:shadow-ak-focus-ring"
          >
            <Icon name="close" />
          </DialogPrimitive.Close>
        </div>
        <div className="flex flex-col">{children}</div>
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
      className={cn('pb-ak-12 text-ak-body-m text-ak-text-primary', className)}
      {...props}
    />
  );
}

interface DialogRowProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Key (AK/Body/M, text/secondary), e.g. "조회 기간 (11.23 – 11.29)". */
  label: ReactNode;
  /** Value on the right: text (AK/Label/L-Strong) or a Change Badge. */
  value: ReactNode;
  /** Sample under the value (AK/Body/S, text/secondary), e.g. "교전 1,540회". */
  sample?: ReactNode;
}

/**
 * Key–value row of the Figma Dialog (Row · 조회 기간 …): a border/subtle line on top, 12 top and
 * bottom, key and value columns of equal width 8 apart, the value end-aligned.
 */
export function DialogRow({ label, value, sample, className, ...props }: DialogRowProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-ak-8 border-t-(length:--ak-border-width-thin) border-ak-border-subtle py-ak-12',
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1 basis-0 text-ak-body-m text-ak-text-secondary">{label}</span>
      <span className="flex min-w-0 flex-1 basis-0 flex-col items-end text-right">
        <span className="text-ak-label-l-strong text-ak-text-primary">{value}</span>
        {sample ? <span className="text-ak-body-s text-ak-text-secondary">{sample}</span> : null}
      </span>
    </div>
  );
}

/** Figma Footer: 8 above, end-aligned, e.g. a Text Link "바위산 상세 보기". */
export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex items-center justify-end pt-ak-8', className)} {...props} />;
}

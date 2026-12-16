'use client';

import { type ReactElement, type RefObject, useId, useState } from 'react';

import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';

import { cn } from '@/lib/utils';

// Built on Base UI directly: the shadcn tooltip original does not pass @shadcn/lint here and
// cannot be restyled from outside src/components/ui.

/** Shares the open delay between tooltips on a page. Optional around a single tooltip. */
export const TooltipProvider = TooltipPrimitive.Provider;

/** Root. Opens on pointer hover and on keyboard focus of the trigger. */
export const Tooltip = TooltipPrimitive.Root;

/**
 * The element the tooltip describes. Use `render` to put it on a chart mark or a button.
 * Base UI does not tie the popup to the trigger (no aria-describedby or role="tooltip"), so
 * screen readers never read the tooltip text. Rule: put the value in the trigger's own
 * accessible name too, e.g. aria-label="숲 · 사망률 1%". The tooltip is a visual repeat of it.
 */
export const TooltipTrigger = TooltipPrimitive.Trigger;

// Base UI also accepts className as a function of state; cn() cannot merge that, so this
// wrapper takes a plain string.
/** Figma Type. Value = one value (chart), Hint = one or two sentences of control help. */
export type TooltipType = 'value' | 'hint';

const TYPE_CLASS: Record<TooltipType, string> = {
  // Figma Type=Value (292:287): 6/12 padding, AK/Label/M-Strong, one line.
  value: 'justify-center px-ak-12 py-ak-6 text-ak-label-m-strong whitespace-nowrap',
  // Figma Type=Hint (1024:4493): 8/12 padding, AK/Body/S, wraps at max width 360. A "\n" in the
  // text breaks the line between sentences, as the Figma doc asks.
  hint: 'max-w-90 px-ak-12 py-ak-8 text-left text-ak-body-s whitespace-pre-line',
};

interface TooltipContentProps extends Omit<TooltipPrimitive.Popup.Props, 'className'> {
  className?: string;
  /** Figma Type. */
  type?: TooltipType;
  side?: TooltipPrimitive.Positioner.Props['side'];
  align?: TooltipPrimitive.Positioner.Props['align'];
  sideOffset?: number;
  /** Element to place the tooltip against, when it is not the trigger. */
  anchor?: RefObject<Element | null>;
}

/**
 * Figma Tooltip (292:311): a white box with bg/surface, 1px border/subtle, radius/md,
 * Elevation/1 and text/primary. Type=Value (292:287) shows one value; Type=Hint (1024:4493)
 * explains a control. Motion follows the design doc: 120ms in, 80ms out, moving 4px.
 * Type=Data (several series at one x) is the chart tooltip in charts/parts.
 */
export function TooltipContent({
  type = 'value',
  side = 'top',
  align = 'center',
  sideOffset = 4,
  anchor,
  className,
  ...props
}: TooltipContentProps) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        anchor={anchor}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup
          className={cn(
            'flex items-center rounded-md border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface text-ak-text-primary shadow-ak-elevation-1 transition duration-120 ease-out data-ending-style:opacity-0 data-ending-style:duration-80 data-starting-style:opacity-0',
            side === 'bottom'
              ? 'data-ending-style:-translate-y-ak-4 data-starting-style:-translate-y-ak-4'
              : 'data-ending-style:translate-y-ak-4 data-starting-style:translate-y-ak-4',
            TYPE_CLASS[type],
            className,
          )}
          {...props}
        />
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

interface HintTooltipProps {
  /** Figma Hint text, e.g. "가장 최근 기간입니다". */
  text: string;
  /**
   * The control the hint explains. It must stay focusable and hoverable, so a disabled button
   * uses aria-disabled instead of the disabled attribute.
   */
  children: ReactElement;
  /** Edge shared with the control. Figma puts hints right-aligned (end) except Reset (start). */
  align?: 'start' | 'end';
  /** Place the hint against this element instead of the control (e.g. the whole group). */
  anchor?: RefObject<Element | null>;
  /** Open from the start (stories showing the Figma Hint variant). */
  defaultOpen?: boolean;
  /**
   * Turns the hint off without changing the control's node (e.g. the next button while it is
   * on), so keyboard focus stays on the control when its state changes.
   */
  disabled?: boolean;
  /** Hover delay before opening, in ms. Base UI's default is 600. */
  delay?: number;
  /**
   * A click (or a tap on a touch screen) opens the hint and never closes it; Escape, a click
   * outside and the pointer leaving still do. For triggers people click, such as an info icon.
   */
  openOnClick?: boolean;
}

/**
 * Figma Tooltip Type=Hint placed 8px under its control (Segmented Control Show hint, Period
 * Stepper Hint=Next, Date Range Picker Hint=Next month, Page Header Hint=Reset). Opens on hover
 * and keyboard focus. The text is also tied to the control with aria-describedby, so screen
 * readers read it without opening the tooltip.
 */
export function HintTooltip({
  text,
  children,
  align = 'end',
  anchor,
  defaultOpen,
  disabled = false,
  delay,
  openOnClick = false,
}: HintTooltipProps) {
  const descriptionId = useId();
  // Controlled only with openOnClick, so the click can open it; other hints stay uncontrolled.
  const [open, setOpen] = useState(defaultOpen ?? false);
  return (
    <TooltipPrimitive.Root
      defaultOpen={openOnClick ? undefined : defaultOpen}
      open={openOnClick ? open : undefined}
      onOpenChange={openOnClick ? setOpen : undefined}
      disabled={disabled}
    >
      <TooltipPrimitive.Trigger
        render={children}
        aria-describedby={disabled ? undefined : descriptionId}
        delay={delay}
        closeOnClick={!openOnClick}
        onClick={openOnClick && !disabled ? () => setOpen(true) : undefined}
      />
      <span id={descriptionId} hidden>
        {text}
      </span>
      <TooltipContent type="hint" side="bottom" align={align} sideOffset={8} anchor={anchor}>
        {text}
      </TooltipContent>
    </TooltipPrimitive.Root>
  );
}

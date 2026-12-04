'use client';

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
interface TooltipContentProps extends Omit<TooltipPrimitive.Popup.Props, 'className'> {
  className?: string;
  side?: TooltipPrimitive.Positioner.Props['side'];
  sideOffset?: number;
}

/**
 * Figma Tooltip, Type=Value (292:287): one value in a white box. bg/surface, 1px
 * border/subtle, radius/md, Elevation/1, 6/12 padding, AK/Label/M-Strong with tabular numbers.
 * Motion follows the design doc: 120ms in, 80ms out, rising 4px.
 * Type=Data (several series at one x) is the chart tooltip in #11.
 */
export function TooltipContent({
  side = 'top',
  sideOffset = 4,
  className,
  ...props
}: TooltipContentProps) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner side={side} sideOffset={sideOffset} className="isolate z-50">
        <TooltipPrimitive.Popup
          className={cn(
            'flex items-center justify-center rounded-md border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface px-ak-12 py-ak-6 text-ak-label-m-strong whitespace-nowrap text-ak-text-primary tabular-nums shadow-ak-elevation-1 transition duration-120 ease-out data-ending-style:translate-y-ak-4 data-ending-style:opacity-0 data-ending-style:duration-80 data-starting-style:translate-y-ak-4 data-starting-style:opacity-0',
            className,
          )}
          {...props}
        />
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

'use client';

import { useId } from 'react';

import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

interface InfoTriggerHintProps {
  /** Figma Trigger Label, e.g. "위치 기준". With iconOnly it is the accessible name only. */
  label: string;
  /**
   * Figma Tooltip Text: one or two sentences. Put "\n" between two sentences so a word is not
   * broken in the middle (Figma Tooltip rule).
   */
  hint: string;
  /**
   * Icon only (Figma usage: Trigger Label hidden + 4 on both sides → 24×24), e.g. 몬스터 S1
   * '판정 순서', S2 '기준 장소'.
   */
  iconOnly?: boolean;
  /** Open from the start (the Figma Hint=On variant in stories). */
  defaultOpen?: boolean;
}

/**
 * Figma Info Trigger · Hint (1043:15092): an Info Trigger whose definition shows in a Tooltip
 * Type=Hint 8 below it, left edges aligned, on hover or keyboard focus (Hint=Off → On). Nothing
 * happens on click. Used for definitions next to a chart, e.g. 던전 S4 '위치 기준'. The hint is
 * also tied to the trigger with aria-describedby, so screen readers read it without opening.
 *
 * Tooltip Type=Hint: bg/surface, 1px border/subtle, radius/md 8, Elevation/1, padding 8/12,
 * AK/Body/S text/primary, wraps at 360. Motion 120ms in, 80ms out, moving 4px.
 */
export function InfoTriggerHint({
  label,
  hint,
  iconOnly = false,
  defaultOpen,
}: InfoTriggerHintProps) {
  const descriptionId = useId();
  // Same look as Info Trigger (292:196: AK/Body/S text/secondary + info 16 icon/secondary, gap
  // 4, height 24); hover and an open hint both use the Hover state (text/primary, icon/primary),
  // as Figma Hint=On does. Drawn here because Info Trigger has no open state.
  const trigger = (
    <button
      type="button"
      aria-label={iconOnly ? label : undefined}
      className={cn(
        'group/info-hint inline-flex h-(--ak-size-target-min) shrink-0 cursor-default items-center rounded-sm outline-hidden focus-visible:shadow-ak-focus-ring',
        iconOnly
          ? 'w-(--ak-size-target-min) justify-center px-ak-4'
          : 'gap-ak-4 text-ak-body-s whitespace-nowrap text-ak-text-secondary transition-colors duration-150 ease-out hover:text-ak-text-primary data-popup-open:text-ak-text-primary',
      )}
    >
      {iconOnly ? null : label}
      <Icon
        name="info"
        className="text-ak-icon-secondary transition-colors duration-150 ease-out group-hover/info-hint:text-ak-icon-primary group-data-popup-open/info-hint:text-ak-icon-primary"
      />
    </button>
  );
  return (
    <TooltipPrimitive.Root defaultOpen={defaultOpen}>
      <TooltipPrimitive.Trigger render={trigger} aria-describedby={descriptionId} />
      <span id={descriptionId} hidden>
        {hint}
      </span>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner
          side="bottom"
          align="start"
          sideOffset={8}
          className="isolate z-50"
        >
          <TooltipPrimitive.Popup
            data-slot="info-trigger-hint"
            className="flex max-w-90 items-center rounded-md border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface px-ak-12 py-ak-8 text-left text-ak-body-s whitespace-pre-line text-ak-text-primary shadow-ak-elevation-1 transition duration-120 ease-out data-ending-style:-translate-y-ak-4 data-ending-style:opacity-0 data-ending-style:duration-80 data-starting-style:-translate-y-ak-4 data-starting-style:opacity-0 motion-reduce:transition-none"
          >
            {hint}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

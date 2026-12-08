'use client';

import { HintTooltip } from '@/components/display/tooltip';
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
 * The hint is Display HintTooltip (Tooltip Type=Hint, start-aligned): bg/surface, 1px
 * border/subtle, radius/md 8, Elevation/1, padding 8/12, AK/Body/S text/primary, wraps at 360.
 */
export function InfoTriggerHint({
  label,
  hint,
  iconOnly = false,
  defaultOpen,
}: InfoTriggerHintProps) {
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
    <HintTooltip text={hint} align="start" defaultOpen={defaultOpen}>
      {trigger}
    </HintTooltip>
  );
}

'use client';

import { useState } from 'react';

import { Popover } from '@base-ui/react/popover';

import { DisclosureLink } from '@/components/controls/disclosure-link';
import { cn } from '@/lib/utils';

export interface InfoColumnRow {
  name: string;
  value: string;
}

interface InfoColumnProps {
  /** Figma Label (AK/Caption), e.g. "역할 · 등급". */
  label: string;
  /** Figma Value (AK/Label/M-Strong), e.g. "일반 · 강함(고대의)". */
  value: string;
  /**
   * Figma Disclosure Link label (Show link on). Ends with "…보기", e.g. "등장 장소 보기". Leave it
   * out for Show link off.
   */
  linkLabel?: string;
  /** Panel column heads (AK/Label/XS-Strong), e.g. ["아이템", "처치당 평균 획득량"]. */
  columns?: readonly [string, string];
  /** Panel rows: name on the left, value on the right (AK/Body/S). Only real data, never made up. */
  rows?: readonly InfoColumnRow[];
  /** Initially open (Figma Expanded=True). */
  defaultExpanded?: boolean;
  className?: string;
}

/**
 * Figma Info Column (1032:4583): one column of the monster info card. Label → value →
 * Disclosure Link, gap 6. The link opens a panel 8 below it that floats over the card (320 wide,
 * bg/surface, 1px border/subtle, radius/md, AK/Elevation/1, padding 12/16, gap 8): column heads,
 * a divider, then name/value rows. Content below does not move (a non-modal popover); the link,
 * Esc or a click outside closes it.
 */
export function InfoColumn({
  label,
  value,
  linkLabel,
  columns,
  rows = [],
  defaultExpanded = false,
  className,
}: InfoColumnProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className={cn('flex flex-col items-start gap-ak-6', className)}>
      <p className="text-ak-caption whitespace-nowrap text-ak-text-secondary">{label}</p>
      <p className="text-ak-label-m-strong whitespace-nowrap text-ak-text-primary">{value}</p>
      {linkLabel ? (
        <Popover.Root open={expanded} onOpenChange={(next) => setExpanded(next)}>
          <Popover.Trigger render={<DisclosureLink label={linkLabel} expanded={expanded} />} />
          <Popover.Portal>
            <Popover.Positioner side="bottom" align="start" sideOffset={8} className="z-50">
              <Popover.Popup
                aria-label={linkLabel}
                className="flex w-80 flex-col gap-ak-8 rounded-md border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface px-ak-16 py-ak-12 shadow-ak-elevation-1 outline-hidden"
              >
                {columns ? (
                  <div className="flex items-center justify-between gap-ak-16 text-ak-label-xs-strong text-ak-text-secondary">
                    <span>{columns[0]}</span>
                    <span className="text-right">{columns[1]}</span>
                  </div>
                ) : null}
                <div
                  aria-hidden
                  className="h-(--ak-border-width-thin) w-full bg-ak-border-subtle"
                />
                <dl className="flex flex-col gap-ak-8">
                  {rows.map((row) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between gap-ak-16 text-ak-body-s text-ak-text-primary"
                    >
                      <dt>{row.name}</dt>
                      <dd className="text-right">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      ) : null}
    </div>
  );
}

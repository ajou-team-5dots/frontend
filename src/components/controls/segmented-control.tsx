'use client';

import { useState } from 'react';

import { ToggleGroup } from '@base-ui/react/toggle-group';

import { cn } from '@/lib/utils';

import { Segment } from './segment';

export interface SegmentedControlItem {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SegmentedControlProps extends Omit<
  ToggleGroup.Props,
  'value' | 'defaultValue' | 'onValueChange' | 'multiple' | 'children' | 'className' | 'aria-label'
> {
  /** Group name (aria-label), e.g. "비교 단위". Required: the group has no visible title. */
  label: string;
  /** Figma Items=2|3. Each item is a Segment. */
  items: readonly SegmentedControlItem[];
  /** Selected item (controlled). */
  value?: string;
  /** First selected item when uncontrolled. Defaults to the first item. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

/**
 * Figma Segmented Control (290:106): mutually exclusive view switch (compare unit, chart
 * metric, dungeon stage). Height 36, radius 12, inner 4, gap 4, 1px border/subtle.
 * Exactly one item stays selected; arrow keys move between items.
 */
export function SegmentedControl({
  label,
  items,
  value,
  defaultValue,
  onValueChange,
  className,
  ...props
}: SegmentedControlProps) {
  const [innerValue, setInnerValue] = useState(defaultValue ?? items[0]?.value);
  const selected = value ?? innerValue;

  return (
    <ToggleGroup
      aria-label={label}
      value={selected === undefined ? [] : [selected]}
      onValueChange={(groupValue) => {
        const next = groupValue[0];
        // Pressing the selected item again would clear the group; keep it selected instead.
        if (next === undefined) return;
        if (value === undefined) setInnerValue(next);
        onValueChange?.(next);
      }}
      className={cn(
        // Figma keeps the height at 36 with the border inside, so only the sides get padding
        // and the 28px items sit centered (4px from the top and bottom edges).
        'inline-flex h-(--ak-size-control-md) items-center gap-ak-4 rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface px-ak-4',
        className,
      )}
      {...props}
    >
      {items.map((item) => (
        <Segment key={item.value} value={item.value} disabled={item.disabled}>
          {item.label}
        </Segment>
      ))}
    </ToggleGroup>
  );
}

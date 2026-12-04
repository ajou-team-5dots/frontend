import type { ReactNode } from 'react';

import { Select as SelectPrimitive } from '@base-ui/react/select';

// Figma Select Menu (392:1786). Opens 4px below the trigger, as wide as the trigger, inner
// padding 4, radius 12, 1px border/subtle, bg/surface, AK/Elevation/1. Items have no gap.
// Up to 8 items (36 × 8 + 4 × 2 = 296) before the list scrolls.
// Motion (Figma doc rule): 120ms in, 80ms out, moving 4px up; none with reduced motion.
const POPUP_CLASS =
  'w-(--anchor-width) overflow-hidden rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface shadow-ak-elevation-1 transition duration-120 ease-out outline-hidden data-ending-style:-translate-y-ak-4 data-ending-style:opacity-0 data-ending-style:duration-80 data-starting-style:-translate-y-ak-4 data-starting-style:opacity-0 motion-reduce:transition-none';

interface SelectMenuProps {
  /** Menu Item elements. */
  children: ReactNode;
}

/**
 * Figma Select Menu. The list popup of a Select (Portal + Positioner + Popup + List).
 * Must be placed inside a Select root; it is anchored to and sized by the Select trigger.
 */
export function SelectMenu({ children }: SelectMenuProps) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        alignItemWithTrigger={false}
        side="bottom"
        align="start"
        sideOffset={4}
        className="z-50 outline-hidden"
      >
        <SelectPrimitive.Popup className={POPUP_CLASS}>
          <SelectPrimitive.List className="max-h-74 scroll-py-ak-4 overflow-y-auto p-ak-4 outline-hidden">
            {children}
          </SelectPrimitive.List>
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

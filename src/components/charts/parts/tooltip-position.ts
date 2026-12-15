'use client';

import { useEffect, useRef, type RefObject } from 'react';

import { SPACE } from '@/styles/tokens';

// One placement rule for every chart tooltip (recharts ChartTooltip, the Hover Target value
// tooltip, the sankey and radial heatmap tooltips): the box follows the pointer, 12 right of it
// and 12 above it, and flips to the other side at the card's edge. Keyboard focus has no pointer,
// so the caller passes the focused element's point as the anchor instead.

/** Gap between the pointer (or the focused mark) and the tooltip box, both ways. */
export const TOOLTIP_CURSOR_GAP = SPACE['12'];

export interface TooltipPoint {
  x: number;
  y: number;
}

export interface TooltipSize {
  width: number;
  height: number;
}

/**
 * Top left of a tooltip box of `size` near `anchor`, inside `bounds` (all in the same box, e.g.
 * the ChartContainer's pixels with 0,0 at its top left). Right of and above the anchor by
 * TOOLTIP_CURSOR_GAP; left of it when it would run past the right edge, below it when it would
 * run past the top. A box wider (taller) than the bounds keeps its left (top) edge at 0.
 */
export function placeTooltipBox(
  anchor: TooltipPoint,
  size: TooltipSize,
  bounds: TooltipSize,
): TooltipPoint {
  const gap = TOOLTIP_CURSOR_GAP;
  let x = anchor.x + gap;
  if (x + size.width > bounds.width) x = anchor.x - gap - size.width;
  let y = anchor.y - gap - size.height;
  if (y < 0) y = anchor.y + gap;
  const clamp = (value: number, room: number) => Math.max(0, Math.min(value, room));
  return {
    x: clamp(x, bounds.width - size.width),
    y: clamp(y, bounds.height - size.height),
  };
}

/**
 * The last pointer position over `root`, relative to its top left, or null when the pointer is
 * not over it or the last input was the keyboard (then the tooltip goes by the focused mark).
 * Kept in a ref: moving the pointer does not re-render; the tooltip reads it when it places
 * itself, and `onMove` (optional, keep it stable) asks it to place itself again.
 */
export function useChartPointer(
  element: HTMLElement | null,
  onMove?: () => void,
): RefObject<TooltipPoint | null> {
  const pointer = useRef<TooltipPoint | null>(null);
  useEffect(() => {
    if (!element) return undefined;
    const onPointer = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      pointer.current = { x: event.clientX - box.left, y: event.clientY - box.top };
      onMove?.();
    };
    const clear = () => {
      pointer.current = null;
    };
    element.addEventListener('pointermove', onPointer);
    element.addEventListener('pointerdown', onPointer);
    element.addEventListener('pointerleave', clear);
    element.addEventListener('keydown', clear);
    return () => {
      element.removeEventListener('pointermove', onPointer);
      element.removeEventListener('pointerdown', onPointer);
      element.removeEventListener('pointerleave', clear);
      element.removeEventListener('keydown', clear);
    };
  }, [element, onMove]);
  return pointer;
}

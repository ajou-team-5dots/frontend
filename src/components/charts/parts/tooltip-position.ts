'use client';

import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';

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
 * run past the top. When it fits on neither side it takes the roomier side and is clamped there
 * (it covers the pointer least). A box wider (taller) than the bounds keeps its left (top) edge
 * at 0.
 */
export function placeTooltipBox(
  anchor: TooltipPoint,
  size: TooltipSize,
  bounds: TooltipSize,
): TooltipPoint {
  const gap = TOOLTIP_CURSOR_GAP;
  const roomRight = bounds.width - (anchor.x + gap);
  const roomLeft = anchor.x - gap;
  const right = anchor.x + gap;
  const left = anchor.x - gap - size.width;
  let x = right;
  if (roomRight < size.width) x = roomLeft >= size.width || roomLeft > roomRight ? left : right;
  const roomAbove = anchor.y - gap;
  const roomBelow = bounds.height - (anchor.y + gap);
  const above = anchor.y - gap - size.height;
  const below = anchor.y + gap;
  let y = above;
  if (roomAbove < size.height)
    y = roomBelow >= size.height || roomBelow > roomAbove ? below : above;
  const clamp = (value: number, room: number) => Math.max(0, Math.min(value, room));
  return {
    x: clamp(x, bounds.width - size.width),
    y: clamp(y, bounds.height - size.height),
  };
}

/**
 * The last pointer position over `root`, relative to its top left, or null when the pointer is
 * not over it or the last input was the keyboard (a key or focus moving in; then the tooltip goes
 * by the focused mark).
 * Kept in a ref: moving the pointer does not re-render; the tooltip reads it when it places
 * itself, and `onMove` (optional, keep it stable) gets each new point to place it again.
 */
export function useChartPointer(
  element: HTMLElement | null,
  onMove?: (point: TooltipPoint) => void,
): RefObject<TooltipPoint | null> {
  const pointer = useRef<TooltipPoint | null>(null);
  useEffect(() => {
    if (!element) return undefined;
    const onPointer = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      const point = { x: event.clientX - box.left, y: event.clientY - box.top };
      pointer.current = point;
      onMove?.(point);
    };
    const clear = () => {
      pointer.current = null;
    };
    element.addEventListener('pointermove', onPointer);
    element.addEventListener('pointerdown', onPointer);
    element.addEventListener('pointerleave', clear);
    // Keyboard use (a key, or focus moving in by Tab): the tooltip goes by the focused mark.
    element.addEventListener('keydown', clear);
    element.addEventListener('focusin', clear);
    return () => {
      element.removeEventListener('pointermove', onPointer);
      element.removeEventListener('pointerdown', onPointer);
      element.removeEventListener('pointerleave', clear);
      element.removeEventListener('keydown', clear);
      element.removeEventListener('focusin', clear);
    };
  }, [element, onMove]);
  return pointer;
}

/** One pointer tracker per chart box: its position and who to tell when it moves. */
export interface ChartPointerTracker {
  pointer: RefObject<TooltipPoint | null>;
  /**
   * The last pointer position seen, kept after the pointer leaves or the keyboard takes over: the
   * fallback anchor of a tooltip with nothing else to go by, so it never sits at 0,0.
   */
  last: RefObject<TooltipPoint | null>;
  /**
   * The page scrolled or resized under a still pointer: the pointer-placed tooltip is hidden
   * until the next pointer move (the mark under the pointer and the box's place are both stale).
   */
  stale: RefObject<boolean>;
  /** Calls `listener` at most once a frame after the pointer moved; returns the unsubscribe. */
  subscribe: (listener: () => void) => () => void;
}

/**
 * useChartPointer with subscribers: the chart box (ChartContainer, ChartTooltipBounds, a chart's
 * own layer root) tracks the pointer once, and only the open tooltip subscribes to place itself.
 * Moves are batched with requestAnimationFrame, so a burst of moves places the box once a frame.
 */
export function useChartPointerTracker(element: HTMLElement | null): ChartPointerTracker {
  const listeners = useRef(new Set<() => void>());
  const frame = useRef(0);
  const last = useRef<TooltipPoint | null>(null);
  const stale = useRef(false);
  const schedule = useCallback(() => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      listeners.current.forEach((listener) => listener());
    });
  }, []);
  const notify = useCallback(
    (point: TooltipPoint) => {
      last.current = point;
      stale.current = false;
      schedule();
    },
    [schedule],
  );
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const pointer = useChartPointer(element, notify);
  // Scrolling or resizing moves the chart under a still pointer. Hiding is simpler and truer than
  // placing again: the stored point (and the hovered mark recharts keeps) no longer match the
  // pointer, and the next move shows the right tooltip at once.
  useEffect(() => {
    const onShift = () => {
      if (pointer.current == null || listeners.current.size === 0) return;
      stale.current = true;
      schedule();
    };
    window.addEventListener('scroll', onShift, { capture: true, passive: true });
    window.addEventListener('resize', onShift, { passive: true });
    return () => {
      window.removeEventListener('scroll', onShift, { capture: true });
      window.removeEventListener('resize', onShift);
    };
  }, [pointer, schedule]);
  const subscribe = useCallback((listener: () => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);
  return useMemo(() => ({ pointer, last, stale, subscribe }), [pointer, subscribe]);
}

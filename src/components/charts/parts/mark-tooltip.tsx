'use client';

import {
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefCallback,
} from 'react';

import { ChartPointerTooltip } from './tooltip';
import { useChartPointerTracker } from './tooltip-position';

/** Props for the chart's root: one tab stop for all its marks, as a recharts chart has. */
interface MarkTooltipRootProps {
  tabIndex: 0;
  onFocus: (event: FocusEvent<HTMLElement>) => void;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

/** Props for one mark: hover opens its tooltip, and the ref places it for the keyboard. */
export interface MarkTooltipMarkProps {
  ref: RefCallback<Element>;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
}

interface MarkTooltip {
  /** Index of the mark whose tooltip is open; null when closed. */
  active: number | null;
  /** Spread on the chart's root (a `relative` box: the tooltip stays inside it). */
  rootProps: MarkTooltipRootProps;
  markProps: (index: number) => MarkTooltipMarkProps;
  /** Put inside the root: the tooltip layer and, while a mark is active, its tooltip. */
  tooltip: ReactNode;
}

/** Keys that move between marks, and where they go from `index` among `count`. */
const STEPS: Record<string, (index: number, count: number) => number> = {
  ArrowRight: (index, count) => Math.min(index + 1, count - 1),
  ArrowDown: (index, count) => Math.min(index + 1, count - 1),
  ArrowLeft: (index) => Math.max(index - 1, 0),
  ArrowUp: (index) => Math.max(index - 1, 0),
  Home: () => 0,
  End: (_, count) => count - 1,
};

/**
 * Tooltips for a chart drawn by hand (not recharts), by the same rules as ChartTooltip (Figma
 * Tooltip and Chart Part / Hover Target): a mark's tooltip opens on hover and follows the pointer
 * (ChartPointerTooltip: 12 right of and above it, flipped at the root's edges). For the keyboard
 * the root is one tab stop: focus opens the first mark (by the mark's top center), arrow keys and
 * Home/End move between marks, Escape closes it (guide: tooltip values open on keyboard focus).
 * `content` renders the box of a mark, e.g. <ChartTooltipContent title rows />.
 */
export function useMarkTooltip(count: number, content: (index: number) => ReactNode): MarkTooltip {
  // The open mark and its element (the keyboard's anchor), set together in event handlers.
  const [open, setOpen] = useState<{ index: number; target: Element | null } | null>(null);
  // A mark past the end (the rows got fewer while it was open) is closed, not rendered.
  const active = open && open.index < count ? open.index : null;
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  const pointer = useChartPointerTracker(layer?.parentElement ?? null);
  const marks = useRef(new Map<number, Element>());
  const last = useRef(0);
  const show = (index: number | null) => {
    if (index == null) {
      setOpen(null);
      return;
    }
    last.current = index;
    setOpen({ index, target: marks.current.get(index) ?? null });
  };
  const rootProps: MarkTooltipRootProps = {
    tabIndex: 0,
    onFocus: (event) => {
      // Keyboard focus only: a click focuses the root too, and the pointer already opened a mark.
      if (
        count > 0 &&
        event.target === event.currentTarget &&
        event.currentTarget.matches(':focus-visible')
      ) {
        show(Math.min(last.current, count - 1));
      }
    },
    onBlur: (event) => {
      if (event.target === event.currentTarget) show(null);
    },
    onKeyDown: (event) => {
      // Keys on a control inside the root (e.g. a legend hint) are that control's.
      if (event.target !== event.currentTarget) return;
      if (event.key === 'Escape') {
        show(null);
        return;
      }
      const step = STEPS[event.key];
      if (!step || count === 0) return;
      event.preventDefault();
      show(step(active ?? Math.min(last.current, count - 1), count));
    },
  };
  const markProps = (index: number): MarkTooltipMarkProps => ({
    ref: (element) => {
      if (element) marks.current.set(index, element);
      else marks.current.delete(index);
    },
    onPointerEnter: () => show(index),
    onPointerLeave: () => setOpen((current) => (current?.index === index ? null : current)),
  });
  const tooltip = (
    <>
      {/* Over the whole root, as a ChartContainer's: the box is placed inside the root. */}
      <div
        ref={setLayer}
        data-slot="chart-tooltip-layer"
        className="pointer-events-none absolute inset-0 z-10 *:absolute *:top-0 *:left-0"
      />
      {open && layer && open.index < count && (
        <ChartPointerTooltip layer={layer} target={open.target} pointer={pointer}>
          {content(open.index)}
        </ChartPointerTooltip>
      )}
    </>
  );
  return { active, rootProps, markProps, tooltip };
}

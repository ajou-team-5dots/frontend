'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { ChartPointerTooltip } from './tooltip';
import { useChartPointerTracker } from './tooltip-position';

/** The attribute a cell carries to get a tooltip: its key, e.g. `mountain:hp`. */
export const TOOLTIP_CELL_ATTRIBUTE = 'data-tooltip-cell';

const cellOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest(`[${TOOLTIP_CELL_ATTRIBUTE}]`) : null;

interface ChartCellTooltipsProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The box of a cell by its key (e.g. <ChartTooltipContent />); null: no tooltip. */
  tooltipOf: (key: string) => ReactNode;
  children: ReactNode;
}

/**
 * Tooltips for the cells of a table drawn without client code (e.g. ChangeHeatmapTable, which a
 * Server Component may render): a cell marks itself with `data-tooltip-cell="<key>"` and this
 * wrapper opens its tooltip on hover, or on keyboard focus of a control inside the cell (guide:
 * tooltip values open on keyboard focus too). It follows the pointer by the shared rule
 * (ChartPointerTooltip: 12 right of and above it, flipped at this box's edges); with the keyboard
 * it sits by the cell's top center. A press closes it (the cell's own action, e.g. a dialog, takes
 * over), as do Escape, the pointer leaving and focus moving out.
 */
export function ChartCellTooltips({
  tooltipOf,
  className,
  children,
  ...props
}: ChartCellTooltipsProps) {
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  const pointer = useChartPointerTracker(layer?.parentElement ?? null);
  const [open, setOpen] = useState<{ key: string; target: Element } | null>(null);
  const show = (cell: Element | null) => {
    const key = cell?.getAttribute(TOOLTIP_CELL_ATTRIBUTE);
    setOpen((current) => {
      if (!cell || !key) return null;
      return current?.key === key && current.target === cell ? current : { key, target: cell };
    });
  };
  const content = open ? tooltipOf(open.key) : null;
  return (
    // Only listens for its cells' events (delegation); the cells hold the controls and names.
    <div
      role="presentation"
      className={cn('relative', className)}
      onPointerOver={(event) => {
        if (event.pointerType !== 'touch') show(cellOf(event.target));
      }}
      onPointerLeave={() => show(null)}
      onPointerDown={() => show(null)}
      onFocus={(event) => {
        if (event.target instanceof Element && event.target.matches(':focus-visible')) {
          show(cellOf(event.target));
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) show(null);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') show(null);
      }}
      {...props}
    >
      {children}
      <div
        ref={setLayer}
        data-slot="chart-tooltip-layer"
        className="pointer-events-none absolute inset-0 z-10 *:absolute *:top-0 *:left-0"
      />
      {open && layer && content != null && (
        <ChartPointerTooltip layer={layer} target={open.target} pointer={pointer}>
          {content}
        </ChartPointerTooltip>
      )}
    </div>
  );
}

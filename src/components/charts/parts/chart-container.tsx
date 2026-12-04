'use client';

import { createContext, use, type ComponentProps } from 'react';

import { cn } from '@/lib/utils';

import type { ChartConfig } from './chart-config';

const ChartConfigContext = createContext<ChartConfig>({});

/** The series config of the nearest ChartContainer (labels, colors, markers by data key). */
export function useChartConfig(): ChartConfig {
  return use(ChartConfigContext);
}

interface ChartContainerProps extends Omit<ComponentProps<'div'>, 'role' | 'aria-label'> {
  /** Series by data key. Tooltip and legend read labels, colors and markers from it. */
  config: ChartConfig;
  /**
   * Accessible name of the chart (role="figure"), e.g. the card's chart title "일별 전체 교전".
   * recharts makes the svg focusable (arrow keys move the tooltip), so it needs a name.
   */
  label: string;
}

/**
 * Wraps one recharts chart (put `responsive width="100%" height={...}` on it). Sets the chart
 * text defaults (Pretendard AK/Caption; proportional figures, as Figma draws chart numbers) and
 * shares the series config with the parts below it. The svg does not clip, so the top and
 * bottom axis labels may overflow the plot inset as in Figma. A named figure; when the svg has keyboard
 * focus the wrapper shows the focus ring (the svg's own outline is hidden). Charts are client
 * components because recharts measures the DOM.
 */
export function ChartContainer({
  config,
  label,
  className,
  children,
  ...props
}: ChartContainerProps) {
  return (
    <ChartConfigContext value={config}>
      <div
        data-slot="chart"
        role="figure"
        aria-label={label}
        className={cn(
          'w-full rounded-md font-sans text-ak-caption text-ak-text-primary **:outline-hidden has-focus-visible:shadow-ak-focus-ring [&_svg]:overflow-visible',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </ChartConfigContext>
  );
}

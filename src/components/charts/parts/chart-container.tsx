'use client';

import { createContext, use, type ComponentProps } from 'react';

import { cn } from '@/lib/utils';

import type { ChartConfig } from './chart-config';

const ChartConfigContext = createContext<ChartConfig>({});

/** The series config of the nearest ChartContainer (labels, colors, markers by data key). */
export function useChartConfig(): ChartConfig {
  return use(ChartConfigContext);
}

interface ChartContainerProps extends ComponentProps<'div'> {
  /** Series by data key. Tooltip and legend read labels, colors and markers from it. */
  config: ChartConfig;
}

/**
 * Wraps one recharts chart (put `responsive width="100%" height={...}` on it). Sets the chart
 * text defaults (Pretendard AK/Caption, tabular numbers) and shares the series config with the
 * parts below it. Charts are client components because recharts measures the DOM.
 */
export function ChartContainer({ config, className, children, ...props }: ChartContainerProps) {
  return (
    <ChartConfigContext value={config}>
      <div
        data-slot="chart"
        className={cn(
          'w-full font-sans text-ak-caption text-ak-text-primary tabular-nums',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </ChartConfigContext>
  );
}

'use client';

import { XAxis, type XAxisProps } from 'recharts';

import { ChartAxisTick } from './chart-axis-tick';
import { CHART_GEOMETRY } from './chart-config';

type ChartXAxisLabelsProps = Omit<XAxisProps, 'tick' | 'ref'>;

/**
 * Figma Chart Part / X Axis Labels (327:1182): date or bin labels under the plot, AK/Caption in
 * viz/axis/label, 8 below the axis. Each label is centered on its bar or point (document rule
 * 298:551) instead of the component's justify-between. No axis line: ChartYAxis draws the 0
 * baseline. Shows every label by default; pass `interval` to skip some when they crowd.
 */
export function ChartXAxisLabels({ interval = 0, ...props }: ChartXAxisLabelsProps) {
  return (
    <XAxis
      height={CHART_GEOMETRY.xAxisHeight}
      axisLine={false}
      tickLine={false}
      tickSize={0}
      tickMargin={CHART_GEOMETRY.tickGap}
      interval={interval}
      tick={<ChartAxisTick axis="x" />}
      {...props}
    />
  );
}

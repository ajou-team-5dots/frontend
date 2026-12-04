'use client';

import { useEffect } from 'react';
import { usePlotArea } from 'recharts';

interface ChartPlotWidthProps {
  onChange: (width: number) => void;
}

/** Put inside a recharts chart: reports the plot width (it changes with the container). */
export function ChartPlotWidth({ onChange }: ChartPlotWidthProps) {
  const width = usePlotArea()?.width;
  useEffect(() => {
    if (width != null) onChange(width);
  }, [width, onChange]);
  return null;
}

/**
 * Bar width as an exact share of each category. recharts rounds bar sizes it derives from
 * barCategoryGap to whole pixels, and resolves a percent barSize against the whole axis, so
 * charts pass this number as barSize (undefined until the plot is measured).
 */
export function bandBarSize(
  plotWidth: number | undefined,
  count: number,
  share: number,
): number | undefined {
  if (!plotWidth || count === 0) return undefined;
  return (plotWidth / count) * share;
}

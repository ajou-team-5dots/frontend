import { cn } from '@/lib/utils';

interface ChartXAxisLabelsProps {
  /** Date (MM/DD) or bin labels, first to last. To show fewer, pass fewer (Figma hides some). */
  labels: readonly string[];
  className?: string;
}

/**
 * Figma Chart Part / X Axis Labels (327:1182): a 20-tall row under the plot with the labels
 * spread from edge to edge (first at the left, last at the right, even gaps between), AK/Caption
 * in viz/axis/label. HTML, not part of the svg: put it right under the chart, inset by the y
 * label column (`pl-(--ak-chart-y-label-width,var(--ak-space-48))`: 48, or wider when ChartYAxis
 * widened it) so its width matches the plot. Line charts with
 * point x scales line up with it; band (bar) charts center labels under bars with recharts
 * XAxis + ChartAxisTick axis="x" instead.
 */
export function ChartXAxisLabels({ labels, className }: ChartXAxisLabelsProps) {
  return (
    <div
      data-slot="chart-x-labels"
      className={cn(
        'flex h-ak-20 items-start justify-between text-ak-caption whitespace-nowrap text-ak-viz-axis-label',
        className,
      )}
    >
      {labels.map((label) => (
        <span key={label}>{label}</span>
      ))}
    </div>
  );
}

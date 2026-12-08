import { cn } from '@/lib/utils';

interface ChartXAxisLabelsProps {
  /** Date (MM/DD) or bin labels, first to last. To show fewer, pass fewer (Figma hides some). */
  labels: readonly string[];
  className?: string;
}

/**
 * Figma Chart Part / X Axis Labels (327:1182): a 20-tall row of equal cells, one per label, each
 * label centered in its cell (AK/Caption, viz/axis/label), so a cell's center is the center of
 * the bar (or bar group) above it. HTML, not part of the svg: put it right under a band (bar)
 * chart, inset by the y label column (`pl-(--ak-chart-y-label-width,var(--ak-space-48))`: 48,
 * or wider when ChartYAxis widened it) so its width is the plot width. Line charts with points
 * on the plot edges label their points with recharts XAxis + ChartAxisTick axis="x" instead
 * (Figma: row width = plot + one point spacing, shifted half a spacing left). Fewer labels
 * share the width equally again, as hiding labels in Figma does.
 */
export function ChartXAxisLabels({ labels, className }: ChartXAxisLabelsProps) {
  return (
    <div
      data-slot="chart-x-labels"
      className={cn(
        'flex h-ak-20 items-start text-ak-caption whitespace-nowrap text-ak-viz-axis-label',
        className,
      )}
    >
      {labels.map((label) => (
        <span key={label} className="min-w-0 flex-1 text-center">
          {label}
        </span>
      ))}
    </div>
  );
}

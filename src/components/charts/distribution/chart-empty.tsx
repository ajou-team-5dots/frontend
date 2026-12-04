import { cn } from '@/lib/utils';

interface ChartEmptyProps {
  /** Accessible name of the chart that has no data. */
  label: string;
  /** Plot height, px, so the card keeps its size when there is no data. */
  height: number;
  message?: string;
  className?: string;
}

/**
 * Empty state for a chart with no data (an empty array): the same height as the plot with an
 * AK/Body/S text/secondary note in the middle instead of marks. A value of 0 is data and is
 * still drawn as 0.
 */
export function ChartEmpty({
  label,
  height,
  message = '표시할 데이터가 없습니다.',
  className,
}: ChartEmptyProps) {
  return (
    <div role="figure" aria-label={label} className={cn('w-full font-sans', className)}>
      <svg width="100%" height={height} className="block">
        <text
          x="50%"
          y="50%"
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-ak-text-secondary text-ak-body-s"
        >
          {message}
        </text>
      </svg>
    </div>
  );
}

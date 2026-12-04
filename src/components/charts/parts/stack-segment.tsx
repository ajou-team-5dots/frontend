'use client';

import { Bar, type BarProps } from 'recharts';

import { cn } from '@/lib/utils';
import { DATAVIZ, STROKE } from '@/styles/tokens';

import { CHART_GEOMETRY, NO_ANIMATION, inkFor, readNumber, type ChartInk } from './chart-config';

/** Outside label for segments under 32 wide: connector 10 long, label 4 after it (326:1330). */
const CONNECTOR_LENGTH = 10;

interface StackSegmentStyle {
  dataKey?: string;
  ink: ChartInk;
  showValue: boolean;
  narrowLabel: 'outside' | 'none';
  formatValue: (value: number) => string;
}

interface StackSegmentShapeProps extends StackSegmentStyle {
  // Filled in by recharts when it clones the shape element.
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  value?: number | [number, number];
  payload?: unknown;
}

function StackSegmentShape({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  fill,
  value,
  payload,
  dataKey,
  ink,
  showValue,
  narrowLabel,
  formatValue,
}: StackSegmentShapeProps) {
  // The raw datum value, so labels read 63% even when the chart stacks with stackOffset="expand".
  const raw = dataKey ? readNumber(payload, dataKey) : undefined;
  const shown = raw ?? (Array.isArray(value) ? value[1] - value[0] : value);
  const cy = y + height / 2;
  const fits = width >= CHART_GEOMETRY.stackLabelMinWidth;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={fill} />
      {showValue && shown != null && fits && (
        <text
          x={x + width / 2}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          className={cn(
            'text-ak-label-m-strong tabular-nums',
            ink === 'light' ? 'fill-ak-text-on-action' : 'fill-ak-text-primary',
          )}
        >
          {formatValue(shown)}
        </text>
      )}
      {showValue && shown != null && !fits && narrowLabel === 'outside' && (
        <>
          <line
            x1={x + width}
            y1={cy}
            x2={x + width + CONNECTOR_LENGTH}
            y2={cy}
            stroke={DATAVIZ.axis.label}
            strokeWidth={STROKE.chartReference}
          />
          <text
            x={x + width + CONNECTOR_LENGTH + CHART_GEOMETRY.barLabelGap}
            y={cy}
            dominantBaseline="central"
            className="fill-ak-text-primary text-ak-label-s-strong tabular-nums"
          >
            {formatValue(shown)}
          </text>
        </>
      )}
    </g>
  );
}

interface ChartStackSegmentProps extends Omit<
  BarProps,
  'shape' | 'fill' | 'radius' | 'label' | 'ref' | 'dataKey'
> {
  dataKey: string;
  /** Segment color, a DATAVIZ var (activity, seq-blue, seq-gold, ...). */
  fill: string;
  /** Figma Ink. Default from the fill: light text on seq-blue 5–6, dark elsewhere. */
  ink?: ChartInk;
  /** Figma Show value: label centered in the segment (AK/Label/M-Strong). */
  showValue?: boolean;
  /**
   * Segments under 32 wide: 'outside' draws the label past the segment's right end with a
   * connector (categorical, 326:1330; meant for the last segment), 'none' drops it (sequential).
   */
  narrowLabel?: 'outside' | 'none';
  formatValue?: (value: number) => string;
}

/**
 * Figma Chart Part / Stack Segment (327:1140): one segment of a 100% stacked horizontal bar
 * (BarChart layout="vertical", height 36). No radius, no gap between segments. Width = share.
 */
export function ChartStackSegment({
  dataKey,
  fill,
  ink = inkFor(fill),
  showValue = true,
  narrowLabel = 'outside',
  formatValue = (value: number) => `${value}%`,
  stackId = 'stack',
  ...props
}: ChartStackSegmentProps) {
  return (
    <Bar
      dataKey={dataKey}
      fill={fill}
      stackId={stackId}
      shape={
        <StackSegmentShape
          dataKey={dataKey}
          ink={ink}
          showValue={showValue}
          narrowLabel={narrowLabel}
          formatValue={formatValue}
        />
      }
      {...NO_ANIMATION}
      {...props}
    />
  );
}

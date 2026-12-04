'use client';

import { Bar, type BarProps } from 'recharts';

import { cn } from '@/lib/utils';
import { DATAVIZ, STROKE } from '@/styles/tokens';

import { CHART_GEOMETRY, NO_ANIMATION, inkFor, readNumber, type ChartInk } from './chart-config';

/**
 * Outside label for segments under 32 wide: connector 10 long (Figma 326:1330 hard value, no
 * token), label 4 after it.
 */
const CONNECTOR_LENGTH = 10;

/** The full row (recharts background rect), to tell whether a segment is the rightmost one. */
interface SegmentBackground {
  x?: number;
  width?: number;
}

/**
 * Inside label text style: AK/Label/M-Strong (Figma 327:1140, categorical bars) or AK/Caption
 * (sequential bars 326:1417, denser rows).
 */
export type ChartStackLabelText = 'label-m-strong' | 'caption';

const LABEL_TEXT_CLASS: Record<ChartStackLabelText, string> = {
  'label-m-strong': 'text-ak-label-m-strong',
  caption: 'text-ak-caption',
};

interface StackSegmentStyle {
  dataKey?: string;
  ink: ChartInk;
  labelText: ChartStackLabelText;
  lowSample: boolean;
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
  background?: SegmentBackground;
}

function StackSegmentShape({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  fill,
  value,
  payload,
  background,
  dataKey,
  ink,
  labelText,
  lowSample,
  showValue,
  narrowLabel,
  formatValue,
}: StackSegmentShapeProps) {
  // recharts 3 does not drop zero-width bars when a custom shape is set. A 0% segment at the
  // row end would otherwise count as the rightmost narrow one and draw a connector and "0%".
  if (width <= 0) return null;
  // The raw datum value, so labels read 63% even when the chart stacks with stackOffset="expand".
  const raw = dataKey ? readNumber(payload, dataKey) : undefined;
  const shown = raw ?? (Array.isArray(value) ? value[1] - value[0] : value);
  const cy = y + height / 2;
  const fits = width >= CHART_GEOMETRY.stackLabelMinWidth;
  // Only the rightmost segment has free space past its end; a narrow middle segment's outside
  // label would sit on the next segment, so it gets no label.
  const rowEnd = (background?.x ?? 0) + (background?.width ?? 0);
  const isRightmost = background?.width == null || x + width >= rowEnd - 0.5;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={fill}
        className={cn(lowSample && 'opacity-(--ak-opacity-low-sample)')}
      />
      {showValue && shown != null && fits && (
        <text
          x={x + width / 2}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          className={cn(
            LABEL_TEXT_CLASS[labelText],
            ink === 'light' ? 'fill-ak-text-on-action' : 'fill-ak-text-primary',
          )}
        >
          {formatValue(shown)}
        </text>
      )}
      {showValue && shown != null && !fits && narrowLabel === 'outside' && isRightmost && (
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
            className="fill-ak-text-primary text-ak-label-s-strong"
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
  /** Figma Show value: label centered in the segment. */
  showValue?: boolean;
  /** Inside label style, default 'label-m-strong' (Figma); 'caption' for sequential bars. */
  labelText?: ChartStackLabelText;
  /**
   * Under 30 samples: the segment fill fades to opacity/low-sample (0.4); the label stays fully
   * opaque so it remains readable. Use this instead of restyling the rect from outside.
   */
  lowSample?: boolean;
  /**
   * Segments under 32 wide: 'outside' draws the label past the row's right end with a connector
   * (categorical, 326:1330), only when the segment is the rightmost one; narrow middle segments
   * get no label. Leave margin.right ≥ 14 (connector 10 + gap 4) + label width. 'none' drops
   * every narrow label (sequential, 326:1417).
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
  labelText = 'label-m-strong',
  lowSample = false,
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
          labelText={labelText}
          lowSample={lowSample}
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

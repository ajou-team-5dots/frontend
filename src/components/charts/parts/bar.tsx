'use client';

import { Bar, Rectangle, type BarProps } from 'recharts';

import { cn } from '@/lib/utils';
import { DATAVIZ } from '@/styles/tokens';

import {
  CHART_GEOMETRY,
  NO_ANIMATION,
  formatCount,
  isLowSample,
  readNumber,
  type DataVizColor,
} from './chart-config';

/**
 * Bar color type: the Figma Bar Type values (Value, Muted, Low-sample, Death) plus the other
 * encounter outcomes (kill, unresolved), which the outcome charts need.
 */
export const CHART_BAR_TYPES = [
  'value',
  'muted',
  'low-sample',
  'death',
  'kill',
  'unresolved',
] as const;

export type ChartBarType = (typeof CHART_BAR_TYPES)[number];

// Figma 327:985. Muted and Low-sample share ash/300 #d2cdc7 in Figma (kept as is); the label color
// tells them apart.
const BAR_FILL: Record<ChartBarType, string> = {
  value: DATAVIZ.period.current,
  muted: DATAVIZ.emphasis.muted,
  'low-sample': DATAVIZ.lowSample,
  death: DATAVIZ.outcome.death,
  kill: DATAVIZ.outcome.kill,
  unresolved: DATAVIZ.outcome.unresolved,
};

interface ChartBarStyle {
  barType: ChartBarType;
  /** Any Data Viz color in place of the type's color (low-sample bars keep the low-sample color). */
  color?: DataVizColor;
  getBarType?: (datum: unknown) => ChartBarType | undefined;
  sampleKey?: string;
  showValue: boolean;
  /** Top corners radius/xs. Off for stacked bars, whose inner segments must stay square. */
  rounded: boolean;
  formatValue: (value: number) => string;
}

/** Low-sample (by sampleKey) wins over the per-datum type, which wins over the bar's type. */
function resolveBarType(datum: unknown, style: ChartBarStyle): ChartBarType {
  if (style.sampleKey && isLowSample(readNumber(datum, style.sampleKey))) return 'low-sample';
  return style.getBarType?.(datum) ?? style.barType;
}

interface ChartBarShapeProps extends ChartBarStyle {
  // Filled in by recharts when it clones the shape element.
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  value?: number | [number, number];
  payload?: unknown;
}

function ChartBarShape({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  value,
  payload,
  ...style
}: ChartBarShapeProps) {
  const type = resolveBarType(payload, style);
  const shown = Array.isArray(value) ? value[1] - value[0] : value;
  const r = style.rounded ? CHART_GEOMETRY.barRadius : 0;
  return (
    <g>
      <Rectangle
        x={x}
        y={y}
        width={width}
        height={height}
        radius={[r, r, 0, 0]}
        fill={type !== 'low-sample' && style.color ? style.color : BAR_FILL[type]}
      />
      {style.showValue && shown != null && (
        <text
          x={x + width / 2}
          y={y - CHART_GEOMETRY.barLabelGap - CHART_GEOMETRY.captionHalfLine}
          textAnchor="middle"
          dominantBaseline="central"
          className={cn(
            'text-ak-caption',
            type === 'low-sample' ? 'fill-ak-text-secondary' : 'fill-ak-text-primary',
          )}
        >
          {style.formatValue(shown)}
        </text>
      )}
    </g>
  );
}

interface ChartBarProps extends Omit<BarProps, 'shape' | 'fill' | 'radius' | 'label' | 'ref'> {
  /** Color type for every bar (Figma Type, plus kill and unresolved). */
  barType?: ChartBarType;
  /**
   * Any Data Viz color (e.g. DATAVIZ.role.boss) in place of the type's color. Low-sample bars
   * keep viz/low-sample; labels stay text/primary.
   */
  color?: DataVizColor;
  /** Type per bar (e.g. muted comparison bars, death outcome). Falls back to barType. */
  getBarType?: (datum: unknown) => ChartBarType | undefined;
  /** Datum field with the sample size; under 30 draws the bar as low-sample. */
  sampleKey?: string;
  /** Figma Show value: value label 4 above the bar. Default on, off when stacked (stackId). */
  showValue?: boolean;
  formatValue?: (value: number) => string;
}

/**
 * Figma Chart Part / Bar (327:985): vertical bar, top corners radius/xs (2), value label
 * AK/Caption 4 above it. Put it in a recharts BarChart; height comes from the value axis, which
 * starts at 0. No animation.
 *
 * With a stackId (stacked columns) segments are square and unlabeled by default, since the
 * radius and label belong to the whole stack; round or label the top segment in the chart.
 */
export function ChartBar({
  barType = 'value',
  color,
  getBarType,
  sampleKey,
  showValue,
  formatValue = formatCount,
  ...props
}: ChartBarProps) {
  const stacked = props.stackId != null;
  return (
    <Bar
      fill={color ?? BAR_FILL[barType]}
      shape={
        <ChartBarShape
          barType={barType}
          color={color}
          getBarType={getBarType}
          sampleKey={sampleKey}
          showValue={showValue ?? !stacked}
          rounded={!stacked}
          formatValue={formatValue}
        />
      }
      {...NO_ANIMATION}
      {...props}
    />
  );
}

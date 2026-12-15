'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Bar, type BarProps } from 'recharts';

import { cn } from '@/lib/utils';
import { COLOR, DATAVIZ, RADIUS, SPACE, STROKE, TYPOGRAPHY } from '@/styles/tokens';

import { CHART_GEOMETRY, NO_ANIMATION, inkFor, readNumber, type ChartInk } from './chart-config';
import { ChartHatch } from './hatch';
import { ChartSegmentHoverTarget } from './hover-target';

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
export type ChartStackLabelText = 'label-m-strong' | 'label-s-strong' | 'caption';

const LABEL_TEXT_CLASS: Record<ChartStackLabelText, string> = {
  'label-m-strong': 'text-ak-label-m-strong',
  // 던전 상세 309:101 stage bars (310:421): AK/Label/S-Strong.
  'label-s-strong': 'text-ak-label-s-strong',
  caption: 'text-ak-caption',
};

/** Line box of each label style: the chip is as tall as it (Figma chip py 0). */
const LABEL_LINE_HEIGHT: Record<ChartStackLabelText, number> = {
  'label-m-strong': TYPOGRAPHY.label.mStrong.lineHeight,
  'label-s-strong': TYPOGRAPHY.label.sStrong.lineHeight,
  caption: TYPOGRAPHY.caption.lineHeight,
};

const LABEL_FONT_SIZE: Record<ChartStackLabelText, number> = {
  'label-m-strong': TYPOGRAPHY.label.mStrong.fontSize,
  'label-s-strong': TYPOGRAPHY.label.sStrong.fontSize,
  caption: TYPOGRAPHY.caption.fontSize,
};

/**
 * About how wide a bold label is before it renders (em per character of Pretendard Bold): Hangul
 * 1, Latin letters and digits 0.6, a space 0.27, "%" 0.85. Only decides whether the longer label
 * fits, with room to spare, so it does not need to be exact.
 */
export function estimateLabelWidth(text: string, fontSize: number): number {
  return [...text].reduce((sum, char) => {
    if (/[\uAC00-\uD7A3]/.test(char)) return sum + fontSize;
    if (char === ' ') return sum + fontSize * 0.27;
    if (char === '%') return sum + fontSize * 0.85;
    return sum + fontSize * 0.6;
  }, 0);
}

interface StackSegmentStyle {
  dataKey?: string;
  ink: ChartInk;
  labelText: ChartStackLabelText;
  lowSample: boolean;
  showValue: boolean;
  narrowLabel: 'outside' | 'none';
  formatValue: (value: number) => string;
  formatWideValue?: (value: number) => string;
  /** Hover tooltip text from the value; undefined turns the hover target off. */
  formatTooltip?: (value: number) => string;
}

/** Chip padding left and right (Figma Value chip 1061:7658: space/4, radius/sm). */
const CHIP_PAD_X = SPACE['4'];

interface SegmentLabelProps {
  x: number;
  y: number;
  text: string;
  className: string;
  /** Low-sample: a bg/surface chip behind the text (Figma Value chip). */
  chip: boolean;
  lineHeight: number;
  /**
   * Chip height when it is not the line box (default `lineHeight`), e.g. 14 on an 18 bar (Figma
   * 1451:11206 B bars: "Label chip" 14 high, 2 under the bar's top).
   */
  chipHeight?: number;
}

/** Inside label, centered on (x, y); on a low-sample segment it sits in a bg/surface chip. */
export function SegmentLabel({
  x,
  y,
  text,
  className,
  chip,
  lineHeight,
  chipHeight = lineHeight,
}: SegmentLabelProps) {
  const ref = useRef<SVGTextElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    if (!chip) return undefined;
    const label = ref.current;
    if (!label) return undefined;
    const measure = () => setWidth(label.getComputedTextLength());
    measure();
    document.fonts.addEventListener('loadingdone', measure);
    return () => document.fonts.removeEventListener('loadingdone', measure);
  }, [chip, text]);
  return (
    <g>
      {chip && width > 0 && (
        <rect
          data-slot="value-chip"
          x={x - width / 2 - CHIP_PAD_X}
          y={y - chipHeight / 2}
          width={width + CHIP_PAD_X * 2}
          height={chipHeight}
          rx={RADIUS.sm}
          fill={COLOR.bg.surface}
        />
      )}
      <text
        ref={ref}
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        className={className}
      >
        {text}
      </text>
    </g>
  );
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
  formatWideValue,
  formatTooltip,
}: StackSegmentShapeProps) {
  // recharts 3 does not drop zero-width bars when a custom shape is set. A 0% segment at the
  // row end would otherwise count as the rightmost narrow one and draw a connector and "0%".
  if (width <= 0) return null;
  // The raw datum value, so labels read 63% even when the chart stacks with stackOffset="expand".
  const raw = dataKey ? readNumber(payload, dataKey) : undefined;
  const shown = raw ?? (Array.isArray(value) ? value[1] - value[0] : value);
  const cy = y + height / 2;
  const fits =
    width >= (lowSample ? CHART_GEOMETRY.stackChipMinWidth : CHART_GEOMETRY.stackLabelMinWidth);
  // Only the rightmost segment has free space past its end; a narrow middle segment's outside
  // label would sit on the next segment, so it gets no label.
  const rowEnd = (background?.x ?? 0) + (background?.width ?? 0);
  const isRightmost = background?.width == null || x + width >= rowEnd - 0.5;
  // Low-sample labels are text/primary in the chip whatever the ink (Figma 962:4181).
  const inkClass =
    ink === 'light' && !lowSample ? 'fill-ak-text-on-action' : 'fill-ak-text-primary';
  // The longer label (e.g. "101 이상 96%") when it fits with room for the chip and 8 each side.
  const labelFor = (share: number) => {
    if (!formatWideValue) return formatValue(share);
    const wide = formatWideValue(share);
    const room =
      estimateLabelWidth(wide, LABEL_FONT_SIZE[labelText]) + (CHIP_PAD_X + SPACE['8']) * 2;
    return width >= room ? wide : formatValue(share);
  };
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={fill} />
      {lowSample && <ChartHatch x={x} y={y} width={width} height={height} />}
      {showValue && shown != null && fits && (
        <SegmentLabel
          x={x + width / 2}
          y={cy}
          text={labelFor(shown)}
          className={cn(LABEL_TEXT_CLASS[labelText], inkClass)}
          chip={lowSample}
          lineHeight={LABEL_LINE_HEIGHT[labelText]}
        />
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
      {formatTooltip && shown != null && (
        <ChartSegmentHoverTarget
          x={x}
          y={y}
          width={width}
          height={height}
          value={formatTooltip(shown)}
        />
      )}
    </g>
  );
}

interface ChartStackSegmentProps extends Omit<
  BarProps,
  'shape' | 'fill' | 'radius' | 'label' | 'ref' | 'dataKey'
> {
  dataKey: string;
  /** Segment color, a DATAVIZ var (activity, seq-teal, seq-gold, ...). */
  fill: string;
  /** Figma Ink. Default from the fill: light text on seq-teal 5–6 and activity/combat, dark elsewhere. */
  ink?: ChartInk;
  /** Figma Show value: label centered in the segment. */
  showValue?: boolean;
  /** Inside label style, default 'label-m-strong' (Figma); 'caption' for sequential bars. */
  labelText?: ChartStackLabelText;
  /**
   * Figma Sample=Low (under 30 runs): Chart Part / Hatch Style=Subtle over the segment's own
   * color, and the value in a bg/surface chip as text/primary whatever the ink. Needs 40 wide
   * for the label (the chip is 4 wider on each side).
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
  /**
   * A longer label used instead when the segment is wide enough for it (estimated), e.g. the
   * bin and its share "101 이상 96%" (던전 상세 310:421). Narrower segments keep formatValue.
   */
  formatWideValue?: (value: number) => string;
  /**
   * Figma Hover Target Kind=Segment: hovering the segment outlines it and shows this text in a
   * Value tooltip above it, e.g. (v) => `수집 위주 ${v}%`. Omit for no hover target.
   */
  formatTooltip?: (value: number) => string;
}

/**
 * Figma Chart Part / Stack Segment (327:1140): one segment of a 100% stacked horizontal bar
 * (BarChart layout="vertical", height 36). No radius, no gap between segments. Width = share.
 * Variants: Ink=Dark|Light × Sample=Default|Low (hatch + value chip).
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
  formatWideValue,
  formatTooltip,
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
          formatWideValue={formatWideValue}
          formatTooltip={formatTooltip}
        />
      }
      {...NO_ANIMATION}
      {...props}
    />
  );
}

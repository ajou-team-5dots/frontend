'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import {
  ResponsiveContainer,
  Sankey,
  Tooltip,
  type SankeyLinkProps,
  type SankeyNodeProps,
  type TooltipContentProps,
} from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { cn } from '@/lib/utils';
import { COLOR, RADIUS, TYPOGRAPHY } from '@/styles/tokens';

import { formatCount, readNumber, vizTextClass, type ChartSeries } from '../parts/chart-config';
import { ChartContainer } from '../parts/chart-container';
import { ChartTooltipContent } from '../parts/tooltip';
import { ChartEmpty } from '../trend/chart-empty';

/** A state in the flow (column = steps from the start). */
export interface FlowNode {
  key: string;
  label: string;
  /** Category color (DATAVIZ var) for flows from (or, from a neutral node, into) this state. */
  color?: string;
  /** Start and hub states: label in AK/Label/S-Strong (Figma "입장 857런", "첫 교전 821"). */
  strong?: boolean;
}

export interface FlowLink {
  source: string;
  target: string;
  /** Runs; 0 is not drawn (issue #12). */
  value: number;
}

/** Plot height (Figma 326:1505 Plot 300). */
const PLOT_HEIGHT = 300;
/** Node width 8 (Figma 03.5 Spec 299:922). */
const NODE_WIDTH = 8;
/**
 * Space between nodes in a column (Figma 오타 판단: Spec 10 vs component 12–16). At 10 the
 * labels of thin end nodes (퇴장 18, 사망 13: 4–6 tall) overlap (Caption is 18 tall); 16 is the
 * Figma component's last column (space/16).
 */
const NODE_GAP = 16;
/** Flow opacity 55% (Figma 03.5 Spec; the component draws flows opaque). */
const FLOW_OPACITY = 0.55;
/** Flows under 2 thick are drawn 2 (Spec "작은 흐름"). */
const MIN_FLOW_WIDTH = 2;
/** Label 6 from its node; the white box pads 3 around the text (Figma). */
const LABEL_GAP = 6;
const BOX_PAD = 3;
/** Plot margins: start label on the left, end labels on the right, hub label on top. */
const MARGIN = {
  top: TYPOGRAPHY.caption.lineHeight + BOX_PAD * 2,
  right: 112,
  bottom: BOX_PAD,
  left: 96,
};

type LabelPlacement = 'left' | 'above' | 'right-top' | 'right-middle';

interface BoxedLabelProps {
  x: number;
  y: number;
  placement: LabelPlacement;
  strong: boolean;
  text: string;
}

const ANCHOR = {
  left: 'end',
  above: 'middle',
  'right-top': 'start',
  'right-middle': 'start',
} as const satisfies Record<LabelPlacement, 'start' | 'middle' | 'end'>;

/** Share of the text width left of the anchor point. */
const ANCHOR_SHIFT = { start: 0, middle: 0.5, end: 1 } as const;

/** Text top relative to the anchor y: above the node, at its top, or centered on it. */
const TOP_OFFSET: Record<LabelPlacement, (lineHeight: number) => number> = {
  left: (lineHeight) => -lineHeight / 2,
  above: (lineHeight) => -lineHeight - BOX_PAD,
  'right-top': () => BOX_PAD,
  'right-middle': (lineHeight) => -lineHeight / 2,
};

/** Node label on a white bg/surface box (radius/sm) so it reads over flows. */
function BoxedLabel({ x, y, placement, strong, text }: BoxedLabelProps) {
  const ref = useRef<SVGTextElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    setWidth(ref.current?.getComputedTextLength() ?? 0);
  }, [text]);
  const { lineHeight } = TYPOGRAPHY.caption;
  const anchor = ANCHOR[placement];
  const top = y + TOP_OFFSET[placement](lineHeight);
  const left = x - width * ANCHOR_SHIFT[anchor];
  return (
    <g pointerEvents="none">
      {width > 0 && (
        <rect
          x={left - BOX_PAD}
          y={top - BOX_PAD / 2}
          width={width + BOX_PAD * 2}
          height={lineHeight + BOX_PAD}
          rx={RADIUS.sm}
          fill={COLOR.bg.surface}
        />
      )}
      <text
        ref={ref}
        x={x}
        y={top}
        textAnchor={anchor}
        dominantBaseline="text-before-edge"
        className={cn(
          'fill-ak-text-primary',
          strong ? 'text-ak-label-s-strong' : 'text-ak-caption',
        )}
      >
        {text}
      </text>
    </g>
  );
}

interface NodeShapeProps extends Partial<SankeyNodeProps> {
  unit: string;
}

/** Node: 8 wide in text/primary (Spec), label placed by its role in the flow. */
function NodeShape({ x = 0, y = 0, width = 0, height = 0, payload, unit }: NodeShapeProps) {
  if (!payload) return null;
  const node = payload as typeof payload & FlowNode;
  // recharts: sourceLinks = flows into this node, targetLinks = flows out of it.
  const isStart = !node.sourceLinks?.length;
  const hasNext = Boolean(node.targetLinks?.length);
  const value = formatCount(Number(node.value ?? 0));
  let placement: LabelPlacement = 'right-middle';
  let lx = x + width + LABEL_GAP;
  let ly = y + height / 2;
  if (isStart) {
    placement = 'left';
    lx = x - LABEL_GAP;
  } else if (node.strong) {
    placement = 'above';
    lx = x + width / 2;
    ly = y;
  } else if (hasNext) {
    placement = 'right-top';
    ly = y;
  }
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={COLOR.text.primary} />
      <BoxedLabel
        x={lx}
        y={ly}
        placement={placement}
        strong={Boolean(node.strong) || isStart}
        text={`${node.label} ${value}${isStart ? unit : ''}`}
      />
    </g>
  );
}

const readText = (node: unknown, key: string): string | undefined => {
  if (typeof node !== 'object' || node === null) return undefined;
  const value: unknown = Reflect.get(node, key);
  return typeof value === 'string' ? value : undefined;
};

/** Flow color: the source state's category; from a neutral state, the target's (Figma). */
function flowColor(source: unknown, target: unknown): string {
  return readText(source, 'color') ?? readText(target, 'color') ?? COLOR.text.primary;
}

/** Flow band: horizontal cubic curve, at least 2 thick, 55% opacity. */
function LinkShape({
  sourceX = 0,
  sourceY = 0,
  sourceControlX = 0,
  targetX = 0,
  targetY = 0,
  targetControlX = 0,
  linkWidth = 0,
  payload,
}: Partial<SankeyLinkProps>) {
  if (!payload) return null;
  return (
    <path
      d={`M${sourceX},${sourceY}C${sourceControlX},${sourceY} ${targetControlX},${targetY} ${targetX},${targetY}`}
      fill="none"
      stroke={flowColor(payload.source, payload.target)}
      strokeOpacity={FLOW_OPACITY}
      strokeWidth={Math.max(linkWidth, MIN_FLOW_WIDTH)}
    />
  );
}

/** A drawn state with its runs (the larger of flows in and out). */
interface ShownNode extends FlowNode {
  total: number;
}

interface FlowTooltipProps extends Partial<TooltipContentProps> {
  /** Drawn states with their totals (for the share of the source). */
  nodes: readonly ShownNode[];
  unit: string;
  days?: number;
}

/** Hover: from → to, runs, share of the source, daily average (Spec 상호작용 + issue #12). */
function FlowTooltip({ active, payload, nodes, unit, days }: FlowTooltipProps) {
  // Sankey tooltip entries wrap the link (or node) once more: payload[0].payload.payload.
  const entry: unknown = payload?.[0]?.payload;
  const item: unknown =
    typeof entry === 'object' && entry !== null ? Reflect.get(entry, 'payload') : undefined;
  if (!active || typeof item !== 'object' || item === null) return null;
  const value = readNumber(item, 'value') ?? 0;
  const find = (node: unknown) => nodes.find((shown) => shown.key === readText(node, 'key'));
  const source = find(Reflect.get(item, 'source'));
  const target = find(Reflect.get(item, 'target'));
  const isLink = source != null && target != null;
  const color = isLink ? flowColor(source, target) : COLOR.text.primary;
  const rows = [
    { key: 'runs', label: '런 수', value: `${formatCount(value)}${unit}` },
    ...(isLink
      ? [
          {
            key: 'share',
            label: `${source.label} 중 비율`,
            value: `${((value / (source.total || 1)) * 100).toFixed(1)}%`,
          },
        ]
      : []),
    ...(days
      ? [
          {
            key: 'daily',
            label: '일평균',
            value: `${(value / days).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}${unit}`,
          },
        ]
      : []),
  ].map((row) => ({ ...row, color, marker: 'bar' as const }));
  const title = isLink ? `${source.label} → ${target.label}` : (readText(item, 'label') ?? '');
  return <ChartTooltipContent title={title} rows={rows} />;
}

interface SankeyChartProps {
  /** Accessible name of the chart, e.g. "첫 교전 전후의 플레이 흐름". */
  label: string;
  /** States, in top-to-bottom order within each column. */
  nodes: readonly FlowNode[];
  links: readonly FlowLink[];
  /** Legend items (flow categories), left to right. */
  legend: readonly ChartSeries[];
  /** Unit of the runs, "857런". */
  unit?: string;
  /** Days in the period; the tooltip then shows the daily average (issue #12). */
  days?: number;
}

/**
 * Figma Chart / 구성 / 생키(흐름) (326:1505), drawn by recharts Sankey: states as 8-wide
 * text/primary nodes in time order left to right, flows as bands whose thickness is runs, in
 * the source state's category color at 55% (from a neutral state, the target's). Labels sit on
 * white boxes; hover shows from → to, runs, share and daily average. Flows of 0 runs and states
 * left without flows are not drawn. A screen-reader list repeats every flow.
 */
export function SankeyChart({ label, nodes, links, legend, unit = '런', days }: SankeyChartProps) {
  const shownLinks = links.filter((link) => link.value > 0);
  const usedKeys = new Set(shownLinks.flatMap((link) => [link.source, link.target]));
  const sum = (key: string, end: 'source' | 'target') =>
    shownLinks.reduce((total, link) => total + (link[end] === key ? link.value : 0), 0);
  const shownNodes: ShownNode[] = nodes
    .filter((node) => usedKeys.has(node.key))
    .map((node) => ({
      ...node,
      total: Math.max(sum(node.key, 'source'), sum(node.key, 'target')),
    }));
  const indexOf = new Map(shownNodes.map((node, i) => [node.key, i]));
  const byKey = new Map(shownNodes.map((node) => [node.key, node]));
  const data = {
    nodes: shownNodes.map((node) => ({ ...node, name: node.label })),
    links: shownLinks.map((link) => ({
      source: indexOf.get(link.source) ?? 0,
      target: indexOf.get(link.target) ?? 0,
      value: link.value,
    })),
  };
  return (
    <ChartContainer config={{}} label={label} className="flex flex-col gap-ak-16">
      <div className="flex flex-wrap gap-x-ak-16 gap-y-ak-8">
        {legend.map((item) => (
          <LegendItem
            key={item.label}
            label={item.label}
            shape={item.marker ?? 'bar'}
            markerClassName={vizTextClass(item.color)}
          />
        ))}
      </div>
      {shownLinks.length === 0 ? (
        <ChartEmpty height={PLOT_HEIGHT} />
      ) : (
        <ResponsiveContainer width="100%" height={PLOT_HEIGHT}>
          <Sankey
            data={data}
            align="left"
            verticalAlign="top"
            sort={false}
            nodeWidth={NODE_WIDTH}
            nodePadding={NODE_GAP}
            margin={MARGIN}
            node={<NodeShape unit={unit} />}
            link={<LinkShape />}
          >
            <Tooltip
              isAnimationActive={false}
              content={<FlowTooltip nodes={shownNodes} unit={unit} days={days} />}
            />
          </Sankey>
        </ResponsiveContainer>
      )}
      <ul className="sr-only">
        {shownLinks.map((link) => (
          <li key={`${link.source}-${link.target}`}>
            {`${byKey.get(link.source)?.label ?? ''} → ${byKey.get(link.target)?.label ?? ''} ${formatCount(link.value)}${unit}`}
          </li>
        ))}
      </ul>
    </ChartContainer>
  );
}

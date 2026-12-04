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

import {
  CHART_GEOMETRY,
  formatCount,
  readNumber,
  vizTextClass,
  type ChartSeries,
} from '../parts/chart-config';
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
/** Label 6 from its node (sideways, and from the hub label's bottom to its node). */
const LABEL_GAP = 6;
/** The white label box pads 3 left and right and 1 above and below (20 tall, Figma). */
const BOX_PAD_X = 3;
const BOX_PAD_Y = 1;
/** A middle-column label's text top sits 5 below its node's top (Figma 326:1505). */
const RIGHT_TOP_INSET = 5;
/** Figma 326:1505 frame width and node columns at that width (left edges): 96 · 300 · 470 · 600. */
const FIGMA_WIDTH = 700;
const FIGMA_COLUMNS = [96, 300, 470, 600];
const FIGMA_SPAN = FIGMA_COLUMNS[FIGMA_COLUMNS.length - 1] - FIGMA_COLUMNS[0];
/** Each column's place between the first and last column (0 … 1), for 4-column flows. */
const COLUMN_STOPS = FIGMA_COLUMNS.map((x) => (x - FIGMA_COLUMNS[0]) / FIGMA_SPAN);
/**
 * Plot margins: start label on the left (first column at 96), last column at 600 (700 − 600 −
 * node 8 = 92 right; end labels run past it as in Figma), the hub label and its box on top
 * (line + 6 + box padding 1 = 25), and half a label line plus its box padding at the bottom,
 * so every label box stays inside the 300 plot.
 */
const MARGIN = {
  top: TYPOGRAPHY.caption.lineHeight + LABEL_GAP + BOX_PAD_Y,
  right: FIGMA_WIDTH - FIGMA_COLUMNS[FIGMA_COLUMNS.length - 1] - NODE_WIDTH,
  bottom: CHART_GEOMETRY.captionHalfLine + BOX_PAD_Y,
  left: FIGMA_COLUMNS[0],
};

/** Where recharts put a node (x without margin) and its column. */
interface ColumnNode {
  x?: number;
  depth?: number;
}

/**
 * recharts spaces columns evenly; Figma puts the 4 columns at 96 · 300 · 470 · 600. Returns the
 * node's x (without margin) moved to the Figma column, keeping the plot's scale. Other column
 * counts stay evenly spaced.
 */
function columnX(node: ColumnNode, maxDepth: number): number {
  const x = node.x ?? 0;
  const depth = node.depth ?? 0;
  if (depth === 0 || maxDepth !== COLUMN_STOPS.length - 1) return x;
  const span = (x * maxDepth) / depth;
  return COLUMN_STOPS[depth] * span;
}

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

/** Text line top relative to the anchor y: above the node, at its top, or centered on it. */
const TOP_OFFSET: Record<LabelPlacement, (lineHeight: number) => number> = {
  left: (lineHeight) => -lineHeight / 2,
  above: (lineHeight) => -lineHeight - LABEL_GAP,
  'right-top': () => RIGHT_TOP_INSET,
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
          data-label-box={placement}
          x={left - BOX_PAD_X}
          y={top - BOX_PAD_Y}
          width={width + BOX_PAD_X * 2}
          height={lineHeight + BOX_PAD_Y * 2}
          rx={RADIUS.sm}
          fill={COLOR.bg.surface}
        />
      )}
      {/* Centered on the 18 line box, like the parts' axis labels (captionHalfLine). */}
      <text
        ref={ref}
        x={x}
        y={top + CHART_GEOMETRY.captionHalfLine}
        textAnchor={anchor}
        dominantBaseline="central"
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
  maxDepth: number;
}

/** Node: 8 wide in text/primary (Spec), label placed by its role in the flow. */
function NodeShape({
  x: rechartsX = 0,
  y = 0,
  width = 0,
  height = 0,
  payload,
  unit,
  maxDepth,
}: NodeShapeProps) {
  if (!payload) return null;
  const node = payload as typeof payload & FlowNode;
  const x = rechartsX - (node.x ?? 0) + columnX(node, maxDepth);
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
      <rect
        data-sankey-node={node.key}
        x={x}
        y={y}
        width={width}
        height={height}
        fill={COLOR.text.primary}
      />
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

interface LinkShapeProps extends Partial<SankeyLinkProps> {
  maxDepth: number;
}

/**
 * Flow band: horizontal cubic curve (control points halfway, recharts linkCurvature 0.5), at
 * least 2 thick, 55% opacity. Ends follow the nodes to the Figma columns.
 */
function LinkShape({
  sourceX: rechartsSourceX = 0,
  sourceY = 0,
  targetX: rechartsTargetX = 0,
  targetY = 0,
  linkWidth = 0,
  payload,
  maxDepth,
}: LinkShapeProps) {
  if (!payload) return null;
  const sourceX = rechartsSourceX - (payload.source.x ?? 0) + columnX(payload.source, maxDepth);
  const targetX = rechartsTargetX - (payload.target.x ?? 0) + columnX(payload.target, maxDepth);
  const controlX = (sourceX + targetX) / 2;
  return (
    <path
      d={`M${sourceX},${sourceY}C${controlX},${sourceY} ${controlX},${targetY} ${targetX},${targetY}`}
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
 * left without flows are not drawn, nor flows naming a state missing from `nodes`. A
 * screen-reader list repeats every flow.
 */
export function SankeyChart({ label, nodes, links, legend, unit = '런', days }: SankeyChartProps) {
  // Draw only flows with runs between two given states. A flow naming an unknown state would
  // otherwise fall back to index 0 (the start) and skew its totals and tooltip shares.
  const knownKeys = new Set(nodes.map((node) => node.key));
  const shownLinks = links.filter(
    (link) => link.value > 0 && knownKeys.has(link.source) && knownKeys.has(link.target),
  );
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
  // Column of each state (longest path from a start, as recharts with align="left").
  const depth = new Map(shownNodes.map((node) => [node.key, 0]));
  shownNodes.forEach(() => {
    shownLinks.forEach((link) => {
      depth.set(
        link.target,
        Math.max(depth.get(link.target) ?? 0, (depth.get(link.source) ?? 0) + 1),
      );
    });
  });
  const maxDepth = Math.max(0, ...depth.values());
  const data = {
    nodes: shownNodes.map((node) => ({ ...node, name: node.label })),
    links: shownLinks.flatMap((link) => {
      const source = indexOf.get(link.source);
      const target = indexOf.get(link.target);
      return source == null || target == null ? [] : [{ source, target, value: link.value }];
    }),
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
            node={<NodeShape unit={unit} maxDepth={maxDepth} />}
            link={<LinkShape maxDepth={maxDepth} />}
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

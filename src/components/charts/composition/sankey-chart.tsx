'use client';

import { useId } from 'react';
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
import { DATAVIZ, SPACE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import { formatCount, readNumber, vizTextClass, type ChartSeries } from '../parts/chart-config';
import { ChartContainer } from '../parts/chart-container';
import { ChartTooltipContent } from '../parts/tooltip';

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

/**
 * Figma 326:1505: column heads (44: head 18 + summary 22 under it) and 16, then the Plot (308).
 * All of it is one svg so the heads line up with the node columns.
 */
const HEAD_HEIGHT = 44;
const HEAD_GAP = SPACE['16'];
const PLOT_HEIGHT = 308;
/** Summary line (교전 경험 %) top: under the column head (18) and 2 (Figma y 20). */
const SUMMARY_TOP = TYPOGRAPHY.caption.lineHeight + SPACE['2'];
/**
 * Node width 6 in viz/sankey-legacy/baseline (Figma #25 rule). Until the sankey is redesigned it
 * keeps the colors from before the 12-15 palette (viz/sankey-legacy, tokens.json).
 */
const NODE_WIDTH = SPACE['6'];
/** Space between nodes in a column: Figma 12.3 between stacked nodes → space/12. */
const NODE_GAP = SPACE['12'];
/** Flows under 2 thick are drawn 2 (Spec "작은 흐름"). */
const MIN_FLOW_WIDTH = 2;
/** Label 8 from its node (Figma 1st column ends 8 left of it, others start 8 right of it). */
const LABEL_GAP = SPACE['8'];
/**
 * The flow turns from viz/sankey-legacy/baseline to its category color over its first (last) 75%.
 */
const GRADIENT_STOP = 0.75;
/** Figma 326:1505 frame width and node columns at that width (left edges): 73 · 277 · 447 · 577. */
const FIGMA_WIDTH = 700;
const FIGMA_COLUMNS = [73, 277, 447, 577];
const FIGMA_SPAN = FIGMA_COLUMNS[FIGMA_COLUMNS.length - 1] - FIGMA_COLUMNS[0];
/** Each column's place between the first and last column (0 … 1), for 4-column flows. */
const COLUMN_STOPS = FIGMA_COLUMNS.map((x) => (x - FIGMA_COLUMNS[0]) / FIGMA_SPAN);
/** First node top inside the Plot (Figma 12.3 → 12). */
const PLOT_TOP = SPACE['12'];
/** Plot bottom: the lowest node ends 2 above the Plot's bottom (Figma 306 of 308). */
const PLOT_BOTTOM = SPACE['2'];

/**
 * layout="detail" (던전 상세 309:101, Chart · 첫 교전 전후의 플레이 흐름 312:500): legend 12 above
 * the column heads (44), heads 12 above a Plot of 340 that always keeps the line for the 0-run
 * states under the last column, so the section keeps its height (Figma 486 with the header).
 */
const DETAIL_GAP = SPACE['12'];
const DETAIL_PLOT_HEIGHT = 340;

export type SankeyLayout = 'compact' | 'detail';

/** Where recharts put a node (x without margin) and its column. */
interface ColumnNode {
  x?: number;
  depth?: number;
}

/**
 * recharts spaces columns evenly; Figma puts the 4 columns at 73 · 277 · 447 · 577. Returns the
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

/** Per column: its head and the key of its first (top) node, which draws the head. */
interface ColumnHead {
  firstKey: string;
  text?: string;
}

/** Drawn once, by the hub node: "교전 경험 100%" and " · 50 / 50런" (Figma 1073:18021). */
interface FlowSummary {
  share: string;
  detail: string;
}

interface NodeShapeProps extends Partial<SankeyNodeProps> {
  unit: string;
  maxDepth: number;
  heads: ReadonlyMap<number, ColumnHead>;
  summary?: FlowSummary;
  /** States of the last column with 0 runs, written under its last node (Figma 1073:18015). */
  zeroCaption?: string;
  lastKey?: string;
}

/**
 * Node: 6 wide in viz/sankey-legacy/baseline. Label without a box: the start column's left of the
 * node (AK/Label/M-Strong), every other one right of it, centered on it (hub AK/Label/M-Strong, the
 * rest AK/Label/S). The top node of a column also draws the column head (AK/Label/S-Strong,
 * viz/sankey-legacy/text-secondary, left edge on the node).
 */
function NodeShape({
  x: rechartsX = 0,
  y = 0,
  width = 0,
  height = 0,
  payload,
  unit,
  maxDepth,
  heads,
  summary,
  zeroCaption,
  lastKey,
}: NodeShapeProps) {
  if (!payload) return null;
  const node = payload as typeof payload & FlowNode;
  const x = rechartsX - (node.x ?? 0) + columnX(node, maxDepth);
  // recharts: sourceLinks = flows into this node, targetLinks = flows out of it.
  const isStart = !node.sourceLinks?.length;
  const strong = Boolean(node.strong) || isStart;
  const head = heads.get(node.depth ?? 0);
  const cy = y + height / 2;
  const labelX = isStart ? x - LABEL_GAP : x + width + LABEL_GAP;
  return (
    <g>
      <rect
        data-sankey-node={node.key}
        x={x}
        y={y}
        width={width}
        height={height}
        fill={DATAVIZ.sankeyLegacy.baseline}
      />
      <text
        data-sankey-label={node.key}
        x={labelX}
        y={cy}
        textAnchor={isStart ? 'end' : 'start'}
        dominantBaseline="central"
        className={cn(
          'pointer-events-none fill-ak-viz-sankey-legacy-text-primary',
          strong ? 'text-ak-label-m-strong' : 'text-ak-label-s',
        )}
      >
        {`${node.label} ${formatCount(Number(node.value ?? 0))}${unit}`}
      </text>
      {head?.text && head.firstKey === node.key && (
        <text
          data-sankey-head={node.depth}
          x={x}
          y={TYPOGRAPHY.caption.lineHeight / 2}
          dominantBaseline="central"
          className="fill-ak-viz-sankey-legacy-text-secondary text-ak-label-s-strong"
        >
          {head.text}
        </text>
      )}
      {summary && node.strong && !isStart && (
        <text
          data-sankey-summary
          x={x}
          y={SUMMARY_TOP + TYPOGRAPHY.label.lStrong.lineHeight / 2}
          dominantBaseline="central"
        >
          <tspan className="fill-ak-viz-sankey-legacy-text-primary text-ak-label-l-strong">
            {summary.share}
          </tspan>
          <tspan
            dx={SPACE['6']}
            className="fill-ak-viz-sankey-legacy-text-secondary text-ak-caption"
          >
            {summary.detail}
          </tspan>
        </text>
      )}
      {zeroCaption && lastKey === node.key && (
        <text
          data-sankey-zero
          x={labelX}
          // Right under the last label's line box (Figma 오타 판단: its 290 overlaps that box).
          y={cy + TYPOGRAPHY.label.s.lineHeight / 2 + TYPOGRAPHY.caption.lineHeight / 2}
          dominantBaseline="central"
          className="pointer-events-none fill-ak-viz-sankey-legacy-text-tertiary text-ak-caption"
        >
          {zeroCaption}
        </text>
      )}
    </g>
  );
}

const readText = (node: unknown, key: string): string | undefined => {
  if (typeof node !== 'object' || node === null) return undefined;
  const value: unknown = Reflect.get(node, key);
  return typeof value === 'string' ? value : undefined;
};

/** Flow color: the category of its colored end (the source's when both are colored). */
function flowColor(source: unknown, target: unknown): string {
  return readText(source, 'color') ?? readText(target, 'color') ?? DATAVIZ.sankeyLegacy.baseline;
}

interface LinkShapeProps extends Partial<SankeyLinkProps> {
  maxDepth: number;
}

/**
 * Flow band (filled, opaque): horizontal cubic curves (control points halfway, recharts
 * linkCurvature 0.5), at least 2 thick. Gradient along it: viz/sankey-legacy/baseline at the
 * neutral end (start, hub) to the category color 75% along, as Figma (stops bound to variables).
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
  const id = `ak-flow-${useId().replace(/[^\w-]/g, '')}`;
  if (!payload) return null;
  const sourceX = rechartsSourceX - (payload.source.x ?? 0) + columnX(payload.source, maxDepth);
  const targetX = rechartsTargetX - (payload.target.x ?? 0) + columnX(payload.target, maxDepth);
  const controlX = (sourceX + targetX) / 2;
  const half = Math.max(linkWidth, MIN_FLOW_WIDTH) / 2;
  const sourceColor = readText(payload.source, 'color');
  const targetColor = readText(payload.target, 'color');
  const color = flowColor(payload.source, payload.target);
  // Colored source into a neutral target: color first, baseline at the end; otherwise reverse.
  const stops =
    sourceColor && !targetColor
      ? [
          { offset: 1 - GRADIENT_STOP, color },
          { offset: 1, color: DATAVIZ.sankeyLegacy.baseline },
        ]
      : [
          { offset: 0, color: sourceColor ? color : DATAVIZ.sankeyLegacy.baseline },
          { offset: GRADIENT_STOP, color },
        ];
  return (
    <g>
      <defs>
        <linearGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          x1={sourceX}
          x2={targetX}
          y1={0}
          y2={0}
        >
          {stops.map((stop) => (
            <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
          ))}
        </linearGradient>
      </defs>
      <path
        data-sankey-flow
        d={[
          `M${sourceX},${sourceY - half}`,
          `C${controlX},${sourceY - half} ${controlX},${targetY - half} ${targetX},${targetY - half}`,
          `L${targetX},${targetY + half}`,
          `C${controlX},${targetY + half} ${controlX},${sourceY + half} ${sourceX},${sourceY + half}`,
          'Z',
        ].join('')}
        fill={`url(#${id})`}
      />
    </g>
  );
}

/** A drawn state with its runs (the larger of flows in and out). */
interface ShownNode extends FlowNode {
  total: number;
}

interface FlowTooltipProps extends Partial<TooltipContentProps> {
  nodes: readonly ShownNode[];
  unit: string;
  days?: number;
}

/** Hover a flow: "출발 → 도착", the period's runs and the daily average (Figma 326:1505 note). */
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
  const color = isLink ? flowColor(source, target) : DATAVIZ.sankeyLegacy.baseline;
  const rows = [
    ...(days
      ? [
          {
            key: 'daily',
            label: '일평균',
            value: `${(value / days).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}${unit}`,
          },
        ]
      : []),
    { key: 'runs', label: '조회 기간 합계', value: `${formatCount(value)}${unit}` },
  ].map((row) => ({ ...row, color, marker: 'bar' as const }));
  const title = isLink ? `${source.label} → ${target.label}` : (readText(item, 'label') ?? '');
  return <ChartTooltipContent title={title} rows={rows} />;
}

interface SankeyChartProps {
  /** Accessible name of the chart, e.g. "첫 교전 전후의 플레이 흐름". */
  label: string;
  /** 'compact' (default) = the 326:1505 component; 'detail' = the 던전 상세 frame (312:500). */
  layout?: SankeyLayout;
  /** States, in top-to-bottom order within each column. */
  nodes: readonly FlowNode[];
  /** Runs per flow over the query period (band thickness and node numbers). */
  links: readonly FlowLink[];
  /** Legend items (flow categories), left to right. */
  legend: readonly ChartSeries[];
  /** Heads over the node columns, left to right (AK/Label/S-Strong, legacy text-secondary). */
  columns?: readonly string[];
  /**
   * Summary under the hub column's head: "<summaryLabel> <hub ÷ start>%" and " · hub / start
   * 런" (Figma 1073:18021, e.g. "교전 경험 100% · 50 / 50런"). Empty string: none.
   */
  summaryLabel?: string;
  /** Unit of the runs, "50런". */
  unit?: string;
  /** Days in the period; hovering a flow then shows its daily average. */
  days?: number;
}

/**
 * Figma Chart / 구성 / 생키(흐름) (326:1505), drawn by recharts Sankey: column heads over the
 * node columns (73 · 277 · 447 · 577 at 700) with the engagement summary under the hub's, states
 * as 6-wide viz/sankey-legacy/baseline nodes, flows as opaque bands whose thickness is the period's runs,
 * shading from viz/sankey-legacy/baseline at the start/hub end to their category color 75% along. Labels
 * without boxes: the start column's left of its node, the rest right of theirs. States of the
 * last column with 0 runs are written under it in legacy text-tertiary, so every legend item shows.
 * Hover a flow: from → to, daily average and the period's runs. Flows naming a state missing
 * from `nodes` are dropped. A screen-reader list repeats every flow.
 */
export function SankeyChart({
  label,
  nodes,
  links,
  legend,
  columns = ['입장', '첫 교전 전 행동', '첫 교전', '첫 교전 후 첫 행동'],
  summaryLabel = '교전 경험',
  unit = '런',
  days,
  layout = 'compact',
}: SankeyChartProps) {
  // Draw only flows with runs between two given states. A flow naming an unknown state would
  // otherwise fall back to index 0 (the start) and skew its totals.
  const knownKeys = new Set(nodes.map((node) => node.key));
  const known = links.filter((link) => knownKeys.has(link.source) && knownKeys.has(link.target));
  const shownLinks = known.filter((link) => link.value > 0);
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
  const byKey = new Map(nodes.map((node) => [node.key, node]));
  // Column of each state (longest path from a start, as recharts with align="left").
  const depth = new Map(nodes.map((node) => [node.key, 0]));
  nodes.forEach(() => {
    known.forEach((link) => {
      depth.set(
        link.target,
        Math.max(depth.get(link.target) ?? 0, (depth.get(link.source) ?? 0) + 1),
      );
    });
  });
  const maxDepth = Math.max(0, ...shownNodes.map((node) => depth.get(node.key) ?? 0));
  const heads = new Map<number, ColumnHead>();
  shownNodes.forEach((node) => {
    const column = depth.get(node.key) ?? 0;
    if (!heads.has(column)) heads.set(column, { firstKey: node.key, text: columns[column] });
  });
  const lastColumn = shownNodes.filter((node) => (depth.get(node.key) ?? 0) === maxDepth);
  // Last-column states whose every flow is 0 runs.
  const zeroNodes = nodes.filter(
    (node) =>
      !usedKeys.has(node.key) &&
      (depth.get(node.key) ?? 0) === maxDepth &&
      known.some((link) => link.target === node.key),
  );
  const zeroCaption = zeroNodes.map((node) => `${node.label} 0${unit}`).join(' · ') || undefined;
  const start = shownNodes.find((node) => (depth.get(node.key) ?? 0) === 0);
  const hub = shownNodes.find((node) => node.strong && (depth.get(node.key) ?? 0) > 0);
  const summary: FlowSummary | undefined =
    summaryLabel && start && hub && start.total > 0
      ? {
          share: `${summaryLabel} ${Math.round((hub.total / start.total) * 100)}%`,
          detail: `· ${formatCount(hub.total)} / ${formatCount(start.total)}${unit}`,
        }
      : undefined;
  const detail = layout === 'detail';
  const headGap = detail ? DETAIL_GAP : HEAD_GAP;
  const captionRoom = detail || zeroCaption ? TYPOGRAPHY.caption.lineHeight : 0;
  const top = HEAD_HEIGHT + headGap + PLOT_TOP;
  const bottom = PLOT_BOTTOM + captionRoom;
  const height = detail
    ? HEAD_HEIGHT + headGap + DETAIL_PLOT_HEIGHT
    : HEAD_HEIGHT + headGap + PLOT_HEIGHT + captionRoom;
  const margin = {
    top,
    right: FIGMA_WIDTH - FIGMA_COLUMNS[FIGMA_COLUMNS.length - 1] - NODE_WIDTH,
    bottom,
    left: FIGMA_COLUMNS[0],
  };
  const data = {
    nodes: shownNodes.map((node) => ({ ...node, name: node.label })),
    links: shownLinks.flatMap((link) => {
      const source = indexOf.get(link.source);
      const target = indexOf.get(link.target);
      return source == null || target == null ? [] : [{ source, target, value: link.value }];
    }),
  };
  return (
    <ChartContainer
      config={{}}
      label={label}
      className={cn('flex flex-col', detail ? 'gap-ak-12' : 'gap-ak-16')}
    >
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
        <EmptyState height={PLOT_HEIGHT} />
      ) : (
        <ResponsiveContainer width="100%" height={height}>
          <Sankey
            data={data}
            align="left"
            verticalAlign="top"
            sort={false}
            nodeWidth={NODE_WIDTH}
            nodePadding={NODE_GAP}
            margin={margin}
            node={
              <NodeShape
                unit={unit}
                maxDepth={maxDepth}
                heads={heads}
                summary={summary}
                zeroCaption={zeroCaption}
                lastKey={lastColumn.at(-1)?.key}
              />
            }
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
        {summary && <li>{`${summary.share} ${summary.detail}`}</li>}
        {shownLinks.map((link) => (
          <li key={`${link.source}-${link.target}`}>
            {`${byKey.get(link.source)?.label ?? ''} → ${byKey.get(link.target)?.label ?? ''} ${formatCount(link.value)}${unit}`}
          </li>
        ))}
        {zeroCaption && <li>{zeroCaption}</li>}
      </ul>
    </ChartContainer>
  );
}

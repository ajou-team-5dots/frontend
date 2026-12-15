'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';

import { EmptyState } from '@/components/feedback/state-panel';
import { DATAVIZ, SPACE, TYPOGRAPHY } from '@/styles/tokens';

import { formatCount } from '../parts/chart-config';
import { ChartContainer } from '../parts/chart-container';
import { estimateLabelWidth } from '../parts/stack-segment';
import { ChartTooltipContent } from '../parts/tooltip';
import {
  bandPath,
  changePoints,
  edgePath,
  FLOW_GEOMETRY,
  formatPoints,
  layoutFlow,
  roundPoints,
  type LaidLink,
  type LaidNode,
} from './sankey-layout';

/** A state in the flow (column = steps from the start). */
export interface FlowNode {
  key: string;
  label: string;
}

export interface FlowLink {
  source: string;
  target: string;
  /** Runs in the view (A). */
  value: number;
  /** Runs in the compare period (B); leave it out on every flow when there is no B. */
  compareValue?: number;
}

/** Figma 1451:11350: column heads 44 (head 18, summary from 20), 12, then the Plot (352). */
const HEAD_HEIGHT = 44;
const HEAD_GAP = SPACE['12'];
const SUMMARY_TOP = TYPOGRAPHY.caption.lineHeight + SPACE['2'];
/** Edges of the A−B part: 1.25 (Figma), the fall's dashed 6 · 4. */
const EDGE_WIDTH = 1.25;
const FALL_DASH = '6 4';
/** Legend swatch of the fall: dashed 2.5 · 1.5 (Figma Legend Item 1451:11277). */
const LEGEND_FALL_DASH = '2.5 1.5';
/** Label offsets from the node (Figma 1451:11350). */
/** 10 from the node (Figma): no space token, so 8 + 2. */
const START_LABEL_GAP = SPACE['8'] + SPACE['2'];
const INSIDE_LABEL_X = SPACE['20'];
const INSIDE_LABEL_Y = SPACE['16'];
const UNDER_LABEL_Y = SPACE['4'];
/** Name (AK/Label/M-Strong) + share line (AK/Label/S) inside a flow, and room under them. */
const INSIDE_LABEL_HEIGHT = TYPOGRAPHY.label.mStrong.lineHeight + TYPOGRAPHY.label.s.lineHeight;
const INSIDE_LABEL_ROOM = SPACE['4'];
/**
 * Steps of a first-fight-before label, by the part of its flow out it sits in. Two lines need the
 * offset 16 + the two lines 40 (20 + 20) + 4 under them = 60; one line "name A% / %p" needs its
 * line height, 20. Thinner than that the label would sit on the A−B edge: none, the flow's
 * tooltip has it.
 */
const INSIDE_TWO_LINES = INSIDE_LABEL_Y + INSIDE_LABEL_HEIGHT + INSIDE_LABEL_ROOM;
const INSIDE_ONE_LINE = TYPOGRAPHY.label.mStrong.lineHeight;

type InsideStep = 'two' | 'one' | 'none';

function insideStep(room: number): InsideStep {
  if (room >= INSIDE_TWO_LINES) return 'two';
  if (room >= INSIDE_ONE_LINE) return 'one';
  return 'none';
}

/** Where a first-fight-before label goes: its step, the part of the flow and that part's span. */
interface InsidePlace {
  step: InsideStep;
  part: 'base' | 'rise';
  top: number;
  room: number;
}

/**
 * The teal (A part) holds the label while it has a line's room. Under that, a rise (A over B) is
 * A's too, so the label steps by the rise's thickness and sits in its middle; a fall (B's part)
 * does not take it.
 */
function insidePlace(out: LaidLink | undefined): InsidePlace {
  if (!out) return { step: 'none', part: 'base', top: 0, room: 0 };
  if (out.base >= INSIDE_ONE_LINE || out.extra?.kind !== 'rise') {
    return { step: insideStep(out.base), part: 'base', top: out.y0, room: out.base };
  }
  const room = out.extra.thickness;
  return { step: insideStep(room), part: 'rise', top: out.y0 + out.base, room };
}
const HUB_LABEL_X = SPACE['8'];
const HUB_LABEL_Y = SPACE['6'];
const END_LABEL_GAP = SPACE['8'] + SPACE['2'];
/** %p column: 20 after the widest last-column label (Figma 1481 = 1373 + 87 + 21). */
const POINTS_GAP = SPACE['20'];
/** Tooltip marker of the %p row by its sign. */
const CHANGE_COLOR: Record<number, string> = {
  1: DATAVIZ.change.increase3,
  0: DATAVIZ.diverging.neutralInk,
  [-1]: DATAVIZ.change.decrease3,
};

/** Width of the chart's box, measured after mount (0 before: the plot waits, its box holds). */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

const percent = (share: number) => `${Math.round(share)}%`;

/** Legend Item (Figma 291:114) with the flow's own swatches: Marker 12, shape 10, radius 2. */
function FlowLegendItem({ label, swatch }: { label: string; swatch: 'a' | 'rise' | 'fall' }) {
  const id = `ak-flow-legend-${useId().replace(/[^\w-]/g, '')}`;
  // Stroke inside the 10 square (Figma strokeAlign INSIDE): the path sits half the width in.
  const inset = 1 + EDGE_WIDTH / 2;
  return (
    <span
      data-flow-legend={swatch}
      className="inline-flex items-center gap-ak-6 text-ak-body-s whitespace-nowrap text-ak-text-secondary"
    >
      <svg aria-hidden width={12} height={12} viewBox="0 0 12 12" className="shrink-0">
        {swatch === 'a' ? (
          <>
            <defs>
              <linearGradient id={id}>
                <stop offset={0} stopColor={DATAVIZ.flow.aLinkStart} />
                <stop offset={1} stopColor={DATAVIZ.flow.aLinkEnd} />
              </linearGradient>
            </defs>
            <rect x={1} y={1} width={10} height={10} rx={2} fill={`url(#${id})`} />
          </>
        ) : (
          <rect
            x={inset}
            y={inset}
            width={10 - EDGE_WIDTH}
            height={10 - EDGE_WIDTH}
            rx={2 - EDGE_WIDTH / 2}
            fill={swatch === 'rise' ? DATAVIZ.flow.rise : DATAVIZ.flow.fall}
            stroke={swatch === 'rise' ? DATAVIZ.change.increase3 : DATAVIZ.change.decrease3}
            strokeWidth={EDGE_WIDTH}
            strokeDasharray={swatch === 'fall' ? LEGEND_FALL_DASH : undefined}
          />
        )}
      </svg>
      {label}
    </span>
  );
}

/** %p in its change color (Figma: %p만 증감 색). */
function Points({ points }: { points: number }) {
  return (
    <tspan
      data-flow-points={points > 0 ? 'rise' : 'fall'}
      className={points > 0 ? 'fill-ak-viz-change-increase-3' : 'fill-ak-viz-change-decrease-3'}
    >
      {formatPoints(points)}
    </tspan>
  );
}

interface BandProps {
  link: LaidLink;
  label: string;
  onHover: (key: string | null) => void;
}

/**
 * One flow: the teal overlap (viz/flow/a-link-start at the source → a-link-end at the target),
 * then under it the A−B part: rise = viz/flow/rise with solid change/increase-3 edges, fall =
 * viz/flow/fall with dashed (6 · 4) change/decrease-3 edges. Hover shows both periods' runs.
 */
function Band({ link, label, onHover }: BandProps) {
  const id = `ak-flow-${useId().replace(/[^\w-]/g, '')}`;
  const { x0, x1, y0, y1, base, extra } = link;
  const key = `${link.source}-${link.target}`;
  return (
    <g
      data-flow-band={key}
      aria-hidden
      data-label={label}
      onPointerEnter={() => onHover(key)}
      onPointerLeave={() => onHover(null)}
    >
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x0} x2={x1} y1={0} y2={0}>
          <stop offset={0} stopColor={DATAVIZ.flow.aLinkStart} />
          <stop offset={1} stopColor={DATAVIZ.flow.aLinkEnd} />
        </linearGradient>
      </defs>
      {base > 0 && (
        <path data-flow-part="base" d={bandPath(x0, y0, x1, y1, base)} fill={`url(#${id})`} />
      )}
      {extra && (
        <>
          <path
            data-flow-part={extra.kind}
            d={bandPath(x0, y0 + base, x1, y1 + base, extra.thickness)}
            fill={extra.kind === 'rise' ? DATAVIZ.flow.rise : DATAVIZ.flow.fall}
          />
          <path
            data-flow-edge={extra.kind}
            d={edgePath(x0, y0 + base, x1, y1 + base, extra.thickness)}
            fill="none"
            stroke={extra.kind === 'rise' ? DATAVIZ.change.increase3 : DATAVIZ.change.decrease3}
            strokeWidth={EDGE_WIDTH}
            strokeDasharray={extra.kind === 'fall' ? FALL_DASH : undefined}
          />
        </>
      )}
    </g>
  );
}

interface NodeLabelProps {
  node: LaidNode;
  maxDepth: number;
  compare: boolean;
  unit: string;
  entryB?: number;
  pointsX: number;
  /** The node's first flow out: its teal part holds the inside label. */
  out?: LaidLink;
}

/**
 * Node labels (Figma 1451:11350). Start: left of the node (10), name (AK/Label/M-Strong) above
 * the middle and "A 50런 · B 62런" (AK/Caption text/secondary) 2 under it. First-fight-before
 * states with flows out: inside the flow, 20 right of the node, in steps by the flow's teal
 * (or its rise when the teal is under a line, insidePlace): 16 down, name (AK/Label/M-Strong)
 * over "A% / %p" (AK/Label/S); or one line "name A% / %p" in the part's middle, its full text in
 * the screen-reader list; or none (the tooltip has it). Without flows out, "name A%" 4 under the
 * node. Hub: "name A%" (AK/Label/M-Strong) 6 above the node, its end 8 left of it. Last column:
 * "name A%" (AK/Label/S) 10 right of the node, %p in its own column. %p only where it rounds to
 * non-zero; text in text/* tokens, only %p in its change color.
 */
function NodeLabel({ node, maxDepth, compare, unit, entryB, pointsX, out }: NodeLabelProps) {
  const right = node.x + FLOW_GEOMETRY.nodeWidth;
  const points = changePoints(node.aShare, node.bShare);
  const cy = node.y + node.height / 2;
  if (node.depth === 0) {
    const runs = compare
      ? `A ${formatCount(node.a)}${unit} · B ${formatCount(entryB ?? 0)}${unit}`
      : `${formatCount(node.a)}${unit}`;
    return (
      <g data-flow-label={node.key}>
        <text
          x={node.x - START_LABEL_GAP}
          y={cy - TYPOGRAPHY.label.mStrong.lineHeight / 2}
          textAnchor="end"
          dominantBaseline="central"
          className="fill-ak-text-primary text-ak-label-m-strong"
        >
          {node.label}
        </text>
        <text
          data-flow-runs
          x={node.x - START_LABEL_GAP}
          y={cy + SPACE['2'] + TYPOGRAPHY.caption.lineHeight / 2}
          textAnchor="end"
          dominantBaseline="central"
          className="fill-ak-text-secondary text-ak-caption"
        >
          {runs}
        </text>
      </g>
    );
  }
  if (node.depth === maxDepth) {
    return (
      <text
        data-flow-label={node.key}
        x={right + END_LABEL_GAP}
        y={node.labelY}
        dominantBaseline="central"
        className="fill-ak-text-primary text-ak-label-s"
      >
        {`${node.label} ${percent(node.aShare)}`}
        {points != null && (
          <tspan x={pointsX}>
            <Points points={points} />
          </tspan>
        )}
      </text>
    );
  }
  if (node.depth === maxDepth - 1) {
    return (
      <text
        data-flow-label={node.key}
        x={node.x - HUB_LABEL_X}
        y={node.y - HUB_LABEL_Y - TYPOGRAPHY.label.mStrong.lineHeight / 2}
        textAnchor="end"
        dominantBaseline="central"
        className="fill-ak-text-primary text-ak-label-m-strong"
      >
        {`${node.label} ${percent(node.aShare)}`}
      </text>
    );
  }
  if (!node.hasOut) {
    return (
      <text
        data-flow-label={node.key}
        x={node.x + INSIDE_LABEL_X}
        y={node.y + node.height + UNDER_LABEL_Y + TYPOGRAPHY.label.s.lineHeight / 2}
        dominantBaseline="central"
        className="fill-ak-text-primary text-ak-label-s"
      >
        {`${node.label} ${percent(node.aShare)}`}
      </text>
    );
  }
  const { step, part, top, room } = insidePlace(out);
  if (step === 'none') return null;
  if (step === 'one') {
    return (
      <text
        data-flow-label={node.key}
        data-flow-label-step="one"
        data-flow-label-part={part}
        aria-hidden
        x={right + INSIDE_LABEL_X}
        y={top + room / 2}
        dominantBaseline="central"
        className="pointer-events-none fill-ak-text-primary text-ak-label-s"
      >
        <tspan className="text-ak-label-m-strong">{node.label}</tspan>
        {` ${percent(node.aShare)}`}
        {points != null && (
          <>
            {' / '}
            <Points points={points} />
          </>
        )}
      </text>
    );
  }
  // In the teal 16 down from its top (Figma); in a rise, the two lines in its middle.
  const nameY = part === 'base' ? top + INSIDE_LABEL_Y : top + (room - INSIDE_LABEL_HEIGHT) / 2;
  return (
    <g
      data-flow-label={node.key}
      data-flow-label-step="two"
      data-flow-label-part={part}
      className="pointer-events-none"
    >
      <text
        x={right + INSIDE_LABEL_X}
        y={nameY + TYPOGRAPHY.label.mStrong.lineHeight / 2}
        dominantBaseline="central"
        className="fill-ak-text-primary text-ak-label-m-strong"
      >
        {node.label}
      </text>
      <text
        x={right + INSIDE_LABEL_X}
        y={nameY + TYPOGRAPHY.label.mStrong.lineHeight + TYPOGRAPHY.label.s.lineHeight / 2}
        dominantBaseline="central"
        className="fill-ak-text-primary text-ak-label-s"
      >
        {percent(node.aShare)}
        {points != null && (
          <>
            {' / '}
            <Points points={points} />
          </>
        )}
      </text>
    </g>
  );
}

interface FlowTooltipProps {
  link: LaidLink;
  title: string;
  unit: string;
  days?: number;
  compareDays?: number;
}

/**
 * Hover a flow: "출발 → 도착", each period's share of its entry runs, runs and daily average,
 * and the %p of A − B (also 0%p: a state like 무교전 퇴장 shows its change only here).
 */
function FlowTooltip({ link, title, unit, days, compareDays }: FlowTooltipProps) {
  const value = (share: number, runs: number, n?: number) =>
    [
      percent(share),
      `${formatCount(runs)}${unit}`,
      n
        ? `일평균 ${(runs / n).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}${unit}`
        : null,
    ]
      .filter(Boolean)
      .join(' · ');
  const points = roundPoints(link.aShare, link.bShare);
  return (
    <foreignObject
      x={(link.x0 + link.x1) / 2}
      y={(link.y0 + link.y1) / 2}
      width={1}
      height={1}
      className="pointer-events-none overflow-visible"
    >
      <ChartTooltipContent
        title={title}
        rows={[
          {
            key: 'a',
            label: '조회 A',
            value: value(link.aShare, link.a, days),
            color: DATAVIZ.period.current,
            marker: 'bar',
          },
          ...(link.b != null
            ? [
                {
                  key: 'b',
                  label: '비교 B',
                  value: value(link.bShare ?? 0, link.b, compareDays),
                  color: DATAVIZ.period.compareInk,
                  marker: 'bar' as const,
                },
              ]
            : []),
          ...(points != null
            ? [
                {
                  key: 'change',
                  label: '증감 A − B',
                  value: formatPoints(points),
                  color: CHANGE_COLOR[Math.sign(points)],
                  marker: 'bar' as const,
                },
              ]
            : []),
        ]}
      />
    </foreignObject>
  );
}

interface SankeyChartProps {
  /** Accessible name of the chart, e.g. "첫 교전 전후의 플레이 흐름". */
  label: string;
  /** States, top to bottom within each column. */
  nodes: readonly FlowNode[];
  /** Runs per flow in A (and B); every share is of its own period's entry runs. */
  links: readonly FlowLink[];
  /** Heads over the node columns, left to right (AK/Label/S-Strong text/secondary). */
  columns?: readonly string[];
  /** Unit of the runs, "50런". */
  unit?: string;
  /** Days in the view (A) and compare (B) periods; hovering a flow shows the daily averages. */
  days?: number;
  compareDays?: number;
}

/**
 * Figma Chart / 기간 비교 / 생키(흐름) 증감 (1451:11350): the flow around the first fight, the
 * entry runs = 100% in each period. A is one teal: nodes viz/flow/a-node (12 wide, as tall as
 * their bands), bands viz/flow/a-link-start → a-link-end, 2 apart on a node. Against B each band
 * is as thick as the larger of A's and B's share; teal = the overlap, under it a rise (A > B,
 * light red with solid red edges) or a fall (A < B, light blue with dashed blue edges), carried
 * on into the next band. %p = A share − B share. Without B (no compare value anywhere) only A
 * is drawn; the section above says so (its No-record notice). Hover a flow: both periods' shares,
 * runs and daily averages and the %p. A screen-reader list repeats every flow.
 */
export function SankeyChart({
  label,
  nodes,
  links,
  columns = ['입장', '첫 교전 전 행동', '첫 교전', '첫 교전 후 첫 행동'],
  unit = '런',
  days,
  compareDays,
}: SankeyChartProps) {
  const [boxRef, width] = useWidth();
  const [hovered, setHovered] = useState<string | null>(null);
  const layout = layoutFlow(nodes, links, width);
  const { compare, maxDepth, entryA, entryB } = layout;
  const byKey = new Map(layout.nodes.map((node) => [node.key, node]));
  const lastColumn = layout.nodes.filter((node) => node.depth === maxDepth);
  // %p column: 20 after the last column's widest label, measured once drawn (estimated before).
  const nameRefs = useRef(new Map<string, SVGTextElement>());
  const estimate = Math.max(
    0,
    ...lastColumn.map((node) =>
      estimateLabelWidth(`${node.label} ${percent(node.aShare)}`, TYPOGRAPHY.label.s.fontSize),
    ),
  );
  const [measured, setMeasured] = useState<number | null>(null);
  const labelKey = lastColumn.map((node) => `${node.label}${percent(node.aShare)}`).join('|');
  useLayoutEffect(() => {
    let live = true;
    const measure = () => {
      if (!live) return;
      const widths = [...nameRefs.current.values()].map((text) => text.getComputedTextLength());
      setMeasured(widths.length ? Math.max(...widths) : null);
    };
    measure();
    // Again once the web font is in: measured with the fallback font the column sits short.
    document.fonts.ready.then(measure).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [labelKey, width]);
  const lastX = (lastColumn[0]?.x ?? 0) + FLOW_GEOMETRY.nodeWidth + END_LABEL_GAP;
  const pointsX = lastX + (measured ?? estimate) + POINTS_GAP;
  const hub = maxDepth > 1 ? layout.nodes.find((node) => node.depth === maxDepth - 1) : undefined;
  const heads = new Map<number, number>();
  layout.nodes.forEach((node) => {
    if (!heads.has(node.depth)) heads.set(node.depth, node.x);
  });
  const height = HEAD_HEIGHT + HEAD_GAP + FLOW_GEOMETRY.plotHeight;
  const nameOf = (key: string) => byKey.get(key)?.label ?? '';
  const outOf = (key: string) => layout.links.find((link) => link.source === key);
  // First-fight-before labels cut to one line: their full text for screen readers.
  const oneLine = layout.nodes.filter(
    (node) =>
      node.depth > 0 &&
      node.depth < maxDepth - 1 &&
      node.hasOut &&
      insidePlace(outOf(node.key)).step === 'one',
  );
  // Every flow for screen readers (also those without a label): both shares, runs and the %p.
  const describe = (link: LaidLink) => {
    const points = roundPoints(link.aShare, link.bShare);
    const b =
      link.b != null && points != null
        ? ` · 비교 ${percent(link.bShare ?? 0)} (${formatCount(link.b)}${unit}) · ${formatPoints(points)}`
        : '';
    return `${nameOf(link.source)} → ${nameOf(link.target)} 조회 ${percent(link.aShare)} (${formatCount(link.a)}${unit})${b}`;
  };
  const shown = layout.links.find((link) => `${link.source}-${link.target}` === hovered);
  return (
    <ChartContainer config={{}} label={label} className="flex flex-col gap-ak-12">
      <div className="flex flex-wrap gap-x-ak-16 gap-y-ak-8">
        <FlowLegendItem label="조회 A 흐름" swatch="a" />
        {compare && <FlowLegendItem label="증가 A > B" swatch="rise" />}
        {compare && <FlowLegendItem label="감소 A < B" swatch="fall" />}
      </div>
      {layout.links.length === 0 ? (
        <EmptyState height={height} />
      ) : (
        <div ref={boxRef} className="w-full">
          <svg data-flow-plot width="100%" height={height} className="block overflow-visible">
            {width > 0 && (
              <>
                {[...heads.entries()].map(([depth, x]) => (
                  <text
                    key={depth}
                    data-flow-head={depth}
                    x={x}
                    y={TYPOGRAPHY.caption.lineHeight / 2}
                    dominantBaseline="central"
                    className="fill-ak-text-secondary text-ak-label-s-strong"
                  >
                    {columns[depth]}
                  </text>
                ))}
                {hub && (
                  <text
                    data-flow-summary
                    x={hub.x}
                    y={SUMMARY_TOP + TYPOGRAPHY.caption.lineHeight / 2}
                    dominantBaseline="central"
                    className="fill-ak-text-secondary text-ak-caption"
                  >
                    <tspan>{`조회 ${formatCount(hub.a)} / ${formatCount(entryA)}${unit}`}</tspan>
                    {compare && (
                      <tspan dx={SPACE['6']}>
                        {`· 비교 ${formatCount(hub.b ?? 0)} / ${formatCount(entryB ?? 0)}${unit}`}
                      </tspan>
                    )}
                  </text>
                )}
                <g transform={`translate(0 ${HEAD_HEIGHT + HEAD_GAP})`}>
                  {layout.links.map((link) => (
                    <Band
                      key={`${link.source}-${link.target}`}
                      link={link}
                      label={describe(link)}
                      onHover={setHovered}
                    />
                  ))}
                  {layout.nodes.map((node) => (
                    <rect
                      key={node.key}
                      data-flow-node={node.key}
                      x={node.x}
                      y={node.y}
                      width={FLOW_GEOMETRY.nodeWidth}
                      height={node.height}
                      fill={DATAVIZ.flow.aNode}
                    />
                  ))}
                  {layout.nodes.map((node) => (
                    <NodeLabel
                      key={node.key}
                      node={node}
                      maxDepth={maxDepth}
                      compare={compare}
                      unit={unit}
                      entryB={entryB}
                      pointsX={pointsX}
                      out={outOf(node.key)}
                    />
                  ))}
                  {/* Hidden copies of the last column's labels, measured for the %p column. */}
                  {lastColumn.map((node) => (
                    <text
                      key={node.key}
                      ref={(element) => {
                        if (element) nameRefs.current.set(node.key, element);
                        else nameRefs.current.delete(node.key);
                      }}
                      aria-hidden
                      visibility="hidden"
                      className="text-ak-label-s"
                    >
                      {`${node.label} ${percent(node.aShare)}`}
                    </text>
                  ))}
                  {shown && (
                    <FlowTooltip
                      link={shown}
                      title={`${nameOf(shown.source)} → ${nameOf(shown.target)}`}
                      unit={unit}
                      days={days}
                      compareDays={compareDays}
                    />
                  )}
                </g>
              </>
            )}
          </svg>
        </div>
      )}
      <ul className="sr-only">
        {hub && (
          <li>
            {`${hub.label} 조회 ${percent(hub.aShare)} (${formatCount(hub.a)} / ${formatCount(entryA)}${unit})${
              compare && hub.bShare != null
                ? ` · 비교 ${percent(hub.bShare)} (${formatCount(hub.b ?? 0)} / ${formatCount(entryB ?? 0)}${unit})`
                : ''
            }`}
          </li>
        )}
        {oneLine.map((node) => {
          const points = changePoints(node.aShare, node.bShare);
          return (
            <li key={node.key} data-flow-label-full={node.key}>
              {`${node.label} ${percent(node.aShare)}${points != null ? ` / ${formatPoints(points)}` : ''}`}
            </li>
          );
        })}
        {layout.links.map((link) => (
          <li
            key={`${link.source}-${link.target}`}
            data-flow-describe={`${link.source}-${link.target}`}
          >
            {describe(link)}
          </li>
        ))}
      </ul>
    </ChartContainer>
  );
}

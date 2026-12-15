// Layout of the period-compare sankey (Figma Chart / 기간 비교 / 생키(흐름) 증감 1451:11350):
// columns, node boxes, bands and their A−B parts. Pure, so the chart and the tests share it.

/** A state in the flow; its column is the longest path from a start state. */
export interface FlowLayoutNode {
  key: string;
  label: string;
}

/** Runs of one flow in the view (A) and, when there is a compare period, in B. */
export interface FlowLayoutLink {
  source: string;
  target: string;
  /** Runs in the view (A). */
  value: number;
  /** Runs in the compare period (B); leave it out on every flow when there is no B. */
  compareValue?: number;
}

/** Figma 1451:11350 at 1602 wide: node columns (left edges) and the plot. */
export const FLOW_GEOMETRY = {
  figmaWidth: 1602,
  columns: [163, 491, 966, 1351],
  nodeWidth: 12,
  /** Plot height and the top and bottom of its node span (16 … 327; the line under is labels). */
  plotHeight: 352,
  plotTop: 16,
  plotBottom: 327,
  /** px per 1% of entry runs (Figma: 65% → 162.5). */
  scale: 2.5,
  /** Space between the bands on one side of a node. */
  bandGap: 2,
  /** Least space between two nodes of a column when the span is tight. */
  nodeGap: 12,
  /** Least distance between the last column's label centers: one AK/Label/S line (20). */
  labelGap: 20,
} as const;

/** A band's two parts: the overlap of A and B (teal) and what one period has over the other. */
export interface BandPart {
  /** 'rise' = A over B (A > B), 'fall' = B over A (A < B). */
  kind: 'rise' | 'fall';
  thickness: number;
}

export interface LaidLink {
  source: string;
  target: string;
  /** Runs in A and B. */
  a: number;
  b?: number;
  /** Shares of the entry runs (%), A and B. */
  aShare: number;
  bShare?: number;
  /** Teal part (the overlap; all of A without B). */
  base: number;
  /** The A−B part under the teal one, none when A = B or without B. */
  extra?: BandPart;
  /** Band ends: x at the source's right edge and the target's left edge, top y at each end. */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface LaidNode extends FlowLayoutNode {
  depth: number;
  x: number;
  y: number;
  height: number;
  /** Runs (the larger of in and out) and their share of the entry, A and B. */
  a: number;
  b?: number;
  aShare: number;
  bShare?: number;
  /** Has flows out (labels of the first-fight-before column go inside them). */
  hasOut: boolean;
  /**
   * Center y of a last-column label: the node's middle, pushed down (or up at the plot's foot)
   * to keep labelGap between neighbours when small nodes sit close.
   */
  labelY: number;
}

export interface FlowLayout {
  nodes: LaidNode[];
  links: LaidLink[];
  maxDepth: number;
  entryA: number;
  entryB?: number;
  compare: boolean;
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** Column x (left edge) at a width: Figma's 4 columns scaled, any other count spread evenly. */
function columnX(depth: number, maxDepth: number, width: number): number {
  const { columns, figmaWidth } = FLOW_GEOMETRY;
  const ratio = width / figmaWidth;
  if (maxDepth === columns.length - 1) return columns[depth] * ratio;
  const first = columns[0] * ratio;
  const last = columns[columns.length - 1] * ratio;
  return maxDepth === 0 ? first : first + ((last - first) * depth) / maxDepth;
}

/**
 * Label centers (top to bottom) at least `gap` apart: each pushed down from the one above; if
 * the last passes `max`, they are pushed back up from the foot.
 */
export function spreadLabels(centers: readonly number[], gap: number, max: number): number[] {
  const out = [...centers];
  for (let i = 1; i < out.length; i += 1) out[i] = Math.max(out[i], out[i - 1] + gap);
  const last = out.length - 1;
  if (last >= 0 && out[last] > max) {
    out[last] = max;
    for (let i = last - 1; i >= 0; i -= 1) out[i] = Math.min(out[i], out[i + 1] - gap);
  }
  return out;
}

/**
 * Lays out the flow at a width. Thickness = the larger of A's and B's share of their own entry
 * runs (A and B each = 100%); the teal part is the overlap, the rest is a rise (A > B) or a fall
 * (B > A) part under it (Figma: 증감 줄은 늘 띠 아래쪽). Nodes are as tall as their bands on the
 * busier side with 2 between bands. Columns with several nodes spread over the span; a column
 * with one node sits where its bands run straightest (weighted by thickness).
 */
export function layoutFlow(
  nodes: readonly FlowLayoutNode[],
  links: readonly FlowLayoutLink[],
  width: number,
): FlowLayout {
  const g = FLOW_GEOMETRY;
  const keys = new Set(nodes.map((node) => node.key));
  const known = links.filter((link) => keys.has(link.source) && keys.has(link.target));
  const hasB = known.some((link) => link.compareValue != null);
  const depth = new Map(nodes.map((node) => [node.key, 0]));
  nodes.forEach(() => {
    known.forEach((link) => {
      depth.set(
        link.target,
        Math.max(depth.get(link.target) ?? 0, (depth.get(link.source) ?? 0) + 1),
      );
    });
  });
  const entryLinks = known.filter((link) => (depth.get(link.source) ?? 0) === 0);
  const entryA = sum(entryLinks.map((link) => link.value));
  const runsB = sum(entryLinks.map((link) => link.compareValue ?? 0));
  // B compares only with entered runs: a B whose flows are all 0 has no shares (no 0/0 bands).
  const compare = hasB && runsB > 0;
  const entryB = compare ? runsB : undefined;
  const share = (runs: number, entry: number | undefined) =>
    entry && entry > 0 ? (runs / entry) * 100 : 0;

  const drawn = known
    .map((link) => {
      const aShare = share(link.value, entryA);
      const bShare = compare ? share(link.compareValue ?? 0, entryB) : undefined;
      return { link, aShare, bShare, pct: Math.max(aShare, bShare ?? 0) };
    })
    .filter(({ link, pct }) => pct > 0 && (link.value > 0 || (link.compareValue ?? 0) > 0));

  const shown = nodes.filter((node) =>
    drawn.some(({ link }) => link.source === node.key || link.target === node.key),
  );
  const maxDepth = Math.max(0, ...shown.map((node) => depth.get(node.key) ?? 0));
  // Bands on a node's side in the order of the nodes at their other end (top to bottom), so
  // bands do not cross whatever order the links come in.
  const order = new Map(shown.map((node, i) => [node.key, i]));
  const rank = (key: string) => order.get(key) ?? 0;
  const outOf = (key: string) =>
    drawn
      .filter(({ link }) => link.source === key)
      .sort((p, q) => rank(p.link.target) - rank(q.link.target));
  const into = (key: string) =>
    drawn
      .filter(({ link }) => link.target === key)
      .sort((p, q) => rank(p.link.source) - rank(q.link.source));
  // Per node: share (%) and band count on its busier side.
  const sidePct = (key: string) => {
    const pIn = sum(into(key).map((d) => d.pct));
    const pOut = sum(outOf(key).map((d) => d.pct));
    return pIn >= pOut
      ? { pct: pIn, gaps: Math.max(0, into(key).length - 1) }
      : { pct: pOut, gaps: Math.max(0, outOf(key).length - 1) };
  };
  const columnsOf = Array.from({ length: maxDepth + 1 }, (_, d) =>
    shown.filter((node) => (depth.get(node.key) ?? 0) === d),
  );
  const span = g.plotBottom - g.plotTop;
  // The largest scale (up to Figma's) at which every column fits the span.
  const scale = Math.min(
    g.scale,
    ...columnsOf.map((column) => {
      const sides = column.map((node) => sidePct(node.key));
      const pct = sum(sides.map((side) => side.pct));
      const fixed =
        sum(sides.map((side) => side.gaps * g.bandGap)) + g.nodeGap * (column.length - 1);
      return pct > 0 ? (span - fixed) / pct : g.scale;
    }),
  );
  // Rounded to 1/1000 px so equal shares give equal bands (no float drift in sums).
  const thick = (pct: number) => Math.round(pct * scale * 1000) / 1000;
  const nodeHeight = (key: string) => {
    const bands = (list: typeof drawn) =>
      sum(list.map((d) => thick(d.pct))) + Math.max(0, list.length - 1) * g.bandGap;
    return Math.max(bands(into(key)), bands(outOf(key)));
  };
  const heightOf = new Map(shown.map((node) => [node.key, nodeHeight(node.key)]));
  // Band offsets inside their nodes: stacked from the top, 2 apart, in the other end's order.
  const outOffset = new Map<FlowLayoutLink, number>();
  const inOffset = new Map<FlowLayoutLink, number>();
  shown.forEach((node) => {
    let o = 0;
    outOf(node.key).forEach((d) => {
      outOffset.set(d.link, o);
      o += thick(d.pct) + g.bandGap;
    });
    let i = 0;
    into(node.key).forEach((d) => {
      inOffset.set(d.link, i);
      i += thick(d.pct) + g.bandGap;
    });
  });

  const top = new Map<string, number>();
  columnsOf.forEach((column) => {
    if (column.length < 2) return;
    const total = sum(column.map((node) => heightOf.get(node.key) ?? 0));
    const gap = (span - total) / (column.length - 1);
    let y = g.plotTop;
    column.forEach((node) => {
      top.set(node.key, y);
      y += (heightOf.get(node.key) ?? 0) + gap;
    });
  });
  // One-node columns: where their bands run straightest, after the spread columns.
  columnsOf.forEach((column) => {
    if (column.length !== 1) return;
    const [node] = column;
    const h = heightOf.get(node.key) ?? 0;
    let weight = 0;
    let total = 0;
    outOf(node.key).forEach((d) => {
      const other = top.get(d.link.target);
      if (other == null) return;
      const w = thick(d.pct);
      weight += w;
      total += w * (other + (inOffset.get(d.link) ?? 0) - (outOffset.get(d.link) ?? 0));
    });
    into(node.key).forEach((d) => {
      const other = top.get(d.link.source);
      if (other == null) return;
      const w = thick(d.pct);
      weight += w;
      total += w * (other + (outOffset.get(d.link) ?? 0) - (inOffset.get(d.link) ?? 0));
    });
    const centered = g.plotTop + (span - h) / 2;
    const y = weight > 0 ? total / weight : centered;
    top.set(node.key, Math.min(Math.max(y, g.plotTop), g.plotBottom - h));
  });

  const laidNodes: LaidNode[] = shown.map((node) => {
    const d = depth.get(node.key) ?? 0;
    const aIn = sum(into(node.key).map(({ link }) => link.value));
    const aOut = sum(outOf(node.key).map(({ link }) => link.value));
    const bIn = sum(into(node.key).map(({ link }) => link.compareValue ?? 0));
    const bOut = sum(outOf(node.key).map(({ link }) => link.compareValue ?? 0));
    const a = Math.max(aIn, aOut);
    const b = compare ? Math.max(bIn, bOut) : undefined;
    return {
      ...node,
      depth: d,
      x: columnX(d, maxDepth, width),
      y: top.get(node.key) ?? g.plotTop,
      height: heightOf.get(node.key) ?? 0,
      a,
      b,
      aShare: share(a, entryA),
      bShare: compare ? share(b ?? 0, entryB) : undefined,
      hasOut: outOf(node.key).length > 0,
      labelY: (top.get(node.key) ?? g.plotTop) + (heightOf.get(node.key) ?? 0) / 2,
    };
  });
  const lastColumn = laidNodes.filter((node) => node.depth === maxDepth && maxDepth > 0);
  const spread = spreadLabels(
    lastColumn.map((node) => node.labelY),
    g.labelGap,
    g.plotHeight - g.labelGap / 2,
  );
  lastColumn.forEach((node, i) => {
    Object.assign(node, { labelY: spread[i] });
  });
  const byKey = new Map(laidNodes.map((node) => [node.key, node]));
  const laidLinks: LaidLink[] = drawn.map(({ link, aShare, bShare }) => {
    const source = byKey.get(link.source);
    const target = byKey.get(link.target);
    const base = thick(Math.min(aShare, bShare ?? aShare));
    const raw = bShare == null ? 0 : aShare - bShare;
    const diff = Math.abs(raw) < 1e-9 ? 0 : raw;
    return {
      source: link.source,
      target: link.target,
      a: link.value,
      b: compare ? (link.compareValue ?? 0) : undefined,
      aShare,
      bShare,
      base,
      extra:
        diff === 0
          ? undefined
          : { kind: diff > 0 ? 'rise' : 'fall', thickness: thick(Math.abs(diff)) },
      x0: (source?.x ?? 0) + g.nodeWidth,
      x1: target?.x ?? 0,
      y0: (source?.y ?? 0) + (outOffset.get(link) ?? 0),
      y1: (target?.y ?? 0) + (inOffset.get(link) ?? 0),
    };
  });
  return { nodes: laidNodes, links: laidLinks, maxDepth, entryA, entryB, compare };
}

/** Band outline from (x0, y0) to (x1, y1), thickness t: horizontal cubic curves (control halfway). */
export function bandPath(x0: number, y0: number, x1: number, y1: number, t: number): string {
  const c = (x0 + x1) / 2;
  return [
    `M${x0},${y0}`,
    `C${c},${y0} ${c},${y1} ${x1},${y1}`,
    `L${x1},${y1 + t}`,
    `C${c},${y1 + t} ${c},${y0 + t} ${x0},${y0 + t}`,
    'Z',
  ].join('');
}

/** The band's top and bottom curves only (the A−B part's edges). */
export function edgePath(x0: number, y0: number, x1: number, y1: number, t: number): string {
  const c = (x0 + x1) / 2;
  return [
    `M${x0},${y0}`,
    `C${c},${y0} ${c},${y1} ${x1},${y1}`,
    `M${x1},${y1 + t}`,
    `C${c},${y1 + t} ${c},${y0 + t} ${x0},${y0 + t}`,
  ].join('');
}

/** %p of A − B, rounded half away from 0 (−0.5 → −1 as 0.5 → +1); null without B. */
export function roundPoints(aShare: number, bShare: number | undefined): number | null {
  if (bShare == null) return null;
  const diff = aShare - bShare;
  return Math.sign(diff) * Math.round(Math.abs(diff)) || 0;
}

/** %p of A − B, rounded; null when it rounds to 0 (Figma: 증감이 0인 단계는 %p를 쓰지 않음). */
export function changePoints(aShare: number, bShare: number | undefined): number | null {
  const points = roundPoints(aShare, bShare);
  return points === 0 ? null : points;
}

/** "+14%p" / "−14%p" (minus sign); 0 as "0%p" (the tooltip and the screen-reader list). */
export const formatPoints = (points: number) =>
  points === 0 ? '0%p' : `${points > 0 ? '+' : '−'}${Math.abs(points)}%p`;

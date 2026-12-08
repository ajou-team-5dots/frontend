import { RADIUS } from '@/styles/tokens';

// Silhouettes of Figma Skeleton / Chart (1171:6800), one layout per Chart value. Every number is
// read from the Figma variant (700 wide unless noted): text bars keep their height (and width),
// plots and tracks stretch with the box, marks inside a plot scale with it.

/** Figma Chart value → the chart component it stands in for. */
export const SKELETON_CHART_KINDS = [
  'multi-line',
  'small-multiples',
  'bar-line',
  'dot-line',
  'grouped-stacked-column',
  'categorical-share-bar',
  'sequential-share-bar',
  'sankey',
  'grouped-histogram',
  'annotated-bar',
  'reference-column',
  'range-dot',
  'inline-table-bar',
  'ratio-track-bar',
  'radial-heatmap',
  'change-heatmap-table',
  'kpi-card',
  'monster-info',
  'table',
] as const;

export type SkeletonChartKind = (typeof SKELETON_CHART_KINDS)[number];

/** bg/skeleton-shape (gray silhouette) or bg/skeleton (white, cut-outs on a silhouette). */
export type SkeletonFill = 'shape' | 'box';

interface RectShape {
  kind: 'rect';
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  fill: SkeletonFill;
}

interface LineShape {
  kind: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  stroke: SkeletonFill;
  dash?: string;
}

interface PolylineShape {
  kind: 'polyline';
  points: string;
}

interface PathShape {
  kind: 'path';
  d: string;
  transform: string;
}

interface CircleShape {
  kind: 'circle';
  cx: number;
  cy: number;
  r: number;
  fill?: SkeletonFill;
  stroke?: SkeletonFill;
  width?: number;
}

export type SkeletonShape = RectShape | LineShape | PolylineShape | PathShape | CircleShape;

interface Spec {
  /** Figma variant size (the default outer size). */
  width: number;
  height: number;
  /** Figma padding: 20 all round, KPI 카드 16 top and bottom. */
  padY: 16 | 20;
  hasHeader: boolean;
  draw: (w: number, h: number, showHeader: boolean) => SkeletonShape[];
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const r1 = (v: number) => Math.round(v * 100) / 100;

function bar(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number = RADIUS.sm,
  fill: SkeletonFill = 'shape',
) {
  return { kind: 'rect', x: r1(x), y: r1(y), w: r1(w), h: r1(h), r, fill } satisfies RectShape;
}

function hLine(x1: number, x2: number, y: number, width = 1, dash?: string): LineShape {
  return {
    kind: 'line',
    x1: r1(x1),
    y1: r1(y),
    x2: r1(x2),
    y2: r1(y),
    width,
    stroke: 'shape',
    dash,
  };
}

/** Figma Header: Title 200×16 at 6, Subtitle 320×10 at 40, frame 60 + gap 16. */
function header(showHeader: boolean, out: SkeletonShape[]) {
  if (!showHeader) return 0;
  out.push(bar(0, 6, 200, 16), bar(0, 40, 320, 10));
  return 76;
}

/** Figma Legend: a 20 high row of 8 high bars, gap 16, then gap 16. */
function legend(y: number, widths: number[], out: SkeletonShape[]) {
  let x = 0;
  widths.forEach((w) => {
    out.push(bar(x, y + 6, w, 8));
    x += w + 16;
  });
  return y + 36;
}

/** Rows that share the free height equally (Figma Row: Fill, gap between rows). */
function rows(y: number, h: number, count: number, gap: number) {
  const rowH = (h - gap * (count - 1)) / count;
  return Array.from({ length: count }, (_, i) => ({ y: y + i * (rowH + gap), h: rowH }));
}

/** Maps a mark drawn in the Figma Marks frame (fw × fh) into the stretched marks box. */
function scaler(box: Box, fw: number, fh: number) {
  const sx = box.w / fw;
  const sy = box.h / fh;
  return {
    sx,
    sy,
    /** Plot mark (bar, track fill): position and size both stretch. */
    rect: (x: number, y: number, w: number, h: number, r: number = RADIUS.xs) =>
      bar(box.x + x * sx, box.y + y * sy, w * sx, h * sy, r),
    /** Text bar inside a plot: keeps its size, its centre follows the plot. */
    label: (x: number, y: number, w: number, h: number) =>
      bar(box.x + (x + w / 2) * sx - w / 2, box.y + (y + h / 2) * sy - h / 2, w, h),
    /** Data line: Figma vertex list offset by the vector's position in Marks. */
    line: (ox: number, oy: number, verts: [number, number][]): PolylineShape => ({
      kind: 'polyline',
      points: verts
        .map(([x, y]) => `${r1(box.x + (ox + x) * sx)},${r1(box.y + (oy + y) * sy)}`)
        .join(' '),
    }),
  };
}

interface PlotOptions {
  /** Axis labels row above the plot (8 high + gap 12): left bar width, optional right one. */
  axisLabels?: [number] | [number, number];
  /** Extra top padding of the Plot frame (기준선 세로 막대 12). */
  padTop?: number;
  ticks: number;
  /** Right Y axis (막대 + 선 복합). */
  rightAxis?: boolean;
  /** X axis cells and their bars: [width] = one 8 high bar, [width, width2] = 8 + 4 + 6. */
  cells: number;
  cellBars: [number] | [number, number];
  /** Right padding of the X axis (and the grid) (기준선 세로 막대 60). */
  padRight?: number;
}

/**
 * Figma Plot: Y axis 24 (ticks spread from the top to the bottom of the marks) + 10 + Area
 * (Marks, 10, X axis of equal cells). Grid lines sit on the tick centres.
 */
function plot(y0: number, h0: number, w: number, o: PlotOptions, out: SkeletonShape[]): Box {
  let y = y0;
  let h = h0;
  if (o.axisLabels) {
    out.push(bar(0, y, o.axisLabels[0], 8));
    if (o.axisLabels[1]) out.push(bar(w - o.axisLabels[1], y, o.axisLabels[1], 8));
    y += 20;
    h -= 20;
  }
  y += o.padTop ?? 0;
  h -= o.padTop ?? 0;
  const xAxisH = o.cellBars.length === 2 ? 18 : 8;
  const marksH = h - xAxisH - 10;
  const areaX = 34;
  const areaW = w - areaX - (o.rightAxis ? 34 : 0);
  const gridW = areaW - (o.padRight ?? 0);
  const pitch = (marksH - 8) / (o.ticks - 1);
  for (let i = 0; i < o.ticks; i += 1) {
    const ty = y + i * pitch;
    out.push(bar(0, ty, 24, 8));
    if (o.rightAxis) out.push(bar(w - 24, ty, 24, 8));
    out.push(hLine(areaX, areaX + gridW, ty + 4));
  }
  const cellW = gridW / o.cells;
  const xy = y + marksH + 10;
  for (let i = 0; i < o.cells; i += 1) {
    const cx = areaX + (i + 0.5) * cellW;
    out.push(bar(cx - o.cellBars[0] / 2, xy, o.cellBars[0], 8));
    if (o.cellBars[1]) out.push(bar(cx - o.cellBars[1] / 2, xy + 12, o.cellBars[1], 6));
  }
  return { x: areaX, y, w: areaW, h: marksH };
}

const multiLine: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = legend(header(showHeader, out), [40, 56, 40, 40], out);
  const box = plot(y, h - y, w, { axisLabels: [56], ticks: 5, cells: 7, cellBars: [32] }, out);
  const s = scaler(box, 626, 234);
  const xs = [0, 89.4, 178.9, 268.3, 357.7, 447.1, 536.6];
  const lines: [number, number[]][] = [
    [44.68, [4.5, 180.8, 0, 27.1, 178.5, 101.7, 180.8]],
    [51.46, [0, 137.9, 110.7, 49.7, 113, 20.3, 81.4]],
    [49.2, [115.3, 45.2, 0, 101.7, 88.1, 79.1, 140.1]],
    [37.9, [178.5, 131.1, 135.6, 158.2, 52, 72.3, 0]],
  ];
  lines.forEach(([oy, ys]) => {
    out.push(
      s.line(
        44.71,
        oy,
        ys.map((v, i) => [xs[i], v]),
      ),
    );
  });
  return out;
};

const smallMultiples: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = legend(header(showHeader, out), [60, 200], out);
  const panelW = (w - 48) / 3;
  const lines: [number, number, [number, number][]][] = [
    [
      21.75,
      30.61,
      [
        [0, 5.48],
        [21.76, 49.3],
        [43.5, 0],
        [65.26, 65.73],
        [87, 78.86],
        [108.76, 69.04],
        [130.5, 79.99],
      ],
    ],
    [
      21.75,
      22.94,
      [
        [0, 35.04],
        [21.75, 62.43],
        [43.5, 0],
        [65.25, 56.95],
        [87, 73.39],
        [108.75, 67.91],
        [130.5, 84.34],
      ],
    ],
    [
      21.75,
      8.7,
      [
        [0, 100.78],
        [21.8, 100.78],
        [43.5, 100.78],
        [65.3, 93.12],
        [87, 0],
        [108.8, 87.64],
        [130.5, 100.78],
      ],
    ],
  ];
  lines.forEach(([ox, oy, verts], p) => {
    const px = p * (panelW + 24);
    // Panel head 36: title 72×12 and subtitle 130×8 (radius 2), then gap 10.
    out.push(bar(px, y + 2, 72, 12, RADIUS.xs), bar(px, y + 26, 130, 8, RADIUS.xs));
    const top = y + 46;
    const marksH = h - top - 18;
    const areaX = px + 30;
    const areaW = panelW - 30;
    const pitch = (marksH - 8) / 2;
    for (let i = 0; i < 3; i += 1) {
      out.push(bar(px, top + i * pitch, 20, 8));
      // Figma draws these grid lines 0.8 off the tick centres; taken as a typo, on the centres.
      out.push(hLine(areaX, areaX + areaW, top + i * pitch + 4));
    }
    const cellW = areaW / 4;
    for (let i = 0; i < 4; i += 1) {
      out.push(bar(areaX + (i + 0.5) * cellW - 14, top + marksH + 10, 28, 8));
    }
    out.push(scaler({ x: areaX, y: top, w: areaW, h: marksH }, 174, 116).line(ox, oy, verts));
  });
  return out;
};

const barLine: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = legend(header(showHeader, out), [88, 120, 150], out);
  const box = plot(
    y,
    h - y,
    w,
    { axisLabels: [56, 64], ticks: 3, rightAxis: true, cells: 7, cellBars: [32] },
    out,
  );
  const s = scaler(box, 592, 222);
  const bars: [number, number, number][] = [
    [29.6, 46.8, 169.2],
    [114.2, 136.7, 79.3],
    [198.7, 147.4, 68.6],
    [283.3, 158.1, 57.9],
    [367.9, 209.4, 6.6],
    [452.5, 185.9, 30.1],
    [537, 190.2, 25.8],
  ];
  bars.forEach(([x, by, bh]) => out.push(s.rect(x, by, 25.4, bh)));
  const ys = [171.2, 32.1, 107, 214, 214, 0, 214];
  out.push(
    s.line(
      42.29,
      4,
      ys.map((v, i) => [i * 84.57, v]),
    ),
  );
  return out;
};

const dotLine: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = header(showHeader, out);
  const box = plot(y, h - y, w, { ticks: 6, cells: 4, cellBars: [32, 40] }, out);
  const s = scaler(box, 626, 218);
  out.push(
    s.line(78.25, 52.3, [
      [0, 54.6],
      [156.5, 60.9],
      [313, 67.2],
      [469.5, 0],
    ]),
  );
  // Value labels above the points (text bars, fixed size).
  [
    [62.3, 88.9],
    [218.8, 95.2],
    [375.3, 101.5],
    [531.8, 34.3],
  ].forEach(([x, ly]) => out.push(s.label(x, ly, 32, 8)));
  return out;
};

const groupedStackedColumn: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = legend(header(showHeader, out), [32, 36, 36, 36, 36, 36, 32, 32], out);
  const box = plot(y, h - y, w, { axisLabels: [56], ticks: 3, cells: 7, cellBars: [32] }, out);
  const s = scaler(box, 626, 234);
  // Two stacks per cell: [x, [top, height] per segment] in the Figma Marks frame.
  const stacks: [number, [number, number][]][] = [
    [
      20.1,
      [
        [204.2, 23.8],
        [161.3, 40.9],
        [107.6, 51.7],
        [64.7, 40.9],
        [15.3, 47.4],
      ],
    ],
    [
      46.7,
      [
        [152.9, 75.1],
        [124.9, 26],
        [103.9, 19],
        [89.9, 12],
      ],
    ],
    [
      109.6,
      [
        [221.9, 6.1],
        [208.3, 11.6],
        [191.4, 14.9],
        [177.8, 11.6],
        [162.2, 13.6],
      ],
    ],
    [
      136.1,
      [
        [202.7, 25.3],
        [192.7, 7.9],
        [185.3, 5.5],
        [180.3, 3],
      ],
    ],
    [
      199,
      [
        [203.4, 24.6],
        [159.1, 42.3],
        [103.8, 53.4],
        [59.5, 42.3],
        [8.5, 48.9],
      ],
    ],
    [
      225.6,
      [
        [130.6, 97.4],
        [94.4, 34.2],
        [67.3, 25.1],
        [49.2, 16.1],
      ],
    ],
    [
      288.4,
      [
        [215.1, 12.9],
        [190.2, 22.9],
        [159.1, 29.1],
        [134.3, 22.9],
        [105.7, 26.6],
      ],
    ],
    [
      315,
      [
        [177.8, 50.2],
        [158.8, 17],
        [144.6, 12.2],
        [135.1, 7.5],
      ],
    ],
    [
      377.8,
      [
        [216.4, 11.6],
        [193.8, 20.6],
        [165.6, 26.3],
        [143, 20.6],
        [117, 24],
      ],
    ],
    [
      404.4,
      [
        [189, 39],
        [174.1, 12.9],
        [162.9, 9.2],
        [155.4, 5.5],
      ],
    ],
    [
      467.3,
      [
        [213.7, 14.3],
        [186.6, 25.1],
        [152.7, 31.9],
        [125.6, 25.1],
        [94.4, 29.2],
      ],
    ],
    [
      493.9,
      [
        [161.6, 66.4],
        [136.8, 22.9],
        [118.1, 16.6],
        [105.7, 10.4],
      ],
    ],
    [
      556.7,
      [
        [218.6, 9.4],
        [199.6, 17],
        [175.9, 21.7],
        [156.9, 17],
        [135.1, 19.8],
      ],
    ],
    [
      583.3,
      [
        [180.3, 47.7],
        [162.2, 16.1],
        [148.6, 11.6],
        [139.6, 7],
      ],
    ],
  ];
  stacks.forEach(([x, segs]) => segs.forEach(([sy, sh]) => out.push(s.rect(x, sy, 22.6, sh))));
  return out;
};

const categoricalShareBar: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = legend(header(showHeader, out), [56, 40, 56, 140], out);
  // Head 18: label column 72, two value columns of 48 (right aligned bars 32×8 and 24×6).
  out.push(bar(0, y + 5, 32, 8));
  [w - 64, w].forEach((end) => out.push(bar(end - 32, y, 32, 8), bar(end - 24, y + 12, 24, 6)));
  const trackW = w - 216;
  const segs: [number, number][][] = [
    [
      [0, 91.7],
      [93.2, 291.5],
      [386.3, 56.2],
    ],
    [
      [0, 34],
      [35.5, 158.3],
      [195.4, 247.1],
    ],
    [
      [0, 375.8],
      [377.4, 42.8],
      [421.8, 20.6],
    ],
    [
      [0, 38.4],
      [40, 38.4],
      [79.9, 362.5],
    ],
  ];
  rows(y + 30, h - y - 30, 4, 12).forEach((row, i) => {
    const mid = row.y + row.h / 2;
    out.push(bar(0, mid - 5, 56, 10));
    const s = scaler({ x: 88, y: mid - 14, w: trackW, h: 28 }, 444, 28);
    segs[i].forEach(([x, sw]) => out.push(s.rect(x, 0, sw, 28)));
    out.push(bar(w - 88, mid - 5, 24, 10), bar(w - 24, mid - 5, 24, 10));
  });
  return out;
};

const sequentialShareBar: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = legend(header(showHeader, out), [36, 40, 40, 32, 48], out);
  out.push(bar(0, y, 200, 8));
  const trackW = w - 152;
  const data: [number, [number, number][]][] = [
    [
      28,
      [
        [0, 140.5],
        [142.2, 99.9],
        [243.8, 59.2],
        [304.8, 110],
        [416.6, 89.7],
      ],
    ],
    [
      36,
      [
        [0, 226.9],
        [228.6, 79.6],
        [309.9, 23.7],
        [335.3, 99.9],
        [436.9, 69.4],
      ],
    ],
    [
      36,
      [
        [0, 150.7],
        [152.4, 110],
        [264.2, 64.3],
        [330.2, 99.9],
        [431.8, 74.5],
      ],
    ],
    [
      36,
      [
        [0, 84.6],
        [86.4, 49.1],
        [137.2, 69.4],
        [208.3, 171],
        [381, 125.3],
      ],
    ],
    [
      36,
      [
        [0, 59.2],
        [61, 150.7],
        [213.4, 89.7],
        [304.8, 110],
        [416.6, 89.7],
      ],
    ],
  ];
  rows(y + 20, h - y - 20, 5, 12).forEach((row, i) => {
    const mid = row.y + row.h / 2;
    const [labelW, segs] = data[i];
    out.push(bar(0, mid - 5, labelW, 10));
    const s = scaler({ x: 72, y: mid - 10, w: trackW, h: 20 }, 508, 20);
    segs.forEach(([x, sw]) => out.push(s.rect(x, 0, sw, 20)));
    out.push(bar(w - 56, mid - 5, 56, 10));
  });
  return out;
};

const sankey: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = legend(header(showHeader, out), [48, 72, 56, 32, 32], out);
  const sx = w / 660;
  // Column heads (44 high): text bars that follow their columns.
  [
    [52.8, 4, 24, 8],
    [231, 4, 64, 8],
    [396, 4, 40, 8],
    [396, 20, 120, 12],
    [524, 22, 56, 8],
    [528, 4, 88, 8],
  ].forEach(([x, by, bw, bh]) => out.push(bar(x * sx, y + by, bw, bh)));
  const top = y + 52;
  const sy = (h - top) / 322;
  const t = (ox: number, oy: number) =>
    `translate(${r1(ox * sx)} ${r1(top + oy * sy)}) scale(${r1(sx * 1000) / 1000} ${r1(sy * 1000) / 1000})`;
  const bands: [number, number, string][] = [
    [75, 0, 'M0 6.4C93 6.4 93 0 186 0L186 67.6C93 67.6 93 77.3 0 77.3Z'],
    [75, 77.3, 'M0 6.4C93 6.4 93 0 186 0L186 244.7C93 244.7 93 238.3 0 238.3Z'],
    [275, 0, 'M0 0C65.6 0 65.6 25.8 131.2 25.8L131.2 80.5C65.6 80.5 65.6 67.6 0 67.6Z'],
    [275, 77.3, 'M0 0C65.6 0 65.6 9.7 131.2 9.7L131.2 219C65.6 219 65.6 244.7 0 244.7Z'],
    [420.2, 19.3, 'M0 6.4C78.4 6.4 78.4 0 156.8 0L156.8 238.3C78.4 238.3 78.4 225.4 0 225.4Z'],
    [420.2, 251.2, 'M0 0C78.4 0 78.4 19.3 156.8 19.3L156.8 64.4C78.4 64.4 78.4 45.1 0 45.1Z'],
  ];
  bands.forEach(([ox, oy, d]) => out.push({ kind: 'path', d, transform: t(ox, oy) }));
  const s = scaler({ x: 0, y: top, w, h: h - top }, 660, 322);
  [
    [64, 6.4, 309.1],
    [264, 0, 67.6],
    [264, 77.3, 244.7],
    [409.2, 25.8, 270.5],
    [580, 19.3, 238.3],
    [580, 270.5, 45.1],
  ].forEach(([x, ny, nh]) => out.push(s.rect(x, ny, 8, nh)));
  // Node labels; the ones on a band are cut out in white (bg/skeleton).
  const labels: [number, number, number, number, SkeletonFill][] = [
    [4, 156, 48, 10, 'shape'],
    [280, 25.8, 56, 10, 'box'],
    [280, 193.2, 56, 10, 'box'],
    [425.2, 154.6, 64, 10, 'box'],
    [594, 135.2, 48, 10, 'shape'],
    [594, 283.4, 56, 10, 'shape'],
    [594, 297.4, 64, 6, 'shape'],
  ];
  labels.forEach(([x, ly, lw, lh, fill]) => {
    out.push(bar(x * sx, top + ly * sy, lw, lh, RADIUS.sm, fill));
  });
  return out;
};

const groupedHistogram: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = legend(header(showHeader, out), [140, 140], out);
  const box = plot(y, h - y, w, { ticks: 3, cells: 9, cellBars: [28] }, out);
  const s = scaler(box, 626, 218);
  const pairs: [number, number, number][] = [
    [17.4, 40, 168],
    [86.9, 95, 56],
    [156.5, 64, 40],
    [226.1, 48, 30],
    [295.6, 38, 24],
    [365.2, 30, 20],
    [434.7, 24, 16],
    [504.3, 18, 14],
    [573.8, 14, 12],
  ];
  // Both bars of a pair stand on 212 (Figma Marks frame); 15.4 wide, gap 4.
  pairs.forEach(([x, a, b]) =>
    out.push(s.rect(x, 212 - a, 15.4, a), s.rect(x + 19.4, 212 - b, 15.4, b)),
  );
  return out;
};

const annotatedBar: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = header(showHeader, out);
  const trackW = w - 244;
  // Top axis: five 20×8 ticks spread over the track.
  for (let i = 0; i < 5; i += 1) out.push(bar(156 + (i * (trackW - 20)) / 4, y, 20, 8));
  const data: [number, number, number][] = [
    [32, 96, 229],
    [64, 120, 133],
    [48, 88, 349.4],
    [88, 108, 112.3],
    [56, 80, 175],
    [72, 100, 275],
  ];
  rows(y + 20, h - y - 20, 6, 12).forEach((row, i) => {
    const mid = row.y + row.h / 2;
    const [a, b, len] = data[i];
    out.push(bar(0, mid - 12, a, 10), bar(0, mid + 4, b, 8));
    out.push(bar(156, mid - 7, (len * trackW) / 416, 14, RADIUS.xs));
    out.push(bar(w - 56, mid - 5, 56, 10));
  });
  return out;
};

const referenceColumn: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = legend(header(showHeader, out), [48, 140, 72], out);
  const box = plot(
    y,
    h - y,
    w,
    { padTop: 12, ticks: 3, cells: 7, cellBars: [28, 36], padRight: 60 },
    out,
  );
  const s = scaler({ ...box, w: box.w - 60 }, 566, 186);
  const cols: [number, number, number][] = [
    [18.2, 3.8, 178.5],
    [99, 82.3, 100],
    [179.9, 14.5, 167.8],
    [260.8, 12.7, 169.6],
    [341.6, 12.7, 169.6],
    [422.5, 12.7, 169.6],
    [503.3, 18, 164.2],
  ];
  cols.forEach(([x, cy, ch]) => {
    out.push(s.rect(x, cy, 44.5, ch));
    // Value label 28×7.5, 5.7 above the column.
    out.push(s.label(x + 8.25, cy - 13.2, 28, 7.5));
  });
  const ry = box.y + 10.9 * s.sy;
  out.push(hLine(box.x, box.x + box.w - 60, ry, 2, '6 4'));
  // Reference label in the 60 to the right of the line.
  out.push(bar(box.x + box.w - 52, ry - 3.8, 48, 7.5));
  return out;
};

const rangeDot: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = legend(header(showHeader, out), [96, 96, 56], out);
  const rangeW = w - 268;
  const k = rangeW / 392;
  // [label, average label x, range x, range width, average tick x, dot x, caption x]
  const data: [number, number, number, number, number, number, number][] = [
    [88, 59.7, 19.6, 196, 77.6, 367.6, 19.6],
    [96, 8.8, 0, 392, 26.7, -0.1, 0],
    [48, 240.1, 176.4, 215.6, 257.9, 375.5, 176.4],
    [120, 130.3, 0, 392, 148.2, 101.1, 0],
    [128, 224.4, 70.6, 321.4, 242.3, 371.5, 70.6],
  ];
  rows(y, h - y, 5, 12).forEach((row, i) => {
    const mid = row.y + row.h / 2;
    const [labelW, avgX, rx, rw, tickX, dotX, capX] = data[i];
    const top = mid - 18;
    out.push(bar(0, mid - 5, labelW, 10));
    out.push(bar(156 + avgX * k, top, 37.3, 6));
    out.push(bar(156 + rx * k, top + 13, rw * k, 10));
    out.push(bar(156 + tickX * k, top + 10, 2, 16, RADIUS.none, 'box'));
    // Dot 10 with a 2 outside stroke in white (Figma stroke OUTSIDE).
    out.push({
      kind: 'circle',
      cx: r1(156 + (dotX + 5) * k),
      cy: r1(top + 18),
      r: 6,
      fill: 'shape',
      stroke: 'box',
      width: 2,
    });
    // Captions under both ends of the range.
    out.push(
      bar(156 + capX * k, top + 30, 31.1, 6),
      bar(156 + (rx + rw) * k - 31.1, top + 30, 31.1, 6),
    );
    out.push(bar(w - 56, mid - 12, 56, 12), bar(w - 64, mid + 4, 64, 8));
  });
  return out;
};

const inlineTableBar: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = legend(header(showHeader, out), [56, 56, 64, 120], out);
  const colW = (w - 188) / 3;
  const colX = [156, 156 + colW + 16, 156 + 2 * (colW + 16)];
  out.push(bar(0, y, 48, 8), bar(0, y + 12, 40, 6));
  [
    [64, 96],
    [40, 64],
    [72, 88],
  ].forEach(([a, b], i) => out.push(bar(colX[i], y, a, 8), bar(colX[i], y + 12, b, 6)));
  out.push(bar(0, y + 30, w, 1, RADIUS.none));
  const fills: [number[], number, number][] = [
    [[38.4, 73.6], 31.4, 7.8],
    [[40, 7.2], 2.8, 2.8],
  ];
  const mini = (x: number, my: number, len: number, fill: number, label: number) => {
    out.push(
      bar(x, my + 3, len, 4, RADIUS.xs),
      bar(x, my, fill, 10, RADIUS.xs),
      bar(x + len + 8, my + 1, label, 8),
    );
  };
  rows(y + 43, h - y - 43, 2, 12).forEach((row, i) => {
    const top = row.y + 12;
    const [first, second, third] = fills[i];
    out.push(bar(0, top, 64, 12), bar(0, top + 20, 56, 8));
    mini(colX[0], top, 80, first[0], 40);
    mini(colX[0], top + 18, 80, first[1], 40);
    [second, third].forEach((fill, c) => {
      mini(colX[c + 1], top, 56, fill, 32);
      out.push(bar(colX[c + 1], top + 16, 72, 6), bar(colX[c + 1], top + 28, 40, 6));
    });
  });
  return out;
};

const ratioTrackBar: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = header(showHeader, out);
  const trackW = w - 208;
  const data: [number, number][] = [
    [48, 284.8],
    [24, 162.7],
    [48, 203],
  ];
  rows(y, h - y, 3, 12).forEach((row, i) => {
    const mid = row.y + row.h / 2;
    out.push(bar(0, mid - 5, data[i][0], 10), bar(88, mid - 5, 28, 10));
    out.push(
      bar(144, mid - 2, trackW, 4, RADIUS.xs),
      bar(144, mid - 4, (data[i][1] * trackW) / 452, 8),
    );
  });
  return out;
};

const radialHeatmap: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = header(showHeader, out);
  const mapW = (w - 32) / 3;
  const mapsH = h - y - 24;
  // Map column (198 high) centred: title 10, N 8, ring row 140, S 8, caption 8, gap 6.
  const top = y + (mapsH - 198) / 2;
  for (let m = 0; m < 3; m += 1) {
    const cx = m * (mapW + 16) + mapW / 2;
    const cy = top + 30 + 70;
    out.push(bar(cx - 44, top, 88, 10), bar(cx - 6, top + 16, 12, 8));
    out.push(bar(cx - 90, cy - 4, 12, 8), bar(cx + 78, cy - 4, 12, 8));
    out.push(bar(cx - 6, top + 176, 12, 8), bar(cx - 40, top + 190, 80, 8));
    out.push({ kind: 'circle', cx: r1(cx), cy: r1(cy), r: 68, fill: 'shape' });
    // Rings 104 · 72 · 40 with a 2 inside stroke in white (Figma stroke INSIDE).
    [51, 35, 19].forEach((r) =>
      out.push({ kind: 'circle', cx: r1(cx), cy: r1(cy), r, stroke: 'box', width: 2 }),
    );
    // Eight spokes from 10 to 68 at 22.5° + 45° steps.
    for (let k = 0; k < 8; k += 1) {
      const a = ((22.5 + k * 45) * Math.PI) / 180;
      out.push({
        kind: 'line',
        x1: r1(cx + 10 * Math.cos(a)),
        y1: r1(cy + 10 * Math.sin(a)),
        x2: r1(cx + 68 * Math.cos(a)),
        y2: r1(cy + 68 * Math.sin(a)),
        width: 2,
        stroke: 'box',
      });
    }
  }
  // Scale legend: 24, seven 20×8 swatches (radius 2), 96; gap 6.
  const ly = h - 8;
  out.push(bar(0, ly, 24, 8));
  for (let i = 0; i < 7; i += 1) out.push(bar(30 + i * 26, ly, 20, 8, RADIUS.xs));
  out.push(bar(212, ly, 96, 8));
  return out;
};

const changeHeatmapTable: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = legend(header(showHeader, out), [72, 140], out);
  const cellW = (w - 144) / 4;
  const cellCx = (i: number) => 120 + i * (cellW + 8) + cellW / 2;
  for (let i = 0; i < 4; i += 1) {
    out.push(bar(cellCx(i) - 22, y + 16, 44, 8), bar(cellCx(i) - 12, y + 30, 24, 6));
  }
  [72, 56, 56, 56, 56].forEach((labelW, r) => {
    const ry = y + 52 + r * 64;
    out.push(bar(0, ry + 26, labelW, 12));
    for (let i = 0; i < 4; i += 1) out.push(bar(cellCx(i) - 36, ry + 20, 72, 24, RADIUS.md));
  });
  // Footnote at the bottom: padding 12 then a 360×8 bar (radius 2).
  out.push(bar(0, h - 8, 360, 8, RADIUS.xs));
  return out;
};

const kpiCard: Spec['draw'] = (_w, h) => {
  // Centred 58 high group: label 80×10, value 120×24 + unit 28×12 (bottom), range 160×8; gap 8.
  const top = (h - 58) / 2;
  return [
    bar(0, top, 80, 10),
    bar(0, top + 18, 120, 24),
    bar(128, top + 30, 28, 12),
    bar(0, top + 50, 160, 8),
  ];
};

const monsterInfo: Spec['draw'] = (w, h) => {
  const out: SkeletonShape[] = [bar(0, (h - 120) / 2, 120, 120, RADIUS.lg)];
  const colW = (w - 216) / 3;
  const top = (h - 50) / 2;
  [
    [124, 167],
    [208, 236],
    [101, 104],
  ].forEach(([a, b], i) => {
    const x = 152 + i * (colW + 32);
    out.push(bar(x, top, 64, 10), bar(x, top + 18, a, 16), bar(x, top + 42, b, 8));
  });
  return out;
};

const table: Spec['draw'] = (w, h, showHeader) => {
  const out: SkeletonShape[] = [];
  const y = header(showHeader, out);
  const ends = [w - 192, w - 96, w];
  out.push(bar(0, y, 120, 8));
  ends.forEach((end) => out.push(bar(end - 48, y, 48, 8)));
  out.push(bar(0, y + 20, w, 1, RADIUS.none));
  const names = [200, 170, 190, 150, 180, 160, 140];
  rows(y + 33, h - y - 33, 7, 12).forEach((row, i) => {
    const mid = row.y + row.h / 2;
    out.push(bar(0, mid - 5, names[i], 10));
    ends.forEach((end) => out.push(bar(end - 40, mid - 5, 40, 10)));
  });
  return out;
};

const chartSpec = (height: number, draw: Spec['draw']): Spec => ({
  width: 700,
  height,
  padY: 20,
  hasHeader: true,
  draw,
});

export const SKELETON_CHART_SPECS: Record<SkeletonChartKind, Spec> = {
  'multi-line': chartSpec(424, multiLine),
  'small-multiples': chartSpec(332, smallMultiples),
  'bar-line': chartSpec(412, barLine),
  'dot-line': chartSpec(362, dotLine),
  'grouped-stacked-column': chartSpec(424, groupedStackedColumn),
  'categorical-share-bar': chartSpec(424, categoricalShareBar),
  'sequential-share-bar': chartSpec(372, sequentialShareBar),
  sankey: chartSpec(526, sankey),
  'grouped-histogram': chartSpec(388, groupedHistogram),
  'annotated-bar': chartSpec(444, annotatedBar),
  'reference-column': chartSpec(378, referenceColumn),
  'range-dot': chartSpec(518, rangeDot),
  'inline-table-bar': chartSpec(399, inlineTableBar),
  'ratio-track-bar': chartSpec(252, ratioTrackBar),
  'radial-heatmap': chartSpec(446, radialHeatmap),
  'change-heatmap-table': chartSpec(588, changeHeatmapTable),
  'kpi-card': { width: 540, height: 120, padY: 16, hasHeader: false, draw: kpiCard },
  'monster-info': { width: 1200, height: 162, padY: 20, hasHeader: false, draw: monsterInfo },
  table: chartSpec(480, table),
};

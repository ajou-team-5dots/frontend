import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { pointerTooltipCheck } from '@/components/charts/parts/tooltip-play';

import { RadialHeatmap, type RadialHeatmapMap } from './radial-heatmap';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

/**
 * Example counts in the shape of Figma 326:1924 (12 sectors × 4 rings). Each table is the
 * seq-teal step per cell (0 = none), rings inside out, sectors 북 → 북북서 clockwise; a step n
 * becomes a count just under n sixths of the map's maximum.
 */
function countsFromSteps(steps: readonly (readonly number[])[], max: number): number[][] {
  return steps.map((ring) => ring.map((step) => (step === 0 ? 0 : ((step - 0.5) * max) / 6)));
}

const MOVES = countsFromSteps(
  [
    [5, 4, 6, 4, 5, 3, 4, 5, 3, 6, 4, 5],
    [4, 6, 5, 6, 3, 5, 5, 6, 4, 6, 5, 4],
    [3, 5, 4, 5, 2, 4, 6, 3, 5, 4, 3, 2],
    [2, 1, 2, 3, 1, 2, 3, 2, 1, 2, 1, 2],
  ],
  1200,
);

const FIGHTS = countsFromSteps(
  [
    [4, 3, 5, 4, 3, 4, 5, 4, 3, 5, 4, 4],
    [5, 6, 4, 5, 4, 6, 4, 5, 6, 4, 5, 3],
    [3, 4, 5, 3, 4, 5, 6, 3, 4, 3, 4, 6],
    [2, 1, 3, 2, 1, 2, 1, 2, 3, 1, 2, 1],
  ],
  150,
);

const NONE = [0, 1, 2, 3].map(() => Array.from({ length: 12 }, () => 0));

const MAPS: RadialHeatmapMap[] = [
  { key: 'move', label: '이동 기록', total: 14660, cells: MOVES, outsideText: '0건' },
  { key: 'fight', label: '교전 시작', total: 1714, cells: FIGHTS, outsideText: '0건' },
  { key: 'death', label: '사망', total: 0, cells: NONE, outsideText: '0건' },
];

// Single Figma component (no variants): one story for it, plus boundary stories.
/**
 * The open cell tooltip is painted over the maps (issue #95 review): where it overlaps a map, the
 * topmost element is the tooltip. Its pointer events are switched on only while hit-testing.
 */
async function expectTooltipOverMaps(canvasElement: HTMLElement, hoveredCell: Element) {
  const box = canvasElement.querySelector<HTMLElement>('[data-slot="chart-pointer-tooltip"]');
  const hoveredMap = hoveredCell.closest('svg');
  if (!box || !hoveredMap) throw new Error('tooltip not open');
  const rect = box.getBoundingClientRect();
  // The hovered map first: it is the one that used to be raised over the tooltip.
  const overlaps = [hoveredMap, ...canvasElement.querySelectorAll('svg[viewBox]')]
    .map((map) => map.getBoundingClientRect())
    .map((map) => ({
      left: Math.max(rect.left, map.left),
      right: Math.min(rect.right, map.right),
      top: Math.max(rect.top, map.top),
      bottom: Math.min(rect.bottom, map.bottom),
    }))
    .filter((area) => area.right - area.left > 4 && area.bottom - area.top > 4);
  await expect(overlaps.length).toBeGreaterThan(0);
  const [area] = overlaps;
  box.style.pointerEvents = 'auto';
  try {
    const hit = document.elementFromPoint(
      (area.left + area.right) / 2,
      (area.top + area.bottom) / 2,
    );
    await expect(hit != null && box.contains(hit)).toBe(true);
  } finally {
    box.style.pointerEvents = '';
  }
}

const meta = {
  title: 'Charts/공간과 매트릭스/방사형 히트맵',
  component: RadialHeatmap,
  args: { label: '입구 기준 이동·교전·사망 위치', maps: MAPS, scopeText: '3단계 · 7일 합계' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1924` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RadialHeatmap>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(
      await canvas.findByText('이동 기록 · 14,660건', { selector: 'p' }),
    ).toBeInTheDocument();
    await expect(await canvas.findByText('많음 · 3단계 · 7일 합계')).toBeInTheDocument();
    // Scale legend: track + seq-teal 1–6, each 24×12.
    const swatches = canvasElement.querySelectorAll('[data-part="swatch"]');
    await expect(swatches).toHaveLength(7);
    await expect(swatches[0].getBoundingClientRect().width).toBe(24);
    await expect(swatches[0].getBoundingClientRect().height).toBe(12);
    // A map with no records is all viz/track.
    const deathMap = canvasElement.querySelectorAll('svg[viewBox]')[2];
    const fills = new Set(
      [...deathMap.querySelectorAll('path')].map((p) => p.getAttribute('fill')),
    );
    await expect([...fills]).toEqual(['var(--ak-viz-track)']);
    // Hover the move map's 남남서 128–256 cell: the tooltip names it.
    const moveMap = canvasElement.querySelectorAll('svg[viewBox]')[0];
    const cell = moveMap?.querySelectorAll('path')[2 * 12 + 7];
    if (cell) await userEvent.hover(cell);
    const title = await within(canvasElement).findByText('남남서 · 128–256블록');
    await expect(title).toBeInTheDocument();
    // The tooltip renders in the chart's tooltip layer (not inside the svg), hugs its content
    // and stays inside the chart.
    const layer = canvasElement.querySelector('[data-slot="chart-tooltip-layer"]');
    const box = layer?.querySelector('[data-slot="chart-pointer-tooltip"]');
    if (!layer || !box) throw new Error('tooltip not in the tooltip layer');
    await expect(box.contains(title)).toBe(true);
    await expect(moveMap.contains(box)).toBe(false);
    const chartBox = layer.getBoundingClientRect();
    const tipBox = box.getBoundingClientRect();
    await expect(tipBox.left).toBeGreaterThanOrEqual(chartBox.left);
    await expect(tipBox.right).toBeLessThanOrEqual(chartBox.right);
    // Figma rings: viz/axis/grid 0.5 inside radii 20 · 44 · 68 · 92.
    const rings = [...moveMap.querySelectorAll('circle[data-part="ring"]')];
    await expect(rings.map((ring) => Number(ring.getAttribute('r')))).toEqual([
      19.75, 43.75, 67.75, 91.75,
    ]);
    await expect(rings[0]).toHaveAttribute('stroke-width', '0.5');
  },
};

// The tooltip stays inside the chart: the first map's east cell opens right, the last map's
// west cell opens left (outer ring, sectors 동 = 3, 서 = 9).
export const TooltipInsideChart: Story = {
  play: async ({ canvas, canvasElement }) => {
    const chart = canvasElement.querySelector('[role="figure"]');
    const maps = canvasElement.querySelectorAll('svg[viewBox]');
    if (!chart) throw new Error('chart not found');
    const bounds = chart.getBoundingClientRect();
    const opensInside = async (map: Element, sector: number, title: string) => {
      const cell = map.querySelectorAll('path')[3 * 12 + sector];
      await userEvent.hover(cell);
      const box = (await canvas.findByText(title)).parentElement?.getBoundingClientRect();
      await expect(box?.left).toBeGreaterThanOrEqual(bounds.left);
      await expect(box?.right).toBeLessThanOrEqual(bounds.right);
      await userEvent.unhover(cell);
    };
    await opensInside(maps[0], 3, '동 · 256–384블록');
    await opensInside(maps[2], 9, '서 · 256–384블록');
    // The cell tooltip follows the pointer (issue #91): 12 right of and above it, flipped left
    // on the last map's east side, inside the chart, never taking the pointer.
    await expectPointerTooltip(canvasElement, maps[0].querySelectorAll('path')[3 * 12 + 9], {
      fx: 0.5,
      fy: 0.5,
      rows: ['횟수', '비율'],
    });
    const lastEast = maps[2].querySelectorAll('path')[3 * 12 + 3];
    await expectPointerTooltip(canvasElement, lastEast, { fx: 0.5, fy: 0.5, side: 'left' });
    await expectTooltipOverMaps(canvasElement, lastEast);
  },
};

// Boundary: data with 8 direction sectors (the code takes any count; names 북 … 북서).
export const EightSectors: Story = {
  args: {
    maps: [
      {
        key: 'move',
        label: '이동 기록',
        total: 14660,
        cells: [0, 1, 2, 3].map((r) => Array.from({ length: 8 }, (_, s) => ((s + r) % 6) * 90)),
        outsideText: '0건',
      },
    ],
  },
};

// Boundary: no data.
export const Empty: Story = {
  args: { maps: [] },
};

/** 던전 상세 frame (313:484): plots 260 with rings 24 · 52.6 · 81.3 · 110, gaps 6 and 12. */
export const DetailLayout: Story = {
  args: { layout: 'detail' },
  decorators: [
    (Story) => (
      // Figma maps 915 wide.
      <div className="w-228.75">
        <Story />
      </div>
    ),
  ],
  parameters: { design: { type: 'figma', url: `${FIGMA}313-484` } },
  play: async ({ canvasElement }) => {
    const figure = canvasElement.querySelector('[role="figure"]');
    // Maps 308 (18 + 6 + 260 + 6 + 18) + 12 + scale 18 = 338.
    await expect(figure?.getBoundingClientRect().height).toBe(338);
    await expect(canvasElement.querySelector('svg')?.getAttribute('height')).toBe('260');
  },
};

/**
 * The screen-reader tables stay inside the chart: sr-only sits on a wrapper (a table ignores its
 * 1px width), so nothing sticks out to the right and makes the page scroll sideways.
 */
export const NoOverflow: Story = {
  play: async ({ canvasElement }) => {
    const figure = canvasElement.querySelector('[role="figure"]');
    const right = figure?.getBoundingClientRect().right ?? 0;
    const wrappers = [...canvasElement.querySelectorAll('.sr-only')].filter((el) =>
      el.querySelector('table'),
    );
    await expect(wrappers).toHaveLength(3);
    wrappers.forEach((wrapper) =>
      expect(wrapper.getBoundingClientRect().width).toBeLessThanOrEqual(1),
    );
    // Boxes inside the 1px clipped wrapper can still report their own size; they add no scroll.
    const outside = [...(figure?.querySelectorAll('*') ?? [])].filter(
      (el) => !el.closest('.sr-only') && el.getBoundingClientRect().right > right + 0.5,
    );
    await expect(outside).toHaveLength(0);
  },
};

// Figma Chart / 기간 비교 / 방사형 히트맵 3×2 (1451:12441). Top row: the view's counts (the
// MAPS above, totals 14,660 · 1,714 · 0 as in Figma); bottom row: A − B per cell over a B made to
// give Figma's totals −1,270 · −696 · −4 (B has deaths in 4 cells, A none).
const shift = (
  cells: readonly (readonly number[])[],
  by: (ring: number, sector: number) => number,
) => cells.map((ring, r) => ring.map((count, s) => Math.max(0, Math.round(count + by(r, s)))));

const B_DEATHS = NONE.map((ring, r) =>
  ring.map((_, s) => (r === 2 && [2, 3, 9, 10].includes(s) ? 1 : 0)),
);

const COMPARE_MAPS: RadialHeatmapMap[] = [
  {
    key: 'move',
    label: '이동 기록',
    total: 15930,
    cells: shift(MOVES, (r, s) => ((s % 3) - 1) * 120 + r * 10),
    outsideText: '0건',
  },
  {
    key: 'fight',
    label: '교전 시작',
    total: 2410,
    cells: shift(FIGHTS, (r, s) => 8 + ((s + r) % 3) * 9),
    outsideText: '0건',
  },
  { key: 'death', label: '사망', total: 4, cells: B_DEATHS, outsideText: '0건' },
];

export const TwoPeriods: Story = {
  args: {
    layout: 'detail',
    compareMaps: COMPARE_MAPS,
    periodHeads: {
      view: { dates: '11.23 – 11.29', note: '7일 · 칸별 건수' },
      compare: { dates: '11.16 – 11.22', note: '7일 · 증감 A − B' },
    },
  },
  decorators: [
    (Story) => (
      // Figma chart width 1058.
      <div className="w-264.5">
        <Story />
      </div>
    ),
  ],
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-12441` } },
  play: async ({ canvas, canvasElement }) => {
    const table = canvasElement.querySelector('table[data-layout="compare"]');
    const [rowA, rowB] = [...(table?.querySelectorAll('tbody > tr') ?? [])];
    // Rows 291 and 273 with its line: the Figma box of 566 with its 1px border inside.
    await expect(rowA.getBoundingClientRect().height).toBe(291);
    await expect(rowB.getBoundingClientRect().height).toBe(273);
    await expect(table?.parentElement?.getBoundingClientRect().height).toBe(566);
    await expect(rowA.querySelector('th')?.getBoundingClientRect().width).toBe(140);
    // Fixed columns 305 each (Figma dividers at 140 · 446 · 752), whatever the scales measure:
    // the maps centered in them (Figma map centers 293 · 599 · 905 from the box's left).
    const frame = table?.parentElement?.getBoundingClientRect();
    const cells = [...rowA.querySelectorAll('td')].map((td) => td.getBoundingClientRect());
    cells.forEach((cell) => expect(Math.abs(cell.width - 305)).toBeLessThanOrEqual(1));
    const centers = [...canvasElement.querySelectorAll('[data-part="map"]')]
      .slice(0, 3)
      .map((map) => {
        const r = map.getBoundingClientRect();
        return Math.round(r.left + r.width / 2 - (frame?.left ?? 0));
      });
    centers.forEach((center, i) =>
      expect(Math.abs(center - [293, 599, 905][i])).toBeLessThanOrEqual(1),
    );
    // Maps 168 across; the view's teal, A − B's red and blue.
    const maps = canvasElement.querySelectorAll('[data-part="map"]');
    await expect(maps).toHaveLength(6);
    await expect(maps[0].getBoundingClientRect().width).toBe(168);
    const fills = (map: Element) =>
      new Set(
        [...map.querySelectorAll('[data-part="cell"]')].map((cell) => cell.getAttribute('fill')),
      );
    await expect([...fills(maps[0])].every((fill) => /seq-teal|track/.test(fill ?? ''))).toBe(true);
    await expect([...fills(maps[3])].some((fill) => /change-decrease/.test(fill ?? ''))).toBe(true);
    // Total change per map, signed with a real minus, in decrease-3 #2457a6.
    const total = canvas.getByText('전체 −1,270건', { exact: false });
    await expect(getComputedStyle(total).color).toBe('rgb(36, 87, 166)');
    await expect(canvas.getByText('전체 −696건', { exact: false })).toBeInTheDocument();
    // Letters 24 square; B outlined in compare-ink.
    const letters = canvasElement.querySelectorAll('[data-slot="period-letter"]');
    await expect(letters[0].getBoundingClientRect().width).toBe(24);
    await expect(getComputedStyle(letters[1]).borderTopColor).toBe('rgb(151, 145, 139)');
    // Scales: swatches 35 × 10; the death map's B scale shows only −1 · 0 · +1.
    const scales = canvasElement.querySelectorAll('[data-part="scale"]');
    await expect(scales).toHaveLength(6);
    // Swatches 35 × 10; only the end ones round, and only their outer corners (radius/xs 2).
    const swatches = [...scales[0].querySelectorAll('[data-part="swatch"]')];
    await expect(swatches[1].getBoundingClientRect().width).toBe(35);
    await expect(swatches[1].getBoundingClientRect().height).toBe(10);
    const arcs = (el: Element) => (el.getAttribute('d')?.match(/A/g) ?? []).length;
    await expect(swatches.map(arcs)).toEqual([2, 0, 0, 0, 0, 0, 2]);
    await expect(swatches[0].getAttribute('d')).toMatch(/^M2 0\.5|^M2\.?\d* /);
    // Cells: 2 between them (each Figma cell a 1px bg/surface line inside), no ring outlines;
    // the entrance 8 across in text/primary with a 1.5 bg/surface ring.
    const firstMap = canvasElement.querySelector('[data-part="map"]');
    await expect(firstMap?.querySelector('[data-part="cell"]')).toHaveAttribute(
      'stroke-width',
      '2',
    );
    await expect(firstMap?.querySelectorAll('circle[fill="none"]')).toHaveLength(0);
    const entrance = firstMap?.querySelector('[data-part="entrance"]');
    await expect(entrance).toHaveAttribute('r', '4');
    await expect(entrance).toHaveAttribute('fill', 'var(--ak-text-primary)');
    await expect(firstMap?.querySelector('[data-part="entrance-ring"]')).toHaveAttribute(
      'r',
      '5.5',
    );
    await expect([...scales[5].querySelectorAll('text')].map((text) => text.textContent)).toEqual([
      '−1',
      '0',
      '+1',
    ]);
    // Largest change 1: each swatch is one value, labeled right under its middle (the darkest
    // step reads exactly ±1, not "a big change"); its fill is the step that value gets.
    const deathSwatches = [...scales[5].querySelectorAll('[data-part="swatch"]')];
    const deathLabels = [...scales[5].querySelectorAll('text')];
    deathSwatches.forEach((swatch, i) => {
      const box = swatch.getBoundingClientRect();
      const text = deathLabels[i].getBoundingClientRect();
      expect(Math.abs(text.left + text.width / 2 - (box.left + box.width / 2))).toBeLessThan(1);
    });
    await expect(deathSwatches.map((swatch) => swatch.getAttribute('fill'))).toEqual([
      'var(--ak-viz-change-decrease-3)',
      'var(--ak-viz-change-none)',
      'var(--ak-viz-change-increase-3)',
    ]);
    // A larger change (이동 기록): the inner boundaries carry the thirds of the largest change and
    // 0 sits under the middle swatch, so every step's range reads off the scale.
    await expect(scales[3].querySelectorAll('[data-part="swatch"]')).toHaveLength(7);
    await expect(scales[3].querySelectorAll('text')).toHaveLength(5);
    // The scales' names list each swatch's range (screen readers; the svg labels are boundaries).
    await expect(scales[5]).toHaveAccessibleName('사망 증감 색 눈금: −1 · 0 · +1');
    await expect(scales[0].getAttribute('aria-label')).toMatch(/^이동 기록 색 눈금: 0 · 1~\d/);
    await expect(canvas.getByText('색이 진할수록 차이가 큼')).toBeVisible();
    // The note sits over the maps (던전 상세 313:475: Scale note 20 high, 12 above the box).
    const note = canvasElement.querySelector('[data-part="scale-note"]')?.getBoundingClientRect();
    await expect(note?.height).toBe(20);
    await expect((frame?.top ?? 0) - (note?.bottom ?? 0)).toBe(12);
    // Hover (issue #91): the B row's cell lists A, B, then A − B; 12 from the pointer.
    const bCell = rowB.querySelector('[data-part="cell"]');
    if (!bCell) throw new Error('cell not found');
    await expectPointerTooltip(canvasElement, bCell, { rows: ['조회 A', '비교 B', 'A − B'] });
    await expectTooltipOverMaps(canvasElement, bCell);
  },
};

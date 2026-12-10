import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, within } from 'storybook/test';

import { RadialHeatmap, type RadialHeatmapMap } from './radial-heatmap';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

/**
 * Example counts in the shape of Figma 326:1924 (12 sectors × 4 rings). Each table is the
 * seq-blue step per cell (0 = none), rings inside out, sectors 북 → 북북서 clockwise; a step n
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
    // Scale legend: track + seq-blue 1–6, each 24×12.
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
    // The tooltip box hugs its content and stays inside its foreignObject.
    const box = canvasElement.querySelector('foreignObject');
    const tooltip = title.parentElement;
    if (box && tooltip) {
      await expect(tooltip.getBoundingClientRect().width).toBeLessThanOrEqual(
        box.getBoundingClientRect().width,
      );
    }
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

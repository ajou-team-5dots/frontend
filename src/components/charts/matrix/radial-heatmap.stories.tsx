import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, within } from 'storybook/test';

import { RadialHeatmap, type RadialHeatmapMap } from './radial-heatmap';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

/**
 * Fixed example counts that reproduce the shades drawn in Figma 326:1924. Each table is the
 * seq-blue step per cell (0 = none), rings inside out, sectors 북 → 북서 clockwise; a step n
 * becomes (n - 1) fifths of the map's maximum.
 */
function countsFromSteps(steps: readonly (readonly number[])[], max: number): number[][] {
  return steps.map((ring) => ring.map((step) => (step === 0 ? 0 : ((step - 1) * max) / 5)));
}

const MOVES = countsFromSteps(
  [
    [6, 5, 4, 3, 5, 6, 4, 5],
    [5, 6, 5, 4, 4, 5, 4, 5],
    [4, 4, 3, 3, 2, 3, 3, 4],
    [3, 2, 2, 2, 0, 2, 2, 3],
  ],
  12000,
);

const FIGHTS = countsFromSteps(
  [
    [4, 3, 3, 2, 4, 5, 3, 4],
    [5, 5, 4, 3, 3, 6, 4, 5],
    [6, 4, 5, 3, 2, 4, 3, 5],
    [3, 2, 2, 0, 0, 2, 2, 3],
  ],
  1500,
);

const DEATHS = countsFromSteps(
  [
    [0, 0, 0, 0, 2, 0, 0, 0],
    [2, 0, 2, 0, 0, 3, 0, 2],
    [3, 2, 0, 0, 0, 6, 2, 4],
    [0, 0, 0, 0, 0, 2, 0, 0],
  ],
  20,
);

const MAPS: RadialHeatmapMap[] = [
  { key: 'move', label: '이동 기록', total: 182093, cells: MOVES, outsideText: '1,000건+' },
  { key: 'fight', label: '교전 시작', total: 23907, cells: FIGHTS, outsideText: '1,000건+' },
  { key: 'death', label: '사망', total: 73, cells: DEATHS, outsideText: '2건' },
];

// Single Figma component (no variants): one story for it, plus boundary stories.
const meta = {
  title: 'Charts/공간과 매트릭스/방사형 히트맵',
  component: RadialHeatmap,
  args: { label: '입구 기준 이동·교전·사망 위치', maps: MAPS },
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
      await canvas.findByText('이동 기록 · 182,093건', { selector: 'p' }),
    ).toBeInTheDocument();
    // Hover the death map's 남서 128–256 cell (the darkest): the tooltip names it.
    const deathMap = canvasElement.querySelectorAll('svg[viewBox]')[2];
    const cell = deathMap?.querySelectorAll('path')[2 * 8 + 5];
    if (cell) await userEvent.hover(cell);
    const title = await within(canvasElement).findByText('남서 · 128–256블록');
    await expect(title).toBeInTheDocument();
    // The tooltip box hugs its content and stays inside its foreignObject.
    const box = canvasElement.querySelector('foreignObject');
    const tooltip = title.parentElement;
    if (box && tooltip) {
      await expect(tooltip.getBoundingClientRect().width).toBeLessThanOrEqual(
        box.getBoundingClientRect().width,
      );
    }
    // Figma rings: viz/axis/grid 0.5 inside radii 18 · 42 · 66 · 90.
    const rings = [...deathMap.querySelectorAll('circle[data-part="ring"]')];
    await expect(rings.map((ring) => Number(ring.getAttribute('r')))).toEqual([
      17.75, 41.75, 65.75, 89.75,
    ]);
    await expect(rings[0]).toHaveAttribute('stroke-width', '0.5');
  },
};

// The tooltip stays inside the chart: the first map's east cell opens right, the last map's
// west cell opens left (outer ring, Figma sectors 동 = 2, 서 = 6).
export const TooltipInsideChart: Story = {
  play: async ({ canvas, canvasElement }) => {
    const chart = canvasElement.querySelector('[role="figure"]');
    const maps = canvasElement.querySelectorAll('svg[viewBox]');
    if (!chart) throw new Error('chart not found');
    const bounds = chart.getBoundingClientRect();
    const opensInside = async (map: Element, sector: number, title: string) => {
      const cell = map.querySelectorAll('path')[3 * 8 + sector];
      await userEvent.hover(cell);
      const box = (await canvas.findByText(title)).parentElement?.getBoundingClientRect();
      await expect(box?.left).toBeGreaterThanOrEqual(bounds.left);
      await expect(box?.right).toBeLessThanOrEqual(bounds.right);
      await userEvent.unhover(cell);
    };
    await opensInside(maps[0], 2, '동 · 256–384블록');
    await opensInside(maps[2], 6, '서 · 256–384블록');
  },
};

// Boundary: a map with no records is all viz/track (no division by zero).
export const EmptyMap: Story = {
  args: {
    maps: [
      MAPS[0],
      {
        key: 'death',
        label: '사망',
        total: 0,
        cells: DEATHS.map((ring) => ring.map(() => 0)),
        outsideText: '0건',
      },
    ],
  },
};

// Boundary for the open question in issue #13: data with 12 direction sectors instead of 8.
export const TwelveSectors: Story = {
  args: {
    maps: [
      {
        key: 'move',
        label: '이동 기록',
        total: 182093,
        cells: [0, 1, 2, 3].map((r) => Array.from({ length: 12 }, (_, s) => ((s + r) % 6) * 900)),
        outsideText: '1,000건+',
      },
    ],
  },
};

// Boundary: no data.
export const Empty: Story = {
  args: { maps: [] },
};

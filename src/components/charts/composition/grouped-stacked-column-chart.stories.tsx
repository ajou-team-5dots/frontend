import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, waitFor } from 'storybook/test';

import { probeBandCursor, probeTooltip, probeYTicks } from '../parts/chart-probes';
import { GroupedStackedColumnChart } from './grouped-stacked-column-chart';
import type { GroupedStackDatum } from './grouped-stacked-column-stacks';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma 326:1165 example (segment heights read back to counts, ±10).
const WEEK: GroupedStackDatum[] = [
  {
    date: '11/10',
    values: { kill: [506, 660, 1232, 924, 616, 770], gather: [2000, 640, 336, 168] },
  },
  { date: '11/11', values: { kill: [242, 198, 330, 264, 220, 242], gather: [560, 264, 192, 80] } },
  {
    date: '11/12',
    values: { kill: [528, 726, 1320, 945, 660, 704], gather: [2080, 880, 656, 320] },
  },
  {
    date: '11/13',
    values: { kill: [330, 418, 682, 528, 396, 440], gather: [1120, 448, 328, 184] },
  },
  { date: '11/14', values: { kill: [264, 352, 506, 396, 308, 374], gather: [736, 344, 208, 112] } },
  {
    date: '11/15',
    values: { kill: [352, 418, 726, 550, 396, 572], gather: [1520, 704, 448, 208] },
  },
  {
    date: '11/16',
    values: { kill: [242, 330, 528, 374, 308, 264], gather: [1080, 448, 288, 128] },
  },
];

// 14 days: more than 7 dates, so the plot scrolls sideways (issue #12 rule).
const TWO_WEEKS: GroupedStackDatum[] = [
  ...WEEK.map((datum, i) => ({ ...datum, date: `11/${String(3 + i).padStart(2, '0')}` })),
  ...WEEK,
];

// Large counts over 14 days, as on the main screen: the axis tops out at 20,000 (five-digit
// labels) and the plot scrolls sideways.
const LARGE: GroupedStackDatum[] = Array.from({ length: 14 }, (_, i) => {
  const scale = 0.8 + (i % 5) * 0.1;
  const values = (counts: number[]) => counts.map((count) => Math.round(count * scale));
  return {
    date: `11/${String(17 + i).padStart(2, '0')}`,
    values: {
      kill: values([1500, 2200, 3600, 2800, 1900, 1700]),
      gather: values([5200, 2100, 1300, 600]),
    },
  };
});

const meta = {
  title: 'Charts/구성/묶은 누적 세로 막대',
  component: GroupedStackedColumnChart,
  args: {
    label: '처치 · 채집 진행 현황',
    data: WEEK,
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1165` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GroupedStackedColumnChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('횟수 (회)')).toBeInTheDocument();
    await expect(canvas.getByText('유일')).toBeInTheDocument();
    await expect(await canvas.findByText('5,000')).toBeInTheDocument();
    // Figma 326:1165: each column is 28% of its date (25.76 of ≈92), unrounded, pair 6 apart.
    // The exact size lands once the plot width is measured, so wait for it.
    await waitFor(() => {
      const box = (fill: string) =>
        [...canvasElement.querySelectorAll<SVGPathElement>(`path[fill="${fill}"]`)].map((segment) =>
          segment.getBBox(),
        );
      const field = box('var(--ak-viz-seq-blue-1)');
      const common = box('var(--ak-viz-seq-gold-1)');
      expect(field).toHaveLength(7);
      const pitch = (field[6].x - field[0].x) / 6;
      expect(field[0].width).toBeCloseTo(pitch * 0.28, 2);
      expect(common[0].x - (field[0].x + field[0].width)).toBeCloseTo(6, 2);
    });
  },
};

export const LongPeriod: Story = {
  args: { data: TWO_WEEKS },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('region', { name: '처치 · 채집 진행 현황, 가로로 스크롤' }),
    ).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('표시할 데이터가 없습니다.')).toBeInTheDocument();
  },
};

// Keyboard/initial tooltip on 11/12: both columns' bins and totals.
export const Tooltip: Story = {
  args: { defaultTooltipIndex: 2 },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('처치 합계')).toBeInTheDocument();
    await expect(await canvas.findByText('4,883회')).toBeInTheDocument();
  },
};

/**
 * The tooltip stays in the chart box, beside the band, and nothing clips it. This one (12 rows,
 * 380 tall) is taller than the whole chart, so it keeps its top at the chart's top and runs
 * past the bottom, unclipped (it used to be cut off at the scrolling plot's bottom).
 */
async function expectTooltipInChart(canvasElement: HTMLElement) {
  await waitFor(() => {
    const probe = probeTooltip(canvasElement);
    if (!probe?.band) throw new Error('tooltip or band cursor not found');
    const { tooltip, chart, band, clippedBy } = probe;
    expect(clippedBy).toBeNull();
    expect(tooltip.left).toBeGreaterThanOrEqual(chart.left);
    expect(tooltip.right).toBeLessThanOrEqual(chart.right);
    expect(tooltip.top).toBeGreaterThanOrEqual(chart.top);
    if (tooltip.height <= chart.height) expect(tooltip.bottom).toBeLessThanOrEqual(chart.bottom);
    else expect(tooltip.top).toBe(chart.top);
    // Beside the hovered band, not over its bars.
    expect(tooltip.right <= band.left || tooltip.left >= band.right).toBe(true);
  });
}

// Hover held on 11/21 of a long, large-count period (the main screen case). The hovered date's
// segments stay visible: the band cursor is drawn before (under) every bar.
export const TooltipLargeValues: Story = {
  args: { data: LARGE, defaultTooltipIndex: 4 },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('처치 합계')).toBeInTheDocument();
    await expect(await canvas.findByText('20,000')).toBeInTheDocument();
    // Five-digit labels widen the 48 label column instead of running past the svg's left edge
    // (the scrolling plot clipped "20,000" to "0,000").
    await waitFor(() => {
      const probe = probeYTicks(canvasElement);
      expect(probe?.ticks.map((tick) => tick.text)).toEqual(['0', '10,000', '20,000']);
      probe?.ticks.forEach((tick) => expect(tick.box.left).toBeGreaterThanOrEqual(probe.svg.left));
    });
    await waitFor(() => {
      const probe = probeBandCursor(canvasElement);
      expect(probe).not.toBeNull();
      // 6 kill stages + 4 gathering rarities, none under the cursor.
      expect(probe?.barsInBand).toHaveLength(10);
      expect(probe?.barsUnderCursor).toBe(0);
    });
    await expectTooltipInChart(canvasElement);
    // Mouse hover on the first date: the tooltip moves right of its band and stays in the box.
    const plot = canvasElement.querySelector('.recharts-wrapper');
    const firstBar = canvasElement.querySelector('.recharts-bar-rectangle .recharts-rectangle');
    if (!plot || !firstBar) throw new Error('chart not rendered');
    const bar = firstBar.getBoundingClientRect();
    fireEvent.mouseMove(plot, { clientX: bar.right, clientY: bar.top - 1 });
    await expect(await canvas.findByText('11/17', { selector: 'p' })).toBeInTheDocument();
    await expectTooltipInChart(canvasElement);
    const probe = probeTooltip(canvasElement);
    await expect(probe?.tooltip.left).toBeGreaterThanOrEqual(probe?.band?.right ?? Infinity);
  },
};

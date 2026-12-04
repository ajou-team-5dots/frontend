import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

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

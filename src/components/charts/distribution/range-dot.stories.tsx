import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { formatCount } from '@/components/charts/parts/chart-config';

import { RangeDot, type RangeDotRow } from './range-dot';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Fixed example values drawn in Figma 326:1762; means as on the screen frame (M 314:719), with
// the kill-time mean at 2.53 so the difference reads ▼17% as in the component.
const ROWS: RangeDotRow[] = [
  {
    key: 'encounters',
    label: '교전 수',
    value: 6576,
    range: { min: 39, mean: 1178, max: 4072 },
    formatValue: (value) => `${formatCount(value)}회`,
  },
  {
    key: 'deaths',
    label: '교전 100회당 사망',
    value: 0.85,
    range: { min: 0, mean: 0.7, max: 3.84 },
    formatValue: (value) => `${value}회`,
  },
  {
    key: 'kill-rate',
    label: '처치 비율',
    value: 95.7,
    range: { min: 42.4, mean: 87.6, max: 96.8 },
    formatValue: (value) => `${value}%`,
  },
  {
    key: 'kill-time',
    label: '처치 시간(혼자·중앙값)',
    value: 2.1,
    range: { min: 0.3, mean: 2.53, max: 6 },
    formatValue: (value) => `${value}초`,
  },
  {
    key: 'level',
    label: '교전 플레이어 레벨',
    value: 87,
    range: { min: 55, mean: 88, max: 100 },
  },
];

// Single Figma component (no variants): one story for it, plus boundary stories.
const meta = {
  title: 'Charts/분포와 비교/범위 점 그래프',
  component: RangeDot,
  args: { label: '지표별 비교 대상 범위 · 평균 · 선택 몬스터', rows: ROWS },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1762` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RangeDot>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('최대 4,072')).toBeInTheDocument();
    // Figma bands: 360×16 in range; 교전 수 is out of range, so its scale is [39, 6,576 × 1.05].
    const bands = [...canvasElement.querySelectorAll('rect[data-part="band"]')].map((band) =>
      band.getBoundingClientRect(),
    );
    await expect(bands[1].width).toBeCloseTo(360, 0);
    await expect(bands[1].height).toBeCloseTo(16, 0);
    await expect(bands[0].width / bands[1].width).toBeCloseTo((4072 - 39) / (6576 * 1.05 - 39), 2);
    await expect(await canvas.findByText('평균보다 ▲458%')).toBeInTheDocument();
    await expect(await canvas.findByText('평균보다 ▼17%')).toBeInTheDocument();
  },
};

// Boundary: a metric with no comparison group draws no band and no difference.
export const NoComparator: Story = {
  args: {
    rows: [ROWS[0], { ...ROWS[2], range: null }],
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('비교 대상 없음')).toBeInTheDocument();
  },
};

// Boundary: a value of 0 below the range (0 < min) pads the scale by 5% of the range:
// band = (4072 − 39) / (4072 − (0 − 0.05 × 4033)) of the row.
export const ZeroBelowRange: Story = {
  args: { rows: [{ ...ROWS[0], value: 0 }] },
  play: async ({ canvasElement }) => {
    const band = canvasElement.querySelector('rect[data-part="band"]');
    const plot = band?.closest('svg');
    if (!band || !plot) throw new Error('band not found');
    const ratio = band.getBoundingClientRect().width / plot.getBoundingClientRect().width;
    await expect(ratio).toBeCloseTo((4072 - 39) / (4072 + 0.05 * (4072 - 39)), 2);
  },
};

// Boundary: no data.
export const Empty: Story = {
  args: { rows: [] },
};

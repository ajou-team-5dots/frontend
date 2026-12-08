import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { ACTIVITY_SERIES } from '@/components/charts/parts/chart-config';

import { RatioTrackBar, type RatioTrackRow } from './ratio-track-bar';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Fixed example values drawn in Figma 326:1901 (play style of runs).
const ROWS: RatioTrackRow[] = [
  {
    key: 'gather',
    label: ACTIVITY_SERIES.gather.label,
    value: 63,
    color: ACTIVITY_SERIES.gather.color,
  },
  {
    key: 'mixed',
    label: ACTIVITY_SERIES.mixed.label,
    value: 36,
    color: ACTIVITY_SERIES.mixed.color,
  },
  {
    key: 'combat',
    label: ACTIVITY_SERIES.combat.label,
    value: 1,
    color: ACTIVITY_SERIES.combat.color,
  },
];

// Single Figma component (no variants): one story for it, plus boundary stories.
const meta = {
  title: 'Charts/분포와 비교/비율 막대(트랙)',
  component: RatioTrackBar,
  args: { label: '런별 플레이 양상', rows: ROWS },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1901` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RatioTrackBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('meter', { name: '수집 위주' })).toHaveAttribute(
      'aria-valuenow',
      '63',
    );
  },
};

// Boundary: 0% keeps the row and shows only the track.
export const ZeroShare: Story = {
  args: { rows: ROWS.map((row) => (row.key === 'combat' ? { ...row, value: 0 } : row)) },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('0%')).toBeInTheDocument();
  },
};

// Boundary: no data.
export const Empty: Story = {
  args: { rows: [] },
};

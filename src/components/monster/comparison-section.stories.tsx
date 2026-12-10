import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { ComparisonSection } from './comparison-section';
import { STORY_COMPARISON } from './monster-story-data';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma Section · 다른 몬스터와의 차이 (309:284): one story for the frame, plus a boundary.
const meta = {
  title: 'Monster/Section · 다른 몬스터와의 차이',
  component: ComparisonSection,
  args: { data: STORY_COMPARISON, defaultPeers: 'grade' },
  parameters: {
    nextjs: { appDirectory: true },
    design: { type: 'figma', url: `${FIGMA}309-284` },
  },
  decorators: [
    (Story) => (
      <div className="w-411 pb-ak-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ComparisonSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('동등급(모든 던전·단계)')).toBeInTheDocument();
    await expect(canvas.getByText('같은 장소(숲 · 5단계)의 모든 몬스터')).toBeInTheDocument();
    await expect(canvas.getByText('이 몬스터 · 숲 5단계')).toBeInTheDocument();
    await expect(canvas.getByText('95.7회/일')).toBeInTheDocument();
    await expect(canvas.getByText('평균보다 ▲304%')).toBeInTheDocument();
  },
};

// Boundary: nothing to compare with in the period.
export const NothingToCompare: Story = {
  args: { data: { ...STORY_COMPARISON, empty: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('비교할 몬스터가 없습니다')).toBeInTheDocument();
  },
};

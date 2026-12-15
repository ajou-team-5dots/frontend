import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { STORY_OUTCOMES } from './monster-story-data';
import { OutcomesSection } from './outcomes-section';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma Section · 전투 결과와 최근 변화 (309:268): one story for the frame, plus a boundary.
const meta = {
  title: 'Monster/Section · 전투 결과와 최근 변화',
  component: OutcomesSection,
  args: { data: STORY_OUTCOMES },
  parameters: {
    nextjs: { appDirectory: true },
    design: { type: 'figma', url: `${FIGMA}309-268` },
  },
  decorators: [
    (Story) => (
      <div className="w-411 pb-ak-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof OutcomesSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('조회 기간(11.23 – 11.29) 중 패치 없음')).toBeInTheDocument();
    // The 조회 기간 | 전체 날짜 toggle row is gone (Figma 309:209): the charts are over the view.
    await expect(canvas.queryByRole('group', { name: '아래 두 그래프 집계 기간' })).toBeNull();
    await expect(await canvas.findByText('67.3% · 35회')).toBeInTheDocument();
    await expect(canvas.getByText('미처치 교전 52회 = 100% · 조회 기간 7일')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: '판정 순서' })).toBeInTheDocument();
    // Duration histogram: killed in the query period color, unkilled in outcome/unresolved, so
    // the two groups do not share one color.
    const histogram = canvasElement.querySelector('[aria-label="처치 여부별 교전 지속 시간"]');
    const bars = (fill: string) =>
      [...(histogram?.querySelectorAll(`path.recharts-rectangle[fill="${fill}"]`) ?? [])].map(
        (bar) => getComputedStyle(bar).fill,
      );
    const killed = bars('var(--ak-viz-period-current)');
    const unkilled = bars('var(--ak-viz-outcome-unresolved)');
    await expect(killed.length).toBeGreaterThan(0);
    await expect(unkilled.length).toBeGreaterThan(0);
    await expect(killed[0]).toBe('rgb(3, 121, 122)');
    await expect(unkilled[0]).toBe('rgb(153, 148, 141)');
  },
};

// Boundary: every encounter was killed, so there is nothing to split by how it ended.
export const AllKilled: Story = {
  args: {
    data: {
      ...STORY_OUTCOMES,
      unkilled: { count: 0, share: 0, median: null },
      unkilledEnd: [],
      unkilledCount: 0,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('처치하지 못한 교전이 없습니다')).toBeInTheDocument();
    await expect(await canvas.findByText(/미처치 0회 · 0\.0% · 중앙 –초/)).toBeInTheDocument();
  },
};

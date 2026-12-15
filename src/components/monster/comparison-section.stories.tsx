import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { probeFrames, SECTION_WIDTHS, WIDTHS_A11Y } from '@/components/charts/parts/layout-probes';

import { COLLIDING_COMPARISON } from './monster-collision-story-data';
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

const WIDTH_CASES = [
  ['기본', STORY_COMPARISON],
  ['겹치던 값', COLLIDING_COMPARISON],
] as const;

// The section on the 1280, 1512, 1536 and 1920 screens, with the values whose labels collided
// on production (처치율 최소 98.2 · 최대 100.0과 모두 0인 범위): nothing runs past the section, is cut, overlaps or scrolls
// (#89).
export const Widths: Story = {
  name: '폭별(1280 · 1512 · 1536 · 1920)',
  parameters: { a11y: WIDTHS_A11Y },
  render: () => (
    <div className="flex flex-col gap-ak-24">
      {SECTION_WIDTHS.flatMap(({ screen, className }) =>
        WIDTH_CASES.map(([caseName, data]) => (
          <div
            key={`${screen}-${caseName}`}
            data-screen={`${screen} ${caseName}`}
            className={className}
          >
            <ComparisonSection data={data} defaultPeers="grade" />
          </div>
        )),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    // Charts measure their width after the first paint.
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    const frames = probeFrames(canvasElement);
    await expect(frames).toHaveLength(SECTION_WIDTHS.length * WIDTH_CASES.length);
    await expect(frames).toEqual(frames.map(({ screen }) => ({ screen, issues: [] })));
  },
};

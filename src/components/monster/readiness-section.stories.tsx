import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { STORY_READINESS } from './monster-story-data';
import { ReadinessSection } from './readiness-section';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma Section · 플레이어의 준비 상태와 전투 결과 (309:294): one story for the frame, plus a
// boundary.
const meta = {
  title: 'Monster/Section · 플레이어의 준비 상태와 전투 결과',
  component: ReadinessSection,
  args: { data: STORY_READINESS, placeLabel: '모든 장소 · 전체 단계' },
  parameters: {
    nextjs: { appDirectory: true },
    design: { type: 'figma', url: `${FIGMA}309-294` },
  },
  decorators: [
    (Story) => (
      <div className="w-411 pb-ak-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ReadinessSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(
        '무기별 전투 결과 · 모든 장소 · 전체 단계 · 조회 기간 7일 · 무기 = 교전 때 든 무기 등급(11/16 아이템 정의)',
      ),
    ).toBeInTheDocument();
    await expect(await canvas.findByText('63.6회/일')).toBeInTheDocument();
    await expect(await canvas.findByText('전체 95.9%')).toBeInTheDocument();
    await expect(canvas.getByText(/5명 미만은 숫자 대신/)).toBeInTheDocument();
  },
};

// Boundary: no encounter in any band.
export const NoEncounters: Story = {
  args: { data: { ...STORY_READINESS, empty: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('이 기간에 교전 기록이 없습니다')).toBeInTheDocument();
  },
};

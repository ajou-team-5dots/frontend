import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { AbilitiesSection } from './abilities-section';
import { STORY_ABILITIES } from './monster-story-data';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma Section · 공격 패턴별 부담 (309:313): one story for the frame, plus a boundary.
const meta = {
  title: 'Monster/Section · 공격 패턴별 부담',
  component: AbilitiesSection,
  args: { data: STORY_ABILITIES },
  parameters: {
    nextjs: { appDirectory: true },
    design: { type: 'figma', url: `${FIGMA}309-313` },
  },
  decorators: [
    (Story) => (
      <div className="w-411 pb-ak-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AbilitiesSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('근접 공격')).toBeInTheDocument();
    await expect(canvas.getByText('피해 91.3%')).toBeInTheDocument();
    await expect(canvas.getByText('28.7%')).toBeInTheDocument();
  },
};

// Boundary: no attack in the period.
export const NoAttacks: Story = {
  args: { data: { ...STORY_ABILITIES, rows: [] } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('이 기간에 공격 기록이 없습니다')).toBeInTheDocument();
  },
};

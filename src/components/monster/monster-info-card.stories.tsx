import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent } from 'storybook/test';

import { MonsterInfoCard } from './monster-info-card';
import { STORY_INFO } from './monster-story-data';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma Monster info (309:244) on the monster detail frame: one story for it and a boundary.
const meta = {
  title: 'Monster/Monster Info',
  component: MonsterInfoCard,
  args: { data: STORY_INFO },
  parameters: { design: { type: 'figma', url: `${FIGMA}309-244` } },
  decorators: [
    (Story) => (
      <div className="w-411">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MonsterInfoCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('일반 · 강함(고대의)')).toBeInTheDocument();
    await expect(canvas.getByText('살아 있는 수지 · 생명의 포자 외 6')).toBeInTheDocument();
    await expect(canvas.getByText('숲 · 광산 · 네더')).toBeInTheDocument();
    // Figma 309:244: 162 high (20 + image 120 + 20 + borders), columns 32 apart.
    const box = canvasElement.querySelector('section')?.getBoundingClientRect();
    await expect(box?.height).toBe(162);
    await userEvent.click(canvas.getByRole('button', { name: /등장 장소 보기/ }));
    // The panel floats in a portal (Popover).
    await expect(await screen.findByText('7,798회')).toBeInTheDocument();
  },
};

// Boundary: no drops in the logs and only the field.
export const NoDropsFieldOnly: Story = {
  args: {
    data: {
      ...STORY_INFO,
      dropSummary: '기록 없음',
      dropRows: [],
      dungeonSummary: '필드',
      placeRows: [{ name: '필드', value: '142회' }],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('기록 없음')).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /처치당 평균 획득량/ })).toBeNull();
  },
};

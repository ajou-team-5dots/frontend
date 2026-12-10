import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';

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
    // The artwork fills the 120 image box (Figma 309:245), loaded.
    const image = canvas.getByRole('img', { name: '고대의 균열 추적자' });
    await waitFor(() => expect((image as HTMLImageElement).naturalWidth).toBeGreaterThan(0));
    await expect(image.getBoundingClientRect().width).toBe(118);
    await expect(image.parentElement?.getBoundingClientRect().height).toBe(120);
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

// A monster without artwork (boss summon Rootcore) keeps the Figma placeholder.
export const WithoutImage: Story = {
  args: { data: { ...STORY_INFO, id: 'elderroot_core_stage_1', name: 'Rootcore(소환) · 1단계' } },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole('img')).toBeNull();
    const slot = canvasElement.querySelector('[data-slot="monster-image-placeholder"]');
    await expect(slot?.getBoundingClientRect().width).toBe(120);
    await expect(canvas.getByText('몬스터 이미지')).toBeInTheDocument();
  },
};

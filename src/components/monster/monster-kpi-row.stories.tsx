import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { MonsterKpiRow } from './monster-kpi-row';
import { STORY_KPIS } from './monster-story-data';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma KPI row (309:259): three KPI Cards from outcomes.summary.
const meta = {
  title: 'Monster/KPI Row',
  component: MonsterKpiRow,
  args: { kpis: STORY_KPIS },
  parameters: { design: { type: 'figma', url: `${FIGMA}309-259` } },
  decorators: [
    (Story) => (
      <div className="w-411">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MonsterKpiRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    // Figma values for 11.23 – 11.29: 180.3 회/일 · 0.00 회 · 95.9 %.
    await expect(canvas.getByText('180.3')).toBeInTheDocument();
    await expect(canvas.getByText('0.00')).toBeInTheDocument();
    await expect(canvas.getByText('95.9')).toBeInTheDocument();
    await expect(canvas.getByText('처치 1,210회 / 교전 1,262회')).toBeInTheDocument();
    const cards = [...canvasElement.querySelectorAll('.grid > *')].map((card) =>
      card.getBoundingClientRect(),
    );
    // Figma 540 × 120, 12 apart at 1644.
    await expect(cards[0].height).toBe(120);
    await expect(cards[1].x - cards[0].right).toBe(12);
  },
};

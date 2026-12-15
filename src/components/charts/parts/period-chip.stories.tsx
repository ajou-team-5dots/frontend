import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { PeriodChip } from './period-chip';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// One story per Figma variant (Period=A|B), 16×16 (Chart Part / Period Chip 1484:10823).
const meta = {
  title: 'ChartParts/Period Chip',
  component: PeriodChip,
  args: { period: 'A' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}1484-10823` },
  },
} satisfies Meta<typeof PeriodChip>;

export default meta;

type Story = StoryObj<typeof meta>;

// Figma 1484:10819: viz/period/current #03797a fill, text/on-action white, radius/sm 4.
export const A: Story = {
  args: { period: 'A' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1484-10819` } },
  play: async ({ canvas }) => {
    const chip = canvas.getByText('A');
    const style = getComputedStyle(chip);
    await expect(chip.getBoundingClientRect().width).toBe(16);
    await expect(chip.getBoundingClientRect().height).toBe(16);
    await expect(style.backgroundColor).toBe('rgb(3, 121, 122)');
    await expect(style.color).toBe('rgb(255, 255, 255)');
    await expect(style.borderRadius).toBe('4px');
    await expect(style.fontSize).toBe('12px');
    await expect(style.fontWeight).toBe('700');
  },
};

// Figma 1484:10821: bg/surface, 1px viz/period/compare-ink #97918b border, compare-text #6d6964.
export const B: Story = {
  args: { period: 'B' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1484-10821` } },
  play: async ({ canvas }) => {
    const chip = canvas.getByText('B');
    const style = getComputedStyle(chip);
    await expect(chip.getBoundingClientRect().width).toBe(16);
    await expect(style.backgroundColor).toBe('rgb(255, 255, 255)');
    await expect(style.borderTopWidth).toBe('1px');
    await expect(style.borderTopColor).toBe('rgb(151, 145, 139)');
    await expect(style.color).toBe('rgb(109, 105, 100)');
  },
};

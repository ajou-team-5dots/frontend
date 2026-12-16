import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { PeriodBarRect } from './period-bar';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// No Figma component of its own: the A and B bars of Chart / 기간 비교 (03.8). Sizes are the
// Figma bars of 1451:11475 (32 wide, A 11/24 93.94 high, B 11/17 105.73) and 1451:11856 ("B 돌",
// 4.65 high, low sample), drawn on a 40×120 canvas.
const meta = {
  title: 'ChartParts/Period Bar',
  component: PeriodBarRect,
  args: { period: 'A', x: 4, y: 26.06, width: 32, height: 93.94 },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}1451-11475` },
  },
  render: (args) => (
    <svg width={40} height={120} role="img" aria-label="기간 막대">
      <PeriodBarRect {...args} />
    </svg>
  ),
} satisfies Meta<typeof PeriodBarRect>;

export default meta;

type Story = StoryObj<typeof meta>;

const barOf = (root: HTMLElement) => {
  const bar = root.querySelector<SVGRectElement>('[data-part="bar"]');
  if (!bar) throw new Error('bar not found');
  return bar;
};

// Figma "mark A 11/24": viz/period/current #03797a, no border.
export const A: Story = {
  play: async ({ canvasElement }) => {
    const bar = barOf(canvasElement);
    await expect(getComputedStyle(bar).fill).toBe('rgb(3, 121, 122)');
    await expect(bar.getAttribute('stroke')).toBeNull();
    await expect(bar.getBBox().width).toBe(32);
  },
};

// Figma "mark B 11/17": compare-fill #ebe7e1 with a 1px compare-ink #97918b border inside the box.
export const B: Story = {
  args: { period: 'B', y: 14.27, height: 105.73 },
  play: async ({ canvasElement }) => {
    const bar = barOf(canvasElement);
    const style = getComputedStyle(bar);
    await expect(style.fill).toBe('rgb(235, 231, 225)');
    await expect(style.stroke).toBe('rgb(151, 145, 139)');
    await expect(bar.getAttribute('stroke-width')).toBe('1');
    // The stroke sits inside the 32 box: the rect is 31 wide at x + 0.5.
    await expect(bar.getBBox().width).toBe(31);
  },
};

// Figma "처치 B 20–30초" (1.03 high): too thin for a border, filled with compare-ink.
export const BThin: Story = {
  name: 'B Thin',
  args: { period: 'B', y: 118.97, height: 1.03 },
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11623` } },
  play: async ({ canvasElement }) => {
    const bar = barOf(canvasElement);
    await expect(getComputedStyle(bar).fill).toBe('rgb(151, 145, 139)');
    await expect(bar.getAttribute('stroke')).toBeNull();
  },
};

// Figma "B 돌" (1451:11856): viz/seq-gray-3 #c2bdb6 under the Hatch (Subtle), compare-ink border.
export const BLowSample: Story = {
  name: 'B Low Sample',
  args: { period: 'B', y: 115.35, height: 4.65, lowSample: true },
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11856` } },
  play: async ({ canvasElement }) => {
    const bar = barOf(canvasElement);
    await expect(getComputedStyle(bar).fill).toBe('rgb(194, 189, 182)');
    await expect(getComputedStyle(bar).stroke).toBe('rgb(151, 145, 139)');
    await expect(canvasElement.querySelector('[data-slot="chart-hatch"]')).not.toBeNull();
  },
};

// A low-sample A bar keeps its color under the Hatch (Subtle).
export const ALowSample: Story = {
  name: 'A Low Sample',
  args: { lowSample: true },
  play: async ({ canvasElement }) => {
    await expect(getComputedStyle(barOf(canvasElement)).fill).toBe('rgb(3, 121, 122)');
    await expect(canvasElement.querySelector('[data-slot="chart-hatch"]')).not.toBeNull();
  },
};

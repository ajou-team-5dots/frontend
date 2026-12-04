import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { KpiCard } from './kpi-card';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Text widths differ by 1–2px between macOS and the Linux CI browser, so widths that come from
// text are not compared with Figma numbers. The play functions check the hug structure instead
// (box = children + padding + gap, within 0.5px); sizes that do not depend on text are exact.
async function expectSum(actual: number, expected: number) {
  await expect(Math.abs(actual - expected)).toBeLessThanOrEqual(0.5);
}

// One story per Figma variant (KPI Card, Delta=None|Up|Down).
const meta = {
  title: 'Display/KPI Card',
  component: KpiCard,
  args: { label: '교전 수', value: '14,065회', caption: '모든 장소 · 36일 전체' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-263` },
  },
  decorators: [
    (Story) => (
      // Figma width 404 (3 columns).
      <div className="w-101">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof KpiCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const None: Story = {
  args: { delta: 'none' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-238` } },
};

export const Up: Story = {
  args: { delta: 'up', deltaValue: '12%' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-243` } },
  play: async ({ canvas }) => {
    await document.fonts.ready;
    const value = canvas.getByText('14,065회');
    const percent = canvas.getByText('12%');
    const card = value.closest('[data-slot="card"]');
    const delta = percent.parentElement;
    const icon = delta?.querySelector('svg');
    if (!card || !delta || !icon) throw new Error('KPI Card parts not found');
    const cardBox = card.getBoundingClientRect();
    const valueBox = value.getBoundingClientRect();
    const deltaBox = delta.getBoundingClientRect();
    // Not from text, exact as Figma 292:243: 1px border, 20 sides, 16 top/bottom, icon 16.
    const style = getComputedStyle(card);
    await expect(style.borderLeftWidth).toBe('1px');
    await expect(style.paddingLeft).toBe('20px');
    await expect(style.paddingTop).toBe('16px');
    await expect(icon.getBoundingClientRect().width).toBe(16);
    // Hug: the value hugs its text and Delta sits 8 after it (x = border + 20 + value + 8).
    await expect(valueBox.width).toBeLessThan(cardBox.width - 41);
    await expectSum(deltaBox.left - cardBox.left, 1 + 20 + valueBox.width + 8);
    // Delta = icon 16 + gap 2 + "12%" (the screen-reader text takes no space).
    await expectSum(deltaBox.width, 16 + 2 + percent.getBoundingClientRect().width);
  },
};

export const Down: Story = {
  args: { delta: 'down', deltaValue: '8%' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-253` } },
};

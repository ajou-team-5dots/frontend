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

// One story per Figma variant (KPI Card, Delta=None|Up|Down), with the Figma sample text.
const meta = {
  title: 'Display/KPI Card',
  component: KpiCard,
  args: { label: '교전 수', value: '180.3', unit: '회/일', caption: '교전 1,262회 / 7일' },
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
  args: { delta: 'up', deltaValue: '12.4회/일' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-243` } },
  play: async ({ canvas }) => {
    await document.fonts.ready;
    const value = canvas.getByText('180.3');
    const unit = canvas.getByText('회/일');
    const delta = canvas.getByText('12.4회/일');
    const card = value.closest('[data-slot="card"]');
    const icon = delta.querySelector('svg');
    if (!card || !icon) throw new Error('KPI Card parts not found');
    const cardBox = card.getBoundingClientRect();
    const valueBox = value.getBoundingClientRect();
    const unitBox = unit.getBoundingClientRect();
    const deltaBox = delta.getBoundingClientRect();
    // Not from text, exact as Figma 292:243: 1px border, 20 sides, 16 top/bottom, icon 16.
    const style = getComputedStyle(card);
    await expect(style.borderLeftWidth).toBe('1px');
    await expect(style.paddingLeft).toBe('20px');
    await expect(style.paddingTop).toBe('16px');
    await expect(icon.getBoundingClientRect().width).toBe(16);
    // Hug: value, unit 4 after it, delta 4 after the unit with 4 left padding (Figma 292:243).
    await expect(valueBox.width).toBeLessThan(cardBox.width - 41);
    await expectSum(unitBox.left - valueBox.right, 4);
    await expectSum(deltaBox.left - unitBox.right, 4);
    await expect(getComputedStyle(delta).paddingLeft).toBe('4px');
    // Delta = 4 + icon 16 + gap 2 + text.
    await expect(icon.getBoundingClientRect().left - deltaBox.left).toBe(4);
  },
};

export const Down: Story = {
  args: { delta: 'down', deltaValue: '8.0회/일' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-253` } },
};

// Figma Show scope (BOOLEAN on every variant): "Scope · Caption".
export const WithScope: Story = {
  name: 'Show scope',
  args: { scope: '모든 장소 · 전체 단계', caption: '11.23 – 11.29 · 7일 · 합 1,262회' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-238` } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('모든 장소 · 전체 단계 · 11.23 – 11.29 · 7일 · 합 1,262회'),
    ).toBeVisible();
  },
};

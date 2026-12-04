import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { KpiCard } from './kpi-card';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma text node sizes (proportional digits, as in Figma). Font rounding is allowed under 1px
// per character, so a group of n characters may be off by less than n px.
async function expectNear(actual: number, figma: number, chars: number) {
  await document.fonts.ready;
  await expect(Math.abs(actual - figma)).toBeLessThan(chars);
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
    if (!card || !delta) throw new Error('KPI Card parts not found');
    // Figma 292:243: value 134 wide, "12%" 27 wide, Delta group at x 163.
    await expectNear(value.getBoundingClientRect().width, 134, 7);
    await expectNear(percent.getBoundingClientRect().width, 27, 3);
    await expectNear(
      delta.getBoundingClientRect().left - card.getBoundingClientRect().left,
      163,
      7,
    );
  },
};

export const Down: Story = {
  args: { delta: 'down', deltaValue: '8%' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-253` } },
};

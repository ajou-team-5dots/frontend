import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { KpiCard } from './kpi-card';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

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
};

export const Down: Story = {
  args: { delta: 'down', deltaValue: '8%' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-253` } },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { LegendItem } from './legend-item';

// Legend Item is a single Figma component (no variants), so there is one story with the Figma
// defaults (Bar marker in viz/emphasis/value, label "수집 위주").
const meta = {
  title: 'Display/Legend Item',
  component: LegendItem,
  args: { label: '수집 위주', shape: 'bar' },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=291-114',
    },
  },
} satisfies Meta<typeof LegendItem>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// Figma doc: the low-sample item at the end of a legend uses the chart's look (Marker Fill).
export const LowSample: Story = {
  name: '표본 부족 견본 (Fill=Hollow)',
  args: { label: '표본 부족(그날 교전 30회 미만)', shape: 'circle', fill: 'hollow' },
};

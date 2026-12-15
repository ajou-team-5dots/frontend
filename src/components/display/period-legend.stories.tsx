import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { PeriodLegend } from './period-legend';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma Period Legend (1431:8265). Only Type=막대 is used on the screens (the Page Header of the
// detail pages); Type=선 · 글자 are for the charts of F3 · F4.
const meta = {
  title: 'Display/Period Legend',
  component: PeriodLegend,
  args: {
    view: { from: '2026-11-23', to: '2026-11-29', days: 7 },
    compare: { from: '2026-11-16', to: '2026-11-22', days: 7 },
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}1431-8227` } },
} satisfies Meta<typeof PeriodLegend>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Bar: Story = {
  name: 'Type=막대',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('11.23 – 11.29 · 7일')).toBeVisible();
    await expect(canvas.getByText('11.16 – 11.22 · 7일')).toBeVisible();
    const legend = canvasElement.querySelector<HTMLElement>('[data-slot="period-legend"]');
    const [a, b] = Array.from(legend?.children ?? []);
    const swatch = a?.firstElementChild?.getBoundingClientRect();
    const compareSwatch = b?.firstElementChild;
    // Figma 1431:8227: swatch 12 (radius 2), items 20 apart, height 20; B's swatch has a 1px border.
    await expect({
      swatch: [swatch?.width, swatch?.height],
      radius: a?.firstElementChild && getComputedStyle(a.firstElementChild).borderTopLeftRadius,
      gap: (b?.getBoundingClientRect().left ?? 0) - (a?.getBoundingClientRect().right ?? 0),
      height: legend?.getBoundingClientRect().height,
      border: compareSwatch && getComputedStyle(compareSwatch).borderTopWidth,
    }).toEqual({ swatch: [12, 12], radius: '2px', gap: 20, height: 20, border: '1px' });
  },
};

// Not a Figma variant: no whole compare period before the view (비교 기간 없음).
export const NoCompare: Story = {
  args: { compare: null },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('없음')).toBeVisible();
  },
};

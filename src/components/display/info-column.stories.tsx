import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { InfoColumn } from './info-column';

// The positioner snaps the popup to whole pixels (transform translate), while the anchor edge
// can sit on a fraction from text widths (fonts differ between macOS and the Linux CI), so edges
// may differ by up to half a pixel.

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Expanded=False|True. The panel rows are sample values for the
// story only (Figma keeps them as placeholders until the data is decided).
const meta = {
  title: 'Display/Info Column',
  component: InfoColumn,
  args: {
    label: '드롭 아이템',
    value: '살아 있는 수지 · 생명의 포자 외 6',
    linkLabel: '아이템 8종 · 처치당 평균 획득량 보기',
    columns: ['아이템', '처치당 평균 획득량'],
    rows: [
      { name: '{아이템 이름 1}', value: '{평균 획득량}' },
      { name: '{아이템 이름 2}', value: '{평균 획득량}' },
      { name: '{아이템 이름 3}', value: '{평균 획득량}' },
    ],
  },
  parameters: figma('1032-4583'),
  decorators: [
    (Story) => (
      // Room around the column so the floating panel is not shifted by the viewport edge.
      <div className="p-ak-24 pb-ak-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InfoColumn>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Collapsed: Story = {
  name: 'Expanded=False',
  parameters: figma('965-7071'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const label = canvas.getByText('드롭 아이템').getBoundingClientRect();
    const value = canvas.getByText(/살아 있는 수지/).getBoundingClientRect();
    const link = canvas.getByRole('button').getBoundingClientRect();
    // Figma 965:7071: Caption 18 → 6 → value 20 → 6 → link 24 (74).
    await expect({
      gap1: value.top - label.bottom,
      gap2: link.top - value.bottom,
      height: link.bottom - label.top,
    }).toEqual({ gap1: 6, gap2: 6, height: 74 });
  },
};

export const Expanded: Story = {
  name: 'Expanded=True',
  parameters: figma('1032-4584'),
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('button');
    await userEvent.click(link);
    const panel = await screen.findByRole('dialog');
    // Figma 1032:4584: panel 8 under the link, left-aligned, 320 wide, padding 12/16.
    await waitFor(async () => {
      const box = panel.getBoundingClientRect();
      const anchor = link.getBoundingClientRect();
      await expect({
        gap: Math.abs(box.top - anchor.bottom - 8) <= 0.5,
        left: Math.abs(box.left - anchor.left) <= 0.5,
        width: box.width,
      }).toEqual({ gap: true, left: true, width: 320 });
    });
    await expect(getComputedStyle(panel).padding).toBe('12px 16px');
    await expect(link).toHaveAttribute('aria-expanded', 'true');
  },
};

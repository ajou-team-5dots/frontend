import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, within } from 'storybook/test';

import { CalendarButton } from './calendar-button';

// The positioner snaps the popup to whole pixels (transform translate), while the anchor edge
// can sit on a fraction from text widths (fonts differ between macOS and the Linux CI), so edges
// may differ by up to half a pixel.

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: State=Default|Hover|Open. Same data as Figma: viewed period
// 11.23–11.29 (Blocked), comparison period 11.16–11.22. The button sits at the right edge, as on
// the card header, so the picker opens right-aligned below it.
const meta = {
  title: 'Filters/Calendar Button',
  component: CalendarButton,
  args: {
    defaultValue: { start: new Date(2026, 10, 16), end: new Date(2026, 10, 22) },
    maxDate: new Date(2026, 10, 29),
    today: new Date(2026, 10, 29),
    isDateBlocked: (date: Date) => date >= new Date(2026, 10, 23),
    helper: '이 표에만 적용 · 기본은 직전 7일\n취소선 날짜 = 조회 기간(겹칠 수 없음)',
  },
  parameters: figma('1162-6872'),
  decorators: [
    (Story) => (
      <div className="flex justify-end p-ak-16">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CalendarButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: figma('1162-6679'),
  play: async ({ canvasElement }) => {
    // Figma 36×36, radius 12, accessible name "비교 기준 기간 바꾸기".
    const button = within(canvasElement).getByRole('button', { name: '비교 기준 기간 바꾸기' });
    const { width, height } = button.getBoundingClientRect();
    await expect({ width, height, radius: getComputedStyle(button).borderTopLeftRadius }).toEqual({
      width: 36,
      height: 36,
      radius: '12px',
    });
  },
};

export const Hover: Story = {
  parameters: { ...figma('1162-6687'), pseudo: { hover: true } },
};

export const Open: Story = {
  args: { defaultOpen: true },
  parameters: figma('1162-6695'),
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: '비교 기준 기간 바꾸기' });
    const popup = await screen.findByRole('dialog', { name: '비교 기준 기간 바꾸기 선택' });
    const grid = within(popup).getByRole('grid').parentElement?.getBoundingClientRect();
    const trigger = button.getBoundingClientRect();
    // Figma 1162:6695: picker 8 under the button, right edges aligned, 328×413.
    await expect({
      gap: Math.abs((grid?.top ?? 0) - trigger.bottom - 8) <= 0.5,
      right: Math.abs((grid?.right ?? 0) - trigger.right) <= 0.5,
      width: grid?.width,
      height: grid?.height,
    }).toEqual({ gap: true, right: true, width: 328, height: 413 });
  },
};

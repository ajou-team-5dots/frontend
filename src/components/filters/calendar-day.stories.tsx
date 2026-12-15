import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { CalendarDay } from './calendar-day';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Type=Default|Hover|Today|Outside|Disabled|In-range|Range-start|
// Range-end|Single|Blocked|Compare-start|Compare-in|Compare-end (Day "10"). Hover is forced with storybook-addon-pseudo-states. Outside
// and Blocked days are not selectable in the picker, so those stories disable the button too.
const meta = {
  title: 'Filters/Calendar Day',
  component: CalendarDay,
  args: { day: 10 },
  parameters: figma('392-1840'),
} satisfies Meta<typeof CalendarDay>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: figma('392-1814'),
  play: async ({ canvasElement }) => {
    // Figma cell 40×36.
    const { width, height } = within(canvasElement).getByRole('button').getBoundingClientRect();
    await expect({ width, height }).toEqual({ width: 40, height: 36 });
  },
};

export const Hover: Story = {
  parameters: { ...figma('392-1816'), pseudo: { hover: true } },
};

export const Today: Story = {
  args: { today: true },
  parameters: figma('392-1819'),
};

export const Outside: Story = {
  args: { outside: true, disabled: true },
  parameters: figma('392-1822'),
};

export const Disabled: Story = {
  args: { disabled: true },
  parameters: figma('392-1824'),
};

export const InRange: Story = {
  name: 'In-range',
  args: { selection: 'in-range' },
  parameters: figma('392-1826'),
};

export const RangeStart: Story = {
  name: 'Range-start',
  args: { selection: 'range-start' },
  parameters: figma('392-1829'),
};

export const RangeEnd: Story = {
  name: 'Range-end',
  args: { selection: 'range-end' },
  parameters: figma('392-1833'),
};

export const Single: Story = {
  args: { selection: 'single' },
  parameters: figma('392-1837'),
  play: async ({ canvasElement }) => {
    // Figma 392:1838: dot 32×32, radius/full (999).
    const dot = within(canvasElement).getByRole('button').children[0];
    const { width, height } = dot.getBoundingClientRect();
    await expect({ width, height, radius: getComputedStyle(dot).borderTopLeftRadius }).toEqual({
      width: 32,
      height: 32,
      radius: '999px',
    });
  },
};

export const Blocked: Story = {
  args: { blocked: true, disabled: true },
  parameters: figma('964-7648'),
  play: async ({ canvasElement }) => {
    // Figma 964:7648: band 40×32 at (0, 2), strike 18×1 at (11, 18).
    const cell = within(canvasElement).getByRole('button');
    const origin = cell.getBoundingClientRect();
    const [band, , , strike] = Array.from(cell.children).map((node) => {
      const r = node.getBoundingClientRect();
      return { x: r.left - origin.left, y: r.top - origin.top, width: r.width, height: r.height };
    });
    await expect({ band, strike }).toEqual({
      band: { x: 0, y: 2, width: 40, height: 32 },
      strike: { x: 11, y: 18, width: 18, height: 1 },
    });
  },
};

/** Today inside the other period: drawn as Blocked, without the Today ring (Figma 964:7648). */
export const BlockedToday: Story = {
  name: 'Blocked (today)',
  args: { blocked: true, today: true, disabled: true },
  parameters: figma('964-7648'),
  play: async ({ canvasElement }) => {
    const dot = within(canvasElement).getByRole('button').children[1];
    await expect(getComputedStyle(dot).borderTopWidth).toBe('0px');
    await expect(dot).not.toHaveClass('border-ak-border-selected');
  },
};

/** Band and dot boxes relative to the cell (x, y, width, height). */
function boxesOf(canvasElement: HTMLElement) {
  const cell = within(canvasElement).getByRole('button');
  const origin = cell.getBoundingClientRect();
  return Array.from(cell.children).map((node) => {
    const r = node.getBoundingClientRect();
    return { x: r.left - origin.left, y: r.top - origin.top, width: r.width, height: r.height };
  });
}

export const CompareStart: Story = {
  name: 'Compare-start',
  args: { selection: 'compare-start' },
  parameters: figma('1432-9123'),
  play: async ({ canvasElement }) => {
    // Figma 1432:9123: band 20×32 at (20, 2), dot 32 at (4, 2) with a 1.5 ring, bold 13 day.
    const [band, dot] = boxesOf(canvasElement);
    await expect({ band, dot }).toEqual({
      band: { x: 20, y: 2, width: 20, height: 32 },
      dot: { x: 4, y: 2, width: 32, height: 32 },
    });
    const cell = within(canvasElement).getByRole('button');
    const ring = cell.children[1];
    const text = getComputedStyle(cell.children[2]);
    // The ring is stroke/icon (1.5); Chrome draws a border in whole device pixels (1 at 1x).
    await expect(ring).toHaveClass('border-(length:--ak-stroke-icon)');
    await expect({
      ring: getComputedStyle(ring).borderTopStyle,
      size: text.fontSize,
      weight: text.fontWeight,
    }).toEqual({ ring: 'solid', size: '13px', weight: '700' });
  },
};

export const CompareIn: Story = {
  name: 'Compare-in',
  args: { selection: 'compare-in' },
  parameters: figma('1432-9127'),
  play: async ({ canvasElement }) => {
    // Figma 1432:9127: band 40×32 at (0, 2), no ring, AK/Label/S (14 medium).
    const [band] = boxesOf(canvasElement);
    await expect(band).toEqual({ x: 0, y: 2, width: 40, height: 32 });
    const cell = within(canvasElement).getByRole('button');
    await expect(getComputedStyle(cell.children[1]).borderTopWidth).toBe('0px');
    await expect(getComputedStyle(cell.children[2]).fontSize).toBe('14px');
  },
};

export const CompareEnd: Story = {
  name: 'Compare-end',
  args: { selection: 'compare-end' },
  parameters: figma('1432-9130'),
  play: async ({ canvasElement }) => {
    // Figma 1432:9130: band 20×32 at (0, 2).
    const [band, dot] = boxesOf(canvasElement);
    await expect({ band, dot }).toEqual({
      band: { x: 0, y: 2, width: 20, height: 32 },
      dot: { x: 4, y: 2, width: 32, height: 32 },
    });
  },
};

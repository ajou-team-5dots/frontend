import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { CalendarDay } from './calendar-day';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Type=Default|Hover|Today|Outside|Disabled|In-range|Range-start|
// Range-end|Single (Day "10"). Hover is forced with storybook-addon-pseudo-states. Outside days are
// not selectable in the picker, so the story disables the button too.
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

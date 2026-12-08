import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { DateRangeField } from './date-range-field';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: State=Default|Hover|Focus|Open (Range "11.10 – 11.16 · 7일").
// Hover/Focus are forced with storybook-addon-pseudo-states; Open uses defaultOpen. The field sits
// at the right edge, as in the page header, so the picker opens right-aligned below it.
const meta = {
  title: 'Filters/Date Range Field',
  component: DateRangeField,
  args: {
    defaultValue: { start: new Date(2026, 10, 10), end: new Date(2026, 10, 16) },
    maxDate: new Date(2026, 10, 16),
    today: new Date(2026, 10, 16),
  },
  parameters: figma('291-186'),
  decorators: [
    (Story) => (
      <div className="flex justify-end p-ak-16">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DateRangeField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: figma('291-165'),
  play: async ({ canvasElement }) => {
    // Figma height 36. The width hugs the text (165 in Figma), so it depends on the font.
    const button = within(canvasElement).getByRole('button');
    await expect(button.getBoundingClientRect().height).toBe(36);
    // Figma 291:171: range text left-aligned.
    await expect(getComputedStyle(button).textAlign).toBe('left');
  },
};

export const Hover: Story = {
  parameters: { ...figma('291-172'), pseudo: { hover: true } },
};

export const Focus: Story = {
  parameters: { ...figma('291-179'), pseudo: { focusVisible: true } },
};

export const Open: Story = {
  args: { defaultOpen: true },
  parameters: figma('399-3166'),
  // The open picker is portaled to <body>; keep it off the docs page so it does not cover it.
  tags: ['!autodocs'],
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button');
    // Figma 399:3166: AK/Focus/Ring on the field while open.
    // Tailwind adds empty shadow layers before it, so check the ring part.
    await expect(getComputedStyle(trigger).boxShadow).toContain(
      'rgb(255, 255, 255) 0px 0px 0px 2px, rgb(44, 107, 175) 0px 0px 0px 4px',
    );
    // Focus starts on the selected start day (10), not on the previous-month button.
    const start = await screen.findByRole('button', { name: '2026년 11월 10일' });
    await expect(start).toHaveFocus();
    // Opening by pointer or on load shows no ring on the day (Figma 392:1892 has none).
    const dot = start.children[1];
    await expect(getComputedStyle(dot).boxShadow).not.toContain('rgb(44, 107, 175)');
    await expect(screen.getByRole('button', { name: '이전 달' })).not.toHaveFocus();
    const field = trigger.getBoundingClientRect();
    const picker = (await screen.findByRole('dialog')).getBoundingClientRect();
    // Figma: 8px below the field, right edges aligned.
    await expect({ gap: picker.top - field.bottom, right: picker.right - field.right }).toEqual({
      gap: 8,
      right: 0,
    });
  },
};

// Behavior check, not a Figma variant (no node): opened from the keyboard, focus goes to the start
// day and its dot shows AK/Focus/Ring (opened by pointer or on load it has no ring).
export const KeyboardOpen: Story = {
  name: 'Keyboard open (behavior)',
  parameters: { design: undefined },
  tags: ['!autodocs'],
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button');
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    const start = await screen.findByRole('button', { name: '2026년 11월 10일' });
    await waitFor(() => expect(start).toHaveFocus());
    await expect(getComputedStyle(start.children[1]).boxShadow).toContain(
      'rgb(255, 255, 255) 0px 0px 0px 2px, rgb(44, 107, 175) 0px 0px 0px 4px',
    );
  },
};

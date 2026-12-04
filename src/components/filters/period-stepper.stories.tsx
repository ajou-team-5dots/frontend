import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { PeriodStepper } from './period-stepper';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Boundary=None|Start|End.
const meta = {
  title: 'Filters/Period Stepper',
  component: PeriodStepper,
  args: {
    label: '조회 기간',
    defaultValue: { start: new Date(2026, 10, 10), end: new Date(2026, 10, 16) },
    maxDate: new Date(2026, 10, 16),
    today: new Date(2026, 10, 16),
    boundary: 'none',
    onValueChange: fn(),
  },
  parameters: figma('291-232'),
} satisfies Meta<typeof PeriodStepper>;

export default meta;

type Story = StoryObj<typeof meta>;

export const None: Story = {
  parameters: figma('291-187'),
  play: async ({ canvasElement }) => {
    // Figma: buttons 36×36, gap 6, height 36.
    const canvas = within(canvasElement);
    const previous = canvas.getByRole('button', { name: '이전 기간' }).getBoundingClientRect();
    const field = canvas.getByRole('button', { name: /조회 기간/ }).getBoundingClientRect();
    await expect({
      width: previous.width,
      height: previous.height,
      gap: field.left - previous.right,
    }).toEqual({ width: 36, height: 36, gap: 6 });
  },
};

export const Start: Story = {
  args: { boundary: 'start' },
  parameters: figma('291-202'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: '이전 기간' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: '다음 기간' })).toBeEnabled();
  },
};

export const End: Story = {
  args: { boundary: 'end' },
  parameters: figma('291-217'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: '다음 기간' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: '이전 기간' })).toBeEnabled();
  },
};

// Behavior check, not a Figma variant (no node): previous moves the period back by 7 days.
export const StepBack: Story = {
  name: 'Step back (behavior)',
  parameters: { design: undefined },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: '이전 기간' }));
    await expect(canvas.getByText('11.03 – 11.09 · 7일')).toBeVisible();
    await expect(args.onValueChange).toHaveBeenCalledWith({
      start: new Date(2026, 10, 3),
      end: new Date(2026, 10, 9),
    });
  },
};

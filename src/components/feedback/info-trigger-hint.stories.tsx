import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';

import { InfoTriggerHint } from './info-trigger-hint';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const HINT = '사건 위치 = 사건 직전 10초 안의 마지막 이동 기록\n이동 기록은 1초 간격';

// One story per Figma variant: Hint=Off | On. The ancestors in Figma do not clip, so the story
// leaves room under the trigger for the hint.
const meta = {
  title: 'Feedback/Info Trigger · Hint',
  component: InfoTriggerHint,
  args: { label: '위치 기준', hint: HINT },
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-15092` } },
  decorators: [
    (Story) => (
      <div className="h-40 p-ak-24">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InfoTriggerHint>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The open hint popup (the hidden description span holds the same text, so skip it). */
function findHint() {
  return (
    Array.from(document.querySelectorAll<HTMLElement>('body *')).find(
      (el) => !el.hidden && el.children.length === 0 && el.textContent === HINT,
    ) ?? null
  );
}

function textWidth(node: Node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  return range.getBoundingClientRect().width;
}

export const HintOff: Story = {
  name: 'Hint=Off',
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-15069` } },
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const trigger = within(canvasElement).getByRole('button', { name: '위치 기준' });
    const box = trigger.getBoundingClientRect();
    const label = Array.from(trigger.childNodes).find((n) => n.nodeType === Node.TEXT_NODE);
    if (!label) throw new Error('Label not found');
    // Figma 1043:15069: height 24; hug = label + gap 4 + icon 16 (72 on macOS).
    await expect(box.height).toBe(24);
    await expect(Math.abs(box.width - (textWidth(label) + 4 + 16))).toBeLessThanOrEqual(0.5);
    await expect(trigger).toHaveAccessibleDescription(HINT);
    await expect(findHint()).toBeNull();
    // Keyboard: Tab focuses the trigger and opens the hint, Escape closes it.
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await waitFor(() => expect(findHint()).not.toBeNull());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(findHint()).toBeNull());
  },
};

export const HintOn: Story = {
  name: 'Hint=On',
  args: { defaultOpen: true },
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-15078` } },
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const trigger = within(canvasElement).getByRole('button', { name: '위치 기준' });
    const popup = await waitFor(() => {
      const node = findHint();
      if (!node) throw new Error('Hint not open');
      return node;
    });
    await waitFor(() => expect(getComputedStyle(popup).opacity).toBe('1'));
    const t = trigger.getBoundingClientRect();
    const p = popup.getBoundingClientRect();
    const style = getComputedStyle(popup);
    // Trigger in the Hover state while the hint is open: text/primary, icon/primary.
    const icon = trigger.querySelector('svg');
    if (!icon) throw new Error('Icon not found');
    await waitFor(() => expect(getComputedStyle(trigger).color).toBe('rgb(19, 47, 47)'));
    await waitFor(() => expect(getComputedStyle(icon).color).toBe('rgb(19, 47, 47)'));
    // Figma 1043:15078: Tooltip Type=Hint at (0, 32) = 8 under the 24 high trigger, left edges
    // aligned; padding 8/12, radius 8, border 1, AK/Body/S 14/20, two lines (58 high).
    await expect({
      left: p.left - t.left,
      top: p.top - t.bottom,
      height: p.height,
      padding: [style.paddingTop, style.paddingLeft],
      radius: style.borderTopLeftRadius,
      border: style.borderTopWidth,
      font: [style.fontSize, style.lineHeight],
      maxWidth: style.maxWidth,
      bg: style.backgroundColor,
      color: style.color,
    }).toEqual({
      left: 0,
      top: 8,
      height: 58,
      padding: ['8px', '12px'],
      radius: '8px',
      border: '1px',
      font: ['14px', '20px'],
      maxWidth: '360px',
      bg: 'rgb(255, 255, 255)',
      color: 'rgb(19, 47, 47)',
    });
  },
};

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

// Not a variant: issue #125. Hover opens well before Base UI's default 600ms, and a click opens
// the hint and keeps it open; Escape and a click outside close it.
export const HoverAndClick: Story = {
  name: '호버와 클릭',
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-15092` } },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: '위치 기준' });
    // Hover: open within 300ms (the default 600 would fail this).
    await userEvent.hover(trigger);
    await waitFor(() => expect(findHint()).not.toBeNull(), { timeout: 300 });
    // Click while open: still open well after any close would have run.
    await userEvent.click(trigger);
    await wait(800);
    await expect(findHint()).not.toBeNull();
    // Click outside closes it.
    await userEvent.click(canvasElement.ownerDocument.body);
    await waitFor(() => expect(findHint()).toBeNull());
    // A click alone (a tap, no hover first) opens it; Escape closes it.
    await userEvent.unhover(trigger);
    fireEvent.click(trigger);
    await waitFor(() => expect(findHint()).not.toBeNull(), { timeout: 300 });
    await wait(800);
    await expect(findHint()).not.toBeNull();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(findHint()).toBeNull());
  },
};

// Not a variant: Figma usage note "아이콘만" (Label hidden, 4 on both sides → 24×24).
export const IconOnly: Story = {
  name: '아이콘만',
  args: { label: '판정 순서', iconOnly: true },
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-15092` } },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: '판정 순서' });
    const box = trigger.getBoundingClientRect();
    await expect([box.width, box.height]).toEqual([24, 24]);
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { ChangeBadge } from './change-badge';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Text widths differ by 1–2px between macOS and the Linux CI browser, so widths that come from
// text are not compared with Figma numbers. The play functions check the hug structure instead
// (box = children + padding + gap, within 0.5px); sizes that do not depend on text are exact.
async function expectSum(actual: number, expected: number) {
  await expect(Math.abs(actual - expected)).toBeLessThanOrEqual(0.5);
}

function textWidth(node: Node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  return range.getBoundingClientRect().width;
}

// One story per Figma variant (Change Badge, Tone × Direction: the 5 pairs Figma defines).
const meta = {
  title: 'Display/Change Badge',
  component: ChangeBadge,
  args: { tone: 'harder', direction: 'down', value: '3%' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-286` },
  },
} satisfies Meta<typeof ChangeBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const HarderDown: Story = {
  name: 'Harder / Down',
  args: { tone: 'harder', direction: 'down', value: '3%' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-264` } },
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const badge = canvasElement.querySelector('span');
    const text = Array.from(badge?.childNodes ?? []).find((n) => n.nodeType === Node.TEXT_NODE);
    if (!badge || !text) throw new Error('Change Badge not found');
    const box = badge.getBoundingClientRect();
    // Not from text, exact as Figma 292:264: height 28, radius 8, 12 sides.
    await expect(box.height).toBe(28);
    await expect(getComputedStyle(badge).borderTopLeftRadius).toBe('8px');
    await expect(getComputedStyle(badge).paddingLeft).toBe('12px');
    // Hug: width = 12 + icon 16 + gap 4 + "3%" + 12 (Figma 68 on macOS).
    await expectSum(box.width, 12 + 16 + 4 + textWidth(text) + 12);
  },
};

export const HarderUp: Story = {
  name: 'Harder / Up',
  args: { tone: 'harder', direction: 'up', value: '3%' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-269` } },
};

export const EasierDown: Story = {
  name: 'Easier / Down',
  args: { tone: 'easier', direction: 'down', value: '3%' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-274` } },
};

export const EasierUp: Story = {
  name: 'Easier / Up',
  args: { tone: 'easier', direction: 'up', value: '3%' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-279` } },
};

export const Neutral: Story = {
  name: 'Neutral / None',
  args: { tone: 'neutral' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-284` } },
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const badge = canvasElement.querySelector('span');
    if (!badge) throw new Error('Change Badge not found');
    const box = badge.getBoundingClientRect();
    // Not from text, exact as Figma 292:284: height 28, no fill.
    await expect(box.height).toBe(28);
    await expect(getComputedStyle(badge).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    // Hug: width = 12 + "평소" + 12 (Figma 49 on macOS).
    await expectSum(box.width, 12 + textWidth(badge) + 12);
  },
};

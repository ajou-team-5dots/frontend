import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { ChangeBadge } from './change-badge';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const figma = (nodeId: string) => ({ design: { type: 'figma', url: `${FIGMA}${nodeId}` } });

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

function badgeOf(canvasElement: HTMLElement) {
  const badge = canvasElement.querySelector<HTMLElement>('span');
  if (!badge) throw new Error('Change Badge not found');
  return badge;
}

// One story per Figma variant: Direction=Up|Down|Zero|Empty × Sample=Default|Low ×
// State=Default|Hover (value "0.3%p", as Figma). Hover is forced with pseudo-states.
const meta = {
  title: 'Display/Change Badge',
  component: ChangeBadge,
  args: { direction: 'up', value: '0.3%p' },
  parameters: figma('292-286'),
} satisfies Meta<typeof ChangeBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

const hover = (nodeId: string) => ({ ...figma(nodeId), pseudo: { hover: true } });

export const Up: Story = {
  name: 'Up / Default',
  args: { direction: 'up', value: '0.3%p' },
  parameters: figma('292-269'),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const badge = badgeOf(canvasElement);
    const text = Array.from(badge.childNodes).find((n) => n.nodeType === Node.TEXT_NODE);
    if (!text) throw new Error('value not found');
    const box = badge.getBoundingClientRect();
    const style = getComputedStyle(badge);
    // Not from text, exact as Figma 292:269: height 28, radius 8, 12 sides.
    await expect({ height: box.height, radius: style.borderTopLeftRadius }).toEqual({
      height: 28,
      radius: '8px',
    });
    await expect(style.paddingLeft).toBe('12px');
    // Hug: width = 12 + icon 16 + gap 4 + "0.3%p" + 12 (Figma 91 on macOS).
    await expectSum(box.width, 12 + 16 + 4 + textWidth(text) + 12);
  },
};

export const Down: Story = {
  name: 'Down / Default',
  args: { direction: 'down', value: '0.3%p' },
  parameters: figma('292-274'),
};

export const Zero: Story = {
  name: 'Zero / Default',
  args: { direction: 'zero', value: '0.0%p' },
  parameters: figma('292-284'),
  play: async ({ canvasElement }) => {
    const badge = badgeOf(canvasElement);
    const style = getComputedStyle(badge);
    // Figma 292:284: no fill and no visible stroke; the 1px inside outline only shows on hover.
    await expect({
      bg: style.backgroundColor,
      outline: style.outlineWidth,
      outlineColor: style.outlineColor,
      offset: style.outlineOffset,
      height: badge.getBoundingClientRect().height,
    }).toEqual({
      bg: 'rgba(0, 0, 0, 0)',
      outline: '1px',
      outlineColor: 'rgba(0, 0, 0, 0)',
      offset: '-1px',
      height: 28,
    });
  },
};

export const Empty: Story = {
  name: 'Empty / Default',
  args: { direction: 'empty', value: undefined },
  parameters: figma('958-3996'),
};

export const UpLow: Story = {
  name: 'Up / Low',
  args: { direction: 'up', value: '0.3%p', sample: 'low' },
  parameters: figma('292-279'),
  play: async ({ canvasElement }) => {
    const badge = badgeOf(canvasElement);
    const rect = badge.querySelector('rect');
    // Figma 292:279: no fill, only a 1px dashed 3/2 border; the ink stays (root opaque).
    await expect({
      root: getComputedStyle(badge).opacity,
      bg: getComputedStyle(badge).backgroundColor,
      dash: rect?.getAttribute('stroke-dasharray'),
      stroke: rect && getComputedStyle(rect).strokeWidth,
    }).toEqual({ root: '1', bg: 'rgba(0, 0, 0, 0)', dash: '3 2', stroke: '1px' });
    // The dashed rect covers the badge exactly (stroke centered 0.5 in from each edge).
    const box = badge.getBoundingClientRect();
    const line = rect?.getBoundingClientRect();
    await expect({
      width: (line?.width ?? 0) + 1,
      height: (line?.height ?? 0) + 1,
    }).toEqual({ width: box.width, height: box.height });
  },
};

export const DownLow: Story = {
  name: 'Down / Low',
  args: { direction: 'down', value: '0.3%p', sample: 'low' },
  parameters: figma('292-264'),
};

export const ZeroLow: Story = {
  name: 'Zero / Low',
  args: { direction: 'zero', value: '0.0%p', sample: 'low' },
  parameters: figma('958-3994'),
};

export const EmptyLow: Story = {
  name: 'Empty / Low',
  args: { direction: 'empty', value: undefined, sample: 'low' },
  parameters: figma('958-3998'),
};

export const UpHover: Story = {
  name: 'Up / Default / Hover',
  args: { direction: 'up', value: '0.3%p' },
  parameters: hover('1017-4323'),
};

export const UpLowHover: Story = {
  name: 'Up / Low / Hover',
  args: { direction: 'up', value: '0.3%p', sample: 'low' },
  parameters: hover('1017-4326'),
};

export const DownHover: Story = {
  name: 'Down / Default / Hover',
  args: { direction: 'down', value: '0.3%p' },
  parameters: hover('1017-4330'),
};

export const DownLowHover: Story = {
  name: 'Down / Low / Hover',
  args: { direction: 'down', value: '0.3%p', sample: 'low' },
  parameters: hover('1017-4333'),
};

export const ZeroHover: Story = {
  name: 'Zero / Default / Hover',
  args: { direction: 'zero', value: '0.0%p' },
  parameters: hover('1017-4337'),
};

export const ZeroLowHover: Story = {
  name: 'Zero / Low / Hover',
  args: { direction: 'zero', value: '0.0%p', sample: 'low' },
  parameters: hover('1017-4339'),
};

export const EmptyHover: Story = {
  name: 'Empty / Default / Hover',
  args: { direction: 'empty', value: undefined },
  parameters: hover('1017-4341'),
};

export const EmptyLowHover: Story = {
  name: 'Empty / Low / Hover',
  args: { direction: 'empty', value: undefined, sample: 'low' },
  parameters: hover('1017-4343'),
};

// Not a Figma variant: Compact for the change table's cells, a fixed 88 wide (w-22) that holds the
// longest value the overview writes, 3 digits ("99.9%p"); height, gap and type stay as Default.
export const Compact: Story = {
  name: 'Compact / 99.9%p',
  args: { direction: 'up', value: '99.9%p', density: 'compact' },
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const badge = badgeOf(canvasElement);
    const text = Array.from(badge.childNodes).find((n) => n.nodeType === Node.TEXT_NODE);
    if (!text) throw new Error('value not found');
    const box = badge.getBoundingClientRect();
    const style = getComputedStyle(badge);
    await expect({
      height: box.height,
      left: style.paddingLeft,
      right: style.paddingRight,
    }).toEqual({ height: 28, left: '4px', right: '4px' });
    // Fixed 88, and the widest value (4 + icon 16 + gap 4 + "99.9%p" + 4) fits inside it.
    await expect(box.width).toBe(88);
    await expect(4 + 16 + 4 + textWidth(text) + 4).toBeLessThanOrEqual(88);
  },
};

// Long value at the Default density (12 sides), for comparison with Compact.
export const LongValue: Story = {
  name: 'Up / Default / 99.99%p',
  args: { direction: 'up', value: '99.99%p' },
};

// Not a Figma variant: the cell-detail dialog's instance (1043:13976) has 12 on the left only, so
// its value ends on the row's right edge.
export const End: Story = {
  name: 'Down / Default / end',
  args: { direction: 'down', value: '2.3%p', density: 'end' },
  parameters: figma('1043-13976'),
  play: async ({ canvasElement }) => {
    const badge = badgeOf(canvasElement);
    const style = getComputedStyle(badge);
    await expect({ left: style.paddingLeft, right: style.paddingRight }).toEqual({
      left: '12px',
      right: '0px',
    });
    // Not pressable in the dialog: no hover fill or border.
    await expect(badge.className).not.toMatch(/hover:/);
  },
};

// The end badge under a forced hover keeps no fill and no border (it is not pressable).
export const EndHover: Story = {
  name: 'Down / Default / end / Hover',
  args: { direction: 'down', value: '2.3%p', density: 'end' },
  parameters: { ...figma('1043-13976'), pseudo: { hover: true } },
  play: async ({ canvasElement }) => {
    const style = getComputedStyle(badgeOf(canvasElement));
    await expect({ bg: style.backgroundColor, outline: style.outlineColor }).toEqual({
      bg: 'rgba(0, 0, 0, 0)',
      outline: 'rgba(0, 0, 0, 0)',
    });
  },
};

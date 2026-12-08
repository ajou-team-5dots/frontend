import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { Breadcrumb } from './breadcrumb';
import { measureHug } from './measure-hug';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// Hug structure, not text widths (see measure-hug.ts): box = children + padding + gaps (±0.5)
// and clearly narrower than its parent.
const expectHug = async (
  element: Element | null | undefined,
  options?: Parameters<typeof measureHug>[1],
) => {
  const { width, expected, parentWidth } = await measureHug(element, options);
  await expect(Math.abs(width - expected)).toBeLessThan(0.5);
  await expect(width).toBeLessThan(parentWidth - 1);
};

// Width equals children + gaps (or the text), without the narrower-than-parent check, for boxes
// whose parent hugs them too.
const expectSum = async (
  element: Element | null | undefined,
  options?: Parameters<typeof measureHug>[1],
) => {
  const { width, expected } = await measureHug(element, options);
  await expect(Math.abs(width - expected)).toBeLessThan(0.5);
};

// Breadcrumb (text, separator, text, ...): the nav hugs the list, the list is its items plus
// 4 gaps (space/4), separators are 16, and each text item hugs its text.
const expectBreadcrumb = async (canvasElement: HTMLElement, depth: number) => {
  const nav = canvasElement.querySelector('nav');
  const list = nav?.querySelector('ol');
  const items = [...(list?.querySelectorAll('li') ?? [])];
  await expectHug(nav);
  await expectSum(list, { gap: 4 });
  await expect(items).toHaveLength(depth * 2 - 1);
  await Promise.all(
    items.map(async (item, index) => {
      if (index % 2 === 1) {
        await expect(item.getBoundingClientRect().width).toBe(16);
        return;
      }
      // The item hugs its link or text (narrower than the list), which hugs its own text.
      await expectHug(item);
      await expectSum(item.firstElementChild);
    }),
  );
};

// One story per Figma variant: Depth=2|3|4 (03 · 컴포넌트 > 05 탐색). Depth is the number of
// items. Where 던전·몬스터·역할 link to is not decided yet (확인 필요), so only 메인 has a link.
const meta = {
  title: 'Layout/Breadcrumb',
  component: Breadcrumb,
  parameters: figma('291-315'),
} satisfies Meta<typeof Breadcrumb>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Depth2: Story = {
  name: 'Depth=2',
  args: { items: [{ label: '메인', href: '/' }, { label: '던전' }] },
  parameters: figma('291-302'),
  // Figma 291:302: hug (text widths are not compared, see measure-hug.ts).
  play: async ({ canvasElement }) => {
    await expectBreadcrumb(canvasElement, 2);
  },
};

export const Depth3: Story = {
  name: 'Depth=3',
  args: { items: [{ label: '메인', href: '/' }, { label: '던전' }, { label: '숲' }] },
  parameters: figma('291-307'),
  // Figma 291:307: hug (text widths are not compared, see measure-hug.ts).
  play: async ({ canvasElement }) => {
    await expectBreadcrumb(canvasElement, 3);
  },
};

export const Depth4: Story = {
  name: 'Depth=4',
  args: {
    items: [
      { label: '메인', href: '/' },
      { label: '몬스터' },
      { label: '일반' },
      { label: '고대의 균열 추적자' },
    ],
  },
  parameters: figma('331-1218'),
  // Figma 331:1218: hug (text widths are not compared, see measure-hug.ts).
  play: async ({ canvasElement }) => {
    await expectBreadcrumb(canvasElement, 4);
  },
};

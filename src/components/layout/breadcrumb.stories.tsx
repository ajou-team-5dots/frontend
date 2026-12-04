import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { Breadcrumb } from './breadcrumb';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// Figma rounds each text node's hug width up to a whole pixel (e.g. "메인" 25 vs 24.2 rendered),
// so each text may differ by under 1px and a box holding n texts by under n px.
const expectFigmaWidth = async (
  element: Element | null | undefined,
  figmaWidth: number,
  textCount = 1,
) => {
  await document.fonts.ready;
  const width = element?.getBoundingClientRect().width ?? Number.NaN;
  await expect(Math.abs(width - figmaWidth)).toBeLessThan(textCount);
};

// Figma text widths and separators of each Depth, left to right (text, 16, text, ...), gap 4.
const expectBreadcrumb = async (
  canvasElement: HTMLElement,
  figmaWidth: number,
  texts: number[],
) => {
  const nav = canvasElement.querySelector('nav');
  const items = [...(nav?.querySelectorAll('li') ?? [])];
  await expectFigmaWidth(nav, figmaWidth, texts.length);
  await expect(items).toHaveLength(texts.length * 2 - 1);
  await Promise.all(
    items.map((item, index) =>
      index % 2 === 0
        ? expectFigmaWidth(item, texts[index / 2])
        : expect(item.getBoundingClientRect().width).toBe(16),
    ),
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
  // Figma 291:302: hug width 74, texts 25, 25, separators 16.
  play: async ({ canvasElement }) => {
    await expectBreadcrumb(canvasElement, 74, [25, 25]);
  },
};

export const Depth3: Story = {
  name: 'Depth=3',
  args: { items: [{ label: '메인', href: '/' }, { label: '던전' }, { label: '숲' }] },
  parameters: figma('291-307'),
  // Figma 291:307: hug width 111, texts 25, 25, 13, separators 16.
  play: async ({ canvasElement }) => {
    await expectBreadcrumb(canvasElement, 111, [25, 25, 13]);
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
  // Figma 331:1218: hug width 263, texts 25, 37, 25, 104, separators 16.
  play: async ({ canvasElement }) => {
    await expectBreadcrumb(canvasElement, 263, [25, 37, 25, 104]);
  },
};

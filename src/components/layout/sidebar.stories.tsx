import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { measureHug } from './measure-hug';
import { Sidebar } from './sidebar';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

const OVERVIEW = '/';
const FOREST = '/dungeons/forest';
const ANCIENT_RIFT_STALKER = '/monsters/ancient-rift-stalker';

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

// One story per Figma variant: Page=Overview|Dungeon|Monster × Search=Off|On (03 · 컴포넌트 >
// 10 레이아웃). Page is the current href; Search=On is the search text "균열". The 중간 보스·보스
// lists are not drawn in Figma (always folded), so they are empty here.
const meta = {
  title: 'Layout/Sidebar',
  component: Sidebar,
  args: {
    overview: { label: '전체 대시보드', href: OVERVIEW },
    dungeons: [
      { label: '숲', href: FOREST, kind: 'forest' },
      { label: '바위산', href: '/dungeons/rock', kind: 'rock' },
      { label: '광산', href: '/dungeons/mine', kind: 'mine' },
      { label: '네더', href: '/dungeons/nether', kind: 'nether' },
    ],
    monsterGroups: [
      {
        label: '일반 몬스터',
        roleLabel: '일반',
        monsters: [
          { label: '고대의 균열 추적자', href: ANCIENT_RIFT_STALKER },
          { label: '각성한 균열 추적자', href: '/monsters/awakened-rift-stalker' },
          { label: '낡은 균열 추적자', href: '/monsters/worn-rift-stalker' },
        ],
      },
      { label: '중간 보스', roleLabel: '중간 보스', monsters: [] },
      { label: '보스', roleLabel: '보스', monsters: [] },
    ],
  },
  parameters: {
    ...figma('328-1198'),
    layout: 'fullscreen',
    // The AKKADIA logotype keeps the Figma text/brand color (contrast hold, DESIGN_TOKENS.md).
    // Logotypes are exempt from WCAG 1.4.3, so the contrast check skips only that element.
    a11y: {
      config: { rules: [{ id: 'color-contrast', selector: '*:not([data-logotype])' }] },
    },
  },
  // Figma 328:1014 AKKADIA, 328:1015 subtitle and, with Search=On, 399:1999 Result count hug
  // their text (text widths are not compared, see measure-hug.ts).
  play: async ({ canvasElement }) => {
    const logotype = canvasElement.querySelector('[data-logotype]');
    await expectHug(logotype);
    await expectHug(logotype?.nextElementSibling);
    // Result count 399:1999: left padding 12 + "검색 결과" + gap 4 + count.
    const resultCount = canvasElement.querySelector('[aria-live]');
    if (resultCount?.firstElementChild) {
      await expectHug(resultCount, { paddingX: 12, gap: 4 });
      await expectHug(resultCount.firstElementChild);
    }
  },
  decorators: [
    (Story) => (
      <div className="flex h-dvh">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Sidebar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OverviewSearchOff: Story = {
  name: 'Overview · Search=Off',
  args: { currentHref: OVERVIEW },
  parameters: figma('328-1030'),
};

export const DungeonSearchOff: Story = {
  name: 'Dungeon · Search=Off',
  args: { currentHref: FOREST },
  parameters: figma('328-992'),
};

export const MonsterSearchOff: Story = {
  name: 'Monster · Search=Off',
  args: { currentHref: ANCIENT_RIFT_STALKER },
  parameters: figma('328-1011'),
};

export const OverviewSearchOn: Story = {
  name: 'Overview · Search=On',
  args: { currentHref: OVERVIEW, defaultQuery: '균열' },
  parameters: figma('399-1979'),
};

export const DungeonSearchOn: Story = {
  name: 'Dungeon · Search=On',
  args: { currentHref: FOREST, defaultQuery: '균열' },
  parameters: figma('399-2126'),
};

export const MonsterSearchOn: Story = {
  name: 'Monster · Search=On',
  args: { currentHref: ANCIENT_RIFT_STALKER, defaultQuery: '균열' },
  parameters: figma('399-2264'),
};

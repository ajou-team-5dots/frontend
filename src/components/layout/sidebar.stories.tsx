import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';

import { expect, userEvent, within } from 'storybook/test';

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

// Figma 328:1014 AKKADIA and 328:1015 subtitle hug their text (Brand items-start).
const expectBrand = async (canvasElement: HTMLElement) => {
  const logotype = canvasElement.querySelector('[data-logotype]');
  await expectHug(logotype);
  await expectHug(logotype?.nextElementSibling);
};

// Search result links, in order (the links after the live result count).
const resultLinks = (canvasElement: HTMLElement) => [
  ...canvasElement.querySelectorAll<HTMLAnchorElement>('[aria-live] ~ a'),
];

// Search=On with "균열": the three 일반 monsters match, the first is active, and the result count
// (399:1999: left padding 12 + "검색 결과" + gap 4 + count) hugs its text.
const expectSearchOn = async (canvasElement: HTMLElement) => {
  await expectBrand(canvasElement);
  const resultCount = canvasElement.querySelector('[aria-live]');
  await expect(resultCount).toHaveTextContent('검색 결과3');
  await expectHug(resultCount, { paddingX: 12, gap: 4 });
  await expectHug(resultCount?.firstElementChild);
  const links = resultLinks(canvasElement);
  await expect(links.map((link) => link.textContent)).toEqual([
    '고대의 균열 추적자일반',
    '각성한 균열 추적자일반',
    '낡은 균열 추적자일반',
  ]);
  await expect(links.map((link) => link.hasAttribute('data-active'))).toEqual([true, false, false]);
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
  play: async ({ canvasElement }) => {
    await expectBrand(canvasElement);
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
  play: async ({ canvasElement }) => {
    await expectSearchOn(canvasElement);
  },
};

export const DungeonSearchOn: Story = {
  name: 'Dungeon · Search=On',
  args: { currentHref: FOREST, defaultQuery: '균열' },
  parameters: figma('399-2126'),
  play: async ({ canvasElement }) => {
    await expectSearchOn(canvasElement);
  },
};

export const MonsterSearchOn: Story = {
  name: 'Monster · Search=On',
  args: { currentHref: ANCIENT_RIFT_STALKER, defaultQuery: '균열' },
  parameters: figma('399-2264'),
  play: async ({ canvasElement }) => {
    await expectSearchOn(canvasElement);
  },
};

// Not a Figma variant: many monsters (40 in the open 일반 group). Items keep their Figma heights
// (Sub 40, group head 40) and the monster groups scroll inside the sidebar instead of squeezing.
export const ManyMonsters: Story = {
  name: '몬스터가 많을 때 (behavior)',
  args: {
    currentHref: '/monsters/m-0',
    monsterGroups: [
      {
        label: '일반 몬스터',
        roleLabel: '일반',
        monsters: Array.from({ length: 40 }, (_, index) => ({
          label: `몬스터 ${index + 1}`,
          href: `/monsters/m-${index}`,
        })),
      },
      { label: '중간 보스', roleLabel: '중간 보스', monsters: [] },
      { label: '보스', roleLabel: '보스', monsters: [] },
    ],
  },
  decorators: [
    (Story) => (
      // Figma frame height 1080.
      <div className="flex h-270">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heights = [
      canvas.getByRole('link', { name: '전체 대시보드' }),
      canvas.getByRole('link', { name: '숲' }),
      canvas.getByRole('link', { name: '몬스터 1' }),
      canvas.getByRole('link', { name: '몬스터 40' }),
      canvas.getByRole('button', { name: '보스' }),
    ].map((element) => element.getBoundingClientRect().height);
    await expect(heights).toEqual([48, 40, 40, 40, 40]);
    const list = canvas
      .getByRole('button', { name: '일반 몬스터' })
      .closest('[class*="overflow-y-auto"]');
    if (!list) throw new Error('monster list not found');
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    // The sidebar itself stays at the frame height.
    const aside = canvasElement.querySelector('aside')?.getBoundingClientRect();
    await expect(aside?.height).toBe(1080);
  },
};

// Keyboard behavior of the search (no Figma variant of its own): ↑↓ move the active result, Enter
// opens it, Enter on the clear (×) button only clears, Enter while composing Korean is ignored and
// Esc clears. Link clicks are recorded and stopped so the story does not navigate.
export const Keyboard: Story = {
  name: '검색 키보드 동작',
  args: { currentHref: OVERVIEW, defaultQuery: '균열' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const opened: string[] = [];
    canvasElement.addEventListener(
      'click',
      (event) => {
        const link = event.target instanceof Element ? event.target.closest('a') : null;
        if (!link) return;
        event.preventDefault();
        opened.push(link.getAttribute('href') ?? '');
      },
      { capture: true },
    );
    const active = () =>
      resultLinks(canvasElement).findIndex((link) => link.hasAttribute('data-active'));
    const input = canvas.getByRole('searchbox', { name: '몬스터 검색' });

    await userEvent.click(input);
    await expect(active()).toBe(0);
    await userEvent.keyboard('{ArrowDown}');
    await expect(active()).toBe(1);
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    await expect(active()).toBe(2);
    await userEvent.keyboard('{Enter}');
    await expect(opened).toEqual(['/monsters/worn-rift-stalker']);

    // Enter on the clear button clears the search without opening a result.
    canvas.getByRole('button', { name: '검색어 지우기' }).focus();
    await userEvent.keyboard('{Enter}');
    await expect(input).toHaveValue('');
    await expect(resultLinks(canvasElement)).toHaveLength(0);
    await expect(opened).toHaveLength(1);

    // Enter that confirms an IME composition is not a command.
    await userEvent.type(input, '균열');
    await expect(resultLinks(canvasElement)).toHaveLength(3);
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }),
    );
    await expect(opened).toHaveLength(1);

    await userEvent.keyboard('{Escape}');
    await expect(input).toHaveValue('');
    await expect(resultLinks(canvasElement)).toHaveLength(0);
  },
};

const SIDEBAR_PAGES = [
  { label: '몬스터로', href: ANCIENT_RIFT_STALKER },
  { label: '던전으로', href: FOREST },
  { label: '다른 몬스터로', href: '/monsters/worn-rift-stalker' },
] as const;

/**
 * Pages change while the sidebar stays (root layout): the current monster's group opens when the
 * page moves into it, and a group the user folded stays folded on other moves. No Figma variant.
 */
export const CurrentPageMoves: Story = {
  args: { currentHref: OVERVIEW },
  render: function Render(args) {
    const [currentHref, setCurrentHref] = useState(args.currentHref);
    return (
      <>
        <Sidebar {...args} currentHref={currentHref} />
        <div className="flex flex-col items-start gap-ak-8 p-ak-16">
          {SIDEBAR_PAGES.map((page) => (
            <button key={page.href} type="button" onClick={() => setCurrentHref(page.href)}>
              {page.label}
            </button>
          ))}
        </div>
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('button', { name: '일반 몬스터' });
    await expect(group).toHaveAttribute('aria-expanded', 'false');
    // Into the group: it opens.
    await userEvent.click(canvas.getByRole('button', { name: '몬스터로' }));
    await expect(group).toHaveAttribute('aria-expanded', 'true');
    // The user folds it; moving to a dungeon and to another monster of the same group keeps it.
    await userEvent.click(group);
    await expect(group).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(canvas.getByRole('button', { name: '던전으로' }));
    await expect(group).toHaveAttribute('aria-expanded', 'false');
    // Back into the group from outside: it opens again.
    await userEvent.click(canvas.getByRole('button', { name: '다른 몬스터로' }));
    await expect(group).toHaveAttribute('aria-expanded', 'true');
  },
};

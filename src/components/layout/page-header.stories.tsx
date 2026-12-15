import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { PeriodLegend } from '@/components/display/period-legend';
import { OverviewPeriodFilter } from '@/components/overview/overview-period-filter';

import { measureHug } from './measure-hug';
import { PageHeader } from './page-header';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// Overview: the label "조회 기간/비교 기간" and the Calendar Button Scope=조회·비교 기간 (the page's
// own component, on Figma's data: view 11.23–11.29, compare 11.16–11.22).
const overviewFilters = (
  <OverviewPeriodFilter
    view={{ from: '2026-11-23', to: '2026-11-29' }}
    compare={{ from: '2026-11-16', to: '2026-11-22' }}
    minDate="2026-10-12"
    maxDate="2026-11-29"
  />
);

// Detail pages: the Period Legend at the right end.
const legend = (
  <PeriodLegend
    view={{ from: '2026-11-23', to: '2026-11-29', days: 7 }}
    compare={{ from: '2026-11-16', to: '2026-11-22', days: 7 }}
  />
);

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

interface Box {
  y: number;
  height: number;
}

// Header height and the title block / filters boxes relative to the header top.
const measure = (canvasElement: HTMLElement) => {
  const header = canvasElement.querySelector('header');
  const title = canvasElement.querySelector('h1')?.parentElement;
  const filters = title?.nextElementSibling;
  if (!header || !title || !filters) throw new Error('Page Header parts not found');
  const { top } = header.getBoundingClientRect();
  const box = (element: Element): Box => {
    const rect = element.getBoundingClientRect();
    return { y: rect.top - top, height: rect.height };
  };
  return {
    height: header.getBoundingClientRect().height,
    title: box(title),
    filters: box(filters),
  };
};

// One story per Figma variant: Page=Overview|Dungeon|Monster (03 · 컴포넌트 > 10 레이아웃). Titles
// are the Figma instance texts. Levels without a screen yet (던전, 몬스터, 분류) are Static
// breadcrumb items; only 메인 links. The detail pages' conditions are in the Detail Controls.
const meta = {
  title: 'Layout/Page Header',
  component: PageHeader,
  // The overview's Calendar Button writes the page URL (Next app router).
  parameters: { ...figma('328-1287'), layout: 'fullscreen', nextjs: { appDirectory: true } },
  decorators: [
    (Story) => (
      <div className="p-ak-24">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PageHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  args: { title: '전체 대시보드', filters: overviewFilters },
  parameters: figma('328-1260'),
  // Figma 328:1260: 1644×68, Title block y 14 h 54, Filters y 14 h 54 (label 8 from the button).
  play: async ({ canvasElement }) => {
    const { height, title, filters } = measure(canvasElement);
    await expect(height).toBe(68);
    await expect(title).toEqual({ y: 14, height: 54 });
    await expect(filters).toEqual({ y: 14, height: 54 });
    const button = within(canvasElement).getByRole('button', {
      name: '조회 기간과 비교 기간 바꾸기',
    });
    const label = within(canvasElement).getByText('조회 기간/비교 기간');
    await expect(button.getBoundingClientRect().left - label.getBoundingClientRect().right).toBe(8);
    // Title block children hug (Figma items-start); text widths are not compared.
    await expectHug(canvasElement.querySelector('h1'));
  },
};

// Detail pages: breadcrumb 20 + 4 + title 54 = 78; the Period Legend (20) bottom-aligned at y 58.
const expectDetail = async (canvasElement: HTMLElement) => {
  const { height, title, filters } = measure(canvasElement);
  await expect(height).toBe(78);
  await expect(title).toEqual({ y: 0, height: 78 });
  await expect(filters).toEqual({ y: 58, height: 20 });
  // Title block children hug (Figma items-start); text widths are not compared.
  await expectHug(canvasElement.querySelector('nav'));
  await expectHug(canvasElement.querySelector('h1'));
};

export const Dungeon: Story = {
  args: {
    title: '숲 던전',
    breadcrumb: [{ label: '메인', href: '/' }, { label: '던전' }, { label: '숲' }],
    filters: legend,
  },
  parameters: figma('328-1216'),
  play: async ({ canvasElement }) => expectDetail(canvasElement),
};

export const Monster: Story = {
  args: {
    title: '고대의 균열 추적자',
    breadcrumb: [
      { label: '메인', href: '/' },
      { label: '몬스터' },
      { label: '일반 몬스터' },
      { label: '고대의 균열 추적자' },
    ],
    filters: legend,
  },
  parameters: figma('328-1243'),
  play: async ({ canvasElement }) => expectDetail(canvasElement),
};

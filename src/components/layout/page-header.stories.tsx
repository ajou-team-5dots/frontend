import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components/controls/button';
import { HintTooltip } from '@/components/display/tooltip';
import { PeriodStepper } from '@/components/filters/period-stepper';
import { Select } from '@/components/filters/select';

import { measureHug } from './measure-hug';
import { PageHeader, PageHeaderField } from './page-header';

// The positioner snaps the popup to whole pixels (transform translate), while the anchor edge
// can sit on a fraction from text widths (fonts differ between macOS and the Linux CI), so edges
// may differ by up to half a pixel.

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

const PERIOD = { start: new Date(2026, 10, 23), end: new Date(2026, 10, 29) };

// The global filter at the right end of every page: 조회 기간 only (last period, Boundary=End).
// The header picker shows its helper, as in Figma.
const globalFilters = (
  <PageHeaderField label="조회 기간">
    <PeriodStepper
      label="조회 기간"
      defaultValue={PERIOD}
      boundary="end"
      today={PERIOD.end}
      maxDate={PERIOD.end}
      helper="메인 · 던전 · 몬스터 화면 모두 이 기간으로 집계합니다"
    />
  </PageHeaderField>
);

const RESET_HINT =
  '던전 단계·섹션 집계 기간·몬스터 표 필터를\n처음 상태로 되돌립니다. 조회 기간은 그대로입니다.';

// Dungeon page filters: 던전 단계 Select + 조건 초기화 (Ghost; off while every condition is default).
const dungeonFilters = (
  <>
    <PageHeaderField label="던전 단계">
      <Select
        label="던전 단계"
        options={[
          { value: 'all', label: '전체 단계' },
          { value: '2', label: '2단계' },
          { value: '3', label: '3단계' },
          { value: '4', label: '4단계' },
          { value: '5', label: '5단계' },
        ]}
        defaultValue="all"
      />
    </PageHeaderField>
    <HintTooltip text={RESET_HINT} align="start">
      <Button variant="ghost" aria-disabled>
        조건 초기화
      </Button>
    </HintTooltip>
  </>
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

// One story per Figma variant: Page=Overview|Dungeon|Monster, Hint=Off|Reset (03 · 컴포넌트 >
// 10 레이아웃). Titles and filters are the Figma instance texts. Levels without a screen yet
// (던전, 몬스터, 분류) are Static breadcrumb items; only 메인 links.
const meta = {
  title: 'Layout/Page Header',
  component: PageHeader,
  parameters: { ...figma('328-1287'), layout: 'fullscreen' },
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
  args: { title: '전체 대시보드', filters: globalFilters },
  parameters: figma('328-1260'),
  // Figma 328:1260: 1648×68, Title block y 14 h 54, Filters y 10 h 58.
  play: async ({ canvasElement }) => {
    const { height, title, filters } = measure(canvasElement);
    await expect(height).toBe(68);
    await expect(title).toEqual({ y: 14, height: 54 });
    await expect(filters).toEqual({ y: 10, height: 58 });
    // Title block children hug (Figma items-start); text widths are not compared.
    await expectHug(canvasElement.querySelector('h1'));
  },
};

// Detail pages: breadcrumb 20 + 4 + title 54 + 4 + filter row (12 + 58) = 152; the 조회 기간
// field (58) is bottom-aligned at y 94, level with the page filter row.
const expectDetail = async (canvasElement: HTMLElement) => {
  const { height, title, filters } = measure(canvasElement);
  await expect(height).toBe(152);
  await expect(title).toEqual({ y: 0, height: 152 });
  await expect(filters).toEqual({ y: 94, height: 58 });
  const row = canvasElement.querySelector('h1')?.nextElementSibling;
  const select = row?.firstElementChild?.getBoundingClientRect();
  const headerTop = canvasElement.querySelector('header')?.getBoundingClientRect().top ?? 0;
  await expect((select?.top ?? 0) - headerTop).toBe(94);
  // Title block children hug (Figma items-start); text widths are not compared.
  await expectHug(canvasElement.querySelector('nav'));
  await expectHug(canvasElement.querySelector('h1'));
};

export const Dungeon: Story = {
  args: {
    title: '숲 던전',
    breadcrumb: [{ label: '메인', href: '/' }, { label: '던전' }, { label: '숲' }],
    pageFilters: dungeonFilters,
    filters: globalFilters,
  },
  parameters: figma('328-1216'),
  // Figma 328:1216: 1644×152, page filters 16 apart (Select 200, then the reset button).
  play: async ({ canvasElement }) => {
    await expectDetail(canvasElement);
    const row = canvasElement.querySelector('h1')?.nextElementSibling;
    await expect(row && getComputedStyle(row).columnGap).toBe('16px');
  },
};

export const DungeonHintReset: Story = {
  name: 'Dungeon · Hint=Reset',
  args: Dungeon.args,
  parameters: figma('1030-4540'),
  play: async ({ canvasElement }) => {
    const reset = within(canvasElement).getByRole('button', { name: '조건 초기화' });
    await userEvent.hover(reset);
    const hint = await screen.findByText(/처음 상태로 되돌립니다/, {
      ignore: 'script, style, [hidden]',
    });
    // Figma 1030:4540: Reset hint 8 under the button, left edges aligned.
    await waitFor(async () => {
      const box = hint.getBoundingClientRect();
      const button = reset.getBoundingClientRect();
      await expect({
        gap: Math.abs(box.top - button.bottom - 8) <= 0.5,
        left: Math.abs(box.left - button.left) <= 0.5,
      }).toEqual({ gap: true, left: true });
    });
  },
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
    pageFilters: (
      <PageHeaderField label="집계 범위">
        <Select
          label="집계 범위"
          options={[{ value: 'all', label: '모든 장소 · 전체 단계' }]}
          defaultValue="all"
        />
      </PageHeaderField>
    ),
    filters: globalFilters,
  },
  parameters: figma('328-1243'),
  // Figma 328:1243: 1644×152 (hug, same as Dungeon).
  play: async ({ canvasElement }) => {
    await expectDetail(canvasElement);
  },
};

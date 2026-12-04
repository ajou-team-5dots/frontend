import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { Button } from '@/components/controls/button';
import { SegmentedControl } from '@/components/controls/segmented-control';
import { PeriodStepper } from '@/components/filters/period-stepper';
import { Select } from '@/components/filters/select';

import { PageHeader, PageHeaderField } from './page-header';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

const PERIOD = { start: new Date(2026, 10, 10), end: new Date(2026, 10, 16) };

// Accessible name of the compare-unit Segmented Control. Passed as aria-label for now; becomes the
// required label prop once this branch sits on the #7 review fix.
const COMPARE_UNIT_LABEL = '비교 단위';

// The global filters at the right end of every page (비교 단위 + 조회 기간, last period).
const globalFilters = (
  <>
    <PageHeaderField label={COMPARE_UNIT_LABEL}>
      <SegmentedControl
        label={COMPARE_UNIT_LABEL}
        items={[
          { value: 'daily', label: '일간' },
          { value: 'weekly', label: '주간' },
        ]}
      />
    </PageHeaderField>
    <PageHeaderField label="조회 기간">
      <PeriodStepper label="조회 기간" defaultValue={PERIOD} boundary="end" today={PERIOD.end} />
    </PageHeaderField>
  </>
);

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

// One story per Figma variant: Page=Overview|Dungeon|Monster (03 · 컴포넌트 > 10 레이아웃).
// Titles, captions and filters are the Figma instance texts. Where 던전·몬스터·역할 link to is
// not decided yet (확인 필요), so only 메인 has a link.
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
    // Title block children hug their text (Figma 328:1262: 217).
    await expectFigmaWidth(canvasElement.querySelector('h1'), 217);
  },
};

export const Dungeon: Story = {
  args: {
    title: '숲 던전',
    breadcrumb: [{ label: '메인', href: '/' }, { label: '던전' }, { label: '숲' }],
    caption: '11.10 – 11.16 · 7일 · 전체 단계',
    filters: (
      <>
        <PageHeaderField label="던전 단계">
          <Select
            label="던전 단계"
            options={[
              { value: 'all', label: '전체 단계' },
              { value: '1', label: '1단계' },
              { value: '2', label: '2단계' },
              { value: '3', label: '3단계' },
            ]}
            defaultValue="all"
          />
        </PageHeaderField>
        <Button variant="secondary">초기화</Button>
        {globalFilters}
      </>
    ),
  },
  parameters: figma('328-1216'),
  // Figma 328:1216: 1648×102, Title block y 0 h 102, Filters y 44 h 58.
  play: async ({ canvasElement }) => {
    const { height, title, filters } = measure(canvasElement);
    await expect(height).toBe(102);
    await expect(title).toEqual({ y: 0, height: 102 });
    await expect(filters).toEqual({ y: 44, height: 58 });
    // Title block children hug their text (Figma 328:1205 111, 328:1206 113, 328:1207 164).
    await expectFigmaWidth(canvasElement.querySelector('nav'), 111, 3);
    await expectFigmaWidth(canvasElement.querySelector('h1'), 113);
    await expectFigmaWidth(canvasElement.querySelector('h1')?.nextElementSibling, 164);
  },
};

export const Monster: Story = {
  args: {
    title: '고대의 균열 추적자',
    breadcrumb: [
      { label: '메인', href: '/' },
      { label: '몬스터' },
      { label: '일반' },
      { label: '고대의 균열 추적자' },
    ],
    caption: '모든 장소 · 전체 단계 · 11.10 – 11.16 · 7일',
    filters: (
      <>
        <PageHeaderField label="집계 범위">
          <Select
            label="집계 범위"
            options={[{ value: 'all', label: '모든 장소 · 전체 단계' }]}
            defaultValue="all"
          />
        </PageHeaderField>
        {globalFilters}
      </>
    ),
  },
  parameters: figma('328-1243'),
  // Figma 328:1243: 1648×102 (hug, same as Dungeon).
  play: async ({ canvasElement }) => {
    const { height, title } = measure(canvasElement);
    await expect(height).toBe(102);
    await expect(title).toEqual({ y: 0, height: 102 });
    // Title block children hug their text (Figma 328:1231 263, 328:1233 295, 328:1234 227).
    await expectFigmaWidth(canvasElement.querySelector('nav'), 263, 4);
    await expectFigmaWidth(canvasElement.querySelector('h1'), 295);
    await expectFigmaWidth(canvasElement.querySelector('h1')?.nextElementSibling, 227);
  },
};

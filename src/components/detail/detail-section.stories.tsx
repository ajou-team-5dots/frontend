import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { SegmentedControl } from '@/components/controls/segmented-control';
import { StatusUpdating } from '@/components/display/status-updating';

import { ChartBlock } from './chart-block';
import { DetailSection, DetailSectionToggleRow } from './detail-section';
import { ScopeToggle } from './scope-toggle';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const noop = () => {};

const BODY = (
  <div className="flex gap-ak-24">
    <ChartBlock title="입장 시 레벨" subtitle="입장 시점 기준 · 단계별 분포" className="flex-1">
      <div className="h-48 bg-ak-bg-surface-subtle" />
    </ChartBlock>
    <ChartBlock title="방어구 착용 상태" subtitle="입장 시점 기준 · 착용 칸 수" className="flex-1">
      <div className="h-48 bg-ak-bg-surface-subtle" />
    </ChartBlock>
  </div>
);

// The section frame of the detail pages is not a Figma component: each story points at a
// section of 던전 상세 (309:101) or 몬스터 상세 (309:209) that has that shape.
const meta = {
  title: 'Detail/Detail Section',
  component: DetailSection,
  args: {
    title: '입장한 플레이어',
    subtitle: '예상한 준비 수준의 플레이어가 들어왔나?',
    footnote: '각 막대는 그 단계의 런을 100%로 표시 · 런 수 = 조회 기간 7일 일평균',
    children: BODY,
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}309-157` } },
  decorators: [
    (Story) => (
      // Figma section width 1644. Room below for the 전체 날짜 hint.
      <div className="w-411 pb-ak-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DetailSection>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Header Action group: '집계 기간' + section toggle (Figma 309:157). */
export const Scope: Story = {
  args: {
    actionLabel: '집계 기간',
    action: <ScopeToggle value="period" onValueChange={noop} />,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { level: 2, name: '입장한 플레이어' })).toBeVisible();
    await expect(canvas.getByText('집계 기간')).toBeVisible();
    const section = canvasElement.querySelector('[data-slot="detail-section"]');
    const header = section?.firstElementChild?.getBoundingClientRect();
    const body = section?.children[1]?.getBoundingClientRect();
    const box = section?.getBoundingClientRect();
    // Figma 309:157: header 60 at 21 (border 1 + padding 20), body 20 below it.
    await expect(header?.height).toBe(60);
    await expect((header?.top ?? 0) - (box?.top ?? 0)).toBe(21);
    await expect((body?.top ?? 0) - (header?.bottom ?? 0)).toBe(20);
  },
};

/** Text at the header's right end instead of an action (Figma 309:140, patch status). */
export const Aside: Story = {
  args: {
    title: '던전의 최근 변화',
    subtitle: '입장부터 사망까지 이용량과 전투 부담이 달라졌나?',
    aside: '조회 기간(11.23 – 11.29) 중 패치 없음',
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}309-140` } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/중 패치 없음/)).toBeVisible();
  },
};

/** Status / 업데이트 중 left of the caption while the section reloads (Figma 1113:9761). */
export const Updating: Story = {
  args: {
    actionLabel: '집계 기간',
    action: <ScopeToggle value="all" onValueChange={noop} />,
    status: <StatusUpdating />,
    busy: true,
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}1113-9601` } },
  play: async ({ canvasElement }) => {
    const status = within(canvasElement).getByRole('status');
    const caption = within(canvasElement).getByText('집계 기간');
    const gap = caption.getBoundingClientRect().left - status.getBoundingClientRect().right;
    await expect(gap).toBe(8);
  },
};

/** Toggle row at the top of the body, no toggle in the header (몬스터 상세 S1). */
export const ToggleRow: Story = {
  args: {
    title: '전투 결과와 최근 변화',
    subtitle: '이 몬스터와의 전투는 어떻게 끝났나?',
    toggleRow: {
      label: '아래 두 그래프 집계 기간',
      control: <ScopeToggle value="period" onValueChange={noop} label="아래 두 그래프 집계 기간" />,
    },
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}309-209` } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('아래 두 그래프 집계 기간')).toBeVisible();
  },
};

/** Header toggle + a Field as the body's first line (몬스터 상세 S2 · S3). */
export const Field: Story = {
  args: {
    title: '다른 몬스터와의 차이',
    subtitle: '같은 등급의 다른 몬스터보다 어려운가?',
    actionLabel: '집계 기간',
    action: <ScopeToggle value="period" onValueChange={noop} />,
    field: {
      label: '비교 집단',
      control: (
        <SegmentedControl
          label="비교 집단"
          items={[
            { value: 'grade', label: '같은 등급' },
            { value: 'area', label: '같은 장소' },
          ]}
        />
      ),
    },
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}309-209` } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('group', { name: '비교 집단' })).toBeVisible();
  },
};

/** A toggle row between charts, with its status (몬스터 상세 S1 309:268). */
export const ToggleRowBetweenCharts: Story = {
  args: {
    title: '전투 결과와 최근 변화',
    subtitle: '이 몬스터와의 전투는 어떻게 끝났나?',
    children: (
      <>
        <div className="h-24 bg-ak-bg-surface-subtle" />
        <DetailSectionToggleRow
          label="아래 두 그래프 집계 기간"
          status={<StatusUpdating />}
          control={
            <ScopeToggle value="all" onValueChange={noop} label="아래 두 그래프 집계 기간" />
          }
        />
        {BODY}
      </>
    ),
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}309-268` } },
  play: async ({ canvasElement }) => {
    const status = within(canvasElement).getByRole('status');
    const caption = within(canvasElement).getByText('아래 두 그래프 집계 기간');
    const gap = caption.getBoundingClientRect().left - status.getBoundingClientRect().right;
    await expect(gap).toBe(8);
  },
};

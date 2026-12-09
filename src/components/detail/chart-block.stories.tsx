import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { InfoTrigger } from '@/components/display/info-trigger';
import { InfoTriggerHint } from '@/components/feedback/info-trigger-hint';

import { ChartBlock } from './chart-block';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// "Chart · …" frames of the detail pages; not a Figma component, so the stories point at frames.
const meta = {
  title: 'Detail/Chart Block',
  component: ChartBlock,
  args: {
    title: '입장 시 레벨',
    subtitle: '입장 시점 기준 · 단계별 분포',
    children: <div className="h-48 bg-ak-bg-surface-subtle" />,
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}310-421` } },
  decorators: [
    (Story) => (
      // Figma 789 wide (half of a 1602 section row).
      <div className="w-197 p-ak-8">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ChartBlock>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const title = within(canvasElement).getByRole('heading', { level: 3, name: '입장 시 레벨' });
    const header = title.parentElement?.getBoundingClientRect();
    const chart = canvasElement.querySelector('[data-slot="chart-block"]')?.lastElementChild;
    // Figma 310:422: title 24 + 2 + subtitle 20 = 46, chart 12 below.
    await expect(header?.height).toBe(46);
    await expect((chart?.getBoundingClientRect().top ?? 0) - (header?.bottom ?? 0)).toBe(12);
  },
};

/** With an Info Trigger on the right (Figma 312:374, 런 분류 기준). */
export const WithAction: Story = {
  args: {
    title: '런별 전투·수집 행동 비중',
    subtitle: '단계별 100% · 전투 시간과 채굴 시간으로 나눈 런 유형',
    action: <InfoTrigger label="런 분류 기준" />,
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}312-374` } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: /런 분류 기준/ })).toBeVisible();
  },
};

/** An icon right after the title, 4 apart (몬스터 상세 1043:13375). */
export const WithTitleAside: Story = {
  args: {
    title: '공격 패턴별 부담',
    subtitle: '어떤 공격이 피해를 많이 주나?',
    titleAside: <InfoTriggerHint label="계산 방법" hint="공격 한 번에 잃은 HP 평균" iconOnly />,
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-13375` } },
  play: async ({ canvasElement }) => {
    const title = within(canvasElement).getByRole('heading', { level: 3 });
    const aside = title.nextElementSibling?.getBoundingClientRect();
    await expect((aside?.left ?? 0) - title.getBoundingClientRect().right).toBe(4);
  },
};

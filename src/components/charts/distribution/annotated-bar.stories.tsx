import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { DATAVIZ } from '@/styles/tokens';

import { AnnotatedBar, type AnnotatedBarRow } from './annotated-bar';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Fixed example values drawn in Figma 326:1647: how 795 unresolved encounters ended, in
// decision order. Only 사망 carries its meaning color.
const ROWS: AnnotatedBarRow[] = [
  {
    key: 'death',
    label: '사망',
    description: '교전 중 플레이어 사망',
    share: 12.3,
    count: 98,
    color: DATAVIZ.outcome.death,
  },
  {
    key: 'left',
    label: '던전을 나감',
    description: '종료 후 10초 안에 던전 퇴장',
    share: 3.9,
    count: 31,
  },
  {
    key: 'escaped',
    label: '거리 이탈',
    description: '10초 뒤 추적 거리 밖',
    share: 53.2,
    count: 423,
  },
  {
    key: 'switched',
    label: '다른 몬스터와 싸움',
    description: '10초 안에 다른 몬스터 교전',
    share: 18.2,
    count: 145,
  },
  {
    key: 'stayed',
    label: '근처에 머묾',
    description: '추적 거리 안, 공격 없음',
    share: 11.9,
    count: 95,
  },
  {
    key: 'unknown',
    label: '위치 기록 없음',
    description: '10초 뒤 위치 기록 없음',
    share: 0.4,
    count: 3,
  },
];

// Single Figma component (no variants): one story for it, plus boundary stories. The footnote
// uses the screen copy (M 314:718) and sits below the rows instead of inside the plot.
const meta = {
  title: 'Charts/분포와 비교/가로 막대(설명 포함)',
  component: AnnotatedBar,
  args: {
    label: '처치하지 못한 교전은 어떻게 끝났나?',
    rows: ROWS,
    footnote: '원본 조기 판독 미이행 14회 포함 · 미처치 종료',
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1647` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AnnotatedBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('12.3% · 98회')).toBeInTheDocument();
    await expect(await canvas.findByText('60%')).toBeInTheDocument();
  },
};

// Boundary: a category with 0 encounters keeps its row; the bar is empty and the value reads 0.
export const ZeroCategory: Story = {
  args: {
    rows: ROWS.map((row) => (row.key === 'unknown' ? { ...row, share: 0, count: 0 } : row)),
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('0% · 0회')).toBeInTheDocument();
  },
};

// Boundary: max={0} cannot be a scale end (it would divide by zero); the data's 0/30/60 is used.
export const MaxZero: Story = {
  args: { max: 0 },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('60%')).toBeInTheDocument();
  },
};

// Boundary: no data at all.
export const Empty: Story = {
  args: { rows: [], footnote: undefined },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('표시할 데이터가 없습니다.')).toBeInTheDocument();
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { DATAVIZ } from '@/styles/tokens';

import { AnnotatedBar, type AnnotatedBarRow } from './annotated-bar';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Fixed example values drawn in Figma 326:1647: how 52 unresolved encounters ended, in screen
// order. Only 사망 carries its meaning color (0 here, so its bar is empty).
const ROWS: AnnotatedBarRow[] = [
  {
    key: 'death',
    label: '사망',
    description: '교전 중 플레이어 사망',
    share: 0,
    count: 0,
    color: DATAVIZ.outcome.death,
  },
  {
    key: 'left',
    label: '던전을 나감',
    description: '종료 후 10초 안에 던전 퇴장',
    share: 1.9,
    count: 1,
  },
  {
    key: 'escaped',
    label: '거리 이탈',
    description: '10초 뒤 추적 거리 밖',
    share: 67.3,
    count: 35,
  },
  {
    key: 'switched',
    label: '다른 몬스터와 싸움',
    description: '10초 안에 다른 몬스터 교전',
    share: 21.2,
    count: 11,
  },
  {
    key: 'stayed',
    label: '근처에 머묾',
    description: '추적 거리 안, 공격 없음',
    share: 9.6,
    count: 5,
  },
  {
    key: 'unknown',
    label: '위치 기록 없음',
    description: '10초 뒤 위치 기록 없음',
    share: 0,
    count: 0,
  },
];

// Single Figma component (no variants): one story for it, plus boundary stories. The decision
// order and definitions go in the card footnote, not in the chart (Figma description).
const meta = {
  title: 'Charts/분포와 비교/가로 막대(설명 포함)',
  component: AnnotatedBar,
  args: {
    label: '처치하지 못한 교전은 어떻게 끝났나?',
    rows: ROWS,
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
  play: async ({ canvas, canvasElement }) => {
    // Values with one decimal, 0 as "0.0% · 0회" (monster.js m11).
    await expect(await canvas.findByText('67.3% · 35회')).toBeInTheDocument();
    await expect(await canvas.findAllByText('0.0% · 0회')).toHaveLength(2);
    // Figma scale 0–80% ticked every 20 (largest 67.3%).
    const ticks = await Promise.all(
      ['0%', '20%', '40%', '60%', '80%'].map((tick) => canvas.findByText(tick)),
    );
    await expect(ticks).toHaveLength(5);
    // Figma Plot 322: tick row 26 + five rows of 50 + a last row of 46.
    const rows = canvasElement.querySelectorAll('li svg');
    await expect(rows[0].getBoundingClientRect().height).toBe(50);
    await expect(rows[rows.length - 1].getBoundingClientRect().height).toBe(46);
    // 거리 이탈 67.3% of 80 on the 360 wide scale (x 200–560 at 700): 302.85.
    const bar = canvasElement.querySelectorAll('svg[data-part="bar"]')[1];
    await expect(bar.getBoundingClientRect().width).toBeCloseTo(302.85, 1);
  },
};

// Boundary: under 30 encounters in all, the bars are drawn in viz/low-sample.
export const LowSample: Story = {
  args: {
    rows: ROWS.map((row) => ({ ...row, count: Math.round(row.count / 4) })),
  },
  play: async ({ canvasElement }) => {
    const fills = [...canvasElement.querySelectorAll('svg[data-part="bar"] rect')].map((rect) =>
      rect.getAttribute('fill'),
    );
    await expect(fills.every((fill) => fill === 'var(--ak-viz-low-sample)')).toBe(true);
  },
};

// Boundary: max={0} cannot be a scale end (it would divide by zero); the data's 0–80 is used.
export const MaxZero: Story = {
  args: { max: 0 },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('80%')).toBeInTheDocument();
  },
};

// Boundary: no data at all.
export const Empty: Story = {
  args: { rows: [] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

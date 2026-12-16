import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor } from 'storybook/test';

import { DATAVIZ } from '@/styles/tokens';

import { probeTooltipText, tooltipOpen } from '../parts/chart-probes';
import { pointerTooltipCheck } from '../parts/tooltip-play';

import { AnnotatedBar, type AnnotatedBarRow } from './annotated-bar';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

/** A row's hover target: its plot row (single) or its transparent row box (with B). */
function rowTarget(root: Element, key: string) {
  const target = root.querySelector(
    `[data-row="${key}"][data-part="hover-target"], [data-row="${key}"] [data-part="hover-target"]`,
  );
  if (!target) throw new Error(`${key} row not found`);
  return target;
}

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

// Figma 1451:11737 (Chart / 기간 비교 / 묶은 가로 막대(설명 포함)): A 52 and B 65 unkilled
// encounters, every A bar in viz/period/current (12-15 colors).
const B_VALUES: [number, number][] = [
  [4.6, 3],
  [6.2, 4],
  [55.4, 36],
  [20, 13],
  [12.3, 8],
  [1.5, 1],
];
const COMPARE_ROWS: AnnotatedBarRow[] = ROWS.map((row, i) => ({
  ...row,
  color: DATAVIZ.period.current,
  compare: { share: B_VALUES[i][0], count: B_VALUES[i][1] },
}));

export const Compare: Story = {
  args: { rows: COMPARE_ROWS },
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11737` } },
  decorators: [
    (Story) => (
      // Figma frame 789 wide; w-197 (788) is the nearest width.
      <div className="w-197">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    // A on the name line (Label/S-Strong text/primary), B under it (Caption compare-text).
    const a = (await canvas.findByText('67.3% · 35회')) as unknown as SVGTextElement;
    const b = await canvas.findByText('55.4% · 36회');
    await expect(a).toHaveClass('fill-ak-text-primary', 'text-ak-label-s-strong');
    await expect(getComputedStyle(b).fill).toBe('rgb(109, 105, 100)');
    // Bars 16 high, B 21 under A (5 apart); values 8 right of each bar end.
    const row = canvasElement.querySelector('[data-row="escaped"]');
    if (!row) throw new Error('row not found');
    const [aBar, bBar] = [...row.querySelectorAll<SVGRectElement>('[data-part="bar"]')];
    const aBox = aBar.getBBox();
    const bBox = bBar.getBBox();
    await expect(aBox.height).toBe(16);
    await expect(bBox.y - 0.5 - aBox.y).toBe(21);
    await expect(a.getBBox().x - (aBox.x + aBox.width)).toBe(8);
    await expect(getComputedStyle(bBar).stroke).toBe('rgb(151, 145, 139)');
    // 67.3 of the 0–80 scale; the 0 line in viz/axis/baseline.
    await expect(await canvas.findByText('80%')).toBeInTheDocument();
    const plot = aBar.ownerSVGElement;
    if (!plot) throw new Error('plot not found');
    await expect(aBox.width).toBeCloseTo((plot.getBoundingClientRect().width * 67.3) / 80, 1);
    // Figma: the scale starts at 209 and 80% sits at 680 (117.75 per 20%) in the 789 frame; the
    // story is 788 wide, so the plot is 470.
    const frame = canvasElement.querySelector('[role="figure"]')?.getBoundingClientRect();
    const box = plot.getBoundingClientRect();
    await expect(box.left - (frame?.left ?? 0)).toBe(209);
    await expect(box.width).toBe(470);
    await expect(plot.querySelector('line')).toHaveAttribute(
      'stroke',
      'var(--ak-viz-axis-baseline)',
    );
    // The plot is aria-hidden: each row says its values to screen readers.
    const srOnly = canvas.getByText('조회 A 67.3% · 35회, 비교 B 55.4% · 36회');
    await expect(srOnly).toHaveClass('sr-only');
    await expect(srOnly.closest('li')).not.toBeNull();
    // Two 0.0% · 0회 for A (사망, 위치 기록 없음) next to the 0 line.
    await expect(await canvas.findAllByText('0.0% · 0회')).toHaveLength(2);
  },
};

// A period without unkilled encounters (API pct null): its values read "– · 0회", no bar.
export const CompareEmptyPeriod: Story = {
  args: {
    rows: COMPARE_ROWS.map((row) => ({ ...row, share: null, count: 0 })),
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11737` } },
  decorators: Compare.decorators,
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findAllByText('– · 0회')).toHaveLength(6);
    await expect(canvasElement.querySelector('[data-period="A"] > [data-part="bar"]')).toBeNull();
    await expect(await canvas.findByText('55.4% · 36회')).toBeInTheDocument();
  },
};

// Hover (Figma Tooltip Type=Data by the pointer): the row's value as the chart writes it.
export const TooltipHover: Story = {
  play: async ({ canvasElement }) => {
    await expectPointerTooltip(canvasElement, rowTarget(canvasElement, 'escaped'), {
      fx: 0.3,
      rows: ['조회 기간'],
    });
    await expect(probeTooltipText(canvasElement)).toEqual({
      title: '거리 이탈',
      rows: [['조회 기간', '67.3% · 35회']],
    });
  },
};

// Keyboard: the chart is one tab stop; focus opens the first row, ↓ the next, Escape closes.
// Under 30 encounters in all, the values say 표본 부족.
export const TooltipKeyboard: Story = {
  args: LowSample.args,
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    await waitFor(() =>
      expect(probeTooltipText(canvasElement)).toEqual({
        title: '사망',
        rows: [['조회 기간', '0.0% · 0회 · 표본 부족']],
      }),
    );
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(probeTooltipText(canvasElement).title).toBe('던전을 나감'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(tooltipOpen(canvasElement)).toBe(false));
  },
};

// Hover with B: A then B, each as its bar's value.
export const CompareTooltipHover: Story = {
  ...Compare,
  play: async ({ canvasElement }) => {
    await expectPointerTooltip(canvasElement, rowTarget(canvasElement, 'left'), {
      fx: 0.3,
      rows: ['조회 A', '비교 B'],
    });
    await expect(probeTooltipText(canvasElement)).toEqual({
      title: '던전을 나감',
      rows: [
        ['조회 A', '1.9% · 1회'],
        ['비교 B', '6.2% · 4회'],
      ],
    });
  },
};

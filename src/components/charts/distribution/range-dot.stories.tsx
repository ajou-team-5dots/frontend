import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { expect, fireEvent, userEvent, waitFor } from 'storybook/test';

import { probeTooltipText, tooltipOpen } from '../parts/chart-probes';
import { pointerTooltipCheck } from '../parts/tooltip-play';

import { RangeDot, type RangeDotRow } from './range-dot';
import { formatFixed } from './scale';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Units and decimals as the analysis dashboard writes them (monster.js m2).
const perDay = (value: number) => `${formatFixed(value, 1)}회/일`;
const deaths = (value: number) => `${formatFixed(value, 2)}회`;
const percent = (value: number) => `${formatFixed(value, 1)}%`;
const seconds = (value: number) => `${formatFixed(value, 1)}초`;

// Fixed example values drawn in Figma 326:1762. The kill-time dot is faded (under 30 encounters).
const ROWS: RangeDotRow[] = [
  {
    key: 'encounters',
    label: '교전 수(일평균)',
    value: 95.7,
    range: { min: 4.7, mean: 23.7, max: 57 },
    formatValue: perDay,
    formatScale: perDay,
  },
  {
    key: 'deaths',
    label: '100교전당 사망',
    value: 0,
    range: { min: 0, mean: 0.07, max: 1.01 },
    formatValue: deaths,
    formatScale: deaths,
  },
  {
    key: 'kill-rate',
    label: '처치율',
    value: 98.2,
    range: { min: 73.7, mean: 90.2, max: 100 },
    formatValue: percent,
    formatScale: percent,
  },
  {
    key: 'kill-time',
    label: '처치 시간(혼자 · 중앙값)',
    value: 1.4,
    range: { min: 0.2, mean: 1.9, max: 4.6 },
    lowSample: true,
    formatValue: seconds,
    formatScale: seconds,
  },
  {
    key: 'level',
    label: '교전 플레이어 레벨(중앙값)',
    value: 246,
    range: { min: 134, mean: 197, max: 252 },
  },
];

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

// Single Figma component (no variants): one story for it, plus boundary stories.
const meta = {
  title: 'Charts/분포와 비교/범위 점 그래프',
  component: RangeDot,
  args: { label: '지표별 비교 대상 범위 · 평균 · 이 몬스터', rows: ROWS },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1762` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RangeDot>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Left and width of an element inside the 700 chart, px. */
function boxIn(element: Element, chart: Element) {
  const box = element.getBoundingClientRect();
  return { x: box.x - chart.getBoundingClientRect().x, width: box.width };
}

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    const chart = canvasElement.querySelector('[role="figure"]');
    if (!chart) throw new Error('chart not found');
    await expect(await canvas.findByText('평균 23.7회/일')).toBeInTheDocument();
    await expect(await canvas.findByText('최대 57.0회/일')).toBeInTheDocument();
    await expect(await canvas.findByText('평균보다 ▲304%')).toBeInTheDocument();
    await expect(await canvas.findByText('평균보다 ▼100%')).toBeInTheDocument();
    // Figma bands (plot x 170–530): 교전 수 on 0–100 → 186.9–375.2, 처치율 on 50–100 →
    // 340.6–530, 레벨 on 100–252 → 250.5–530.
    const bands = [...canvasElement.querySelectorAll('rect[data-part="band"]')].map((band) =>
      boxIn(band, chart),
    );
    await expect(bands[0].x).toBeCloseTo(186.9, 0);
    await expect(bands[0].width).toBeCloseTo(188.3, 0);
    await expect(bands[1].width).toBeCloseTo(360, 0);
    await expect(bands[2].x).toBeCloseTo(340.6, 0);
    await expect(bands[4].x).toBeCloseTo(250.5, 0);
    // Rows every 74: the second band starts 74 below the first.
    const tops = [...canvasElement.querySelectorAll('rect[data-part="band"]')].map(
      (band) => band.getBoundingClientRect().y,
    );
    await expect(tops[1] - tops[0]).toBe(74);
    // The kill-time dot is faded, and the legend ends with the low-sample item.
    const dots = canvasElement.querySelectorAll('circle[data-part="dot"]');
    await expect(dots[3].getAttribute('opacity')).toBe('0.4');
    await expect(await canvas.findByText('표본 부족(교전 30회 미만)')).toBeInTheDocument();
  },
};

// Boundary: a metric with no comparison group draws no band and no difference.
export const NoComparator: Story = {
  args: {
    rows: [ROWS[0], { ...ROWS[2], range: null }],
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('비교할 값 없음')).toBeInTheDocument();
  },
};

// Boundary: a value of 0 below the range starts the scale at 0 (Figma 100교전당 사망 row).
export const ZeroBelowRange: Story = {
  args: { rows: [{ ...ROWS[0], value: 0, range: { min: 4.7, mean: 23.7, max: 57 } }] },
  play: async ({ canvasElement }) => {
    const band = canvasElement.querySelector('rect[data-part="band"]');
    const plot = band?.closest('svg');
    if (!band || !plot) throw new Error('band not found');
    const ratio = band.getBoundingClientRect().width / plot.getBoundingClientRect().width;
    // Step 20 for 57 over 3 steps: scale 0–57.
    await expect(ratio).toBeCloseTo((57 - 4.7) / 57, 2);
  },
};

// Boundary: no data.
export const Empty: Story = {
  args: { rows: [] },
};

// Monster screen (Figma 314:719): the dot's legend names the place its values come from, an
// icon-only hint explains it, and the value column has a head.
export const OnMonsterScreen: Story = {
  args: {
    selfLabel: '이 몬스터 · 숲 5단계',
    selfHint: '이 몬스터 값 = 숲 · 5단계 기준(모든 장소면 교전이 가장 많은 장소)',
    valueHeading: '이 몬스터 · 평균 대비',
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}314-719` } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('이 몬스터 · 숲 5단계')).toBeInTheDocument();
    await expect(await canvas.findByText('이 몬스터 · 평균 대비')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: '기준 장소' })).toBeInTheDocument();
  },
};

// Boundary: this monster has no value for a metric (no solo kill → no time to kill): the row
// stays with "비교할 값 없음" and "–" (monster.js m2 draws all five metrics).
export const NoValueForMetric: Story = {
  args: { rows: [ROWS[0], { ...ROWS[3], value: null, range: null }] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('비교할 값 없음')).toBeInTheDocument();
    await expect(canvas.getByText('–')).toBeInTheDocument();
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
  },
};

/** A row's hover target (the whole row). */
function row(root: Element, key: string) {
  const target = root.querySelector(`li[data-row="${key}"]`);
  if (!target) throw new Error(`${key} row not found`);
  return target;
}

// Hover (Figma Tooltip Type=Data by the pointer): this monster's value, the group's mean and
// range as the row writes them; the faded kill-time dot says 표본 부족.
export const TooltipHover: Story = {
  play: async ({ canvasElement }) => {
    await expectPointerTooltip(canvasElement, row(canvasElement, 'encounters'), {
      fx: 0.4,
      rows: ['이 몬스터', '비교 대상 평균', '비교 대상 최소–최대'],
    });
    await expect(probeTooltipText(canvasElement)).toEqual({
      title: '교전 수(일평균)',
      rows: [
        ['이 몬스터', '95.7회/일'],
        ['비교 대상 평균', '23.7회/일'],
        ['비교 대상 최소–최대', '4.7회/일 – 57.0회/일'],
      ],
    });
    await expectPointerTooltip(canvasElement, row(canvasElement, 'kill-time'), { fx: 0.4 });
    await waitFor(() =>
      expect(probeTooltipText(canvasElement).rows[0]).toEqual(['이 몬스터', '1.4초 · 표본 부족']),
    );
  },
};

// Keyboard: the chart is one tab stop (before the legend hint); focus opens the first row, ↓ the
// next, End the last, Escape closes. The legend names the place (screen legend).
export const TooltipKeyboard: Story = {
  args: OnMonsterScreen.args,
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    await waitFor(() => expect(probeTooltipText(canvasElement).title).toBe('교전 수(일평균)'));
    await expect(probeTooltipText(canvasElement).rows[0][0]).toBe('이 몬스터 · 숲 5단계');
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(probeTooltipText(canvasElement).title).toBe('100교전당 사망'));
    await userEvent.keyboard('{End}');
    await waitFor(() =>
      expect(probeTooltipText(canvasElement).title).toBe('교전 플레이어 레벨(중앙값)'),
    );
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(tooltipOpen(canvasElement)).toBe(false));
  },
};

/** Rows that drop to two at a press (data changing under an open tooltip). */
function ShrinkingRangeDot({ rows: initial, ...props }: Parameters<typeof RangeDot>[0]) {
  const [rows, setRows] = useState(initial);
  return (
    <>
      <button type="button" onClick={() => setRows(initial.slice(0, 2))}>
        행 줄이기
      </button>
      <RangeDot {...props} rows={rows} />
    </>
  );
}

// The open row goes away (fewer rows): the tooltip closes instead of reading a missing row.
export const TooltipRowsShrink: Story = {
  render: (args) => <ShrinkingRangeDot {...args} />,
  play: async ({ canvas, canvasElement }) => {
    await expectPointerTooltip(canvasElement, row(canvasElement, 'level'), { fx: 0.4 });
    // fireEvent: a click would move the pointer off the row first.
    fireEvent.click(canvas.getByRole('button', { name: '행 줄이기' }));
    await waitFor(() => expect(canvasElement.querySelectorAll('li[data-row]')).toHaveLength(2));
    await expect(tooltipOpen(canvasElement)).toBe(false);
  },
};

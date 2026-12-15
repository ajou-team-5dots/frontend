import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

import { probeTooltip } from '../parts/chart-probes';
import { pointerTooltipCheck } from '../parts/tooltip-play';
import { probeFrames, WIDTHS_A11Y } from '../parts/layout-probes';
import { DotLineChart, type StageRateDatum } from './dot-line-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

// Figma 326:1120 example: value = count / total (43/337 = 12.8%); 5단계 has 26 runs (low-sample).
const STAGES: StageRateDatum[] = [
  { stage: '2단계', count: 43, total: 337 },
  { stage: '3단계', count: 24, total: 198 },
  { stage: '4단계', count: 17, total: 152 },
  { stage: '5단계', count: 5, total: 26 },
];

const meta = {
  title: 'Charts/추이/점 선 그래프(값 라벨)',
  component: DotLineChart,
  args: {
    label: '단계별 사망 경험 비율',
    data: STAGES,
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1120` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DotLineChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('12.8%')).toBeInTheDocument();
    await expect(await canvas.findByText('43/337런')).toBeInTheDocument();
    // Hub scale (dungeon.js deathLine): 19.2% × 1.15 → 0–30% by 10.
    await expect(await canvas.findByText('30%')).toBeInTheDocument();
    // Points sit in the middle of equal stage bands (Figma 124 for the first at 700 wide),
    // not at the plot edge (48).
    await expect(Number(canvas.getByText('2단계').getAttribute('x'))).toBeGreaterThan(100);
    // 5단계 (26 runs): value in text/tertiary, hollow point, the segment to it at 40%.
    await expect(canvas.getByText('19.2%')).toHaveClass('fill-ak-text-tertiary');
    const faded = [...canvasElement.querySelectorAll('.recharts-line-curve')].filter(
      (curve) => curve.getAttribute('stroke-opacity') === '0.4',
    );
    await expect(faded).toHaveLength(1);
    await expect(faded[0]).toHaveAttribute('stroke', 'var(--ak-viz-period-current)');
    // The full-strength line stops at 4단계 (it never runs under the faded segment).
    const solid = [...canvasElement.querySelectorAll('.recharts-line-curve')].find(
      (curve) =>
        curve.getAttribute('stroke') === 'var(--ak-viz-period-current)' &&
        !curve.hasAttribute('stroke-opacity'),
    );
    if (!solid) throw new Error('line not found');
    await expect(solid.getBoundingClientRect().right).toBeLessThan(
      faded[0].getBoundingClientRect().right - 100,
    );
  },
};

export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

export const Tooltip: Story = {
  args: { defaultTooltipIndex: 2 },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('11.2% · 17/152런')).toBeInTheDocument();
    // The tooltip stays inside the chart box, unclipped.
    await waitFor(() => {
      const probe = probeTooltip(canvasElement);
      if (!probe) throw new Error('tooltip not found');
      expect(probe.clippedBy).toBeNull();
      expect(probe.tooltip.left).toBeGreaterThanOrEqual(probe.chart.left);
      expect(probe.tooltip.right).toBeLessThanOrEqual(probe.chart.right);
      expect(probe.tooltip.top).toBeGreaterThanOrEqual(probe.chart.top);
      expect(probe.tooltip.bottom).toBeLessThanOrEqual(probe.chart.bottom);
    });
  },
};

// 던전 상세 309:101 map stage band (1043:15862): the stage the maps beside the chart show.
export const HighlightStage: Story = {
  args: { highlightStage: STAGES[1].stage },
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-15862` } },
  play: async ({ canvasElement }) => {
    const band = canvasElement.querySelector('rect[fill="var(--ak-viz-emphasis-selection)"]');
    await expect(band?.getAttribute('width')).toBe('64');
  },
};

// A stage without runs (0/0, API rate null): no point, value label or line to it, only the stage
// and "0/0런" under the axis (analysis dungeon.js deathLine). 바위산 10/20 하루.
export const StageWithoutRuns: Story = {
  args: {
    data: [
      { stage: '2단계', count: 0, total: 0 },
      { stage: '3단계', count: 2, total: 2 },
      { stage: '4단계', count: 1, total: 10 },
      { stage: '5단계', count: 0, total: 0 },
    ],
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('100.0%')).toBeInTheDocument();
    await expect(canvas.getByText('10.0%')).toBeInTheDocument();
    await expect(canvas.queryByText('0.0%')).not.toBeInTheDocument();
    await expect(canvas.getAllByText('0/0런')).toHaveLength(2);
    // Two points (3단계, 4단계), one segment between them.
    await expect(canvasElement.querySelectorAll('.recharts-line-dots circle')).toHaveLength(2);
  },
};

/** 던전 상세 (313:441): the chart 300 high beside the maps. */
export const TallPlot: Story = {
  args: { plotHeight: 300 },
  parameters: { design: { type: 'figma', url: `${FIGMA}313-437` } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg.recharts-surface')?.getAttribute('height')).toBe(
      '300',
    );
  },
};

// 네더 (운영에서 발견): 4단계 2/2런 = 100%. Hub scale 0–100% by 25 instead of 22 ticks by 5 up
// to 105%; the axis stops at 100% and the "100.0%" label stays inside the chart.
export const FullRate: Story = {
  args: {
    data: [
      { stage: '2단계', count: 0, total: 1 },
      { stage: '3단계', count: 0, total: 3 },
      { stage: '4단계', count: 2, total: 2 },
      { stage: '5단계', count: 1, total: 7 },
    ],
  },
  play: async ({ canvas, canvasElement }) => {
    const label = await canvas.findByText('100.0%');
    const axisTicks = canvas.getAllByText(/^\d+%$/).map((tick) => tick.textContent);
    await expect(axisTicks).toEqual(['0%', '25%', '50%', '75%', '100%']);
    await expect(canvas.queryByText('105%')).not.toBeInTheDocument();
    const surface = canvasElement.querySelector('svg.recharts-surface');
    if (!surface) throw new Error('chart not found');
    await expect(label.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      surface.getBoundingClientRect().top,
    );
  },
};

// Figma Chart / 기간 비교 / 단계별 점 선 그래프 (1451:11967), 숲 11/23–11/29 against 11/16–11/22:
// A solid with filled points, B dashed with hollow points, each value at its point, "A 1/3런 ·
// B 2/8런" under each stage, the map's 3단계 banded. Points under 30 runs are faded.
const A_STAGES: StageRateDatum[] = [
  { stage: '2단계', count: 1, total: 3 },
  { stage: '3단계', count: 0, total: 30 },
  { stage: '4단계', count: 2, total: 9 },
  { stage: '5단계', count: 0, total: 8 },
];
const B_STAGES: StageRateDatum[] = [
  { stage: '2단계', count: 2, total: 8 },
  { stage: '3단계', count: 3, total: 32 },
  { stage: '4단계', count: 1, total: 12 },
  { stage: '5단계', count: 1, total: 10 },
];

export const TwoPeriods: Story = {
  args: {
    data: A_STAGES,
    compareData: B_STAGES,
    highlightStage: '3단계',
    plotHeight: 560,
  },
  decorators: [
    (Story) => (
      // Figma chart width 520.
      <div className="w-130">
        <Story />
      </div>
    ),
  ],
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11967` } },
  play: async ({ canvas, canvasElement }) => {
    const svg = await waitFor(() => {
      const found = canvasElement.querySelector('svg.recharts-surface');
      if (!found) throw new Error('no chart yet');
      return found;
    });
    await expect(svg.getBoundingClientRect().height).toBe(560);
    // Figma Plot 560: the top grid at 24, the baseline at 470.
    const lineY = (part: string) =>
      [...svg.querySelectorAll(`[data-chart-line="${part}"]`)].map((line) =>
        Math.floor(Number(line.getAttribute('y1'))),
      );
    await expect(Math.min(...lineY('grid'))).toBe(24);
    await expect(lineY('baseline')).toEqual([470]);
    // The stage, A and B lines centered at 488 · 509 · 529.
    const { top } = svg.getBoundingClientRect();
    const centerOf = (el: Element) => {
      const r = el.getBoundingClientRect();
      return Math.round(r.top + r.height / 2 - top);
    };
    const tick = svg.querySelector('[data-part="stage-tick"]');
    await expect([...(tick?.querySelectorAll('text') ?? [])].map(centerOf)).toEqual([
      488, 509, 529,
    ]);
    // The y labels in AK/Body/S (14/20).
    await expect(getComputedStyle(canvas.getByText('40%')).fontSize).toBe('14px');
    // The band from the top grid to 4 under B: 72 × 524 from 24.
    const bandBox = svg.querySelector('[data-part="stage-band"]');
    await expect(Number(bandBox?.getAttribute('y'))).toBe(24);
    // y label column 44, the grid 4 short of the 520 edge: the 3단계 band at x 185 (Figma).
    await expect(Number(bandBox?.getAttribute('x'))).toBe(185);
    const base = svg.querySelector('[data-chart-line="baseline"]');
    await expect([base?.getAttribute('x1'), base?.getAttribute('x2')].map(Number)).toEqual([
      44, 516,
    ]);
    await expect(Number(bandBox?.getAttribute('height'))).toBe(524);
    // 0.0% on the axis: 19 over its point (Figma 451 for the point at 470), 18 right of it.
    const zero = canvas.getAllByText('0.0%')[0];
    await expect(Number(zero.getAttribute('y'))).toBe(470 - 19);
    // Axis 0–40% by 10 (Figma).
    await expect(canvas.getByText('40%')).toBeInTheDocument();
    const curves = [...svg.querySelectorAll('path.recharts-line-curve')];
    const b = curves.find(
      (path) => path.getAttribute('stroke') === 'var(--ak-viz-period-compare-ink)',
    );
    const a = curves.find((path) => path.getAttribute('stroke') === 'var(--ak-viz-period-current)');
    await expect(a?.getAttribute('stroke-width')).toBe('2.5');
    await expect(b?.getAttribute('stroke-width')).toBe('2');
    await expect(b?.getAttribute('stroke-dasharray')).toBe('6 4');
    // A: 3단계 (30 runs) solid, the others faded; B: 3단계 (32) hollow, the others faded.
    await expect(svg.querySelectorAll('[data-fill="solid"]')).toHaveLength(1);
    await expect(svg.querySelectorAll('[data-fill="hollow"]')).toHaveLength(1);
    await expect(svg.querySelectorAll('[data-fill="faded"]')).toHaveLength(6);
    // Values: A bold period/current, B caption compare-text.
    const a2 = canvas.getByText('33.3%');
    await expect(getComputedStyle(a2).fill).toBe('rgb(3, 121, 122)');
    await expect(getComputedStyle(a2).fontWeight).toBe('700');
    await expect(getComputedStyle(canvas.getByText('25.0%')).fill).toBe('rgb(109, 105, 100)');
    // Denominators under each stage.
    await expect(canvas.getByText('A 1/3런')).toBeInTheDocument();
    await expect(canvas.getByText('B 3/32런')).toBeInTheDocument();
    // The map's stage: 72 wide band, radius/sm 4.
    const band = svg.querySelector('[data-part="stage-band"]');
    await expect(band?.getAttribute('width')).toBe('72');
    await expect(band?.getAttribute('rx')).toBe('4');
    await expect(getComputedStyle(canvas.getByText('3단계')).fontWeight).toBe('700');
  },
};

// Hover follows the pointer (issue #91): 12 right of it, flipped left at the right edge, never
// taking the pointer; A then B (one row each).
export const TwoPeriodsTooltip: Story = {
  args: TwoPeriods.args,
  decorators: TwoPeriods.decorators,
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector('svg.recharts-surface');
    if (!svg) throw new Error('chart not rendered');
    await expectPointerTooltip(canvasElement, svg, {
      fx: 0.15,
      fy: 0.5,
      rows: ['사망 경험 비율 · 조회 A', '사망 경험 비율 · 비교 B'],
    });
    await expectPointerTooltip(canvasElement, svg, { fx: 0.85, fy: 0.5, side: 'left' });
  },
};

// Two low rates at one stage (production 12-15, B 11.02–11.08 and the #90 mock): 3단계 0.0% in
// both periods, 5단계 A 0.0% under B 3.1%. The lower label sits right of its point (Figma 18) and
// moves further right until it clears the other period's label; at the 2xl width (520) and the
// stacked full width (1194).
const NEAR_ZERO_A: StageRateDatum[] = [
  { stage: '2단계', count: 1, total: 3 },
  { stage: '3단계', count: 0, total: 30 },
  { stage: '4단계', count: 2, total: 9 },
  { stage: '5단계', count: 0, total: 32 },
];
const NEAR_ZERO_B: StageRateDatum[] = [
  { stage: '2단계', count: 4, total: 78 },
  { stage: '3단계', count: 0, total: 53 },
  { stage: '4단계', count: 2, total: 21 },
  { stage: '5단계', count: 1, total: 32 },
];

export const NearZeroLabels: Story = {
  name: '축에 붙은 낮은 값(폭별)',
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11967` }, a11y: WIDTHS_A11Y },
  decorators: [(Story) => <Story />],
  render: (args) => (
    <div className="flex flex-col gap-ak-24">
      {['w-130', 'w-298.5'].map((className) => (
        <div key={className} data-screen={className} className={className}>
          <DotLineChart
            {...args}
            data={NEAR_ZERO_A}
            compareData={NEAR_ZERO_B}
            highlightStage="3단계"
            plotHeight={560}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      if (canvasElement.querySelectorAll('svg.recharts-surface').length < 2) {
        throw new Error('no chart yet');
      }
    });
    await document.fonts.ready;
    const frames = probeFrames(canvasElement);
    await expect(frames).toEqual(frames.map(({ screen }) => ({ screen, issues: [] })));
    // 3단계: A's 0.0% above its point, B's 0.0% right of its point at the same height, at least 4
    // after A's. 5단계: A's 0.0% right of its point clears B's 3.1% above.
    const frame = canvasElement.querySelector('[data-screen="w-130"]');
    if (!frame) throw new Error('frame not found');
    const texts = (period: 'A' | 'B', text: string) =>
      [...frame.querySelectorAll(`text[data-period="${period}"]`)]
        .filter((label) => label.textContent === text)
        .map((label) => label.getBoundingClientRect())
        .sort((p, q) => p.left - q.left);
    const [aStage3, aStage5] = texts('A', '0.0%');
    const [bStage3] = texts('B', '0.0%');
    const [bStage5] = texts('B', '3.1%');
    await expect(Math.abs(aStage3.top - bStage3.top)).toBeLessThan(2);
    await expect(bStage3.left - aStage3.right).toBeGreaterThanOrEqual(4 - 0.5);
    const gapX = Math.max(aStage5.left - bStage5.right, bStage5.left - aStage5.right);
    const gapY = Math.max(aStage5.top - bStage5.bottom, bStage5.top - aStage5.bottom);
    await expect(Math.max(gapX, gapY)).toBeGreaterThanOrEqual(4 - 0.5);
  },
};

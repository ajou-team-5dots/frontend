import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

import { probeTooltip, probeYTicks } from '../parts/chart-probes';
import { pointerTooltipCheck } from '../parts/tooltip-play';
import { BarLineChart, type BarLineDatum } from './bar-line-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

// Figma 326:1049 example (read off the bars and points): 11/27 has 25 encounters (hollow point).
const WEEK: BarLineDatum[] = [
  { date: '11/23', count: 470, rate: 0.21 },
  { date: '11/24', count: 228, rate: 0.88 },
  { date: '11/25', count: 190, rate: 0.53 },
  { date: '11/26', count: 165, rate: 0 },
  { date: '11/27', count: 25, rate: 0 },
  { date: '11/28', count: 100, rate: 1 },
  { date: '11/29', count: 84, rate: 0 },
];

// 30 days (10/31–11/29), longer than the Figma week (not a Figma variant).
const COUNTS = [
  300, 612, 1161, 817, 772, 519, 441, 888, 683, 518, 892, 779, 608, 312, 198, 63, 273, 83, 290, 276,
  232, 288, 100, 288, 300, 164, 208, 288, 144, 60,
];
const RATES = [
  3.08, 2.28, 3.0, 3.12, 1.65, 1.91, 1.71, 1.98, 1.54, 1.93, 0.45, 0.36, 0.52, 0.34, 0.5, 0.4, 0.44,
  0.47, 0.38, 0.29, 0.53, 0.37, 0.52, 0.5, 0.53, 0.36, 0.29, 0.53, 0.55, 0.48,
];
const MONTH: BarLineDatum[] = COUNTS.map((count, i) => ({
  date: i === 0 ? '10/31' : `11/${String(i).padStart(2, '0')}`,
  count,
  rate: RATES[i],
}));

const meta = {
  title: 'Charts/추이/막대 + 선 복합(이중 축)',
  component: BarLineChart,
  args: {
    label: '교전 수와 플레이어 사망 비율',
    data: WEEK,
    // Figma axes: 0 · 300 · 600 and 0.00 · 0.50 · 1.00.
    countMax: 600,
    rateMax: 1,
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1049` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BarLineChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    // Figma 326:1049: bars 24 wide, one per date, in the query period color (12-15 colors).
    await waitFor(() => {
      const bars = [...canvasElement.querySelectorAll<SVGPathElement>('path.recharts-rectangle')];
      expect(bars).toHaveLength(7);
      expect(bars[0].getBBox().width).toBe(24);
      expect(bars[0]).toHaveAttribute('fill', 'var(--ak-viz-period-current)');
    });
    await expect(canvas.getByText('교전 수 · 왼쪽 축')).toBeInTheDocument();
    await expect(canvas.getByText('100교전당 사망 · 오른쪽 축')).toBeInTheDocument();
    // Left 0 · 300 · 600 and right 0.00 · 0.50 · 1.00 (no %), sharing one grid.
    await expect(await canvas.findByText('600')).toBeInTheDocument();
    await expect(await canvas.findByText('0.50')).toBeInTheDocument();
    // Units over the axis tops, AK/Caption; the right one in the line color.
    const rateUnit = canvas.getByText('(100교전당)');
    await expect(getComputedStyle(rateUnit).fontSize).toBe('13px');
    await expect(getComputedStyle(rateUnit).color).toBe('rgb(124, 39, 103)');
    await expect(getComputedStyle(canvas.getByText('(회)')).color).toBe('rgb(69, 101, 101)');
    // All 7 dates labeled; a point every day, Faded on 11/27 (25 encounters; Figma 1451:11475
    // "Marker A 11/27": a 2.5 bg/surface hole at 60% on the r 4 point).
    await expect(canvas.getByText('11/24')).toBeInTheDocument();
    const dots = [...canvasElement.querySelectorAll('[data-period="A"]')];
    await expect(dots).toHaveLength(7);
    const faded = canvasElement.querySelectorAll('[data-period="A"][data-sample="low"] circle');
    await expect(faded).toHaveLength(2);
    await expect(faded[1]).toHaveAttribute('r', '2.5');
    await expect(faded[1]).toHaveAttribute('fill-opacity', '0.6');
    // No B: no second date line, no B legend words.
    await expect(canvas.queryByText('100교전당 사망 · 오른쪽 축(A 실선 · B 점선)')).toBeNull();
    await expect(canvasElement.querySelector('[data-period="B"]')).toBeNull();
    // The baseline is under the bars and the line (it paints first).
    const painted = [
      ...canvasElement.querySelectorAll('[data-chart-line="baseline"], .recharts-line-curve'),
    ];
    await expect(painted[0]).toHaveAttribute('data-chart-line', 'baseline');
  },
};

// Figma Patch on: dashed patch line and the "패치" legend item.
export const WithPatch: Story = {
  args: { patches: [{ date: '11/26' }] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('패치')).toBeInTheDocument();
  },
};

export const PatchesHidden: Story = {
  args: { patches: [{ date: '11/26' }], showPatches: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('패치')).toBeNull();
  },
};

// A day without encounters: no bar height, no point, and the tooltip reads "–".
export const MissingRate: Story = {
  args: {
    data: WEEK.map((datum, i) => (i === 2 ? { ...datum, count: 0, rate: null } : datum)),
    defaultTooltipIndex: 2,
    lowSampleLabel: '표본 부족(그날 교전 30회 미만)',
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('–')).toBeInTheDocument();
    await expect(canvas.getByText('표본 부족(그날 교전 30회 미만)')).toBeInTheDocument();
    await expect(canvasElement.querySelectorAll('[data-period="A"]')).toHaveLength(6);
  },
};

// Under 7 days queried: padded to 7, queried days banded.
export const ShortPeriod: Story = {
  args: { highlight: { from: '11/27', to: '11/29' } },
};

// 30 days: bars narrow to 60% of a date, about 7 date labels.
export const LongPeriod: Story = {
  args: { data: MONTH, countMax: undefined, rateMax: undefined },
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => {
      const bars = [...canvasElement.querySelectorAll<SVGPathElement>('path.recharts-rectangle')];
      expect(bars).toHaveLength(30);
      expect(bars[0].getBBox().width).toBeCloseTo(
        ((bars[29].getBBox().x - bars[0].getBBox().x) / 29) * 0.6,
        2,
      );
    });
    await expect(canvas.getByText('11/29')).toBeInTheDocument();
    await expect(await canvas.findByText('4.00')).toBeInTheDocument();
  },
};

// Figma 1451:11475 (Chart / 기간 비교 / 막대 + 선 복합), values read off its bars and points
// (0 · 300 · 600 over 244 px): A 11/23–11/29 with no deaths, B 11/16–11/22.
const COMPARE_WEEK: BarLineDatum[] = [
  ['11/23', 472, '11/16', 120, 0],
  ['11/24', 231, '11/17', 260, 0.38],
  ['11/25', 190, '11/18', 210, 0.48],
  ['11/26', 164, '11/19', 150, 0.67],
  ['11/27', 28, '11/20', 96, 0],
  ['11/28', 98, '11/21', 74, 0],
  ['11/29', 79, '11/22', 126, 0],
].map(([date, count, compareDate, compareCount, compareRate]) => ({
  date: String(date),
  count: Number(count),
  rate: 0,
  compareDate: String(compareDate),
  compareCount: Number(compareCount),
  compareRate: Number(compareRate),
}));

/** Figma frame 1602 wide; w-400 (1600) is the nearest width. */
const wide: Story['decorators'] = [
  (Story) => (
    <div className="w-400">
      <Story />
    </div>
  ),
];

export const Compare: Story = {
  args: {
    data: COMPARE_WEEK,
    lowSampleLabel: '표본 부족(그날 교전 30회 미만)',
    countUnit: '교전 수(회)',
    rateUnit: '100교전당 사망(회)',
    comparePatches: [{ date: '11/24', label: '비교 B · 11/17 패치' }],
  },
  decorators: wide,
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11475` } },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByText('100교전당 사망 · 오른쪽 축(A 실선 · B 점선)'),
    ).toBeInTheDocument();
    // Bars 32 wide, B 4 right of A; B compare-fill with a 1px compare-ink border.
    await waitFor(() => {
      const a = [...canvasElement.querySelectorAll<SVGRectElement>('[data-period="A"] rect')];
      const b = [
        ...canvasElement.querySelectorAll<SVGRectElement>(
          'rect[data-period="B"], [data-period="B"] rect',
        ),
      ];
      expect(a.filter((bar) => bar.dataset.part === 'bar')).toHaveLength(7);
      const a0 = a[0].getBBox();
      const b0 = b[0].getBBox();
      expect(a0.width).toBe(32);
      expect(b0.x - 0.5 - (a0.x + a0.width)).toBeCloseTo(4, 5);
      expect(getComputedStyle(b[0]).fill).toBe('rgb(235, 231, 225)');
      expect(getComputedStyle(b[0]).stroke).toBe('rgb(151, 145, 139)');
    });
    // A line: 2.5 viz/outcome/death solid. B line: 2 compare-ink dashed 6/4 over a 5 halo.
    const curves = [...canvasElement.querySelectorAll<SVGPathElement>('.recharts-line-curve')];
    await expect(curves).toHaveLength(3);
    await expect(curves[0]).toHaveAttribute('stroke-width', '5');
    await expect(curves[0]).toHaveAttribute('stroke', 'var(--ak-bg-surface)');
    await expect(curves[1]).toHaveAttribute('stroke-width', '2');
    await expect(curves[1]).toHaveAttribute('stroke-dasharray', '6 4');
    await expect(curves[1]).toHaveAttribute('stroke', 'var(--ak-viz-period-compare-ink)');
    await expect(curves[2]).toHaveAttribute('stroke-width', '2.5');
    await expect(curves[2]).not.toHaveAttribute('stroke-dasharray');
    // B points: a 1.5 compare-ink ring (outer 4, hole 2.5); on A's point (both 0) a wider ring.
    const bDots = [...canvasElement.querySelectorAll('circle[data-period="B"]')];
    await expect(bDots).toHaveLength(7);
    await expect(bDots.filter((dot) => dot.getAttribute('r') === '3.25')).toHaveLength(3);
    const rings = canvasElement.querySelectorAll('circle[data-on-view]');
    await expect(rings).toHaveLength(4);
    // The ring is filled bg/surface: a white gap between it and A's point (Figma hole r 5).
    await expect(rings[0]).toHaveAttribute('fill', 'var(--ak-bg-surface)');
    await expect(bDots[0]).toHaveAttribute('stroke-width', '1.5');
    // Dates in two lines: A in viz/axis/label, B's Day N in compare-text.
    const bDate = canvas.getByText('11/17');
    await expect(getComputedStyle(bDate).fill).toBe('rgb(109, 105, 100)');
    await expect(getComputedStyle(canvas.getByText('11/24')).fill).toBe('rgb(69, 101, 101)');
    // Left ticks and unit in the A color, the right ones in the line color.
    await expect(getComputedStyle(await canvas.findByText('600')).fill).toBe('rgb(3, 121, 122)');
    await expect(getComputedStyle(canvas.getByText('교전 수(회)')).color).toBe('rgb(3, 121, 122)');
    // B patch: 1px compare-ink dashed 2/3, its label in compare-text.
    const patchLabel = canvas.getByText('비교 B · 11/17 패치');
    await expect(getComputedStyle(patchLabel).fill).toBe('rgb(109, 105, 100)');
    const patchLine = canvasElement.querySelector<SVGLineElement>('[data-part="compare-patch"]');
    await expect(patchLine).toHaveAttribute('stroke-dasharray', '2 3');
    // It starts 8 above the top grid line (Figma y 24, grid 32).
    const gridTop = Math.min(
      ...[...canvasElement.querySelectorAll('[data-chart-line="grid"]')].map(
        (line) => line.getBoundingClientRect().top,
      ),
    );
    const overhang = gridTop - (patchLine?.getBoundingClientRect().top ?? 0);
    await expect(overhang).toBeGreaterThanOrEqual(8);
    await expect(overhang).toBeLessThanOrEqual(8.5);
  },
};

// A B day under 30 encounters (not in Figma): its point Faded like A's, its bar hatched.
export const CompareLowSample: Story = {
  args: {
    data: COMPARE_WEEK.map((datum, i) =>
      i === 2 ? { ...datum, compareCount: 12, compareRate: 0.4 } : datum,
    ),
  },
  decorators: wide,
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11475` } },
  play: async ({ canvasElement }) => {
    const faded = canvasElement.querySelectorAll('g[data-period="B"][data-sample="low"] circle');
    await expect(faded).toHaveLength(2);
    await expect(faded[1]).toHaveAttribute('fill-opacity', '0.6');
    await waitFor(() => {
      expect(
        canvasElement.querySelectorAll(
          '[data-period="B"][data-sample="low"] [data-slot="chart-hatch"]',
        ),
      ).toHaveLength(1);
    });
  },
};

// B shorter than A (B cut at the first day with data): days past B's end have no B bar, point or
// second date line.
export const CompareShorter: Story = {
  args: {
    data: COMPARE_WEEK.map((datum, i) =>
      i < 4
        ? datum
        : { ...datum, compareDate: undefined, compareCount: undefined, compareRate: undefined },
    ),
  },
  decorators: wide,
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11475` } },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('11/19')).toBeInTheDocument();
    await expect(canvas.queryByText('11/20')).toBeNull();
    await expect(canvasElement.querySelectorAll('circle[data-period="B"]')).toHaveLength(4);
    // A day without B: A's bar centered on its date (not left of an empty B slot).
    const tick = canvas.getByText('11/27');
    const bars = [...canvasElement.querySelectorAll<SVGRectElement>('[data-period="A"] > rect')];
    const lastBar = bars[bars.length - 1].getBoundingClientRect();
    const lastTick = canvas.getByText('11/29').getBoundingClientRect();
    await expect(
      Math.abs(lastBar.left + lastBar.width / 2 - (lastTick.left + lastTick.width / 2)),
    ).toBeLessThan(0.5);
    await expect(tick).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

// Hover Target Kind=Column with Show guide off (a bar chart): no guide; opened without a pointer
// the Data tooltip sits by the active date (issue #91 rule, see TooltipFollowsPointer).
export const Tooltip: Story = {
  args: { defaultTooltipIndex: 2 },
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-13815` } },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('190회')).toBeInTheDocument();
    await expect(await canvas.findByText('0.53')).toBeInTheDocument();
    await expect(canvasElement.querySelector('.recharts-tooltip-cursor')).toBeNull();
    // Opened without a pointer (keyboard, defaultIndex): by the active date, 12 right of its
    // middle and 12 under the plot top (no room above it), never clipped.
    await waitFor(() => {
      const probe = probeTooltip(canvasElement);
      if (!probe) throw new Error('tooltip not found');
      expect(probe.clippedBy).toBeNull();
      expect(probe.tooltip.left).toBeGreaterThanOrEqual(probe.chart.left);
      expect(probe.tooltip.right).toBeLessThanOrEqual(probe.chart.right);
      const bar = canvasElement
        .querySelectorAll('path.recharts-rectangle')[2]
        .getBoundingClientRect();
      expect(probe.tooltip.left - (bar.left + bar.width / 2)).toBeCloseTo(12, 0);
    });
  },
};

// Hover follows the pointer (issue #91): 12 right of and above it on the hovered date, not a
// band further right; pointer-events none; each metric A then B.
export const TooltipFollowsPointer: Story = {
  args: { data: COMPARE_WEEK },
  decorators: wide,
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11475` } },
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector('svg.recharts-surface');
    if (!svg) throw new Error('chart not rendered');
    await expectPointerTooltip(canvasElement, svg, {
      fx: 0.4,
      fy: 0.75,
      rows: [
        '교전 수 · 조회 A',
        '교전 수 · 비교 B',
        '100교전당 사망 · 조회 A',
        '100교전당 사망 · 비교 B',
      ],
    });
    // Scrolling (or resizing) under a still pointer hides it until the pointer moves again.
    const box = () =>
      canvasElement.querySelector<HTMLElement>(
        '[data-slot="chart-tooltip-layer"] [data-slot="chart-tooltip"]',
      );
    window.dispatchEvent(new Event('scroll'));
    await waitFor(() => expect(box()?.style.visibility).toBe('hidden'));
    await expectPointerTooltip(canvasElement, svg, { fx: 0.4, fy: 0.75 });
    await waitFor(() => expect(box()?.style.visibility).toBe(''));
  },
};

// The monster card at the 1512-wide presentation screen (1512 − sidebar 244 − page gutters 32 −
// section 42 = 1194; Tailwind w-298.5): on the last date the box flips left of the pointer.
export const TooltipFlipsAt1512: Story = {
  args: { data: COMPARE_WEEK },
  decorators: [
    (Story) => (
      <div className="w-298.5">
        <Story />
      </div>
    ),
  ],
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11475` } },
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector('svg.recharts-surface');
    if (!svg) throw new Error('chart not rendered');
    await expect(svg.getBoundingClientRect().width).toBe(1194);
    await expectPointerTooltip(canvasElement, svg, { fx: 0.96, fy: 0.75, side: 'left' });
    // Near the top the box flips under the pointer.
    await expectPointerTooltip(canvasElement, svg, { fx: 0.3, fy: 0.15 });
  },
};

// Five-digit counts (not a Figma variant): the left label column widens past 48 so the top
// label stays inside the chart; the right (rate) labels stay inside on their side.
export const LargeCounts: Story = {
  args: {
    data: MONTH.map((datum) => ({ ...datum, count: datum.count * 20 })),
    countMax: undefined,
    rateMax: undefined,
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      const probe = probeYTicks(canvasElement);
      if (!probe) throw new Error('chart not rendered');
      expect(probe.ticks.some(({ text }) => /^\d{2},\d{3}$/.test(text))).toBe(true);
      probe.ticks.forEach(({ box }) => {
        expect(box.left).toBeGreaterThanOrEqual(probe.svg.left);
        expect(box.right).toBeLessThanOrEqual(probe.svg.right);
      });
    });
  },
};

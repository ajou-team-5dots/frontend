import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

import { pointerTooltipCheck } from '../parts/tooltip-play';
import { SequentialShareBarChart, type SequentialShareRow } from './sequential-share-bar-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

const LEVEL_BINS = [
  { key: 'b1', label: '1–49' },
  { key: 'b2', label: '50–79' },
  { key: 'b3', label: '80–99' },
  { key: 'b4', label: '100' },
  { key: 'b5', label: '101 이상' },
];

// Runs in the 7-day period and runs per day (total / 7).
const row = (key: string, label: string, shares: number[], total: number): SequentialShareRow => ({
  key,
  label,
  values: Object.fromEntries(shares.map((share, i) => [`b${String(i + 1)}`, share])),
  perDay: Math.round((total / 7) * 10) / 10,
  lowSample: total < 30,
});

// Figma 326:1417 example. 2단계 80–99 (4%) is under 32 wide, so it has no label; 5단계 has 24
// runs (under 30): hatched with value chips, name in text/tertiary.
const LEVEL_ROWS = [
  row('all', '전체', [28, 20, 12, 22, 18], 710),
  row('s2', '2단계', [45, 16, 4, 20, 14], 335),
  row('s3', '3단계', [30, 22, 13, 20, 15], 199),
  row('s4', '4단계', [17, 10, 14, 34, 25], 152),
  row('s5', '5단계', [12, 30, 18, 22, 18], 24),
];

// Dungeon detail "첫 전투 뒤 다음 전투까지" (312:635): 4 time bins + "다음 없음" (muted).
const GAP_BINS = [
  { key: 'b1', label: '10–30초' },
  { key: 'b2', label: '30초–1분' },
  { key: 'b3', label: '1–3분' },
  { key: 'b4', label: '3분 초과' },
];
const GAP_ROWS: SequentialShareRow[] = [
  {
    ...row('all', '전체', [28, 18, 16, 12], 821),
    values: { b1: 28, b2: 18, b3: 16, b4: 12, none: 26 },
  },
  { ...row('s2', '2단계', [], 321), values: { b1: 31, b2: 17, b3: 15, b4: 10, none: 27 } },
  { ...row('s3', '3단계', [], 190), values: { b1: 27, b2: 20, b3: 16, b4: 13, none: 24 } },
  { ...row('s4', '4단계', [], 146), values: { b1: 24, b2: 18, b3: 18, b4: 14, none: 26 } },
  { ...row('s5', '5단계', [], 164), values: { b1: 25, b2: 17, b3: 17, b4: 13, none: 28 } },
];

// Dungeon detail "방어구 착용 상태" (310:493): 3 bins → seq-teal 2·4·6.
const ARMOR_BINS = [
  { key: 'b1', label: '없음' },
  { key: 'b2', label: '일부 착용' },
  { key: 'b3', label: '6칸 모두' },
];
const ARMOR_ROWS = [
  row('all', '전체', [18, 47, 35], 855),
  row('s2', '2단계', [26, 50, 24], 335),
  row('s3', '3단계', [17, 46, 37], 199),
  row('s4', '4단계', [11, 45, 44], 152),
  row('s5', '5단계', [9, 43, 48], 169),
];

const meta = {
  title: 'Charts/구성/100% 누적 가로 막대 · 순차형',
  component: SequentialShareBarChart,
  args: {
    label: '입장 시 레벨',
    title: '입장 시 레벨 · 입장 시점 기준 · 단계별 분포',
    bins: LEVEL_BINS,
    rows: LEVEL_ROWS,
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1417` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SequentialShareBarChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('34%')).toBeInTheDocument();
    // Runs per day on the right (AK/Caption text/secondary).
    await expect(canvas.getByText('101.4런/일')).toBeInTheDocument();
    // The 4% segment is narrower than 32: no label inside or outside (Figma node), but the
    // row's screen-reader sentence still reads it.
    await expect(canvas.queryByText('4%')).not.toBeInTheDocument();
    await expect(canvas.getByText(/80–99 4%/)).toHaveClass('sr-only');
    // 5 bins: seq-teal/2–6 (Figma 326:1417), step 4 included.
    const fills = new Set(
      [...canvasElement.querySelectorAll('rect[fill^="var(--ak-viz-seq-teal"]')].map((rect) =>
        rect.getAttribute('fill'),
      ),
    );
    await expect([...fills].sort()).toEqual(
      [2, 3, 4, 5, 6].map((step) => `var(--ak-viz-seq-teal-${String(step)})`),
    );
    // 5단계 (24 runs): hatch + chips, name in text/tertiary.
    await expect(getComputedStyle(canvas.getByText('5단계')).color).toBe('rgb(99, 131, 131)');
    await expect(canvasElement.querySelectorAll('[data-slot="chart-hatch"]')).toHaveLength(5);
    // Stage rows 34 apart (Figma 326:1417: bars 24, 10 between).
    const bars = [...canvasElement.querySelectorAll('tbody .recharts-surface')].map(
      (bar) => bar.getBoundingClientRect().top,
    );
    bars.slice(2).forEach((top, i) => expect(top - bars[i + 1]).toBe(34));
  },
};

export const ThreeBins: Story = {
  args: { label: '방어구 착용 상태', title: undefined, bins: ARMOR_BINS, rows: ARMOR_ROWS },
  parameters: { design: { type: 'figma', url: `${FIGMA}310-493` } },
};

// A non-ordered "다음 없음" bin in viz/emphasis/muted after the ordered bins.
export const WithNoneBin: Story = {
  args: {
    label: '첫 전투 뒤 다음 전투까지',
    title: undefined,
    bins: GAP_BINS,
    extraBins: [{ key: 'none', label: '다음 없음' }],
    rows: GAP_ROWS,
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}312-635` } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('다음 없음')).toBeInTheDocument();
  },
};

// The stage picked on the page gets the selected outline (issue #12; no Figma variant).
export const SelectedStage: Story = {
  args: { selectedRowKey: 's4' },
  play: async ({ canvasElement }) => {
    const selected = canvasElement.querySelectorAll('[data-selected]');
    await expect(selected).toHaveLength(1);
    // 2px border/selected (#2457a6) ring around the bar, drawn as a box-shadow so
    // ChartContainer's **:outline-hidden does not hide it.
    const style = getComputedStyle(selected[0]);
    await expect(style.boxShadow).toContain('rgb(0, 104, 106) 0px 0px 0px 2px');
  },
};

export const Empty: Story = {
  args: { rows: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

// 던전 상세 309:101 (310:421): the 표본 부족 legend item and the 런 수 · 런/일 column head; the
// column then shows the number only.
export const DetailColumns: Story = {
  args: {
    title: undefined,
    lowSampleLabel: '표본 부족(30런 미만)',
    columnHead: { title: '런 수', unit: '런/일' },
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}310-421` } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('표본 부족(30런 미만)')).toBeVisible();
    // Its swatch in viz/axis/label #456565 (Figma 310:421), not the A color.
    const swatch = canvas.getByText('표본 부족(30런 미만)').querySelector('svg');
    await expect(getComputedStyle(swatch ?? document.body).color).toBe('rgb(69, 101, 101)');
    await expect(canvas.getByText('런 수')).toBeVisible();
    await expect(canvas.getByText('101.4')).toBeVisible();
    await expect(canvas.queryByText('101.4런/일')).not.toBeInTheDocument();
  },
};

// Bins that are categories (던전 상세 312:374 런 유형): each bin's own DATAVIZ color.
export const CategoryColors: Story = {
  args: {
    label: '런별 전투·수집 행동 비중',
    title: undefined,
    bins: [
      { key: 'g', label: '수집 위주', color: 'var(--ak-viz-activity-gather)' },
      { key: 'm', label: '섞임', color: 'var(--ak-viz-activity-mixed)' },
      { key: 'c', label: '전투 위주', color: 'var(--ak-viz-activity-combat)' },
    ],
    rows: ARMOR_ROWS.map((item) => ({
      ...item,
      values: { g: item.values.b1 ?? 0, m: item.values.b2 ?? 0, c: item.values.b3 ?? 0 },
    })),
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}312-374` } },
  play: async ({ canvasElement }) => {
    const fills = new Set(
      [...canvasElement.querySelectorAll('tbody rect[fill^="var(--ak-viz-activity"]')].map((rect) =>
        rect.getAttribute('fill'),
      ),
    );
    await expect(fills.size).toBe(3);
  },
};

// 던전 상세 frame (310:421): bars 28, stage names in 64, runs per day in 89, bin names in wide
// segments, legend row 12 above a plot of 194 for five rows.
export const DetailLayout: Story = {
  args: {
    title: undefined,
    layout: 'detail',
    labelBins: true,
    lowSampleLabel: '표본 부족(30런 미만)',
    columnHead: { title: '런 수', unit: '런/일' },
  },
  decorators: [
    (Story) => (
      // Figma chart width 789.
      <div className="w-197.25">
        <Story />
      </div>
    ),
  ],
  parameters: { design: { type: 'figma', url: `${FIGMA}310-421` } },
  play: async ({ canvas, canvasElement }) => {
    const table = canvasElement.querySelector('table');
    await expect(table?.getBoundingClientRect().height).toBe(194);
    const bars = [...canvasElement.querySelectorAll('tbody .recharts-surface')];
    await expect(bars[0]?.getBoundingClientRect().height).toBe(28);
    await expect(Math.round(bars[0]?.getBoundingClientRect().left ?? 0)).toBe(
      Math.round((table?.getBoundingClientRect().left ?? 0) + 64),
    );
    // The widest segment names its bin.
    const named = await canvas.findAllByText(/^(1–49|50–79|80–99|100|101 이상) \d+%$/);
    await expect(named.length).toBeGreaterThan(0);
  },
};

// Figma Chart / 기간 비교 / 100% 누적 가로 막대 (1451:11206), 입장 시 레벨 with its sample values:
// per stage the A bar (24, seq-teal) and 8 under it the B bar (18, the same steps in seq-gray, a
// 1px compare-ink outline), A · B Period Chips, a compare-ink line between the same boundaries,
// runs per day of each period on the right.
const twoPeriodRow = (
  key: string,
  label: string,
  a: number[],
  b: number[],
  perDay: [number, number],
  low: [boolean, boolean],
): SequentialShareRow => ({
  key,
  label,
  values: Object.fromEntries(a.map((share, i) => [`b${String(i + 1)}`, share])),
  perDay: perDay[0],
  lowSample: low[0],
  compare: {
    values: Object.fromEntries(b.map((share, i) => [`b${String(i + 1)}`, share])),
    perDay: perDay[1],
    lowSample: low[1],
  },
});

const TWO_PERIOD_ROWS = [
  twoPeriodRow('0', '전체', [4, 0, 0, 0, 96], [6, 5, 2, 11, 76], [7.1, 8.9], [false, false]),
  twoPeriodRow('2', '2단계', [67, 0, 0, 0, 33], [50, 12.5, 0, 12.5, 25], [0.4, 1.1], [true, true]),
  twoPeriodRow('3', '3단계', [0, 0, 0, 0, 100], [0, 6, 3, 9, 82], [4.3, 4.6], [false, false]),
  twoPeriodRow('4', '4단계', [0, 0, 0, 0, 100], [0, 0, 0, 17, 83], [1.3, 1.7], [true, true]),
  twoPeriodRow('5', '5단계', [0, 0, 0, 0, 100], [0, 0, 0, 10, 90], [1.1, 1.4], [true, true]),
];

export const TwoPeriods: Story = {
  args: {
    title: undefined,
    layout: 'detail',
    rows: TWO_PERIOD_ROWS,
    formatShare: (value: number) => `${String(Math.round(value))}%`,
    lowSampleLabel: '표본 부족(30런 미만)',
    columnHead: { title: '런 수', unit: '런/일' },
  },
  decorators: [
    (Story) => (
      // Figma chart width 789.
      <div className="w-197.25">
        <Story />
      </div>
    ),
  ],
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11206` } },
  play: async ({ canvas, canvasElement }) => {
    const table = canvasElement.querySelector('table[data-layout="compare"]');
    const left = table?.getBoundingClientRect().left ?? 0;
    const svgs = [...canvasElement.querySelectorAll('tbody svg')];
    // Bars from 64 to 700 of 789.
    const first = svgs[0].getBoundingClientRect();
    await expect(first.left - left).toBe(64);
    await expect(first.width).toBe(636);
    // A 24, 8, B 18 (Figma 0–24, 32–50).
    await expect(first.height).toBe(50);
    const aBar = svgs[0].querySelector('[data-period="A"] [data-part="segment"]');
    await expect(aBar?.getAttribute('height')).toBe('24');
    const outline = svgs[0].querySelector('[data-part="compare-outline"]');
    await expect(outline?.getAttribute('stroke')).toBe('var(--ak-viz-period-compare-ink)');
    await expect(outline?.getAttribute('stroke-width')).toBe('1');
    await expect(outline?.getAttribute('height')).toBe('17');
    // B in the same steps of seq-gray (2–6); 전체's first segment 6% − the 1px gap = 37.16.
    const bFirst = svgs[0].querySelector('[data-period="B"] [data-part="segment"]');
    await expect(bFirst?.getAttribute('fill')).toBe('var(--ak-viz-seq-gray-2)');
    await expect(Number(bFirst?.getAttribute('width'))).toBeCloseTo(37.16, 2);
    // B labels on seq-gray-5 (11%) and seq-gray-6 (76%) in text/on-action, as Figma 1451:11206.
    const bGroup = svgs[0].querySelector('[data-period="B"]');
    const bLabel = (text: string) =>
      [...(bGroup?.querySelectorAll('text') ?? [])].find((el) => el.textContent === text);
    await expect(bLabel('11%')).toHaveClass('fill-ak-text-on-action');
    await expect(bLabel('76%')).toHaveClass('fill-ak-text-on-action');
    // No line between A and B (Figma 1451:11206 and the six charts of 309:101 have none).
    svgs.forEach((svg) => expect(svg.querySelectorAll('line')).toHaveLength(0));
    // Legend Item / A · B (1817:18001): A swatch, B swatch 2 after it, the label 6 after them.
    const item = canvas.getByText('1–49').closest('[data-slot="legend-item-ab"]');
    if (!item) throw new Error('no A · B legend item');
    const [aMarker, bMarker] = [...item.firstElementChild!.children];
    const aBox = aMarker.getBoundingClientRect();
    const bBox = bMarker.getBoundingClientRect();
    await expect([aBox.width, aBox.height, bBox.width, bBox.height]).toEqual([12, 12, 12, 12]);
    await expect(bBox.left - aBox.right).toBe(2);
    await expect(getComputedStyle(item).columnGap).toBe('6px');
    // A in seq-teal-2 #8ad2cd; B 10 square in seq-gray-2 (the B bar's fill, #ebe7e1),
    // 1px compare-ink #97918b.
    await expect(getComputedStyle(aMarker).color).toBe('rgb(138, 210, 205)');
    const bShape = bMarker.firstElementChild!;
    const b = getComputedStyle(bShape);
    await expect([b.width, b.height, b.borderTopWidth, b.borderTopLeftRadius]).toEqual([
      '10px',
      '10px',
      '1px',
      '2px',
    ]);
    await expect(b.backgroundColor).toBe('rgb(235, 231, 225)');
    await expect(b.borderTopColor).toBe('rgb(151, 145, 139)');
    await expect(canvasElement.querySelectorAll('[data-slot="legend-item-ab"]')).toHaveLength(5);
    // Chips: five A and five B, 16 square.
    const chips = canvasElement.querySelectorAll('[data-slot="period-chip"]');
    await expect(chips).toHaveLength(10);
    await expect(chips[0].getBoundingClientRect().width).toBe(16);
    // Runs per day: A 7.1 (bold), B 8.9 in compare-text #6d6964.
    await expect(getComputedStyle(canvas.getByText('8.9')).color).toBe('rgb(109, 105, 100)');
    await expect(getComputedStyle(canvas.getByText('7.1')).fontWeight).toBe('700');
    // Stage rows 18 apart; five rows and 2 under the last: Figma Plot 324.
    await expect(table?.getBoundingClientRect().height).toBe(324);
    // B's value chips 14 high, 2 under the bar's top (Figma "Label chip" 1451:11143 at 102 on
    // the bar at 100); A's are the 18 line box on its 24 bar.
    const stage2 = svgs[1].getBoundingClientRect().top;
    const bChip = svgs[1].querySelector('[data-period="B"] [data-slot="value-chip"]');
    await expect(bChip?.getAttribute('height')).toBe('14');
    await expect(Math.round((bChip?.getBoundingClientRect().top ?? 0) - stage2)).toBe(34);
    await expect(
      svgs[1].querySelector('[data-period="A"] [data-slot="value-chip"]'),
    ).toHaveAttribute('height', '18');
    // Runs per day centered on their bars: A at 12, B at 41 (the boxes themselves).
    const valueCenters = [
      ...(svgs[0].closest('tr')?.querySelectorAll('td:last-child span[data-period]') ?? []),
    ].map((span) => {
      const r = span.getBoundingClientRect();
      return r.top + r.height / 2 - first.top;
    });
    await expect(valueCenters).toEqual([12, 41]);
    // Low-sample bars hatch with chips; 4단계 B 83% sits in a chip.
    await expect(canvas.getAllByText('83%')).toHaveLength(1);
  },
};

// B empty (no whole compare period before the view): the one-period chart, no chips.
export const TwoPeriodsWithoutB: Story = {
  ...TwoPeriods,
  args: {
    ...TwoPeriods.args,
    rows: TWO_PERIOD_ROWS.map(({ compare: _compare, ...rest }) => rest),
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('table[data-layout="compare"]')).toBeNull();
    await expect(canvasElement.querySelectorAll('[data-slot="period-chip"]')).toHaveLength(0);
  },
};

// "다음 없음" in two periods (Figma 312:656): both swatches bg/surface, A outlined seq-teal-4
// #26a3a0, B compare-ink #97918b. The 표본 부족 item keeps its one hatch swatch (1043:13611).
export const TwoPeriodsNoneBin: Story = {
  ...TwoPeriods,
  args: { ...TwoPeriods.args, extraBins: [{ key: 'none', label: '다음 없음' }] },
  parameters: { design: { type: 'figma', url: `${FIGMA}312-635` } },
  play: async ({ canvas }) => {
    const item = canvas.getByText('다음 없음').closest('[data-slot="legend-item-ab"]');
    if (!item) throw new Error('no A · B legend item');
    const shapes = [...item.firstElementChild!.children].map((marker) =>
      getComputedStyle(marker.firstElementChild!),
    );
    await expect(shapes.map((shape) => shape.backgroundColor)).toEqual([
      'rgb(255, 255, 255)',
      'rgb(255, 255, 255)',
    ]);
    await expect(shapes.map((shape) => shape.borderTopColor)).toEqual([
      'rgb(38, 163, 160)',
      'rgb(151, 145, 139)',
    ]);
    const lowSample = canvas.getByText('표본 부족(30런 미만)');
    await expect(lowSample.closest('[data-slot="legend-item-ab"]')).toBeNull();
    await expect(lowSample.querySelectorAll('svg')).toHaveLength(1);
  },
};

// Activity bins in two periods (Figma 312:379): B 수집 위주 in activity-compare-gather #bda36b.
export const TwoPeriodsCategoryLegend: Story = {
  ...TwoPeriods,
  args: {
    ...TwoPeriods.args,
    bins: [
      { key: 'b1', label: '수집 위주', color: 'var(--ak-viz-activity-gather)' },
      { key: 'b2', label: '섞임', color: 'var(--ak-viz-activity-mixed)' },
      { key: 'b3', label: '전투 위주', color: 'var(--ak-viz-activity-combat)' },
    ],
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}312-374` } },
  play: async ({ canvas }) => {
    const item = canvas.getByText('수집 위주').closest('[data-slot="legend-item-ab"]');
    if (!item) throw new Error('no A · B legend item');
    const [aMarker, bMarker] = [...item.firstElementChild!.children];
    await expect(getComputedStyle(aMarker).color).toBe('rgb(223, 173, 64)');
    await expect(getComputedStyle(bMarker.firstElementChild!).backgroundColor).toBe(
      'rgb(189, 163, 107)',
    );
  },
};

// A stage without runs in one period (B's 2단계 all 0, A's 4단계 all 0): an empty bar, the other
// period's bar as usual.
export const TwoPeriodsEmptyBar: Story = {
  ...TwoPeriods,
  args: {
    ...TwoPeriods.args,
    rows: TWO_PERIOD_ROWS.map((item) => {
      if (item.key === '2' && item.compare) {
        return {
          ...item,
          compare: { values: { b1: 0, b2: 0, b3: 0, b4: 0, b5: 0 }, perDay: 0, lowSample: true },
        };
      }
      if (item.key === '4') return { ...item, values: { b1: 0, b2: 0, b3: 0, b4: 0, b5: 0 } };
      return item;
    }),
  },
  play: async ({ canvasElement }) => {
    const svgs = await waitFor(() => {
      const found = [...canvasElement.querySelectorAll('table[data-layout="compare"] tbody svg')];
      if (found.length !== 5) throw new Error('bars not drawn yet');
      return found;
    });
    await expect(svgs[1].querySelectorAll('[data-period="B"] [data-part="segment"]')).toHaveLength(
      0,
    );
    await expect(svgs[1].querySelectorAll('[data-period="A"] [data-part="segment"]')).toHaveLength(
      2,
    );
    await expect(svgs[3].querySelectorAll('[data-period="A"] [data-part="segment"]')).toHaveLength(
      0,
    );
    await expect(svgs[3].querySelectorAll('[data-period="B"] [data-part="segment"]')).toHaveLength(
      2,
    );
  },
};

// Hover a segment of the two-period bars (issue #91): the Value tooltip follows the pointer, 12
// right of and above it, flipped left on the last segment; never taking the pointer.
export const TwoPeriodsSegmentHover: Story = {
  args: TwoPeriods.args,
  decorators: TwoPeriods.decorators,
  play: async ({ canvasElement }) => {
    const targets = canvasElement.querySelectorAll('[data-slot="hover-target"] rect');
    if (targets.length === 0) throw new Error('hover targets not found');
    await expectPointerTooltip(canvasElement, targets[0], { fx: 0.5, fy: 0.5 });
    await expectPointerTooltip(canvasElement, targets[targets.length - 1], {
      fx: 0.9,
      fy: 0.5,
      side: 'left',
    });
  },
};

/**
 * The bars were drawn again for the svg's current width (#116): B's outline is that width less its
 * 1px line, and A's last segment ends at it (half a pixel in for an outlined "다음 없음").
 */
const drawnFor = (svg: Element, width: number) => {
  const outline = svg.querySelector('[data-part="compare-outline"]');
  if (outline) expect(Number(outline.getAttribute('width'))).toBeCloseTo(width - 1, 3);
  const aSegments = [...svg.querySelectorAll('[data-period="A"] [data-part="segment"]')];
  const last = aSegments.at(-1);
  if (last) {
    const end = Number(last.getAttribute('x')) + Number(last.getAttribute('width'));
    expect(Math.abs(end - width)).toBeLessThanOrEqual(0.5);
  }
};

// The chart narrowing and widening in place (a window resize, #115): the bars follow the cell,
// 64 in from the left with the 89 runs-per-day column on the right, drawn again for the new width. Before, the bars kept the px width they were first drawn
// at, so the table could not narrow: it ran past the card and the page scrolled sideways.
export const TwoPeriodsResize: Story = {
  ...TwoPeriods,
  decorators: [
    (Story) => (
      <div data-frame className="w-197.25">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector<HTMLElement>('[data-frame]');
    if (!frame) throw new Error('no frame');
    const bars = () => [
      ...canvasElement.querySelectorAll('table[data-layout="compare"] tbody svg'),
    ];
    const check = async (width: number) => {
      frame.style.width = `${String(width)}px`;
      await waitFor(() => {
        const table = canvasElement.querySelector('table[data-layout="compare"]');
        const box = table?.getBoundingClientRect();
        expect(box?.width).toBe(width);
        bars().forEach((svg) => {
          const r = svg.getBoundingClientRect();
          expect(r.left - (box?.left ?? 0)).toBe(64);
          expect(r.width).toBe(width - 64 - 89);
          drawnFor(svg, r.width);
        });
        // Nothing runs past the frame.
        expect(table?.scrollWidth).toBeLessThanOrEqual(width);
        // The bars and B's outline are clipped to the svg's box; the value labels and chips are
        // outside the clipped layer, so nothing of them is cut.
        bars().forEach((svg) => {
          const clipped = [...svg.querySelectorAll('[data-part="bar-shapes"]')];
          clipped.forEach((layer) => expect(layer.getAttribute('clip-path')).toMatch(/^url\(#/));
          expect(svg.querySelectorAll('[data-part="segment"]').length).toBe(
            clipped.reduce(
              (n, layer) => n + layer.querySelectorAll('[data-part="segment"]').length,
              0,
            ),
          );
          svg
            .querySelectorAll('text, [data-slot="value-chip"]')
            .forEach((el) => expect(el.closest('[data-part="bar-shapes"]')).toBeNull());
        });
      });
    };
    await check(789);
    // 1280 (the card's two charts in a 1004 section) and back up to 2560 (2284).
    await check(469);
    await check(1109);
    await check(585);
  },
};

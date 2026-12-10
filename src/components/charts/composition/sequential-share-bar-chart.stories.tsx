import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { SequentialShareBarChart, type SequentialShareRow } from './sequential-share-bar-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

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

// Dungeon detail "방어구 착용 상태" (310:493): 3 bins → seq-blue 2·3·6.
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
    // 5 bins: seq-blue/2–6 (Figma 326:1417), step 4 included.
    const fills = new Set(
      [...canvasElement.querySelectorAll('rect[fill^="var(--ak-viz-seq-blue"]')].map((rect) =>
        rect.getAttribute('fill'),
      ),
    );
    await expect([...fills].sort()).toEqual(
      [2, 3, 4, 5, 6].map((step) => `var(--ak-viz-seq-blue-${String(step)})`),
    );
    // 5단계 (24 runs): hatch + chips, name in text/tertiary.
    await expect(getComputedStyle(canvas.getByText('5단계')).color).toBe('rgb(106, 128, 143)');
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
    await expect(style.boxShadow).toContain('rgb(36, 87, 166) 0px 0px 0px 2px');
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

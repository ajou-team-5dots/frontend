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
];

const row = (key: string, label: string, shares: number[], total: number): SequentialShareRow => ({
  key,
  label,
  values: Object.fromEntries(shares.map((share, i) => [`b${String(i + 1)}`, share])),
  total,
});

// Figma 326:1417 example. 2단계 80–99 (5%) is under 32 wide, so it has no label.
const LEVEL_ROWS = [
  row('all', '전체', [32, 22, 12, 34], 855),
  row('s2', '2단계', [48, 17, 5, 30], 335),
  row('s3', '3단계', [32, 25, 14, 29], 199),
  row('s4', '4단계', [19, 11, 15, 55], 152),
  row('s5', '5단계', [12, 37, 21, 30], 169),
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
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('34%')).toBeInTheDocument();
    await expect(canvas.getByText('855런')).toBeInTheDocument();
    // The 5% segment is narrower than 32: no label inside or outside (Figma node), but the
    // row's screen-reader sentence still reads it.
    await expect(canvas.queryByText('5%')).not.toBeInTheDocument();
    await expect(canvas.getByText(/80–99 5%/)).toHaveClass('sr-only');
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
    await expect(canvas.getByText('표시할 데이터가 없습니다.')).toBeInTheDocument();
  },
};

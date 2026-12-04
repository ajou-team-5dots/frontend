import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';

import { DUNGEON_SERIES } from '../parts/chart-config';
import { CategoricalShareBarChart, type CategoricalShareRow } from './categorical-share-bar-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const dungeon = (key: keyof typeof DUNGEON_SERIES) => ({
  key,
  label: DUNGEON_SERIES[key].label,
  marker: DUNGEON_SERIES[key].marker,
  color: DUNGEON_SERIES[key].color,
});

// Figma 326:1330 example. Forest's 1% combat segment gets an outside label; mine has no combat.
const ROWS: CategoricalShareRow[] = [
  {
    ...dungeon('forest'),
    values: { gather: 63, mixed: 36, combat: 1 },
    classified: 1957,
    excluded: 93,
  },
  {
    ...dungeon('rock'),
    values: { gather: 16, mixed: 57, combat: 27 },
    classified: 2449,
    excluded: 142,
  },
  {
    ...dungeon('mine'),
    values: { gather: 81, mixed: 19, combat: 0 },
    classified: 2104,
    excluded: 144,
  },
  {
    ...dungeon('nether'),
    values: { gather: 40, mixed: 39, combat: 21 },
    classified: 1298,
    excluded: 103,
  },
];

// Nether with only 24 classified runs: the bar is dimmed (low-sample).
const WITH_LOW_SAMPLE: CategoricalShareRow[] = ROWS.map((row) =>
  row.key === 'nether' ? { ...row, classified: 24, excluded: 3 } : row,
);

const meta = {
  title: 'Charts/구성/100% 누적 가로 막대 · 범주형',
  component: CategoricalShareBarChart,
  args: {
    label: '던전별 플레이 양상',
    rows: ROWS,
    onSelectRow: fn(),
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1330` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CategoricalShareBarChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(await canvas.findByText('63%')).toBeInTheDocument();
    // The 1% segment is under 32 wide: the label sits outside the bar.
    await expect(await canvas.findByText('1%')).toBeInTheDocument();
    await expect(canvas.getByText('1,957 / 93')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: '숲 상세' }));
    await expect(args.onSelectRow).toHaveBeenCalledWith('forest');
  },
};

export const LowSample: Story = {
  args: { rows: WITH_LOW_SAMPLE },
};

// Dungeon detail use (312:374): no link out of the rows.
export const WithoutDetail: Story = {
  args: { onSelectRow: undefined, rowHeader: '단계' },
  parameters: { design: { type: 'figma', url: `${FIGMA}312-374` } },
};

export const Empty: Story = {
  args: { rows: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('표시할 데이터가 없습니다.')).toBeInTheDocument();
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent } from 'storybook/test';

import { DUNGEON_SERIES } from '@/components/charts/parts/chart-config';

import { ChangeHeatmapTable, type ChangeCell, type ChangeHeatmapRow } from './change-heatmap-table';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const USUAL: ChangeCell = { tone: 'neutral', encounters: 400, baseline: 1 };

function row(
  key: string,
  label: string,
  cells: Partial<Record<'deathRate' | 'killRate' | 'killTime' | 'hpLost', ChangeCell>>,
  marker?: ChangeHeatmapRow['marker'],
): ChangeHeatmapRow {
  return {
    key,
    label,
    marker,
    cells: { deathRate: USUAL, killRate: USUAL, killTime: USUAL, hpLost: USUAL, ...cells },
  };
}

// Fixed example values drawn in Figma 326:2077: 6 badges, 14 "평소" (all directions Down).
const ROWS: ChangeHeatmapRow[] = [
  row('all', '던전 전체', {
    killRate: { tone: 'harder', direction: 'down', value: '3%', encounters: 4000, baseline: 1 },
  }),
  row('forest', '숲', {}, DUNGEON_SERIES.forest),
  row(
    'rock',
    '바위산',
    {
      killRate: { tone: 'harder', direction: 'down', value: '4%', encounters: 900, baseline: 1 },
      hpLost: { tone: 'easier', direction: 'down', value: '33%', encounters: 900, baseline: 1 },
    },
    DUNGEON_SERIES.rock,
  ),
  row(
    'mine',
    '광산',
    {
      deathRate: { tone: 'easier', direction: 'down', value: '32%', encounters: 800, baseline: 1 },
      killRate: { tone: 'harder', direction: 'down', value: '3%', encounters: 800, baseline: 1 },
    },
    DUNGEON_SERIES.mine,
  ),
  row(
    'nether',
    '네더',
    {
      hpLost: { tone: 'easier', direction: 'down', value: '29%', encounters: 300, baseline: 1 },
    },
    DUNGEON_SERIES.nether,
  ),
];

// Single Figma component (no variants): one story for it, plus boundary stories.
const meta = {
  title: 'Charts/공간과 매트릭스/변화 히트맵 표',
  component: ChangeHeatmapTable,
  args: { label: '평소와 달라진 난이도', rows: ROWS },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-2077` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ChangeHeatmapTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('columnheader', { name: '사망률' })).toHaveClass(
      'text-ak-text-primary',
    );
    await expect(await canvas.findAllByText('평소')).toHaveLength(14);
    await expect(await canvas.findByText('33%')).toBeInTheDocument();
  },
};

// Boundary: a cell under 30 encounters reads "표본 부족"; a cell with no comparison value reads "–".
export const LowSampleAndNoBaseline: Story = {
  args: {
    rows: [
      ROWS[0],
      row(
        'nether',
        '네더',
        {
          deathRate: { tone: 'harder', direction: 'up', value: '40%', encounters: 12, baseline: 1 },
          killTime: { tone: 'neutral', encounters: 300, baseline: 0 },
        },
        DUNGEON_SERIES.nether,
      ),
    ],
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('비교값 없음')).toBeInTheDocument();
    await expect(await canvas.findByText('표본 부족')).toHaveClass('text-ak-text-secondary');
  },
};

// Interaction (Figma Spec 302:888): clicking a cell opens its detail.
export const CellClick: Story = {
  args: { onCellClick: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /광산 사망률/ }));
    await expect(args.onCellClick).toHaveBeenCalledWith('mine', 'deathRate');
  },
};

// Boundary: no data.
export const Empty: Story = {
  args: { rows: [] },
};

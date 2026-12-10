import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, waitFor, within } from 'storybook/test';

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

// Figma 326:1330 example: shares over the 7-day period, runs per day on the right. Nether has
// 6 classified runs (under 30, lowSample): hatched segments with value chips, name in text/tertiary.
const ROWS: CategoricalShareRow[] = [
  {
    ...dungeon('forest'),
    values: { gather: 21, mixed: 66, combat: 13 },
    lowSample: false,
    classifiedPerDay: 6.7,
    excludedPerDay: 0.4,
  },
  {
    ...dungeon('rock'),
    values: { gather: 8, mixed: 36, combat: 56 },
    lowSample: false,
    classifiedPerDay: 6.4,
    excludedPerDay: 1.3,
  },
  {
    ...dungeon('mine'),
    values: { gather: 85, mixed: 10, combat: 5 },
    lowSample: false,
    classifiedPerDay: 11.4,
    excludedPerDay: 2.4,
  },
  {
    ...dungeon('nether'),
    values: { gather: 9, mixed: 9, combat: 82 },
    lowSample: true,
    classifiedPerDay: 0.9,
    excludedPerDay: 0.1,
  },
];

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
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    await document.fonts.ready;
    // recharts may replace the label nodes while it measures, so read them fresh.
    await waitFor(() => expect(canvas.getByText('66%')).toBeInTheDocument());
    // Mine's 5% combat segment (about 23 wide) has no label (Figma 1073:16963).
    await expect(canvas.queryByText('5%')).toBeNull();
    // Runs per day, AK/Body/M: classified text/primary, excluded text/secondary.
    const classified = canvas.getByText('6.7');
    await expect(getComputedStyle(classified).fontSize).toBe('15px');
    await expect(getComputedStyle(classified).color).toBe('rgb(25, 45, 58)');
    await expect(getComputedStyle(canvas.getByText('0.4')).color).toBe('rgb(76, 98, 113)');
    await expect(canvas.getAllByText('런/일')).toHaveLength(2);
    // Bars 40 tall; value columns 48 wide, 24 after the bar.
    const bar = canvasElement.querySelector('tbody .recharts-surface');
    if (!bar) throw new Error('bar not found');
    await expect(bar.getBoundingClientRect().height).toBe(40);
    const cell = classified.closest('td');
    if (!cell) throw new Error('value cell not found');
    await expect(cell.getBoundingClientRect().width).toBe(48);
    await expect(cell.getBoundingClientRect().left - bar.getBoundingClientRect().right).toBe(24);
    // Row Link: 36 tall, name + chevron, opens the detail.
    const link = canvas.getByRole('button', { name: '숲 상세' });
    await expect(link.getBoundingClientRect().height).toBe(36);
    // Figma Row Link 100 wide; bars start 6 after it (106).
    await expect(link.getBoundingClientRect().width).toBe(100);
    const figure = canvas.getByRole('figure').getBoundingClientRect();
    await expect(bar.getBoundingClientRect().left - figure.left).toBe(106);
    await userEvent.click(link);
    await expect(args.onSelectRow).toHaveBeenCalledWith('forest');
  },
};

// Compact density (no Figma variant: the overview on a screen shorter than Figma's 1227, where
// the play card is shorter than 467): bars and Row Links 32, rows 8 apart. The table is 198
// (header 38 + 4 × 32 + 8 × 4) instead of 266.
export const Compact: Story = {
  args: { density: 'compact' },
  parameters: { design: undefined },
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(canvas.getByText('66%')).toBeInTheDocument());
    const bars = canvasElement.querySelectorAll('tbody .recharts-surface');
    await expect(bars).toHaveLength(4);
    await expect(bars[0].getBoundingClientRect().height).toBe(32);
    await expect(bars[1].getBoundingClientRect().top - bars[0].getBoundingClientRect().bottom).toBe(
      8,
    );
    await expect(
      canvas.getByRole('button', { name: '숲 상세' }).getBoundingClientRect().height,
    ).toBe(32);
    const table = canvasElement.querySelector('table');
    await expect(table?.getBoundingClientRect().height).toBe(198);
  },
};

// Nether (6 classified runs): hatch + value chips on every segment, name in text/tertiary, and
// the low-sample legend item last.
export const LowSample: Story = {
  play: async ({ canvas, canvasElement }) => {
    // Legend Item with Marker Bar · Hatch in viz/axis/label (Figma 1073:16918).
    const item = canvas.getByText('표본 부족(분류한 런 30 미만)');
    const swatch = item.querySelector('svg');
    await expect(swatch).toHaveAttribute('data-fill', 'hatch');
    await expect(getComputedStyle(swatch as Element).color).toBe('rgb(76, 98, 113)');
    const low = canvasElement.querySelectorAll('tr[data-low-sample]');
    await expect(low).toHaveLength(1);
    await expect(low[0].querySelectorAll('[data-slot="chart-hatch"]')).toHaveLength(3);
    await expect(await within(low[0] as HTMLElement).findAllByText('9%')).toHaveLength(2);
    await expect(getComputedStyle(canvas.getByText('네더')).color).toBe('rgb(106, 128, 143)');
  },
};

// Hover Target Kind=Segment on mine's narrow combat segment: outline + Value tooltip above.
export const SegmentHover: Story = {
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-13865` } },
  play: async ({ canvasElement, userEvent }) => {
    const row = canvasElement.querySelectorAll('tbody tr')[2];
    const targets = row.querySelectorAll('[data-slot="hover-target"] rect');
    await userEvent.hover(targets[2]);
    await expect(await within(canvasElement).findByText('전투 위주 5%')).toBeInTheDocument();
    await expect(canvasElement.querySelector('[data-slot="hover-outline"]')).not.toBeNull();
  },
};

// A dungeon without classified runs in the period: "기록 없음" on screen and for screen readers
// (not "0%" per category), and runs per day missing read "–" (not 0). A whole number of runs per
// day keeps its decimal (2 → "2.0", the hub's fmt(v, 1)).
export const NoRecord: Story = {
  args: {
    rows: ROWS.map((row) => {
      if (row.key === 'mine') return { ...row, excludedPerDay: 2 };
      return row.key === 'nether'
        ? {
            ...row,
            values: { gather: 0, mixed: 0, combat: 0 },
            lowSample: false,
            classifiedPerDay: null,
            excludedPerDay: null,
          }
        : row;
    }),
  },
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelectorAll('tbody tr')[3];
    const bar = row.querySelector('[aria-hidden] p');
    await expect(bar).toHaveTextContent('기록 없음');
    const spoken = row.querySelector('td .sr-only');
    await expect(spoken).toHaveTextContent(/^기록 없음$/);
    const values = [...row.querySelectorAll('td.text-right')].map((cell) => cell.textContent);
    await expect(values).toEqual(['–', '–']);
    const mine = canvasElement.querySelectorAll('tbody tr')[2];
    const mineValues = [...mine.querySelectorAll('td.text-right')].map((cell) => cell.textContent);
    await expect(mineValues).toEqual(['11.4', '2.0']);
  },
};

// Dungeon detail use (312:374): no link out of the rows.
export const WithoutDetail: Story = {
  args: { onSelectRow: undefined, rowHeader: '단계' },
  parameters: { design: { type: 'figma', url: `${FIGMA}312-374` } },
};

export const Empty: Story = {
  args: { rows: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

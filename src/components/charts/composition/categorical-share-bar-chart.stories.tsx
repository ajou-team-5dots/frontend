import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, waitFor, within } from 'storybook/test';

import { DUNGEON_SERIES } from '../parts/chart-config';
import { pointerTooltipCheck } from '../parts/tooltip-play';
import { CategoricalShareBarChart, type CategoricalShareRow } from './categorical-share-bar-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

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
    await expect(getComputedStyle(classified).color).toBe('rgb(19, 47, 47)');
    await expect(getComputedStyle(canvas.getByText('0.4')).color).toBe('rgb(69, 101, 101)');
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

// Fit on a screen taller than the Figma page (1920 × 1400, viewport set for the test run), in a
// box as tall as the play card's content slot (--overview-content-row-2): the row gaps share the
// row's growth evenly and the bars keep 40 (no Figma variant; Figma draws gaps 8 and 20 at 1227
// high), so the box is not left empty under the table.
export const FitTallerScreen: Story = {
  name: 'Fit / taller screen (1920 × 1400)',
  args: { density: 'fit' },
  parameters: {
    design: undefined,
    viewport: {
      options: { tall: { name: '1920 × 1400', styles: { width: '1920px', height: '1400px' } } },
    },
  },
  globals: { viewport: { value: 'tall' } },
  decorators: [
    (Story) => (
      <div className="flex h-(--overview-content-row-2) w-175 flex-col">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(canvas.getByText('66%')).toBeInTheDocument());
    const box = canvasElement.querySelector('.flex.flex-col')?.getBoundingClientRect();
    const table = canvasElement.querySelector('table')?.getBoundingClientRect();
    const head = canvasElement.querySelector('thead')?.getBoundingClientRect();
    const bars = Array.from(canvasElement.querySelectorAll('tbody .recharts-surface')).map((bar) =>
      bar.getBoundingClientRect(),
    );
    if (!box || !table || !head) throw new Error('box, table or head not found');
    await expect(bars).toHaveLength(4);
    bars.forEach((bar) => expect(bar.height).toBe(40));
    // Gaps between bars grew past Figma's 20 and are all the same; the first gap grew as much.
    const gaps = bars.slice(1).map((bar, i) => bar.top - bars[i].bottom);
    await expect(gaps[0]).toBeGreaterThan(20);
    gaps.forEach((gap) => expect(Math.abs(gap - gaps[0])).toBeLessThan(1));
    await expect(Math.abs(bars[0].top - head.bottom - 8 - (gaps[0] - 20))).toBeLessThan(1);
    // Less than one row left under the table.
    await expect(box.bottom - table.bottom).toBeLessThan(40 + gaps[0]);
    await expect(box.bottom - table.bottom).toBeGreaterThanOrEqual(0);
  },
};

// Fit on a screen between the rows' minimum and the Figma page (1920 × 1140, viewport set for
// the test run), in a box as tall as the play card's content slot: the bars grow from the
// compact 32 toward Figma's 40 first (here to about 39), the Row Link with them up to 36, the
// gaps after (no Figma variant), so the box is not left empty under the table.
export const FitShorterScreen: Story = {
  name: 'Fit / shorter screen (1920 × 1140)',
  args: { density: 'fit' },
  parameters: {
    design: undefined,
    viewport: {
      options: { short: { name: '1920 × 1140', styles: { width: '1920px', height: '1140px' } } },
    },
  },
  globals: { viewport: { value: 'short' } },
  decorators: [
    (Story) => (
      <div className="flex h-(--overview-content-row-2) w-175 flex-col">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(canvas.getByText('66%')).toBeInTheDocument());
    const box = canvasElement.querySelector('.flex.flex-col')?.getBoundingClientRect();
    const table = canvasElement.querySelector('table')?.getBoundingClientRect();
    const bars = Array.from(canvasElement.querySelectorAll('tbody .recharts-surface')).map((bar) =>
      bar.getBoundingClientRect(),
    );
    if (!box || !table) throw new Error('box or table not found');
    await expect(bars).toHaveLength(4);
    await expect(bars[0].height).toBeGreaterThan(32);
    await expect(bars[0].height).toBeLessThan(40);
    bars.forEach((bar) => expect(Math.abs(bar.height - bars[0].height)).toBeLessThan(1));
    // The gaps wait for the bars: still 8.
    bars
      .slice(1)
      .forEach((bar, i) => expect(Math.abs(bar.top - bars[i].bottom - 8)).toBeLessThan(1));
    const link = canvas.getByRole('button', { name: '숲 상세' }).getBoundingClientRect();
    await expect(link.height).toBe(36);
    await expect(box.bottom - table.bottom).toBeLessThan(bars[0].height + 8);
    await expect(box.bottom - table.bottom).toBeGreaterThanOrEqual(0);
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
    await expect(getComputedStyle(swatch as Element).color).toBe('rgb(69, 101, 101)');
    const low = canvasElement.querySelectorAll('tr[data-low-sample]');
    await expect(low).toHaveLength(1);
    await expect(low[0].querySelectorAll('[data-slot="chart-hatch"]')).toHaveLength(3);
    await expect(await within(low[0] as HTMLElement).findAllByText('9%')).toHaveLength(2);
    await expect(getComputedStyle(canvas.getByText('네더')).color).toBe('rgb(99, 131, 131)');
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
    // The Value tooltip follows the pointer (issue #91): 12 right of and above it (the values
    // column leaves room on the right of the last segment), never taking the pointer.
    await expectPointerTooltip(canvasElement, targets[2], { fx: 0.9, fy: 0.5 });
    await expectPointerTooltip(canvasElement, targets[0], { fx: 0.5, fy: 0.5 });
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

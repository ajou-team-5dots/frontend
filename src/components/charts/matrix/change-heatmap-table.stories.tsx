import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent } from 'storybook/test';

import { DUNGEON_SERIES } from '@/components/charts/parts/chart-config';

import {
  ChangeHeatmapTable,
  type ChangeCell,
  diffCellOf,
  type ChangeHeatmapRow,
} from './change-heatmap-table';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

type Metric = 'deathRate' | 'killRate' | 'killTime' | 'hpLost';

const up = (value: string, encounters = 400): ChangeCell => ({
  direction: 'up',
  value,
  encounters,
});
const down = (value: string, encounters = 400): ChangeCell => ({
  direction: 'down',
  value,
  encounters,
});

function cells(
  deathRate: ChangeCell,
  killRate: ChangeCell,
  killTime: ChangeCell,
  hpLost: ChangeCell,
) {
  return { deathRate, killRate, killTime, hpLost } satisfies Record<Metric, ChangeCell>;
}

// Figma 326:2077's numbers (view − compare in %p · %p · 초 · %p). 네더 has under 30 encounters
// (dashed cells, the name in text/tertiary); its kill-time cell has no value.
const ROWS: ChangeHeatmapRow[] = [
  {
    key: 'all',
    label: '던전 전체',
    total: true,
    cells: cells(down('0.1%p', 4000), up('0.8%p', 4000), up('0.2초', 4000), down('0.1%p', 4000)),
  },
  {
    key: 'forest',
    label: '숲',
    marker: DUNGEON_SERIES.forest,
    href: '#forest',
    cells: cells(down('0.2%p'), up('2.2%p'), up('0.1초'), down('0.2%p')),
  },
  {
    key: 'rock',
    label: '바위산',
    marker: DUNGEON_SERIES.rock,
    href: '#rock',
    cells: cells(
      up('0.3%p'),
      down('2.3%p'),
      { direction: 'zero', value: '0.0초', encounters: 400 },
      up('0.2%p'),
    ),
  },
  {
    key: 'mine',
    label: '광산',
    marker: DUNGEON_SERIES.mine,
    href: '#mine',
    cells: cells(down('0.6%p'), up('2.1%p'), up('0.7초'), down('0.3%p')),
  },
  {
    key: 'nether',
    label: '네더',
    marker: DUNGEON_SERIES.nether,
    href: '#nether',
    lowSample: true,
    cells: cells(
      up('4.5%p', 12),
      up('3.1%p', 12),
      { direction: 'empty', encounters: 12 },
      up('0.9%p', 12),
    ),
  },
];

// Single Figma component (no variants): one story for it, plus boundary stories.
const meta = {
  title: 'Charts/공간과 매트릭스/변화 히트맵 표',
  component: ChangeHeatmapTable,
  args: { label: '평소와 달라진 난이도', rows: ROWS },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-2077` },
    // The low-sample row name is Figma text/tertiary (3.98:1), kept as Figma (보류). Row Link marks
    // a low-sample name with data-low-sample. The ↑/↓ badges have no fill now (Figma 292:286), so
    // their ink passes on the white table (increase 6.57:1, decrease 7.03:1).
    a11y: {
      config: { rules: [{ id: 'color-contrast', selector: '*:not([data-low-sample] *)' }] },
    },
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
  play: async ({ canvas, canvasElement }) => {
    // Heads: name over its unit.
    await expect(
      await canvas.findByRole('columnheader', { name: '처치 시간 초' }),
    ).toBeInTheDocument();
    await expect(await canvas.findByText('HP 소모')).toHaveClass('text-ak-text-primary');
    // Rows 64 high; the total row on bg/surface-subtle without a link.
    const rows = canvasElement.querySelectorAll('tbody tr');
    await expect(rows[0].getBoundingClientRect().height).toBe(64);
    await expect(rows[0]).toHaveClass('bg-ak-bg-surface-subtle');
    await expect(await canvas.findByRole('link', { name: /광산/ })).toHaveAttribute(
      'href',
      '#mine',
    );
    // Figma Row Link 112×52, 6 above and below in the 64 row.
    const link = (await canvas.findByRole('link', { name: /광산/ })).getBoundingClientRect();
    const mineRow = rows[3].getBoundingClientRect();
    await expect(link.height).toBe(52);
    await expect(link.width).toBe(112);
    // The collapsed row box starts in the middle of the 1px line above: 6 below the line.
    await expect(link.y - mineRow.y - 0.5).toBe(6);
    await expect(canvas.queryByRole('link', { name: /던전 전체/ })).toBeNull();
    // Badges by direction; 네더 is dashed (low sample), with "–" for its missing value.
    const badge = (direction: string, sample = 'default') =>
      canvasElement.querySelectorAll(`[data-direction="${direction}"][data-sample="${sample}"]`);
    await expect(badge('zero')).toHaveLength(1);
    await expect(badge('up', 'low')).toHaveLength(3);
    await expect(badge('empty', 'low')).toHaveLength(1);
    // No fill (Figma 292:286): the ink alone, red up and blue down.
    await expect(getComputedStyle(badge('up')[0]).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    await expect(badge('up')[0]).toHaveClass('text-ak-viz-diverging-increase-ink');
    await expect(await canvas.findByText('네더')).toHaveClass('text-ak-text-tertiary');
    // Change Badge height 28.
    await expect(badge('down')[0].getBoundingClientRect().height).toBe(28);
  },
};

// Hovering the cell beside its badge shows the badge's hover: the cell button is the named group
// (group/cell) the badge's hover styles also answer to. (A real pointer hover cannot be forced in
// the story runner, so the wiring is checked.)
export const CellHover: Story = {
  args: { onCellClick: fn() },
  play: async ({ canvas }) => {
    const button = await canvas.findByRole('button', { name: /광산 사망률/ });
    const badge = button.querySelector<HTMLElement>('[data-direction]');
    await expect(button).toHaveClass('group/cell');
    await expect(badge).toHaveClass(
      'group-hover/cell:bg-ak-bg-surface-subtle',
      'group-hover/cell:outline-ak-border-control',
    );
  },
};

// Interaction: clicking a cell opens its detail (both periods' values and samples).
export const CellClick: Story = {
  args: { onCellClick: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /광산 사망률/ }));
    await expect(args.onCellClick).toHaveBeenCalledWith('mine', 'deathRate');
  },
};

// Cell formatting (diffCellOf): the backend's view − compare, |diff| with the metric's decimals
// and unit; a change that rounds to 0 is Zero, no value is Empty.
export const ChangeFormat: Story = {
  play: async () => {
    await expect(diffCellOf(0.3, '%p', 1)).toEqual({ direction: 'up', value: '0.3%p' });
    await expect(diffCellOf(-0.0409, '%p', 2, 12)).toEqual({
      direction: 'down',
      value: '0.04%p',
      encounters: 12,
    });
    await expect(diffCellOf(0.04, '초', 1)).toEqual({ direction: 'zero', value: '0.0초' });
    await expect(diffCellOf(0, '%p', 1)).toEqual({ direction: 'zero', value: '0.0%p' });
    await expect(diffCellOf(null, '%p', 1)).toEqual({ direction: 'empty' });
  },
};

// Long values in every cell, dashed or not: 3 digits, the most the overview writes (death rate and
// HP loss with two decimals stay under 10%p, kill rate and kill time have one: "99.9%p", "99.9초").
const LONG_ROWS: ChangeHeatmapRow[] = ROWS.map((row, i) => ({
  ...row,
  cells: cells(
    up('9.99%p', i === 4 ? 12 : 400),
    down('99.9%p', i === 4 ? 12 : 400),
    up('99.9초', i === 4 ? 12 : 400),
    down('9.99%p', i === 4 ? 12 : 400),
  ),
}));

// Every badge (up, down, zero, empty, faded) is the same 88 wide and stays inside its cell.
async function expectBadgesFit(canvasElement: HTMLElement) {
  await document.fonts.ready;
  const cellsWithBadges = canvasElement.querySelectorAll<HTMLElement>('tbody td');
  await expect(cellsWithBadges).toHaveLength(20);
  cellsWithBadges.forEach((td) => {
    const badge = td.querySelector<HTMLElement>('[data-direction]');
    if (!badge) throw new Error('badge not found');
    expect(badge.dataset.density).toBe('compact');
    expect(badge.getBoundingClientRect().width).toBe(88);
    expect(td.getBoundingClientRect().width).toBeGreaterThanOrEqual(88);
  });
}

// Boundary: the overview's narrowest table at 2xl. 1536 is 7 + 5, so the difficulty card is 518
// and the table 478 (w-120 = 480 here): 112 for names, about 92 per cell.
export const LongValuesAt1536: Story = {
  name: 'Long values / 2xl 1536 (7 + 5)',
  args: { rows: LONG_ROWS },
  decorators: [
    (Story) => (
      <div className="w-120">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => expectBadgesFit(canvasElement),
};

// Boundary: 1920, Figma's 8 + 4. The card is 540 and the table 500 (w-125): about 97 per cell.
export const LongValuesAt1920: Story = {
  name: 'Long values / 1920 (8 + 4)',
  args: { rows: LONG_ROWS },
  decorators: [
    (Story) => (
      <div className="w-125">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => expectBadgesFit(canvasElement),
};

// Every direction and the faded cells at the narrowest 2xl width: all badges the same width.
export const UniformWidths: Story = {
  name: 'Uniform widths / 2xl 1536 (7 + 5)',
  decorators: [
    (Story) => (
      <div className="w-120">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    await expectBadgesFit(canvasElement);
    const directions = new Set(
      Array.from(canvasElement.querySelectorAll<HTMLElement>('tbody [data-direction]')).map(
        (badge) => `${badge.dataset.direction}/${badge.dataset.sample}`,
      ),
    );
    await expect([...directions].sort()).toEqual(
      ['down/default', 'empty/low', 'up/default', 'up/low', 'zero/default'].sort(),
    );
  },
};

// Compact density (no Figma variant: the overview on a screen shorter than Figma's 1227, where
// the difficulty card is shorter than 588): rows 48, row names 36 (6 above and below), badges 28.
export const Compact: Story = {
  args: { density: 'compact' },
  parameters: { design: undefined },
  play: async ({ canvas, canvasElement }) => {
    const rows = canvasElement.querySelectorAll('tbody tr');
    await expect(rows[0].getBoundingClientRect().height).toBe(48);
    const link = (await canvas.findByRole('link', { name: /광산/ })).getBoundingClientRect();
    const mineRow = rows[3].getBoundingClientRect();
    await expect(link.height).toBe(36);
    await expect(link.y - mineRow.y - 0.5).toBe(6);
    const badge = canvasElement.querySelector('[data-direction="down"]');
    await expect(badge?.getBoundingClientRect().height).toBe(28);
  },
};

// Boundary: compact rows with long values at the narrowest overview width (1536, 7 + 5).
export const CompactLongValuesAt1536: Story = {
  name: 'Compact / Long values / 2xl 1536 (7 + 5)',
  args: { rows: LONG_ROWS, density: 'compact' },
  parameters: { design: undefined },
  decorators: [
    (Story) => (
      <div className="w-120">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('tbody tr')?.getBoundingClientRect().height).toBe(48);
    await expectBadgesFit(canvasElement);
  },
};

// Fit on a screen taller than the Figma page (1920 × 1400, viewport set for the test run), in a
// box as tall as the difficulty card's content slot (--overview-content-row-1): the body rows
// share the row's growth evenly (no Figma variant; Figma draws 64 rows at 1227 high), so the box
// is not left empty under the table.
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
      <div className="flex h-(--overview-content-row-1) w-125 flex-col">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector('.flex.flex-col')?.getBoundingClientRect();
    const table = canvasElement.querySelector('table')?.getBoundingClientRect();
    const rows = Array.from(canvasElement.querySelectorAll('tbody tr')).map(
      (row) => row.getBoundingClientRect().height,
    );
    if (!box || !table) throw new Error('box or table not found');
    await expect(rows).toHaveLength(5);
    // Taller than Figma's 64, all the same.
    await expect(rows[0]).toBeGreaterThan(64);
    rows.forEach((height) => expect(Math.abs(height - rows[0])).toBeLessThan(1));
    // Less than one row left under the table.
    await expect(box.bottom - table.bottom).toBeLessThan(rows[0]);
    await expect(box.bottom - table.bottom).toBeGreaterThanOrEqual(0);
    // The row name stays level with the badges.
    const mine = canvasElement.querySelectorAll('tbody tr')[3];
    const link = mine.querySelector('a')?.getBoundingClientRect();
    const badge = mine.querySelector('[data-direction]')?.getBoundingClientRect();
    if (!link || !badge) throw new Error('link or badge not found');
    await expect(
      Math.abs(link.top + link.height / 2 - (badge.top + badge.height / 2)),
    ).toBeLessThan(1);
  },
};

// Fit on a screen between the rows' minimum and the Figma page (1920 × 1140, viewport set for
// the test run), in a box as tall as the difficulty card's content slot: the rows grow from the
// compact 48 toward Figma's 64 (no Figma variant), the row name with them, so the box is not
// left empty under the table.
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
      <div className="flex h-(--overview-content-row-1) w-125 flex-col">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector('.flex.flex-col')?.getBoundingClientRect();
    const table = canvasElement.querySelector('table')?.getBoundingClientRect();
    const rows = Array.from(canvasElement.querySelectorAll('tbody tr')).map(
      (row) => row.getBoundingClientRect().height,
    );
    if (!box || !table) throw new Error('box or table not found');
    // Between compact 48 and Figma's 64, all the same.
    await expect(rows[0]).toBeGreaterThan(48);
    await expect(rows[0]).toBeLessThan(64);
    rows.forEach((height) => expect(Math.abs(height - rows[0])).toBeLessThan(1));
    await expect(box.bottom - table.bottom).toBeLessThan(rows[0]);
    await expect(box.bottom - table.bottom).toBeGreaterThanOrEqual(0);
    // The row name box is the row less 6 above and below.
    const link = canvasElement.querySelectorAll('tbody tr')[3].querySelector('a');
    await expect(
      Math.abs((link?.getBoundingClientRect().height ?? 0) - (rows[3] - 12)),
    ).toBeLessThan(1);
  },
};

// Boundary: no data.
export const Empty: Story = {
  args: { rows: [] },
};

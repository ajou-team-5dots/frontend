import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { diffCellOf } from '@/components/charts/matrix/change-heatmap-table';
import type { DifficultyCardData, DifficultyRowData } from '@/server/data/overview-transform';
import type { DifficultyCell, DifficultyMetric } from '@/types/screen-api';

import { DifficultyCard } from './difficulty-card';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const UNIT: Record<DifficultyMetric, [string, number]> = {
  death: ['%p', 2],
  kill: ['%p', 1],
  ttk: ['초', 1],
  hp: ['%p', 2],
};

/** One cell with its change, as the data layer makes it (overview-transform toChangeCell). */
function cell(metric: DifficultyMetric, view: number, cmp: number, nView: number, nCmp: number) {
  const base: DifficultyCell = {
    view,
    cmp,
    nView,
    nCmp,
    diff: Math.round((view - cmp) * 1e4) / 1e4,
    low: Math.min(nView, nCmp) < 30,
  };
  const [unit, digits] = UNIT[metric];
  return { ...base, change: diffCellOf(base.diff, unit, digits, Math.min(nView, nCmp)) };
}

function row(
  key: DifficultyRowData['key'],
  label: string,
  dungeon: DifficultyRowData['dungeon'],
  kill: [number, number],
  n: [number, number],
): DifficultyRowData {
  return {
    key,
    label,
    dungeon,
    lowSample: false,
    cells: {
      death: cell('death', 0.3, 0.32, n[0], n[1]),
      kill: cell('kill', kill[0], kill[1], n[0], n[1]),
      ttk: cell('ttk', 6.2, 6.0, n[0], n[1]),
      hp: cell('hp', 3.61, 3.4, n[0], n[1]),
    },
  };
}

// Figma 35:2's example: 바위산 처치율 69.5% (교전 1,433회) → 67.2% (교전 1,540회) = ↓ 2.3%p.
const DATA: DifficultyCardData = {
  period: { from: '2026-11-23', to: '2026-11-29', days: 7 },
  comparePeriod: { from: '2026-11-16', to: '2026-11-22', days: 7 },
  empty: false,
  rows: [
    row('all', '던전 전체', null, [80.1, 79.3], [8920, 9240]),
    row('forest', '숲', 'forest', [91.0, 88.8], [4316, 4400]),
    row('mountain', '바위산', 'rock', [67.2, 69.5], [1540, 1433]),
    row('mine', '광산', 'mine', [70.4, 68.3], [1629, 1700]),
    // Under 30 encounters in the view: dashed cells in the table (Sample=Low).
    row('nether', '네더', 'nether', [60.0, 56.9], [12, 40]),
  ],
};

const PERIOD_QUERY = {
  to: '2026-11-29',
  days: '7',
  compareTo: '2026-11-22',
  compareDays: '7',
};

const cellButton = (canvasElement: HTMLElement, name: RegExp) =>
  within(canvasElement).getByRole('button', { name });

/** The open dialog, once its 200ms fade-in is over. */
async function openedDialog(name = '바위산 · 처치율') {
  const dialog = await screen.findByRole('dialog', { name });
  await waitFor(() => expect(getComputedStyle(dialog).opacity).toBe('1'));
  return dialog;
}

async function closeDialog() {
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

// The overview card 「특정 기간과 달라진 난이도」 (Figma 968:10520) with its cell detail (35:2).
const meta = {
  title: 'Overview/Difficulty Card',
  component: DifficultyCard,
  args: { data: DATA },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}35-2` },
    nextjs: { appDirectory: true, navigation: { pathname: '/', query: PERIOD_QUERY } },
  },
  decorators: [
    (Story) => (
      <div className="w-135">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DifficultyCard>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A click anywhere in the cell, or on its badge, opens the detail as Figma 35:2 draws it. */
export const CellDetail: Story = {
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const button = cellButton(canvasElement, /바위산 처치율/);
    // Beside the badge: the cell's left edge.
    await userEvent.pointer({ keys: '[MouseLeft]', target: button, coords: { x: 2, y: 2 } });
    const dialog = await openedDialog();
    const box = dialog.getBoundingClientRect();
    // Figma 1061:7649: 516 × 329.
    await expect({ width: box.width, height: box.height }).toEqual({ width: 516, height: 329 });
    const d = within(dialog);
    await expect(d.getByText('특정 기간과 달라진 난이도')).toBeVisible();
    // The compare period first, then the view, each value over its sample.
    const labels = d.getAllByText(/^(비교|조회) 기간 \(/).map((node) => node.textContent);
    await expect(labels).toEqual(['비교 기간 (11.16 – 11.22)', '조회 기간 (11.23 – 11.29)']);
    await expect(d.getByText('69.5%')).toBeVisible();
    await expect(d.getByText('교전 1,433회')).toBeVisible();
    await expect(d.getByText('67.2%')).toBeVisible();
    await expect(d.getByText('교전 1,540회')).toBeVisible();
    // The change: the blue ↓ badge, ending on the row's right edge.
    const badge = dialog.querySelector<HTMLElement>('[data-direction="down"]');
    await expect(badge).toHaveTextContent('2.3%p');
    await expect(badge).toHaveClass('text-ak-viz-diverging-decrease-ink');
    // 「바위산 상세 보기 ›」 keeps the four period values.
    const link = d.getByRole('link', { name: '바위산 상세 보기' });
    const href = new URL(link.getAttribute('href') ?? '', 'http://x');
    await expect(href.pathname).toBe('/dungeons/mountain');
    await expect(Object.fromEntries(href.searchParams)).toEqual(PERIOD_QUERY);
    await closeDialog();
    // On the badge itself.
    const cellBadge = button.querySelector<HTMLElement>('[data-direction]');
    if (!cellBadge) throw new Error('badge not found');
    await userEvent.click(cellBadge);
    await openedDialog();
    await closeDialog();
  },
};

/** Enter and Space open it too, with the focus ring on the cell. */
export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const button = cellButton(canvasElement, /바위산 처치율/);
    button.focus();
    await userEvent.keyboard('{Enter}');
    await openedDialog();
    await closeDialog();
    // Focus goes back to the cell; Space opens it again.
    await waitFor(() => expect(button).toHaveFocus());
    await userEvent.tab({ shift: true });
    await userEvent.tab();
    await expect(button.matches(':focus-visible')).toBe(true);
    await expect(getComputedStyle(button).boxShadow).not.toBe('none');
    await userEvent.keyboard(' ');
    await openedDialog();
    await closeDialog();
  },
};

/**
 * A low-sample cell is dashed in the table, but its detail draws the change as Sample=Default:
 * the end badge has no right padding for a dashed border, and both samples are in the rows above.
 */
export const LowSampleCell: Story = {
  play: async ({ canvasElement }) => {
    const button = cellButton(canvasElement, /네더 처치율/);
    await expect(button.querySelector('[data-direction]')).toHaveAttribute('data-sample', 'low');
    await userEvent.click(button);
    const dialog = await openedDialog('네더 · 처치율');
    const badge = dialog.querySelector('[data-direction="up"]');
    await expect(badge).toHaveAttribute('data-sample', 'default');
    await expect(badge).toHaveAttribute('data-density', 'end');
    await expect(badge?.querySelector('rect')).toBeNull();
    await expect(within(dialog).getByText('교전 12회')).toBeVisible();
    await closeDialog();
  },
};

/** 던전 전체 has no dungeon page: no link. */
export const TotalRow: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(cellButton(canvasElement, /던전 전체 처치율/));
    const dialog = await openedDialog('던전 전체 · 처치율');
    await expect(within(dialog).queryByRole('link')).toBeNull();
    await closeDialog();
  },
};

/** Without a compare period the cells do not open (Figma 1073:18033). */
export const NoCompare: Story = {
  args: { data: { ...DATA, comparePeriod: null } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryAllByRole('button', { name: /처치율/ })).toHaveLength(
      0,
    );
  },
};

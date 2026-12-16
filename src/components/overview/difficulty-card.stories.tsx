import { Activity, type ReactNode, useState } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, screen, userEvent, waitFor, within } from 'storybook/test';

import { probeTooltipText, tooltipOpen } from '@/components/charts/parts/chart-probes';
import { pointerTooltipCheck } from '@/components/charts/parts/tooltip-play';
import type { DifficultyCardData, DifficultyRowData } from '@/server/data/overview-transform';
import type { DifficultyCell, DifficultyMetric } from '@/types/screen-api';

import { DifficultyCard } from './difficulty-card';
import { toChangeCell } from './difficulty-change';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

/**
 * One cell as the data layer makes it: the backend's diff (view − cmp, null when either is
 * missing) and toChangeCell's badge. Without a compare period cmp and diff are null.
 */
function cell(
  metric: DifficultyMetric,
  view: number | null,
  cmp: number | null,
  nView: number,
  nCmp: number,
) {
  const diff = view == null || cmp == null ? null : Math.round((view - cmp) * 1e4) / 1e4;
  const base: DifficultyCell = { view, cmp, nView, nCmp, diff, low: Math.min(nView, nCmp) < 30 };
  return { ...base, change: toChangeCell(base, metric, cmp != null) };
}

function row(
  key: DifficultyRowData['key'],
  label: string,
  dungeon: DifficultyRowData['dungeon'],
  kill: [number, number],
  n: [number, number],
  ttk: [number | null, number | null] = [6.2, 6.0],
): DifficultyRowData {
  return {
    key,
    label,
    dungeon,
    lowSample: false,
    cells: {
      death: cell('death', 0.3, 0.32, n[0], n[1]),
      kill: cell('kill', kill[0], kill[1], n[0], n[1]),
      // The kill time's sample is the encounters killed alone: a share of the encounters.
      ttk: cell('ttk', ttk[0], ttk[1], Math.round(n[0] * 0.8), Math.round(n[1] * 0.8)),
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
    // No kill time in the view (no encounter killed alone): "–".
    row('mine', '광산', 'mine', [70.4, 68.3], [1629, 1700], [null, 6.1]),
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

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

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

/**
 * Leaves the page and comes back as Next does with cacheComponents: the page stays mounted in
 * React <Activity>, hidden, and shows again with its state (#130).
 */
function PageSwitch({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setShown((value) => !value)}>
        화면 전환
      </button>
      <Activity mode={shown ? 'visible' : 'hidden'}>{children}</Activity>
    </>
  );
}

/** Hides the page and shows it again. fireEvent: the open modal makes the page inert. */
async function leaveAndReturn(canvasElement: HTMLElement) {
  // By text: the open modal hides the rest from the accessibility tree.
  const toggle = within(canvasElement).getByText('화면 전환');
  fireEvent.click(toggle);
  await waitFor(() => expect(canvasElement.querySelector('section')).not.toBeVisible());
  fireEvent.click(toggle);
  await waitFor(() => expect(canvasElement.querySelector('section')).toBeVisible());
  // Past the dialog's 200ms fade-in, had it come back.
  await new Promise((resolve) => {
    setTimeout(resolve, 400);
  });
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
    // The cell says it opens a dialog; the overline describes the dialog.
    await expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    await expect(dialog).toHaveAccessibleDescription('특정 기간과 달라진 난이도');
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

/** The kill time's sample reads 「혼자 처치한 교전 n회」. */
export const KillTimeSample: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(cellButton(canvasElement, /바위산 처치 시간/));
    const dialog = await openedDialog('바위산 · 처치 시간');
    const d = within(dialog);
    await expect(d.getByText('혼자 처치한 교전 1,146회')).toBeVisible();
    await expect(d.getByText('혼자 처치한 교전 1,232회')).toBeVisible();
    await closeDialog();
  },
};

/** A metric without a value in one period: "–" in the cell and in its detail. */
export const NoValue: Story = {
  play: async ({ canvasElement }) => {
    const button = cellButton(canvasElement, /광산 처치 시간/);
    const badge = button.querySelector('[data-direction]');
    await expect(badge).toHaveAttribute('data-direction', 'empty');
    await expect(badge).toHaveTextContent('–');
    await userEvent.click(button);
    const dialog = await openedDialog('광산 · 처치 시간');
    // The view has no value; the compare period has one; the change is "–".
    await expect(within(dialog).getByText('6.1초')).toBeVisible();
    await expect(dialog.querySelector('[data-direction="empty"]')).not.toBeNull();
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

/** The subtitle names B's dates whether or not B is right before A. */
export const Subtitle: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText('비교 기간(11.16 – 11.22) 대비 어떤 지표가 달라졌나?'),
    ).toBeVisible();
  },
};

/** The demo pair (11/18–24 against 11/10–16, 11/17 between them). */
export const DemoPairSubtitle: Story = {
  args: {
    data: {
      ...DATA,
      period: { from: '2026-11-18', to: '2026-11-24', days: 7 },
      comparePeriod: { from: '2026-11-10', to: '2026-11-16', days: 7 },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText('비교 기간(11.10 – 11.16) 대비 어떤 지표가 달라졌나?'),
    ).toBeVisible();
  },
};

/** Without a compare period the cells do not open (Figma 1073:18033). */
export const NoCompare: Story = {
  // What the backend answers without B: cmp and diff null, no compare samples.
  args: {
    data: {
      ...DATA,
      comparePeriod: null,
      rows: DATA.rows.map((r) => ({
        ...r,
        cells: {
          death: cell('death', r.cells.death.view, null, r.cells.death.nView, 0),
          kill: cell('kill', r.cells.kill.view, null, r.cells.kill.nView, 0),
          ttk: cell('ttk', r.cells.ttk.view, null, r.cells.ttk.nView, 0),
          hp: cell('hp', r.cells.hp.view, null, r.cells.hp.nView, 0),
        },
      })),
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryAllByRole('button', { name: /처치율/ })).toHaveLength(
      0,
    );
    // Every cell "–", without the low-sample border (no compare sample to judge).
    const badges = Array.from(
      canvasElement.querySelectorAll<HTMLElement>('tbody [data-direction]'),
    );
    await expect(badges.every((badge) => badge.dataset.direction === 'empty')).toBe(true);
    await expect(badges.every((badge) => badge.dataset.sample === 'default')).toBe(true);
  },
};

/** 계산 방법 (Figma 35:24 · 1061:7652): 580 wide, three sections 16 apart over two lines. */
export const Method: Story = {
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    await userEvent.click(within(canvasElement).getByRole('button', { name: '계산 방법' }));
    const dialog = await openedDialog('계산 방법');
    await expect(dialog.getBoundingClientRect().width).toBe(580);
    const sections = within(dialog).getAllByRole('region');
    // Each section is named by its head (aria-labelledby), not a repeated aria-label.
    await expect(sections.map((section) => section.getAttribute('aria-label'))).toEqual([
      null,
      null,
      null,
    ]);
    await expect(
      sections.map(
        (section) =>
          document.getElementById(section.getAttribute('aria-labelledby') ?? '')?.textContent,
      ),
    ).toEqual(['칸 값', '색과 표시', '두 기간']);
    // Head 13 bold, 6 above the body; sections 16 from the 1px line between them.
    const head = within(sections[0]).getByRole('heading');
    await expect(getComputedStyle(head).fontSize).toBe('13px');
    await expect(getComputedStyle(sections[0]).rowGap).toBe('6px');
    const line = sections[0].nextElementSibling;
    await expect(line?.tagName).toBe('HR');
    await expect(
      Math.round(
        (line?.getBoundingClientRect().top ?? 0) - sections[0].getBoundingClientRect().bottom,
      ),
    ).toBe(16);
    await expect(
      within(sections[0]).getByText(/예: 바위산 처치율 69.5% → 67.2% = ↓ 2.3%p/),
    ).toBeVisible();
    // 두 기간 names the demo pair the screens open on, not "직전 7일".
    await expect(
      within(sections[2]).getByText(
        /11\/17 패치 전후 7일씩을 비교합니다\s+\(조회 11\.18 – 11\.24, 비교 11\.10 – 11\.16\)/,
      ),
    ).toBeVisible();
    await expect(within(sections[2]).queryByText(/직전 7일/)).toBeNull();
    await closeDialog();
  },
};

/**
 * Not a variant (#130): open a cell, take its 「상세 보기」 link, come back to the page. The
 * dialog is closed. The story's router does not leave, so PageSwitch stands for the page change.
 */
export const LeaveAndReturn: Story = {
  name: '다른 화면에 갔다가 돌아오기',
  render: (args) => (
    <PageSwitch>
      <DifficultyCard {...args} />
    </PageSwitch>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(cellButton(canvasElement, /바위산 HP 소모/));
    const dialog = await openedDialog('바위산 · HP 소모');
    await userEvent.click(within(dialog).getByRole('link', { name: '바위산 상세 보기' }));
    await leaveAndReturn(canvasElement);
    await expect(screen.queryByRole('dialog')).toBeNull();
    // It still opens again.
    await userEvent.click(cellButton(canvasElement, /바위산 HP 소모/));
    await openedDialog('바위산 · HP 소모');
    await closeDialog();
  },
};

/**
 * Hover (Figma Tooltip Type=Data by the pointer): A's and B's values over their samples, as the
 * detail writes them; 네더's view (12 encounters) says 표본 부족. A press opens the detail instead.
 */
export const CellTooltip: Story = {
  play: async ({ canvasElement }) => {
    const cellBox = (name: RegExp) => {
      const td = cellButton(canvasElement, name).closest('td');
      if (!td) throw new Error('cell not found');
      return td;
    };
    await expectPointerTooltip(canvasElement, cellBox(/바위산 처치율/), {
      fx: 0.2,
      rows: ['조회 A', '비교 B'],
    });
    await expect(probeTooltipText(canvasElement)).toEqual({
      title: '바위산 · 처치율',
      rows: [
        ['조회 A', '67.2% · 교전 1,540회'],
        ['비교 B', '69.5% · 교전 1,433회'],
      ],
    });
    await expectPointerTooltip(canvasElement, cellBox(/네더 처치율/), { fx: 0.2 });
    await waitFor(() =>
      expect(probeTooltipText(canvasElement).rows).toEqual([
        ['조회 A', '60.0% · 교전 12회 · 표본 부족'],
        ['비교 B', '56.9% · 교전 40회'],
      ]),
    );
    // A press: the tooltip closes and the detail opens.
    await userEvent.click(cellButton(canvasElement, /네더 처치율/));
    await openedDialog('네더 · 처치율');
    await expect(tooltipOpen(canvasElement)).toBe(false);
    await closeDialog();
  },
};

/** Keyboard focus on a cell opens its tooltip too; Escape closes it (the detail stays shut). */
export const CellTooltipKeyboard: Story = {
  play: async ({ canvasElement }) => {
    // A key first, so the focus below is keyboard focus (focus-visible).
    await userEvent.keyboard('{Shift}');
    cellButton(canvasElement, /광산 처치 시간/).focus();
    await waitFor(() =>
      expect(probeTooltipText(canvasElement)).toEqual({
        title: '광산 · 처치 시간',
        rows: [
          ['조회 A', '– · 혼자 처치한 교전 1,303회'],
          ['비교 B', '6.1초 · 혼자 처치한 교전 1,360회'],
        ],
      }),
    );
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(tooltipOpen(canvasElement)).toBe(false));
    await expect(screen.queryByRole('dialog')).toBeNull();
  },
};

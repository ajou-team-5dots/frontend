import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { PeriodPairPicker } from './period-pair-picker';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

const day = (month: number, date: number) => new Date(2026, month - 1, date);

/** The day button of a calendar ("조회 기간" or "비교 기간"), by its accessible date. */
function dayButton(canvasElement: HTMLElement, calendar: string, date: number) {
  const group = within(canvasElement).getByRole('group', { name: calendar });
  return within(group).getByRole('button', { name: `2026년 11월 ${date}일` });
}

// Same data as Figma 1432:9134: data 10.12 – 11.29 (today 11.29), view 11.23 – 11.29, compare
// 11.16 – 11.22.
const meta = {
  title: 'Filters/Period Pair Picker',
  component: PeriodPairPicker,
  args: {
    defaultValue: {
      view: { start: day(11, 23), end: day(11, 29) },
      compare: { start: day(11, 16), end: day(11, 22) },
    },
    minDate: day(10, 12),
    maxDate: day(11, 29),
    today: day(11, 29),
    onApply: fn(),
    onCancel: fn(),
  },
  parameters: figma('1432-9134'),
  decorators: [
    (Story) => (
      // The panel hugs its calendars (651 wide) as in the popup, not the canvas width.
      <div className="w-fit">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PeriodPairPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const panel = canvasElement.querySelector<HTMLElement>('.shadow-ak-elevation-1');
    const style = panel && getComputedStyle(panel);
    // Figma 1432:9134: 651 wide (20 + 280 + 24 + 1 + 24 + 280 + 20 and the 1px border), padding
    // 20, gap 16, radius 12; two 280-wide calendars 24 + 1 + 24 apart.
    await expect(panel?.getBoundingClientRect().width).toBe(651);
    await expect({
      padding: style?.paddingTop,
      gap: style?.rowGap,
      radius: style?.borderRadius,
    }).toEqual({ padding: '20px', gap: '16px', radius: '12px' });
    const [view, compare] = within(canvasElement).getAllByRole('group');
    const a = view.getBoundingClientRect();
    const b = compare.getBoundingClientRect();
    await expect({ a: a.width, b: b.width, between: b.left - a.right }).toEqual({
      a: 280,
      b: 280,
      between: 49,
    });
    // The view's days are Blocked in the compare calendar, and say why; the compare ends are
    // ringed.
    await expect(dayButton(canvasElement, '비교 기간', 25)).toBeDisabled();
    await expect(dayButton(canvasElement, '비교 기간', 25)).toHaveAttribute(
      'aria-description',
      '조회 기간과 겹치거나 뒤의 날짜',
    );
    await expect(dayButton(canvasElement, '비교 기간', 16)).not.toHaveAttribute('aria-description');
    await expect(dayButton(canvasElement, '비교 기간', 16)).toBeEnabled();
    await expect(within(view).getByText('11.23 – 11.29 · 7일')).toBeVisible();
    await expect(within(compare).getByText('11.16 – 11.22 · 7일')).toBeVisible();
    // The helper does not say B's default is the days right before A (the screens may open on
    // another pair); it says when B moves there.
    await expect(
      within(canvasElement).getByText(
        /조회 기간을 바꿔 겹치거나, 길이가 달라지거나, 비교 기간이 뒤가 되면\s+직전 7일로 바뀝니다/,
      ),
    ).toBeVisible();
  },
};

/** Picking a new view moves the compare period to the same days right before it. */
export const ViewMovesCompare: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(dayButton(canvasElement, '조회 기간', 10));
    // Mid-pick: no compare day can be picked yet, and 적용 waits for the end.
    await expect(dayButton(canvasElement, '비교 기간', 2)).toBeDisabled();
    await expect(dayButton(canvasElement, '비교 기간', 2)).toHaveAttribute(
      'aria-description',
      '조회 기간을 먼저 고르세요',
    );
    await expect(within(canvasElement).getByRole('button', { name: '적용' })).toBeDisabled();
    await userEvent.click(dayButton(canvasElement, '조회 기간', 14));
    const compare = within(canvasElement).getByRole('group', { name: '비교 기간' });
    await expect(within(compare).getByText('11.05 – 11.09 · 5일')).toBeVisible();
    await userEvent.click(within(canvasElement).getByRole('button', { name: '적용' }));
    await expect(args.onApply).toHaveBeenCalledWith({
      view: { start: day(11, 10), end: day(11, 14) },
      compare: { start: day(11, 5), end: day(11, 9) },
    });
  },
};

/**
 * A picked compare period stays when the view moves and it still follows the rules (same days,
 * before the view); it goes back to the days right before the view only when it breaks them.
 */
export const KeepCompare: Story = {
  play: async ({ canvasElement, args }) => {
    const compare = within(canvasElement).getByRole('group', { name: '비교 기간' });
    await userEvent.click(dayButton(canvasElement, '비교 기간', 2));
    await expect(within(compare).getByText('11.02 – 11.08 · 7일')).toBeVisible();
    // A one day back (11.22 – 11.28): B still ends before it, so it stays.
    await userEvent.click(dayButton(canvasElement, '조회 기간', 22));
    await userEvent.click(dayButton(canvasElement, '조회 기간', 28));
    await expect(within(compare).getByText('11.02 – 11.08 · 7일')).toBeVisible();
    await userEvent.click(within(canvasElement).getByRole('button', { name: '적용' }));
    await expect(args.onApply).toHaveBeenCalledWith({
      view: { start: day(11, 22), end: day(11, 28) },
      compare: { start: day(11, 2), end: day(11, 8) },
    });
  },
};

/** A new view that B would overlap (or a new length) moves B to the days right before the view. */
export const ResetBrokenCompare: Story = {
  play: async ({ canvasElement }) => {
    const compare = within(canvasElement).getByRole('group', { name: '비교 기간' });
    await userEvent.click(dayButton(canvasElement, '비교 기간', 2));
    // A 11.05 – 11.11 overlaps B 11.02 – 11.08: B becomes 10.29 – 11.04.
    await userEvent.click(dayButton(canvasElement, '조회 기간', 5));
    await userEvent.click(dayButton(canvasElement, '조회 기간', 11));
    await expect(within(compare).getByText('10.29 – 11.04 · 7일')).toBeVisible();
  },
};

/** A compare click keeps the view's number of days; days after the view are Blocked. */
export const PickCompare: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(dayButton(canvasElement, '비교 기간', 2));
    const compare = within(canvasElement).getByRole('group', { name: '비교 기간' });
    await expect(within(compare).getByText('11.02 – 11.08 · 7일')).toBeVisible();
    // 11.20 cannot start a 7-day range before 11.23, so the range ends on it.
    await userEvent.click(dayButton(canvasElement, '비교 기간', 20));
    await expect(within(compare).getByText('11.14 – 11.20 · 7일')).toBeVisible();
    await userEvent.click(within(canvasElement).getByRole('button', { name: '적용' }));
    await expect(args.onApply).toHaveBeenCalledWith({
      view: { start: day(11, 23), end: day(11, 29) },
      compare: { start: day(11, 14), end: day(11, 20) },
    });
  },
};

/** The view starts too close to the first day: no whole compare period, so none (비교 기간 없음). */
export const NoCompare: Story = {
  args: {
    defaultValue: {
      view: { start: day(11, 23), end: day(11, 29) },
      compare: { start: day(11, 16), end: day(11, 22) },
    },
    minDate: day(11, 1),
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(dayButton(canvasElement, '조회 기간', 3));
    await userEvent.click(dayButton(canvasElement, '조회 기간', 9));
    const compare = within(canvasElement).getByRole('group', { name: '비교 기간' });
    await expect(within(compare).getByText('비교 기간 없음')).toBeVisible();
    // 11.1 – 11.2: data, but no 7-day range fits before 11.3 (Blocked), and it says so.
    await expect(dayButton(canvasElement, '비교 기간', 1)).toBeDisabled();
    await expect(dayButton(canvasElement, '비교 기간', 1)).toHaveAttribute(
      'aria-description',
      '데이터 첫날에 가까워 7일 비교 기간을 고를 수 없는 날짜',
    );
    // After the last day with data (11.30): no data.
    await expect(dayButton(canvasElement, '조회 기간', 30)).toHaveAttribute(
      'aria-description',
      '데이터가 없는 날짜',
    );
    await userEvent.click(within(canvasElement).getByRole('button', { name: '적용' }));
    await expect(args.onApply).toHaveBeenCalledWith({
      view: { start: day(11, 3), end: day(11, 9) },
      compare: null,
    });
  },
};

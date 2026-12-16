import { Activity, type ReactNode, useState } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, screen, userEvent, waitFor, within } from 'storybook/test';

import type { ProgressCardData } from '@/server/data/overview-transform';

import { ProgressCard } from './progress-card';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma 그날 처치 · 수집 횟수 (35:46 · 1043:15765)'s example day 11/23, then two more days.
const DATA: ProgressCardData = {
  empty: false,
  days: [
    {
      date: '11/23',
      values: { kill: [506, 660, 1232, 924, 616, 770], gather: [2000, 640, 336, 168] },
    },
    {
      date: '11/24',
      values: { kill: [400, 500, 900, 700, 500, 600], gather: [1500, 500, 300, 100] },
    },
    {
      date: '11/25',
      values: { kill: [300, 450, 800, 650, 420, 510], gather: [1200, 420, 250, 90] },
    },
  ],
};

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

// The overview card 「처치 · 채집 진행 현황」 (Figma 1043:14617) and its day dialog.
const meta = {
  title: 'Overview/Progress Card',
  component: ProgressCard,
  args: { data: DATA },
  parameters: { design: { type: 'figma', url: `${FIGMA}35-46` } },
  decorators: [
    (Story) => (
      <div className="w-204">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProgressCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DayCounts: Story = {
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    // The keyboard and screen-reader way to a day (the bars take a click).
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: '11/23 처치 · 채집 횟수' }),
    );
    const dialog = await screen.findByRole('dialog', { name: '11/23 처치 · 채집 횟수' });
    await waitFor(() => expect(getComputedStyle(dialog).opacity).toBe('1'));
    const d = within(dialog);
    // Figma 1043:15765: 520 wide, two columns 24 apart, heads with the unit 「회」.
    await expect(dialog.getBoundingClientRect().width).toBe(520);
    const [kill, gather] = d.getAllByRole('region');
    await expect(gather.getBoundingClientRect().left - kill.getBoundingClientRect().right).toBe(24);
    await expect(within(kill).getByRole('heading')).toHaveTextContent('몬스터 처치(장소별)회');
    // The column is named by its head's title, without the unit.
    await expect(kill).toHaveAccessibleName('몬스터 처치(장소별)');
    await expect(within(gather).getByRole('heading')).toHaveTextContent('재료 채집(희귀도별)회');
    // One 28 row per bin with its count, no total row.
    const rows = within(kill).getAllByRole('listitem');
    await expect(rows).toHaveLength(6);
    await expect(rows[0].getBoundingClientRect().height).toBe(28);
    await expect(rows[2]).toHaveTextContent('2단계1,232');
    await expect(within(gather).getAllByRole('listitem')[0]).toHaveTextContent('일반2,000');
    await expect(d.queryByText('합계')).toBeNull();
  },
};

/** Not a variant (#130): a day's dialog open on leaving the page is closed on coming back. */
export const LeaveAndReturn: Story = {
  name: '다른 화면에 갔다가 돌아오기',
  render: (args) => (
    <PageSwitch>
      <ProgressCard {...args} />
    </PageSwitch>
  ),
  play: async ({ canvasElement }) => {
    const day = within(canvasElement).getByRole('button', { name: '11/23 처치 · 채집 횟수' });
    await userEvent.click(day);
    await screen.findByRole('dialog', { name: '11/23 처치 · 채집 횟수' });
    await leaveAndReturn(canvasElement);
    await expect(screen.queryByRole('dialog')).toBeNull();
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { RunTypeInfo } from './run-type-info';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Info Trigger 「런 분류 기준」 and its dialog (Figma 35:34 · 1061:7655). The boundaries follow the
// database (1/3 and 2/3, 「섞임」; user decision 12/15), not Figma's 40/60 and 「혼합」.
const meta = {
  title: 'Overview/Run Type Info',
  component: RunTypeInfo,
  parameters: { design: { type: 'figma', url: `${FIGMA}1061-7655` } },
} satisfies Meta<typeof RunTypeInfo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Open: Story = {
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    await userEvent.click(within(canvasElement).getByRole('button', { name: '런 분류 기준' }));
    const dialog = await screen.findByRole('dialog', { name: '런 분류 기준' });
    await waitFor(() => expect(getComputedStyle(dialog).opacity).toBe('1'));
    const d = within(dialog);
    // Figma 1061:7655: 574 wide; the bar 524 × 32 in three equal parts (1/3 each).
    await expect(dialog.getBoundingClientRect().width).toBe(574);
    // The intro is the dialog's description, AK/Body/L (16) with no bottom padding.
    await expect(dialog).toHaveAccessibleDescription(/던전 방문 1회를 1런으로 집계하고/);
    const intro = d.getByText(/던전 방문 1회를/);
    await expect([getComputedStyle(intro).fontSize, getComputedStyle(intro).paddingBottom]).toEqual(
      ['16px', '0px'],
    );
    const barEl = dialog.querySelector<HTMLElement>('[data-part="bar"]');
    if (!barEl) throw new Error('bar not found');
    const parts = Array.from(barEl.children) as HTMLElement[];
    await expect(parts).toHaveLength(3);
    // Sub-pixel layout splits 524 into 174.66–174.67 each.
    const widths = parts.map((part) => Math.round(part.getBoundingClientRect().width * 10) / 10);
    await expect(widths).toEqual([174.7, 174.7, 174.7]);
    await expect(parts[0].getBoundingClientRect().height).toBe(32);
    await expect(parts.map((part) => part.textContent)).toEqual(['수집 위주', '섞임', '전투 위주']);
    // Colors from ACTIVITY_SERIES: each part filled with its series color, the same as its swatch.
    const swatches = Array.from(dialog.querySelectorAll<HTMLElement>('li > span[aria-hidden]'));
    await expect(parts.map((part) => getComputedStyle(part).backgroundColor)).toEqual(
      swatches.map((swatch) => getComputedStyle(swatch).backgroundColor),
    );
    // Ticks 0 · 33 · 67 · 100%: 0 at the bar's start, 33 and 67 on the 1/3 and 2/3 boundaries,
    // 100 at its end (each tick is the label's previous sibling).
    const bar = barEl.getBoundingClientRect();
    const tickAt = (label: string) => {
      const tick = d.getByText(label).previousElementSibling?.getBoundingClientRect();
      if (!tick) throw new Error(`tick ${label} not found`);
      return tick.left + tick.width / 2;
    };
    const expected = [0, 1 / 3, 2 / 3].map((f) => bar.left + bar.width * f);
    const ticks = ['0%', '33%', '67%'].map(tickAt);
    await expect(ticks.map((x, i) => Math.abs(x - expected[i] - (i === 0 ? 0.5 : 0)) < 1)).toEqual([
      true,
      true,
      true,
    ]);
    await expect(Math.abs(tickAt('100%') - (bar.right - 0.5))).toBeLessThan(1);
    await expect(d.getByText('섞임 · 전투 비중 1/3 이상 2/3 이하')).toBeVisible();
    await expect(d.getByText(/전투 \+ 채굴 시간이 1분 미만인 짧은 런/)).toBeVisible();
  },
};

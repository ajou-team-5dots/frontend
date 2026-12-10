import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { DetailAnchorBar } from './detail-anchor-bar';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const ITEMS = [
  { id: 'story-recent', label: '던전의 최근 변화' },
  { id: 'story-players', label: '입장한 플레이어' },
  { id: 'story-flow', label: '활동과 전투 흐름' },
  { id: 'story-deaths', label: '사망이 집중된 조건과 공간' },
  { id: 'story-monsters', label: '몬스터별 점검' },
];

// Anchor bar of the detail pages (Figma 309:134 on 던전 상세). Tall sections under it so the
// page scrolls in the story.
const meta = {
  title: 'Detail/Detail Anchor Bar',
  component: DetailAnchorBar,
  args: { items: ITEMS },
  parameters: { design: { type: 'figma', url: `${FIGMA}309-134` }, layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div className="flex flex-col gap-ak-24 bg-ak-bg-canvas px-ak-16">
        <Story />
        {ITEMS.map((item) => (
          <section
            key={item.id}
            id={item.id}
            aria-label={item.label}
            className="h-dvh rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface p-ak-20 text-ak-title-card"
          >
            {item.label}
          </section>
        ))}
      </div>
    ),
  ],
} satisfies Meta<typeof DetailAnchorBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bar = canvasElement.querySelector<HTMLElement>('[data-slot="detail-anchor-bar"]');
    if (!bar) throw new Error('Anchor bar not found');
    // Figma 309:134: 42 tabs + 1 line, on bg/canvas so the sections do not show through.
    await expect(bar.getBoundingClientRect().height).toBe(43);
    await expect(getComputedStyle(bar).backgroundColor).toBe('rgb(251, 251, 251)');
    await expect(canvas.getByRole('link', { name: '던전의 최근 변화' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    const { hash } = window.location;
    await userEvent.click(canvas.getByRole('link', { name: '사망이 집중된 조건과 공간' }));
    // Scrolls without a #hash entry; the bar stays at the top and the tab becomes active.
    await expect(window.location.hash).toBe(hash);
    await waitFor(
      async () => {
        const head = document.getElementById('story-deaths')?.getBoundingClientRect().top;
        await expect(Math.round(head ?? 0)).toBe(43 + 12);
      },
      { timeout: 3000 },
    );
    await expect(Math.round(bar.getBoundingClientRect().top)).toBe(0);
    await expect(canvas.getByRole('link', { name: '사망이 집중된 조건과 공간' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    window.scrollTo({ top: 0 });
  },
};

/** Figma Anchor Tab State=Disabled while the page loads. */
export const Disabled: Story = {
  args: { disabled: true },
  parameters: { design: { type: 'figma', url: `${FIGMA}1105-6345` } },
  play: async ({ canvasElement }) => {
    const links = within(canvasElement).getAllByRole('link');
    await expect(links.every((link) => link.getAttribute('aria-disabled') === 'true')).toBe(true);
  },
};

/**
 * A page seen before is still in the DOM, hidden (Next Cache Components keeps it in a React
 * Activity, display: none) with the same section ids, ahead of this page. The bar must read this
 * page's sections: at the top the first tab is active, and a tab scrolls to the visible section.
 */
export const WithHiddenEarlierPage: Story = {
  decorators: [
    (Story) => (
      <>
        <main className="hidden">
          {ITEMS.map((item) => (
            <section key={item.id} id={item.id} aria-label={item.label} />
          ))}
        </main>
        <Story />
      </>
    ),
  ],
  play: async ({ canvasElement }) => {
    window.scrollTo({ top: 0 });
    const canvas = within(canvasElement);
    await expect(document.querySelectorAll('#story-monsters')).toHaveLength(2);
    await waitFor(() =>
      expect(canvas.getByRole('link', { name: '던전의 최근 변화' })).toHaveAttribute(
        'aria-current',
        'location',
      ),
    );
    await expect(canvas.getByRole('link', { name: '몬스터별 점검' })).not.toHaveAttribute(
      'aria-current',
    );
    await userEvent.click(canvas.getByRole('link', { name: '활동과 전투 흐름' }));
    const visible = [...document.querySelectorAll<HTMLElement>('#story-flow')].find(
      (section) => section.getClientRects().length > 0,
    );
    await waitFor(
      async () => {
        await expect(Math.round(visible?.getBoundingClientRect().top ?? 0)).toBe(43 + 12);
      },
      { timeout: 3000 },
    );
    window.scrollTo({ top: 0 });
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { PeriodLegend } from '@/components/display/period-legend';
import { PageHeader } from '@/components/layout/page-header';

import { probeFrames, WIDTHS_A11Y } from '@/components/charts/parts/layout-probes';

import { DetailAnchorBar } from './detail-anchor-bar';
import { DetailTopBar } from './detail-top-bar';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const ITEMS = [
  { id: 'story-recent', label: '던전의 최근 변화' },
  { id: 'story-players', label: '입장한 플레이어' },
  { id: 'story-flow', label: '활동과 전투 흐름' },
  { id: 'story-deaths', label: '사망이 집중된 조건과 공간' },
  { id: 'story-monsters', label: '몬스터별 점검' },
];

// Anchor bar of the detail pages (Figma 309:134 on 던전 상세), in the pinned top area under the
// Page Header (Figma 1433:10865) as on the page. Tall sections under it so the page scrolls.
const meta = {
  title: 'Detail/Detail Anchor Bar',
  component: DetailAnchorBar,
  args: { items: ITEMS },
  parameters: { design: { type: 'figma', url: `${FIGMA}309-134` }, layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div className="flex flex-col gap-ak-24 bg-ak-bg-canvas px-ak-16">
        <DetailTopBar
          header={
            <PageHeader
              title="숲 던전"
              breadcrumb={[{ label: '메인', href: '#' }, { label: '던전' }, { label: '숲' }]}
              filters={
                <PeriodLegend
                  view={{ from: '2026-11-23', to: '2026-11-29', days: 7 }}
                  compare={{ from: '2026-11-16', to: '2026-11-22', days: 7 }}
                />
              }
            />
          }
          anchorBar={<Story />}
        />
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
    const top = canvasElement.querySelector<HTMLElement>('[data-slot="detail-top"]');
    if (!bar || !top) throw new Error('Anchor bar not found');
    // Figma 309:134: a 52 row (tabs 42 at its bottom); 1433:10865: the pinned area 159 high
    // (20 + header 78 + 8 + 52 + 1 line), on bg/canvas so the sections do not show through.
    await expect(bar.getBoundingClientRect().height).toBe(52);
    await expect(top.getBoundingClientRect().height).toBe(159);
    await expect(getComputedStyle(top).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    await expect(canvas.getByRole('link', { name: '던전의 최근 변화' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    const { hash } = window.location;
    await userEvent.click(canvas.getByRole('link', { name: '사망이 집중된 조건과 공간' }));
    // Scrolls without a #hash entry to 12 under the pinned area; the area stays at the top and
    // the tab becomes active.
    await expect(window.location.hash).toBe(hash);
    await waitFor(
      async () => {
        const head = document.getElementById('story-deaths')?.getBoundingClientRect().top;
        await expect(Math.round(head ?? 0)).toBe(159 + 12);
      },
      { timeout: 3000 },
    );
    await expect(Math.round(top.getBoundingClientRect().top)).toBe(0);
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
    const nav = within(canvasElement).getByRole('navigation', { name: '섹션 바로 가기' });
    const links = within(nav).getAllByRole('link');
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
        await expect(Math.round(visible?.getBoundingClientRect().top ?? 0)).toBe(159 + 12);
      },
      { timeout: 3000 },
    );
    window.scrollTo({ top: 0 });
  },
};

// The bar with the dungeon page's controls (about 413 wide: 조건 초기화, 던전 단계, Calendar
// Button) across the content width of the 1280, 1366 and 1920 screens (988 · 1074 · 1628): the
// tabs wrap under 1366 instead of pushing the page sideways; at 1920 one 52 row as Figma.
export const Widths: Story = {
  name: '폭별(1280 · 1366 · 1920)',
  parameters: { a11y: WIDTHS_A11Y },
  decorators: [(Story) => <Story />],
  render: (args) => (
    <div className="flex flex-col gap-ak-24">
      {[
        { screen: '1280', className: 'w-247' },
        { screen: '1366', className: 'w-268.5' },
        { screen: '1920', className: 'w-407' },
      ].map(({ screen, className }) => (
        <div key={screen} data-screen={screen} className={className}>
          <DetailAnchorBar
            {...args}
            controls={
              <span aria-hidden className="block h-ak-40 w-103.25 bg-ak-bg-surface-subtle" />
            }
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const frames = probeFrames(canvasElement);
    await expect(frames).toEqual(frames.map(({ screen }) => ({ screen, issues: [] })));
    const bars = [...canvasElement.querySelectorAll('[data-slot="detail-anchor-bar"]')];
    bars.forEach((bar) => {
      const frame = bar.parentElement?.getBoundingClientRect();
      expect(bar.getBoundingClientRect().right).toBeLessThanOrEqual((frame?.right ?? 0) + 0.5);
    });
    // 1280: the tabs wrap onto a second row (taller than 52); 1920: one 52 row as Figma.
    await expect(bars[0].getBoundingClientRect().height).toBeGreaterThan(52);
    await expect(bars[2].getBoundingClientRect().height).toBe(52);
  },
};

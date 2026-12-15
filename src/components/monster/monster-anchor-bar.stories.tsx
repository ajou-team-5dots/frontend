import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { DetailTopBar } from '@/components/detail/detail-top-bar';
import { PageHeader } from '@/components/layout/page-header';

import { MonsterAnchorBar } from './monster-anchor-bar';
import { MONSTER_SECTION_KEYS, MONSTER_SECTIONS } from './monster-layout';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

/** Figma 몬스터 상세 (309:209) top to bottom, and its Anchor bar (1043:13994) left to right. */
const FIGMA_ORDER = [
  '전투 결과와 최근 변화',
  '플레이어의 준비 상태와 전투 결과',
  '공격 패턴별 부담',
  '다른 몬스터와의 차이',
];

// The monster page's anchor bar in the pinned top area, over the four sections in the page's
// order: MONSTER_SECTION_KEYS, the one list MonsterScreen also draws its sections from (#107
// review), so checking it here checks the page. Tall sections so the page scrolls.
const meta = {
  title: 'Monster/Anchor Bar',
  component: MonsterAnchorBar,
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-13994` }, layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div className="flex flex-col gap-ak-24 bg-ak-bg-canvas px-ak-16">
        <DetailTopBar
          header={<PageHeader title="작은 좀비" breadcrumb={[{ label: '메인' }]} />}
          anchorBar={<Story />}
        />
        {MONSTER_SECTION_KEYS.map((key) => (
          <section
            key={key}
            id={MONSTER_SECTIONS[key].id}
            aria-label={MONSTER_SECTIONS[key].title}
            className="h-dvh rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface p-ak-20 text-ak-title-card"
          >
            {MONSTER_SECTIONS[key].title}
          </section>
        ))}
      </div>
    ),
  ],
} satisfies Meta<typeof MonsterAnchorBar>;

export default meta;

type Story = StoryObj<typeof meta>;

// Tabs and sections in the Figma order; scrolling to each section lights up its tab, and Tab
// walks the tabs in the same order.
export const FigmaOrder: Story = {
  play: async ({ canvasElement }) => {
    window.scrollTo({ top: 0 });
    const nav = within(canvasElement).getByRole('navigation', { name: '섹션 바로 가기' });
    const links = within(nav).getAllByRole('link');
    await expect(links.map((link) => link.textContent)).toEqual(FIGMA_ORDER);
    await expect(
      [...canvasElement.querySelectorAll('section')].map((s) => s.getAttribute('aria-label')),
    ).toEqual(FIGMA_ORDER);

    // Scroll each section's head under the pinned area: its tab becomes the active one.
    const top = canvasElement.querySelector<HTMLElement>('[data-slot="detail-top"]');
    const pinned = top?.offsetHeight ?? 0;
    await FIGMA_ORDER.reduce(async (previous, title, i) => {
      await previous;
      const section = canvasElement.querySelector(`section[aria-label="${title}"]`);
      if (!section) throw new Error(`${title} not found`);
      window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY - pinned - 12 });
      await waitFor(() => expect(links[i]).toHaveAttribute('aria-current', 'location'));
      links
        .filter((_, j) => j !== i)
        .forEach((link) => expect(link).not.toHaveAttribute('aria-current'));
    }, Promise.resolve());
    window.scrollTo({ top: 0 });

    // Keyboard: Tab from the first tab reaches the others in the same order.
    links[0].focus();
    await FIGMA_ORDER.slice(1).reduce(async (previous, title) => {
      await previous;
      await userEvent.tab();
      await expect(document.activeElement?.textContent).toBe(title);
    }, Promise.resolve());
  },
};

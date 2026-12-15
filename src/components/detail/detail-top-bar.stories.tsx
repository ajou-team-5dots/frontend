import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { PeriodLegend } from '@/components/display/period-legend';
import { PageHeader } from '@/components/layout/page-header';

import { DetailAnchorBar } from './detail-anchor-bar';
import { DetailTopBar } from './detail-top-bar';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const LEGEND = (
  <PeriodLegend
    view={{ from: '2026-11-23', to: '2026-11-29', days: 7 }}
    compare={{ from: '2026-11-16', to: '2026-11-22', days: 7 }}
  />
);

// Figma 상단 고정 영역 (던전 상세 1433:10865): Page Header + Anchor bar, pinned. Not a Figma
// component, so the one story points at the frame.
const meta = {
  title: 'Detail/Detail Top Bar',
  component: DetailTopBar,
  args: {
    header: (
      <PageHeader
        title="숲 던전"
        breadcrumb={[{ label: '메인', href: '#' }, { label: '던전' }, { label: '숲' }]}
        filters={LEGEND}
      />
    ),
    anchorBar: (
      <DetailAnchorBar
        items={[
          { id: 'top-recent', label: '던전의 최근 변화' },
          { id: 'top-players', label: '입장한 플레이어' },
        ]}
        controls={<div className="h-(--ak-size-control-md) w-75 bg-ak-bg-surface-subtle" />}
      />
    ),
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}1433-10865` }, layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div className="px-ak-16">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DetailTopBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const top = canvasElement.querySelector<HTMLElement>('[data-slot="detail-top"]');
    const header = top?.querySelector('header')?.getBoundingClientRect();
    const bar = top?.querySelector('[data-slot="detail-anchor-bar"]')?.getBoundingClientRect();
    const box = top?.getBoundingClientRect();
    const style = top && getComputedStyle(top);
    // Figma 1433:10865: 159 = 20 + header 78 + 8 + bar 52 + 1px line; sticky at the top; it spans
    // the content area (16 past the page's sides) with its own 16.
    await expect({
      height: box?.height,
      header: [(header?.top ?? 0) - (box?.top ?? 0), header?.height],
      bar: [(bar?.top ?? 0) - (header?.bottom ?? 0), bar?.height],
      position: style?.position,
      sides: style?.paddingLeft,
      line: style?.borderBottomWidth,
    }).toEqual({
      height: 159,
      header: [20, 78],
      bar: [8, 52],
      position: 'sticky',
      sides: '16px',
      line: '1px',
    });
  },
};

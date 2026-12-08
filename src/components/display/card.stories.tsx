import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { Card } from './card';
import { CardHeader } from './card-header';
import { InfoTrigger } from './info-trigger';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Stand-in for the Figma Slot / Content placeholder (327:1194). In the app a chart goes here.
function ContentSlot() {
  return (
    <div className="flex h-60 items-center justify-center rounded-md border-(length:--ak-border-width-thin) border-dashed border-ak-border-subtle bg-ak-bg-surface-subtle text-ak-body-s text-ak-text-secondary">
      콘텐츠 슬롯 · 차트 컴포넌트 자리
    </div>
  );
}

// Card is a single Figma component (no variants); Footnote is its BOOLEAN property.
const meta = {
  title: 'Display/Card',
  component: Card,
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-224` },
  },
  decorators: [
    (Story) => (
      // Figma width 820 (the grid decides it in the app).
      <div className="w-205">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Card>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: (
      <>
        <CardHeader
          title="던전별 플레이 양상"
          subtitle="어떤 활동과 전투가 많았나?"
          action={<InfoTrigger label="판정 기준" />}
        />
        <ContentSlot />
      </>
    ),
  },
};

export const Footnote: Story = {
  name: 'Footnote on',
  args: {
    footnote: '교전 수 = 그날 시작한 던전 교전 수(2~5단계)',
    children: (
      <>
        <CardHeader
          title="던전별 플레이 양상"
          subtitle="어떤 활동과 전투가 많았나?"
          action={<InfoTrigger label="판정 기준" />}
        />
        <ContentSlot />
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    // Figma 963:4177: 16 under the content, divider 1px dashed 4/4, 12 above a Caption line (18).
    const footnote = canvasElement.querySelector('[data-slot="card-footnote"]');
    const line = footnote?.querySelector('line');
    const divider = footnote?.querySelector('svg')?.getBoundingClientRect();
    const text = footnote?.querySelector('p')?.getBoundingClientRect();
    const content = footnote?.previousElementSibling?.getBoundingClientRect();
    await expect({
      above: (divider?.top ?? 0) - (content?.bottom ?? 0),
      divider: divider?.height,
      gap: (text?.top ?? 0) - (divider?.bottom ?? 0),
      text: text?.height,
      dash: line?.getAttribute('stroke-dasharray'),
    }).toEqual({ above: 16, divider: 1, gap: 12, text: 18, dash: '4 4' });
  },
};

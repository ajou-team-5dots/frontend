import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Card } from './card';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Stand-in for the Figma Slot / Content placeholder (327:1194). In the app a chart goes here.
function ContentSlot() {
  return (
    <div className="flex h-60 items-center justify-center rounded-md border border-dashed border-ak-border-subtle bg-ak-bg-surface-subtle text-ak-body-s text-ak-text-secondary">
      콘텐츠 슬롯 · 차트 컴포넌트 자리
    </div>
  );
}

// Card is a single Figma component (no variants), so there is one story.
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
        <div className="flex flex-col gap-ak-4">
          <h2 className="text-ak-title-card text-ak-text-primary">던전별 플레이 양상</h2>
          <p className="text-ak-body-s text-ak-text-secondary">어떤 활동과 전투가 많았나?</p>
        </div>
        <ContentSlot />
      </>
    ),
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CardHeader } from './card-header';
import { InfoTrigger } from './info-trigger';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const SEGMENTS = ['교전 수', '입장 횟수', '7일 이동 사망률'];

// Story-only stand-in for the Segmented Control (Items=3, first selected) until the real one
// from #7 (controls) is on dev. Same box as Figma: height 36, padding 4, gap 4, radius/lg.
function SegmentedStandIn() {
  return (
    <div
      role="group"
      aria-label="차트 지표"
      className="flex h-(--ak-size-control-md) items-center gap-ak-4 rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface p-ak-4"
    >
      {SEGMENTS.map((label, index) => (
        <button
          key={label}
          type="button"
          aria-pressed={index === 0}
          className={
            index === 0
              ? 'flex h-(--ak-size-control-sm) items-center rounded-md bg-ak-action-primary px-ak-16 text-ak-label-m-strong text-ak-text-on-action'
              : 'flex h-(--ak-size-control-sm) items-center rounded-md px-ak-16 text-ak-label-m text-ak-text-secondary'
          }
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// One story per Figma variant (Card Header, Action=None|Info|Segmented).
const meta = {
  title: 'Display/Card Header',
  component: CardHeader,
  args: { title: '던전별 플레이 양상', subtitle: '어떤 활동과 전투가 많았나?' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-223` },
  },
  decorators: [
    (Story) => (
      // Figma width 760. The padding leaves room for the Info Trigger focus ring.
      <div className="p-ak-8">
        <div className="w-190">
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof CardHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const None: Story = {
  parameters: { design: { type: 'figma', url: `${FIGMA}292-197` } },
};

export const Info: Story = {
  args: { action: <InfoTrigger label="판정 기준" /> },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-201` } },
};

export const Segmented: Story = {
  args: { action: <SegmentedStandIn /> },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-212` } },
};

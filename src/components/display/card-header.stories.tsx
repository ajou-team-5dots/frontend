import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { SegmentedControl } from '@/components/controls/segmented-control';

import { CardHeader } from './card-header';
import { InfoTrigger } from './info-trigger';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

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

const METRICS = [
  { value: 'encounters', label: '교전 수' },
  { value: 'entries', label: '입장 수' },
  { value: 'death-rate', label: '사망률' },
];

export const Segmented: Story = {
  args: { action: <SegmentedControl label="차트 지표" items={METRICS} /> },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-212` } },
};

// Figma Show action label on Action=Segmented: the section toggle with its "집계 기간" caption.
export const SegmentedActionLabel: Story = {
  name: 'Segmented + Show action label',
  args: {
    actionLabel: '집계 기간',
    action: (
      <SegmentedControl
        label="집계 기간"
        items={[
          { value: 'period', label: '조회 기간' },
          { value: 'all', label: '전체 날짜' },
        ]}
      />
    ),
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-212` } },
  play: async ({ canvasElement }) => {
    // Figma Action group: caption (AK/Label/XS-Strong 12/16) 8 before the control.
    const caption = within(canvasElement).getByText('집계 기간', { selector: 'span' });
    const control = within(canvasElement).getByRole('group', { name: '집계 기간' });
    const style = getComputedStyle(caption);
    await expect({
      gap: control.getBoundingClientRect().left - caption.getBoundingClientRect().right,
      fontSize: style.fontSize,
      lineHeight: style.lineHeight,
    }).toEqual({ gap: 8, fontSize: '12px', lineHeight: '16px' });
  },
};

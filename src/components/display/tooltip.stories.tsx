import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, within } from 'storybook/test';

import { HintTooltip, Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Text widths differ by 1–2px between macOS and the Linux CI browser, so widths that come from
// text are not compared with Figma numbers. The play functions check the hug structure instead
// (box = children + padding + gap, within 0.5px); sizes that do not depend on text are exact.
async function expectSum(actual: number, expected: number) {
  await expect(Math.abs(actual - expected)).toBeLessThanOrEqual(0.5);
}

function textWidth(node: Node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  return range.getBoundingClientRect().width;
}

// Figma Tooltip has Type=Value|Data|Hint. Value and Hint are here; Type=Data (292:289) is the
// chart tooltip in charts/parts.
const meta = {
  title: 'Display/Tooltip',
  component: Tooltip,
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-311` },
  },
  decorators: [
    (Story) => (
      // Room above the trigger for the open tooltip.
      <div className="pt-ak-64 pl-ak-24">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Tooltip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Value: Story = {
  // Opened from the start so the story shows the Figma variant.
  args: { defaultOpen: true },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-287` } },
  render: (args) => (
    <Tooltip {...args}>
      {/* The value is in the trigger's name: Base UI does not announce the tooltip itself. */}
      <TooltipTrigger
        aria-label="숲 · 사망률 1%"
        className="block size-ak-12 rounded-xs bg-ak-viz-dungeon-forest outline-hidden focus-visible:shadow-ak-focus-ring"
      />
      <TooltipContent>1%</TooltipContent>
    </Tooltip>
  ),
  play: async () => {
    await document.fonts.ready;
    // The popup is in a portal, outside the story canvas.
    const popup = await screen.findByText('1%');
    const box = popup.getBoundingClientRect();
    // Not from text, exact as Figma 292:287: height 34 (20 line + 6 + 6 + 1 + 1), radius 8.
    await expect(box.height).toBe(34);
    await expect(getComputedStyle(popup).borderTopLeftRadius).toBe('8px');
    // Hug: width = text + 12 + 12 + 1 + 1 (Figma 48 on macOS).
    await expectSum(box.width, textWidth(popup) + 26);
  },
};

const RESET_HINT =
  '던전 단계·섹션 집계 기간·몬스터 표 필터를\n처음 상태로 되돌립니다. 조회 기간은 그대로입니다.';

export const Hint: Story = {
  parameters: { design: { type: 'figma', url: `${FIGMA}1024-4493` } },
  render: () => (
    <HintTooltip text={RESET_HINT} align="start" defaultOpen>
      <button
        type="button"
        className="h-(--ak-size-control-md) rounded-lg px-ak-16 text-ak-label-m text-ak-text-action outline-hidden focus-visible:shadow-ak-focus-ring"
      >
        조건 초기화
      </button>
    </HintTooltip>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const popup = await screen.findByText(/처음 상태로 되돌립니다/, {
      ignore: 'script, style, [hidden]',
    });
    const style = getComputedStyle(popup);
    // Not from text, exact as Figma 1024:4493: padding 8/12, max width 360, radius 8, Body/S 14.
    await expect({
      padding: style.padding,
      maxWidth: style.maxWidth,
      radius: style.borderTopLeftRadius,
      fontSize: style.fontSize,
      lineHeight: style.lineHeight,
    }).toEqual({
      padding: '8px 12px',
      maxWidth: '360px',
      radius: '8px',
      fontSize: '14px',
      lineHeight: '20px',
    });
    // 8 under the control, left edges aligned (Page Header Hint=Reset, 1030:4540).
    const trigger = within(canvasElement).getByRole('button').getBoundingClientRect();
    const box = popup.getBoundingClientRect();
    await expect({ gap: box.top - trigger.bottom, left: box.left - trigger.left }).toEqual({
      gap: 8,
      left: 0,
    });
    // Two lines (40) + 8 + 8 + 1 + 1 = 58, as Figma.
    await expect(box.height).toBe(58);
  },
};

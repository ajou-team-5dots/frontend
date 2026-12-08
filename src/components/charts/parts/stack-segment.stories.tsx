import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BarChart, XAxis, YAxis } from 'recharts';
import { expect, within } from 'storybook/test';

import { DATAVIZ } from '@/styles/tokens';

import { ACTIVITY_SERIES } from './chart-config';
import { ChartContainer } from './chart-container';
import { ChartStackSegment } from './stack-segment';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// share: the single segment of the variant stories. mixed/combat: the extra segments of
// ZeroLastSegment (63 + 37 + 0 = 100).
const DATA = [{ row: '숲', share: 63, mixed: 37, combat: 0 }];

// One story per Figma variant (Ink=Dark|Light × Sample=Default|Low). Figma frame 160×36: one segment filling a
// single-row horizontal bar chart. The fill is overridden per use, as in Figma.
const meta = {
  title: 'ChartParts/Stack Segment',
  component: ChartStackSegment,
  args: { dataKey: 'share', fill: DATAVIZ.activity.gather, showValue: true },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}327-1140` },
  },
  decorators: [
    (Story) => (
      <ChartContainer config={ACTIVITY_SERIES} label="플레이 양상 비율" className="w-40">
        <BarChart
          responsive
          width="100%"
          height={36}
          data={DATA}
          layout="vertical"
          barCategoryGap={0}
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        >
          <XAxis type="number" hide domain={[0, 'dataMax']} />
          <YAxis type="category" dataKey="row" hide />
          <Story />
        </BarChart>
      </ChartContainer>
    ),
  ],
} satisfies Meta<typeof ChartStackSegment>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Dark: Story = {
  args: { fill: DATAVIZ.activity.gather },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-1136` } },
  play: async ({ canvas }) => {
    const label = await canvas.findByText('63%');
    await expect(label).toHaveClass('fill-ak-text-primary');
    // Figma 327:1137: AK/Label/M-Strong, 15 Bold.
    await expect(getComputedStyle(label).fontSize).toBe('15px');
    await expect(getComputedStyle(label).fontWeight).toBe('700');
  },
};

export const Light: Story = {
  args: { fill: DATAVIZ.seqBlue[5] },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-1138` } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('63%')).toHaveClass('fill-ak-text-on-action');
  },
};

// Not a Figma variant: the sequential bar (326:1417) labels its segments in AK/Caption (13
// Regular) with the same inks, via labelText="caption".
export const CaptionLabel: Story = {
  args: { fill: DATAVIZ.seqBlue[1], labelText: 'caption' },
  parameters: { design: { type: 'figma', url: `${FIGMA}326-1417` } },
  play: async ({ canvas }) => {
    const label = await canvas.findByText('63%');
    await expect(label).toHaveClass('fill-ak-text-primary');
    await expect(getComputedStyle(label).fontSize).toBe('13px');
    await expect(getComputedStyle(label).fontWeight).toBe('400');
  },
};

// Checks the Sample=Low look: hatch over the fill, the label in a bg/surface chip as
// text/primary (Figma 962:4181), chip 4 wider than the text on each side and 20 tall.
function expectLowSample(): Story['play'] {
  return async ({ canvas, canvasElement }) => {
    await document.fonts.ready;
    const label = await canvas.findByText('63%');
    await expect(label).toHaveClass('fill-ak-text-primary');
    await expect(canvasElement.querySelector('[data-slot="chart-hatch"]')).toHaveAttribute(
      'data-variant',
      'subtle',
    );
    const chip = canvasElement.querySelector<SVGRectElement>('[data-slot="value-chip"]');
    if (!chip) throw new Error('value chip not found');
    await expect(getComputedStyle(chip).fill).toBe('rgb(255, 255, 255)');
    await expect(chip.getAttribute('rx')).toBe('4');
    await expect(chip.getBBox().height).toBe(20);
    const text = (label as unknown as SVGTextElement).getComputedTextLength();
    await expect(Math.abs(chip.getBBox().width - text - 8)).toBeLessThanOrEqual(0.5);
  };
}

export const DarkLow: Story = {
  args: { fill: DATAVIZ.activity.gather, lowSample: true },
  parameters: { design: { type: 'figma', url: `${FIGMA}962-4180` } },
  play: expectLowSample(),
};

// Light ink only applies to Sample=Default: a low-sample label is text/primary in its chip.
export const LightLow: Story = {
  args: { fill: DATAVIZ.seqBlue[5], lowSample: true },
  parameters: { design: { type: 'figma', url: `${FIGMA}962-4184` } },
  play: expectLowSample(),
};

// Figma Hover Target Kind=Segment (1043:13865) on a segment: 2px text/primary outline inside
// it and a Value tooltip 8 above, centered.
export const Hover: Story = {
  args: { fill: DATAVIZ.activity.gather, formatTooltip: (value: number) => `수집 위주 ${value}%` },
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-13865` } },
  decorators: [
    (Story) => (
      <div className="pt-ak-64">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement, userEvent }) => {
    await document.fonts.ready;
    const target = canvasElement.querySelector('[data-slot="hover-target"] rect');
    if (!target) throw new Error('hover target not found');
    await userEvent.hover(target);
    const outline = canvasElement.querySelector<SVGRectElement>('[data-slot="hover-outline"]');
    if (!outline) throw new Error('outline not found');
    await expect(getComputedStyle(outline).stroke).toBe('rgb(25, 45, 58)');
    await expect(outline.getAttribute('stroke-width')).toBe('2');
    const tooltip = await within(canvasElement).findByText('수집 위주 63%');
    const box = tooltip.getBoundingClientRect();
    const segment = target.getBoundingClientRect();
    await expect(Math.abs(segment.top - box.bottom - 8)).toBeLessThanOrEqual(0.5);
    const center = box.left + box.width / 2;
    await expect(Math.abs(center - (segment.left + segment.width / 2))).toBeLessThanOrEqual(0.5);
    await expect(box.height).toBe(34);
  },
};

// Not a Figma variant: a row whose last series is 0%. The empty segment draws nothing (no
// connector, no "0%" label); the label of the real last segment stays inside it.
export const ZeroLastSegment: Story = {
  render: (args) => (
    <>
      <ChartStackSegment {...args} />
      <ChartStackSegment dataKey="mixed" fill={DATAVIZ.activity.mixed} />
      <ChartStackSegment dataKey="combat" fill={DATAVIZ.activity.combat} />
    </>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('37%')).toBeInTheDocument();
    await expect(canvas.queryByText('0%')).toBeNull();
    await expect(canvasElement.querySelectorAll('.recharts-bar-rectangle line')).toHaveLength(0);
    await expect(canvasElement.querySelectorAll('.recharts-bar-rectangle rect')).toHaveLength(2);
  },
};

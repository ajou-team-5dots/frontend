import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { DATAVIZ } from '@/styles/tokens';

import { SankeyChart, type FlowLink, type FlowNode } from './sankey-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma 326:1505: entry → before the first fight → first fight → after it.
const NODES: FlowNode[] = [
  { key: 'entry', label: '입장', strong: true },
  { key: 'noMining', label: '채굴 없이', color: DATAVIZ.emphasis.muted },
  { key: 'mined', label: '채굴 후', color: DATAVIZ.activity.gather },
  { key: 'leftEarly', label: '무교전 퇴장', color: DATAVIZ.outcome.unresolved },
  { key: 'first', label: '첫 교전', strong: true },
  { key: 'mining', label: '채굴', color: DATAVIZ.activity.gather },
  { key: 'next', label: '다음 전투', color: DATAVIZ.activity.combat },
  { key: 'left', label: '퇴장', color: DATAVIZ.outcome.unresolved },
  { key: 'death', label: '첫 전투 중 사망', color: DATAVIZ.outcome.death },
];

const LINKS: FlowLink[] = [
  { source: 'entry', target: 'noMining', value: 284 },
  { source: 'entry', target: 'mined', value: 537 },
  { source: 'entry', target: 'leftEarly', value: 36 },
  { source: 'noMining', target: 'first', value: 284 },
  { source: 'mined', target: 'first', value: 537 },
  { source: 'first', target: 'mining', value: 610 },
  { source: 'first', target: 'next', value: 180 },
  { source: 'first', target: 'left', value: 18 },
  { source: 'first', target: 'death', value: 13 },
];

// A period with no deaths in the first fight: the 0-run flow and its state are not drawn.
const NO_DEATH: FlowLink[] = LINKS.map((link) =>
  link.target === 'death' ? { ...link, value: 0 } : link,
);

const LEGEND = [
  { label: '채굴 있음', color: DATAVIZ.activity.gather, marker: 'bar' },
  { label: '채굴 없이 교전', color: DATAVIZ.emphasis.muted, marker: 'bar' },
  { label: '다음 전투', color: DATAVIZ.activity.combat, marker: 'bar' },
  { label: '사망', color: DATAVIZ.outcome.death, marker: 'bar' },
  { label: '퇴장', color: DATAVIZ.outcome.unresolved, marker: 'bar' },
] as const;

const meta = {
  title: 'Charts/구성/생키(흐름)',
  component: SankeyChart,
  args: {
    label: '첫 교전 전후의 플레이 흐름',
    nodes: NODES,
    links: LINKS,
    legend: LEGEND,
    days: 36,
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1505` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SankeyChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(await canvas.findByText('입장 857런')).toBeInTheDocument();
    await expect(await canvas.findByText('첫 교전 821')).toBeInTheDocument();
    await expect(await canvas.findByText('첫 전투 중 사망 13')).toBeInTheDocument();
    // Figma 326:1505 columns at 700 wide: 96 · 300 · 470 · 600.
    const nodeX = (key: string) =>
      Number(canvasElement.querySelector(`[data-sankey-node="${key}"]`)?.getAttribute('x'));
    await expect(nodeX('entry')).toBeCloseTo(96, 0);
    await expect(nodeX('mined')).toBeCloseTo(300, 0);
    await expect(nodeX('first')).toBeCloseTo(470, 0);
    await expect(nodeX('death')).toBeCloseTo(600, 0);
    // Label boxes are 20 tall; the hub label ends 6 above its node (box 1 below the text);
    // a middle-column label's text starts 5 below its node's top (box 1 above the text).
    const boxes = [...canvasElement.querySelectorAll('rect[data-label-box]')];
    boxes.forEach((box) => expect(Number(box.getAttribute('height'))).toBe(20));
    const boxOf = (placement: string) =>
      canvasElement.querySelector(`rect[data-label-box="${placement}"]`);
    const nodeTop = (key: string) =>
      Number(canvasElement.querySelector(`[data-sankey-node="${key}"]`)?.getAttribute('y'));
    const hub = boxOf('above');
    await expect(nodeTop('first') - (Number(hub?.getAttribute('y')) + 20)).toBeCloseTo(5, 5);
    const middle = boxOf('right-top');
    await expect(Number(middle?.getAttribute('y')) - nodeTop('noMining')).toBeCloseTo(4, 5);
    // End labels (last column) do not overlap each other.
    const ends = [...canvasElement.querySelectorAll('rect[data-label-box="right-middle"]')]
      .filter((box) => Number(box.getAttribute('x')) > nodeX('death'))
      .map((box) => ({
        top: Number(box.getAttribute('y')),
        bottom: Number(box.getAttribute('y')) + Number(box.getAttribute('height')),
      }))
      .sort((a, b) => a.top - b.top);
    await expect(ends).toHaveLength(4);
    ends.slice(1).forEach((box, i) => expect(box.top).toBeGreaterThanOrEqual(ends[i].bottom));
    // Every label box stays inside the 300 plot, top (0) and bottom (300).
    boxes.forEach((box) => expect(Number(box.getAttribute('y'))).toBeGreaterThanOrEqual(0));
    boxes.forEach((box) =>
      expect(
        Number(box.getAttribute('y')) + Number(box.getAttribute('height')),
      ).toBeLessThanOrEqual(300),
    );
    // Hover a flow: from → to, runs, share of the source, daily average.
    const flow = canvasElement.querySelector('.recharts-sankey-links path');
    await expect(flow).not.toBeNull();
    if (flow) await userEvent.hover(flow);
    await expect(await canvas.findByText('입장 → 채굴 없이')).toBeInTheDocument();
    await expect(await canvas.findByText('33.1%')).toBeInTheDocument();
    await expect(await canvas.findByText('7.9런')).toBeInTheDocument();
  },
};

export const ZeroFlowHidden: Story = {
  args: { links: NO_DEATH },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('퇴장 18')).toBeInTheDocument();
    await expect(canvas.queryByText('첫 전투 중 사망 0')).not.toBeInTheDocument();
  },
};

// Flows naming states missing from `nodes` are dropped, not drawn from the start state.
export const UnknownStateIgnored: Story = {
  args: {
    links: [
      ...LINKS,
      { source: 'ghost', target: 'first', value: 999 },
      { source: 'first', target: 'nowhere', value: 50 },
    ],
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('입장 857런')).toBeInTheDocument();
    await expect(await canvas.findByText('첫 교전 821')).toBeInTheDocument();
    await expect(canvasElement.querySelectorAll('.recharts-sankey-links path')).toHaveLength(
      LINKS.length,
    );
    await expect(canvasElement.querySelectorAll('ul.sr-only li')).toHaveLength(LINKS.length);
  },
};

export const Empty: Story = {
  args: { links: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('표시할 데이터가 없습니다.')).toBeInTheDocument();
  },
};

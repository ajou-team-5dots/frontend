import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { DATAVIZ } from '@/styles/tokens';

import { SankeyChart, type FlowLink, type FlowNode } from './sankey-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma 326:1505: entry → before the first fight → first fight → after it (50 runs, 7 days).
const NODES: FlowNode[] = [
  { key: 'entry', label: '입장', strong: true },
  { key: 'noMining', label: '채굴 없이', color: DATAVIZ.sankeyLegacy.muted },
  { key: 'mined', label: '채굴 후', color: DATAVIZ.sankeyLegacy.gather },
  { key: 'leftEarly', label: '무교전 퇴장', color: DATAVIZ.sankeyLegacy.unresolved },
  { key: 'first', label: '첫 교전', strong: true },
  { key: 'mining', label: '채굴', color: DATAVIZ.sankeyLegacy.gather },
  { key: 'next', label: '다음 전투', color: DATAVIZ.sankeyLegacy.combat },
  { key: 'death', label: '사망', color: DATAVIZ.sankeyLegacy.death },
  { key: 'left', label: '퇴장', color: DATAVIZ.sankeyLegacy.unresolved },
];

// The Figma example: no early exits, no deaths and no exits after the first fight.
const LINKS: FlowLink[] = [
  { source: 'entry', target: 'noMining', value: 11 },
  { source: 'entry', target: 'mined', value: 39 },
  { source: 'entry', target: 'leftEarly', value: 0 },
  { source: 'noMining', target: 'first', value: 11 },
  { source: 'mined', target: 'first', value: 39 },
  { source: 'first', target: 'mining', value: 42 },
  { source: 'first', target: 'next', value: 8 },
  { source: 'first', target: 'death', value: 0 },
  { source: 'first', target: 'left', value: 0 },
];

// A busier period: every state has runs (no zero caption), 36 days.
const BUSY: FlowLink[] = [
  { source: 'entry', target: 'noMining', value: 284 },
  { source: 'entry', target: 'mined', value: 537 },
  { source: 'entry', target: 'leftEarly', value: 36 },
  { source: 'noMining', target: 'first', value: 284 },
  { source: 'mined', target: 'first', value: 537 },
  { source: 'first', target: 'mining', value: 610 },
  { source: 'first', target: 'next', value: 180 },
  { source: 'first', target: 'death', value: 13 },
  { source: 'first', target: 'left', value: 18 },
];

const LEGEND = [
  { label: '채굴 있음', color: DATAVIZ.sankeyLegacy.gather, marker: 'bar' },
  { label: '채굴 없이 교전', color: DATAVIZ.sankeyLegacy.muted, marker: 'bar' },
  { label: '다음 전투', color: DATAVIZ.sankeyLegacy.combat, marker: 'bar' },
  { label: '사망', color: DATAVIZ.sankeyLegacy.death, marker: 'bar' },
  { label: '퇴장', color: DATAVIZ.sankeyLegacy.unresolved, marker: 'bar' },
] as const;

const meta = {
  title: 'Charts/구성/생키(흐름)',
  component: SankeyChart,
  args: {
    label: '첫 교전 전후의 플레이 흐름',
    nodes: NODES,
    links: LINKS,
    legend: LEGEND,
    days: 7,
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
    await expect(await canvas.findByText('입장 50런')).toBeInTheDocument();
    await expect(canvas.getByText('첫 교전 50런')).toBeInTheDocument();
    await expect(canvas.getByText('채굴 없이 11런')).toBeInTheDocument();
    // Figma 326:1505 columns at 700 wide: 73 · 277 · 447 · 577, nodes 6 wide in
    // viz/sankey-legacy/baseline.
    const node = (key: string) => canvasElement.querySelector(`[data-sankey-node="${key}"]`);
    const nodeX = (key: string) => Number(node(key)?.getAttribute('x'));
    await expect(nodeX('entry')).toBeCloseTo(73, 0);
    await expect(nodeX('mined')).toBeCloseTo(277, 0);
    await expect(nodeX('first')).toBeCloseTo(447, 0);
    await expect(nodeX('mining')).toBeCloseTo(577, 0);
    await expect(node('first')).toHaveAttribute('width', '6');
    await expect(node('first')).toHaveAttribute('fill', 'var(--ak-viz-sankey-legacy-baseline)');
    // Column heads left-aligned on their nodes; the summary under the hub head.
    const head = canvas.getByText('첫 교전 후 첫 행동');
    await expect(Number(head.getAttribute('x'))).toBeCloseTo(577, 0);
    await expect(getComputedStyle(head).fontWeight).toBe('700');
    await expect(canvas.getByText('교전 경험 100%')).toBeInTheDocument();
    await expect(canvas.getByText('· 50 / 50런')).toBeInTheDocument();
    // Labels: no boxes; 8 from the node (start column on the left).
    await expect(canvasElement.querySelectorAll('rect[data-label-box]')).toHaveLength(0);
    await expect(Number(canvas.getByText('채굴 42런').getAttribute('x'))).toBeCloseTo(
      577 + 6 + 8,
      0,
    );
    await expect(Number(canvas.getByText('입장 50런').getAttribute('x'))).toBeCloseTo(73 - 8, 0);
    await expect(getComputedStyle(canvas.getByText('채굴 42런')).fontWeight).toBe('500');
    // Zero results under the last column (viz/sankey-legacy/text-tertiary, the old text/tertiary),
    // so every legend item shows up.
    const zero = canvas.getByText('사망 0런 · 퇴장 0런', { selector: 'text' });
    await expect(getComputedStyle(zero).fill).toBe('rgb(106, 128, 143)');
    // Flows: opaque gradient bands, baseline at the hub end, category 75% along.
    const flow = canvasElement.querySelector('[data-sankey-flow]');
    if (!flow) throw new Error('flow not found');
    await expect(flow.getAttribute('fill')).toMatch(/^url\(#/);
    const stops = [...canvasElement.querySelectorAll('linearGradient')[0].querySelectorAll('stop')];
    await expect(stops.map((stop) => stop.getAttribute('offset'))).toEqual(['0', '0.75']);
    // Until the sankey is redesigned it keeps the colors from before the 12-15 palette
    // (viz/sankey-legacy): nodes neutral-300 #a1b1bd, mining green-300 #91c867, no mining
    // neutral-200 #becad5, next fight red-300 #de866b, death red-600, leave slate-600.
    await expect(getComputedStyle(node('entry') as Element).fill).toBe('rgb(161, 177, 189)');
    const stopColors = [...canvasElement.querySelectorAll('linearGradient stop')].map(
      (stop) => getComputedStyle(stop).stopColor,
    );
    await expect([...new Set(stopColors)].sort()).toEqual(
      [
        'rgb(145, 200, 103)',
        'rgb(161, 177, 189)',
        'rgb(190, 202, 213)',
        'rgb(222, 134, 107)',
      ].sort(),
    );
    const legend = (label: string) =>
      getComputedStyle(canvas.getByText(label).querySelector('svg') as Element).color;
    await expect(['채굴 있음', '채굴 없이 교전', '다음 전투', '사망', '퇴장'].map(legend)).toEqual([
      'rgb(145, 200, 103)',
      'rgb(190, 202, 213)',
      'rgb(222, 134, 107)',
      'rgb(190, 64, 40)',
      'rgb(71, 92, 119)',
    ]);
    // Hover a flow: from → to, daily average and the period's runs.
    await userEvent.hover(flow);
    await expect(await canvas.findByText('입장 → 채굴 없이')).toBeInTheDocument();
    await expect(await canvas.findByText('1.6런')).toBeInTheDocument();
    await expect(await canvas.findByText('11런')).toBeInTheDocument();
  },
};

// Every state with runs: no zero caption; end labels do not overlap.
export const Busy: Story = {
  args: { links: BUSY, days: 36 },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('입장 857런')).toBeInTheDocument();
    await expect(canvas.getByText('사망 13런')).toBeInTheDocument();
    await expect(canvas.getByText('교전 경험 96%')).toBeInTheDocument();
    await expect(canvas.queryByText(/0런 ·/)).toBeNull();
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
    await expect(await canvas.findByText('입장 50런')).toBeInTheDocument();
    await expect(canvas.getByText('첫 교전 50런')).toBeInTheDocument();
    await expect(canvasElement.querySelectorAll('[data-sankey-flow]')).toHaveLength(6);
  },
};

export const Empty: Story = {
  args: { links: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

/** 던전 상세 frame (312:500): legend 12 above the heads, heads 12 above a Plot of 340. */
export const DetailLayout: Story = {
  args: { layout: 'detail' },
  parameters: { design: { type: 'figma', url: `${FIGMA}312-500` } },
  play: async ({ canvasElement }) => {
    // Legend 20 + 12 + heads 44 + 12 + plot 340 = 428 (Figma 486 with the 46 header + 12).
    const figure = canvasElement.querySelector('[role="figure"]');
    await expect(figure?.getBoundingClientRect().height).toBe(428);
  },
};

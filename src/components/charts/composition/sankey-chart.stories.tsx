import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { pointerTooltipCheck } from '../parts/tooltip-play';
import { SankeyChart, type FlowLink, type FlowNode } from './sankey-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

// Figma 1451:11350: entry → before the first fight → first fight → after it.
const NODES: FlowNode[] = [
  { key: 'entry', label: '입장' },
  { key: 'noMining', label: '채굴 없이 교전' },
  { key: 'mined', label: '채굴 후 교전' },
  { key: 'leftEarly', label: '무교전 퇴장' },
  { key: 'first', label: '첫 교전' },
  { key: 'mining', label: '채굴' },
  { key: 'next', label: '다음 전투' },
  { key: 'death', label: '사망' },
  { key: 'left', label: '퇴장' },
];

// The Figma example's shares as runs (A 200 and B 100 entries, so every share is exactly the
// Figma percent): A 65 · 29 · 6 and B 51 · 43 · 6 before the first fight, A 52 · 35 · 4 · 3 and
// B 47 · 40 · 3 · 4 after it. (Figma writes "A 50런 · B 62런"; those runs cannot give 65 · 29.)
const LINKS: FlowLink[] = [
  { source: 'entry', target: 'noMining', value: 130, compareValue: 51 },
  { source: 'entry', target: 'mined', value: 58, compareValue: 43 },
  { source: 'entry', target: 'leftEarly', value: 12, compareValue: 6 },
  { source: 'noMining', target: 'first', value: 130, compareValue: 51 },
  { source: 'mined', target: 'first', value: 58, compareValue: 43 },
  { source: 'first', target: 'mining', value: 104, compareValue: 47 },
  { source: 'first', target: 'next', value: 70, compareValue: 40 },
  { source: 'first', target: 'death', value: 8, compareValue: 3 },
  { source: 'first', target: 'left', value: 6, compareValue: 4 },
];

const A_ONLY: FlowLink[] = LINKS.map(({ source, target, value }) => ({ source, target, value }));

// A small sample: 10 runs in each period, some states empty in one period only. 채굴 없이 교전
// A 80% · B 10%: its teal (10%) is under a line but its rise (70%) holds two, so the label sits
// in the rise. 채굴 후 교전 A 10% · B 80%: under a line, and a fall does not take the label.
const SMALL: FlowLink[] = [
  { source: 'entry', target: 'noMining', value: 8, compareValue: 1 },
  { source: 'entry', target: 'mined', value: 1, compareValue: 8 },
  { source: 'entry', target: 'leftEarly', value: 1, compareValue: 1 },
  { source: 'noMining', target: 'first', value: 8, compareValue: 1 },
  { source: 'mined', target: 'first', value: 1, compareValue: 8 },
  { source: 'first', target: 'mining', value: 5, compareValue: 6 },
  { source: 'first', target: 'next', value: 4, compareValue: 0 },
  { source: 'first', target: 'death', value: 0, compareValue: 3 },
  { source: 'first', target: 'left', value: 0, compareValue: 0 },
];

// The dungeon page's mock (A 50 and B 62 entries): 채굴 없이 교전 A 22% · B 50% has a teal of 22%,
// room for one line only; 채굴 후 교전 A 78% · B 44% has two.
const STEPS: FlowLink[] = [
  { source: 'entry', target: 'noMining', value: 11, compareValue: 31 },
  { source: 'entry', target: 'mined', value: 39, compareValue: 27 },
  { source: 'entry', target: 'leftEarly', value: 0, compareValue: 4 },
  { source: 'noMining', target: 'first', value: 11, compareValue: 31 },
  { source: 'mined', target: 'first', value: 39, compareValue: 27 },
  { source: 'first', target: 'mining', value: 42, compareValue: 30 },
  { source: 'first', target: 'next', value: 8, compareValue: 20 },
  { source: 'first', target: 'death', value: 0, compareValue: 6 },
  { source: 'first', target: 'left', value: 0, compareValue: 2 },
];

const VIEWPORT = {
  options: { figma: { name: '1920 × 1080', styles: { width: '1920px', height: '1080px' } } },
};

const meta = {
  title: 'Charts/기간 비교/생키(흐름) 증감',
  component: SankeyChart,
  args: {
    label: '첫 교전 전후의 플레이 흐름',
    nodes: NODES,
    links: LINKS,
    days: 7,
    compareDays: 7,
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}1451-11350` },
    viewport: VIEWPORT,
  },
  globals: { viewport: { value: 'figma' } },
  decorators: [
    (Story) => (
      // Figma frame 1602 wide; w-400 = 1600 (Tailwind scale), so x runs 0.1% short of Figma.
      <div className="w-400">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SankeyChart>;

export default meta;

type Story = StoryObj<typeof meta>;

const RGB = {
  aNode: 'rgb(3, 121, 122)',
  linkStart: 'rgb(220, 243, 241)',
  linkEnd: 'rgb(88, 188, 184)',
  rise: 'rgb(253, 201, 193)',
  riseInk: 'rgb(175, 43, 37)',
  fall: 'rgb(157, 199, 254)',
  fallInk: 'rgb(36, 87, 166)',
};

/** Do two boxes overlap (touching edges do not count)? */
const overlaps = (a: DOMRect, b: DOMRect) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Points every pixel along the A−B edges, on the screen (the edge's own curve, not its box). */
const edgePoints = (root: Element) =>
  [...root.querySelectorAll<SVGPathElement>('[data-flow-edge]')].flatMap((path) => {
    const matrix = path.getScreenCTM() ?? undefined;
    const length = path.getTotalLength();
    const steps = Math.ceil(length);
    return Array.from({ length: steps + 1 }, (_, i) => {
      const point = path.getPointAtLength((length * i) / steps);
      return new DOMPoint(point.x, point.y).matrixTransform(matrix);
    });
  });

/** Half the edge's stroke (1.25). */
const EDGE_HALF = 0.625;

/**
 * Labels drawn inside flows (first-fight-before states, one line or two) never sit on an A−B
 * edge or on another label.
 */
const expectInsideLabelsClear = (root: Element, keys: readonly string[]) => {
  const points = edgePoints(root);
  const labels = [...root.querySelectorAll('[data-flow-label]')];
  keys.forEach((key) => {
    const label = root.querySelector(`[data-flow-label="${key}"]`);
    if (!label) return;
    const box = label.getBoundingClientRect();
    const onEdge = points.filter(
      (point) =>
        point.x > box.left - EDGE_HALF &&
        point.x < box.right + EDGE_HALF &&
        point.y > box.top - EDGE_HALF &&
        point.y < box.bottom + EDGE_HALF,
    );
    expect(onEdge).toEqual([]);
    labels
      .filter((other) => other !== label)
      .forEach((other) => expect(overlaps(box, other.getBoundingClientRect())).toBe(false));
  });
};

const stepOf = (root: Element, key: string) =>
  root.querySelector(`[data-flow-label="${key}"]`)?.getAttribute('data-flow-label-step') ?? null;

const find = (root: Element, selector: string) => {
  const element = root.querySelector(selector);
  if (!element) throw new Error(`${selector} not found`);
  return element;
};

export const Default: Story = {
  name: 'A/B',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('첫 교전 94%')).toBeInTheDocument();
    // Legend: 조회 A 흐름 · 증가 A > B · 감소 A < B.
    await expect(
      [...canvasElement.querySelectorAll('[data-flow-legend]')].map((item) => item.textContent),
    ).toEqual(['조회 A 흐름', '증가 A > B', '감소 A < B']);
    // Nodes: one teal, 12 wide, as tall as their bands (2.5 per percent, 2 between bands).
    const node = (key: string) => find(canvasElement, `[data-flow-node="${key}"]`);
    await expect(getComputedStyle(node('entry')).fill).toBe(RGB.aNode);
    await expect(node('entry').getAttribute('width')).toBe('12');
    await expect(
      ['entry', 'noMining', 'mined', 'leftEarly', 'first', 'mining', 'next', 'death', 'left'].map(
        (key) => Number(node(key).getAttribute('height')),
      ),
    ).toEqual([289, 162.5, 107.5, 15, 272, 130, 100, 10, 10]);
    // A band: teal a-link-start → a-link-end, then the rise (solid red edges) or fall (dashed).
    const band = find(canvasElement, '[data-flow-band="entry-noMining"]');
    await expect(
      [...band.querySelectorAll('stop')].map((stop) => getComputedStyle(stop).stopColor),
    ).toEqual([RGB.linkStart, RGB.linkEnd]);
    const rise = find(band, '[data-flow-part="rise"]');
    const riseEdge = find(band, '[data-flow-edge="rise"]');
    await expect(getComputedStyle(rise).fill).toBe(RGB.rise);
    await expect(getComputedStyle(riseEdge).stroke).toBe(RGB.riseInk);
    await expect(riseEdge.getAttribute('stroke-width')).toBe('1.25');
    await expect(riseEdge.getAttribute('stroke-dasharray')).toBeNull();
    const fallBand = find(canvasElement, '[data-flow-band="entry-mined"]');
    await expect(getComputedStyle(find(fallBand, '[data-flow-part="fall"]')).fill).toBe(RGB.fall);
    const fallEdge = find(fallBand, '[data-flow-edge="fall"]');
    await expect(getComputedStyle(fallEdge).stroke).toBe(RGB.fallInk);
    await expect(fallEdge.getAttribute('stroke-dasharray')).toBe('6 4');
    // No A−B part where the shares match (무교전 퇴장 6% in both).
    const even = find(canvasElement, '[data-flow-band="entry-leftEarly"]');
    await expect(even.querySelector('[data-flow-part="rise"], [data-flow-part="fall"]')).toBeNull();
    // Labels: %p in its change color, left out where it rounds to 0.
    await expect(
      [...canvasElement.querySelectorAll('[data-flow-points]')].map((tspan) => [
        tspan.textContent,
        getComputedStyle(tspan).fill,
      ]),
    ).toEqual([
      ['+14%p', RGB.riseInk],
      ['−14%p', RGB.fallInk],
      ['+5%p', RGB.riseInk],
      ['−5%p', RGB.fallInk],
      ['+1%p', RGB.riseInk],
      ['−1%p', RGB.fallInk],
    ]);
    await expect(canvas.getByText('무교전 퇴장 6%')).toBeInTheDocument();
    await expect(canvas.getByText('A 200런 · B 100런')).toBeInTheDocument();
    await expect(find(canvasElement, '[data-flow-summary]').textContent).toBe(
      '조회 188 / 200런· 비교 94 / 100런',
    );
    // Hug: the last column's %p share one column, 20 after the widest "name A%" (web font in).
    await document.fonts.ready;
    const last = ['mining', 'next', 'death', 'left'].map(
      (key) => find(canvasElement, `[data-flow-label="${key}"]`) as SVGTextElement,
    );
    const pointsX = last.map((text) => Number(text.querySelector('tspan')?.getAttribute('x')));
    await expect(new Set(pointsX).size).toBe(1);
    const nameEnd = Math.max(
      ...last.map((text) => {
        const name = text.textContent.slice(0, text.textContent.indexOf('%') + 1);
        return Number(text.getAttribute('x')) + text.getSubStringLength(0, name.length);
      }),
    );
    await waitFor(() => {
      const x = Number(last[0].querySelector('tspan')?.getAttribute('x'));
      expect(x - nameEnd).toBeCloseTo(20, 0);
    });
    // Hub label ends 8 left of its node.
    const hub = find(canvasElement, '[data-flow-label="first"]');
    await expect(hub.getAttribute('text-anchor')).toBe('end');
    await expect(Number(node('first').getAttribute('x')) - Number(hub.getAttribute('x'))).toBe(8);
    // Inside labels: both teals hold two lines (127.5, 72.5), clear of the edges and each other.
    await expect([stepOf(canvasElement, 'noMining'), stepOf(canvasElement, 'mined')]).toEqual([
      'two',
      'two',
    ]);
    await document.fonts.ready;
    expectInsideLabelsClear(canvasElement, ['noMining', 'mined']);
    // Hover a flow: each period's share, runs and daily average, and the %p.
    await userEvent.hover(find(band, '[data-flow-part="base"]'));
    await expect(await canvas.findByText('입장 → 채굴 없이 교전')).toBeInTheDocument();
    const tooltip = () =>
      within(find(canvasElement, '[data-slot="chart-pointer-tooltip"]') as HTMLElement);
    await expect(tooltip().getByText('65% · 130런 · 일평균 18.6런')).toBeInTheDocument();
    await expect(tooltip().getByText('51% · 51런 · 일평균 7.3런')).toBeInTheDocument();
    await expect(tooltip().getByText('+14%p')).toBeInTheDocument();
    // 무교전 퇴장 writes only "name A%" under its node; its change is in the tooltip (here 0%p).
    await userEvent.unhover(find(band, '[data-flow-part="base"]'));
    await userEvent.hover(
      find(canvasElement, '[data-flow-band="entry-leftEarly"] [data-flow-part="base"]'),
    );
    await expect(await canvas.findByText('입장 → 무교전 퇴장')).toBeInTheDocument();
    await expect(tooltip().getByText('6% · 12런 · 일평균 1.7런')).toBeInTheDocument();
    await expect(tooltip().getByText('6% · 6런 · 일평균 0.9런')).toBeInTheDocument();
    await expect(tooltip().getByText('0%p')).toBeInTheDocument();
    await expect(find(canvasElement, '[data-flow-describe="entry-leftEarly"]').textContent).toBe(
      '입장 → 무교전 퇴장 조회 6% (12런) · 비교 6% (6런) · 0%p',
    );
    // The flow tooltip follows the pointer (issue #91): 12 right of and above it, inside the
    // card, never taking the pointer; A, B, then the change.
    await userEvent.unhover(
      find(canvasElement, '[data-flow-band="entry-leftEarly"] [data-flow-part="base"]'),
    );
    await expectPointerTooltip(canvasElement, find(band, '[data-flow-part="base"]'), {
      fx: 0.3,
      fy: 0.5,
      rows: ['조회 A', '비교 B', '증감 A − B'],
    });
  },
};

// No compare period record (compare: null): only A (the section shows the No-record notice).
export const WithoutCompare: Story = {
  name: 'B 없음',
  args: { links: A_ONLY, compareDays: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The notice that only A is shown is the section's (DetailSection notice), not the chart's.
    await expect(await canvas.findByText('200런')).toBeInTheDocument();
    await expect(canvasElement.querySelector('[data-slot="no-record-notice"]')).toBeNull();
    await expect(
      [...canvasElement.querySelectorAll('[data-flow-legend]')].map((item) => item.textContent),
    ).toEqual(['조회 A 흐름']);
    await expect(
      canvasElement.querySelector('[data-flow-part="rise"], [data-flow-part="fall"]'),
    ).toBeNull();
    await expect(canvasElement.querySelector('[data-flow-points]')).toBeNull();
    await expect(find(canvasElement, '[data-flow-summary]').textContent).toBe('조회 188 / 200런');
    await expect(find(canvasElement, '[data-flow-describe="entry-noMining"]').textContent).toBe(
      '입장 → 채굴 없이 교전 조회 65% (130런)',
    );
    // Without B each band is A's share: 65% → 162.5.
    await expect(
      Number(find(canvasElement, '[data-flow-node="noMining"]').getAttribute('height')),
    ).toBe(162.5);
  },
};

// Boundary: a handful of runs; a state empty in one period is drawn from the other period only.
export const SmallSample: Story = {
  name: '적은 표본',
  args: { links: SMALL },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('A 10런 · B 10런')).toBeInTheDocument();
    // 사망: no A runs, only B's share as a fall; 퇴장: no runs in either, not drawn.
    const death = find(canvasElement, '[data-flow-band="first-death"]');
    await expect(death.querySelector('[data-flow-part="base"]')).toBeNull();
    await expect(death.querySelector('[data-flow-part="fall"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-flow-node="left"]')).toBeNull();
    // Steps: 채굴 없이 교전's teal is under a line, its rise holds two lines (the label in the
    // rise's middle); 채굴 후 교전's teal is under a line and its fall does not take it: no label,
    // the tooltip has it.
    const noMining = find(canvasElement, '[data-flow-label="noMining"]');
    await expect(noMining.getAttribute('data-flow-label-step')).toBe('two');
    await expect(noMining.getAttribute('data-flow-label-part')).toBe('rise');
    await expect(noMining.textContent).toBe('채굴 없이 교전80% / +70%p');
    const noMiningBand = find(canvasElement, '[data-flow-band="noMining-first"]');
    const riseBox = find(noMiningBand, '[data-flow-part="rise"]').getBoundingClientRect();
    const labelBox = noMining.getBoundingClientRect();
    await expect(labelBox.top).toBeGreaterThan(riseBox.top);
    await expect(labelBox.bottom).toBeLessThan(riseBox.bottom);
    await expect(stepOf(canvasElement, 'mined')).toBeNull();
    await expect(canvasElement.querySelector('[data-flow-label-full="mined"]')).toBeNull();
    await expect(find(canvasElement, '[data-flow-describe="mined-first"]').textContent).toBe(
      '채굴 후 교전 → 첫 교전 조회 10% (1런) · 비교 80% (8런) · −70%p',
    );
    await document.fonts.ready;
    expectInsideLabelsClear(canvasElement, ['noMining', 'mined']);
    await userEvent.hover(
      find(canvasElement, '[data-flow-band="mined-first"] [data-flow-part="fall"]'),
    );
    await expect(await canvas.findByText('채굴 후 교전 → 첫 교전')).toBeInTheDocument();
    const tooltip = within(
      find(canvasElement, '[data-slot="chart-pointer-tooltip"]') as HTMLElement,
    );
    await expect(tooltip.getByText('10% · 1런 · 일평균 0.1런')).toBeInTheDocument();
    await expect(tooltip.getByText('80% · 8런 · 일평균 1.1런')).toBeInTheDocument();
    await expect(tooltip.getByText('−70%p')).toBeInTheDocument();
    // Every node stays inside the plot (16 … 327).
    [...canvasElement.querySelectorAll('[data-flow-node]')].forEach((rect) => {
      const y = Number(rect.getAttribute('y'));
      expect(y).toBeGreaterThanOrEqual(16);
      expect(y + Number(rect.getAttribute('height'))).toBeLessThanOrEqual(327.01);
    });
  },
};

// Label steps by the teal (the dungeon page's mock): two lines from 60, one line from 20.
export const LabelSteps: Story = {
  name: '라벨 단계 축소',
  args: { links: STEPS },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('A 50런 · B 62런')).toBeInTheDocument();
    await expect([stepOf(canvasElement, 'noMining'), stepOf(canvasElement, 'mined')]).toEqual([
      'one',
      'two',
    ]);
    // One line: name A% / %p, hidden from screen readers, which read the full text in the list.
    const noMining = find(canvasElement, '[data-flow-label="noMining"]');
    await expect(noMining.textContent).toBe('채굴 없이 교전 22% / −28%p');
    await expect(noMining.getAttribute('aria-hidden')).toBe('true');
    await expect(find(canvasElement, '[data-flow-label-full="noMining"]').textContent).toBe(
      '채굴 없이 교전 22% / −28%p',
    );
    // The screen-reader list: every flow with both shares, runs and the %p (0%p written too).
    const spoken = (key: string) =>
      find(canvasElement, `[data-flow-describe="${key}"]`).textContent;
    await expect(spoken('noMining-first')).toBe(
      '채굴 없이 교전 → 첫 교전 조회 22% (11런) · 비교 50% (31런) · −28%p',
    );
    await expect(spoken('entry-leftEarly')).toBe(
      '입장 → 무교전 퇴장 조회 0% (0런) · 비교 6% (4런) · −6%p',
    );
    await expect(spoken('first-mining')).toBe(
      '첫 교전 → 채굴 조회 84% (42런) · 비교 48% (30런) · +36%p',
    );
    // Two lines stay as they are, without a list copy.
    const mined = find(canvasElement, '[data-flow-label="mined"]');
    await expect(mined.textContent).toBe('채굴 후 교전78% / +34%p');
    await expect(canvasElement.querySelector('[data-flow-label-full="mined"]')).toBeNull();
    await document.fonts.ready;
    expectInsideLabelsClear(canvasElement, ['noMining', 'mined']);
  },
};

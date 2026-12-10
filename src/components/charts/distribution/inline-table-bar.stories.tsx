import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { InlineTableBar, type InlineTableBarRow } from './inline-table-bar';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Fixed example values drawn in Figma 326:1832. Hit counts are not drawn: 근접 공격 has enough,
// 순간이동 공격 under 30 (its damage per hit reads "명중 적음(25번)"). The medians come from every
// kind.
const ROWS: InlineTableBarRow[] = [
  {
    key: 'melee',
    label: '근접 공격',
    casts: 1539,
    hits: 442,
    useShare: 49.3,
    damageShare: 91.3,
    hitRate: 28.7,
    hitRateNormal: 28.9,
    damagePerHit: 6.6,
    damagePerHitNormal: 7.4,
    normalFromAllKinds: true,
  },
  {
    key: 'blink',
    label: '순간이동 공격',
    casts: 1581,
    hits: 25,
    useShare: 50.7,
    damageShare: 8.7,
    hitRate: 1.6,
    hitRateNormal: 28.9,
    damagePerHit: 9.4,
    damagePerHitNormal: 7.4,
    normalFromAllKinds: true,
  },
];

// Single Figma component (no variants): one story for it, plus boundary stories. The default
// story passes the hit-rate track end read off the Figma bars (Figma 예시값: 50%); DefaultScale
// shows the built-in column scales.
const meta = {
  title: 'Charts/분포와 비교/표 속 미니 막대',
  component: InlineTableBar,
  args: {
    label: '공격 종류별 사용 · 피해 · 명중',
    rows: ROWS,
    hitRateMax: 50,
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1832` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InlineTableBar>;

export default meta;

type Story = StoryObj<typeof meta>;

const widthOf = (element: Element | null | undefined) =>
  Number(element?.getAttribute('width') ?? Number.NaN);

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('시전 1,539회')).toBeInTheDocument();
    await expect(await canvas.findByText('사용 49.3%')).toBeInTheDocument();
    await expect(await canvas.findByText('피해 91.3%')).toHaveClass('text-ak-label-s-strong');
    await expect(await canvas.findAllByText('비교 중앙값 28.9% ·')).toHaveLength(2);
    await expect(await canvas.findAllByText('모든 기술')).toHaveLength(4);
    // 순간이동 공격 has under 30 hits: "명중 적음(25번)", no bar, the track and median tick stay.
    await expect(await canvas.findByText('명중 적음(25번)')).toHaveClass('text-ak-text-secondary');
    const damage = canvasElement.querySelectorAll('svg[data-column="damage-per-hit"]');
    await expect(damage[1].querySelector('[data-part="bar"]')).toBeNull();
    await expect(damage[1].querySelector('[data-part="tick"]')).not.toBeNull();
    // Figma bars: hit 28.7 of 50 on 80 → 45.92; damage 6.6 of 10 (m6 nice top) → 52.8; the pair
    // 49.3% of 120 → 59.16, all 18 high on a track.
    const bar = (column: string) =>
      canvasElement.querySelector(`svg[data-column="${column}"] [data-part="bar"]`);
    await expect(widthOf(bar('hit-rate'))).toBeCloseTo(45.92, 2);
    await expect(widthOf(bar('damage-per-hit'))).toBeCloseTo(52.8, 2);
    await expect(bar('hit-rate')?.getAttribute('height')).toBe('18');
    const tracks = canvasElement.querySelectorAll('td svg [data-part="track"]');
    await expect(widthOf(tracks[0])).toBe(120);
    // Columns 170 / 230 / 160 / 140 at 700.
    const heads = [...canvasElement.querySelectorAll('thead th')].map(
      (head) => head.getBoundingClientRect().width,
    );
    await expect(heads).toEqual([170, 230, 160, 140]);
    // Each row is named by its attack (row header).
    await expect(await canvas.findByRole('rowheader', { name: /근접 공격/ })).toBeInTheDocument();
  },
};

// Default column scales: the rate column ends at 100%, the damage column at the m6 nice top 10.
export const DefaultScale: Story = {
  args: { hitRateMax: undefined },
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector('svg[data-column="hit-rate"] [data-part="bar"]');
    await expect(widthOf(bar)).toBeCloseTo(22.96, 2);
  },
};

// Boundary: an attack with under 30 casts and hits, and one without a comparison group.
export const LowSampleAndNoComparator: Story = {
  args: {
    rows: [
      { ...ROWS[0], hitRateNormal: null, damagePerHitNormal: null },
      { ...ROWS[1], casts: 24, hits: 3 },
    ],
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('시전 적음(24번)')).toBeInTheDocument();
    await expect(await canvas.findByText('명중 적음(3번)')).toBeInTheDocument();
    await expect(await canvas.findAllByText('비교 대상 없음')).toHaveLength(2);
  },
};

// Boundary: an attack that never hit: "맞힌 기록 없음" for the hit rate, "–" for the damage.
export const NoHits: Story = {
  args: {
    rows: [{ ...ROWS[1], hits: 0, hitRate: 0, damagePerHit: null }],
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('맞힌 기록 없음')).toHaveClass('text-ak-text-secondary');
    await expect(await canvas.findByText('–')).toHaveClass('text-ak-text-secondary');
    await expect(
      canvasElement.querySelector('[data-part="bar"][fill="var(--ak-viz-emphasis-value)"]'),
    ).toBeNull();
  },
};

// Boundary: no data.
export const Empty: Story = {
  args: { rows: [] },
};

// Monster screen section (Figma 315:768, 1602 wide): layout="wide".
export const Wide: Story = {
  args: { layout: 'wide' },
  parameters: { design: { type: 'figma', url: `${FIGMA}315-768` } },
  decorators: [
    (Story) => (
      <div className="w-400">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const figure = canvasElement.querySelector('[role="figure"]');
    if (!figure) throw new Error('chart not found');
    const top = figure.querySelector('table')?.getBoundingClientRect().y ?? 0;
    const lines = [...figure.querySelectorAll('thead, tbody tr')].map((row) =>
      Math.round(row.getBoundingClientRect().bottom - top),
    );
    // Figma 315:768: the head's 1px line at 46 (so its box ends at 47). Its rows are 76 and 70
    // apart (Figma 오타 판단); here every row is 75 (16 + tick 26 + 6 + median 18 + 8 + line 1).
    await expect(lines[0]).toBe(47);
    await expect(lines[1] - lines[0]).toBe(75);
    const pair = figure.querySelector('tbody svg');
    await expect(pair?.getAttribute('width')).toBe('353');
    await expect(figure.querySelector('svg[data-column="hit-rate"]')?.getAttribute('width')).toBe(
      '192',
    );
  },
};

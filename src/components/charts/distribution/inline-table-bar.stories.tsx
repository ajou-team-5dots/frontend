import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { InlineTableBar, type InlineTableBarRow } from './inline-table-bar';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Fixed example values drawn in Figma 326:1832 (also on M 315:750). Hit counts are not drawn;
// they are example values above 30.
const ROWS: InlineTableBarRow[] = [
  {
    key: 'melee',
    label: '근접 공격',
    casts: 19171,
    hits: 6250,
    useShare: 53.2,
    damageShare: 93.4,
    hitRate: 32.6,
    hitRateNormal: 34.9,
    damagePerHit: 9.3,
    damagePerHitNormal: 12.9,
  },
  {
    key: 'blink',
    label: '순간이동 공격',
    casts: 16891,
    hits: 473,
    useShare: 46.8,
    damageShare: 6.6,
    hitRate: 2.8,
    hitRateNormal: 27.8,
    damagePerHit: 9.4,
    damagePerHitNormal: 9.1,
  },
];

// Single Figma component (no variants): one story for it, plus boundary stories. The default
// story passes the track ends read off the Figma bars (Figma 예시값: hit rate ≈ 56%, damage per
// hit ≈ 40%) to redraw the component; DefaultScale shows the built-in column scales.
const meta = {
  title: 'Charts/분포와 비교/표 속 미니 막대',
  component: InlineTableBar,
  args: {
    label: '공격 종류별 사용 · 피해 · 명중',
    rows: ROWS,
    hitRateMax: 56,
    damagePerHitMax: 40,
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

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('시전 19,171번')).toBeInTheDocument();
    await expect(await canvas.findByText('사용 53.2%')).toBeInTheDocument();
    await expect(await canvas.findByText('피해 93.4%')).toHaveClass('text-ak-label-s-strong');
    // Each row's own comparison median (Figma drew 순간이동's tick at the 근접 value).
    await expect(await canvas.findByText('보통 27.8%')).toBeInTheDocument();
    await expect(canvas.queryByText('적음')).toBeNull();
    // Figma rows are 64 high.
    const rows = canvasElement.querySelectorAll('tbody tr');
    await expect(rows[0].getBoundingClientRect().height).toBe(64);
    // Each row is named by its attack (row header).
    await expect(await canvas.findByRole('rowheader', { name: /근접 공격/ })).toBeInTheDocument();
  },
};

// Default column scales: the rate column ends at 100%, the amount column at its largest value
// (근접 공격's median 12.9). Checked on bar lengths and tick positions, not on text widths.
export const DefaultScale: Story = {
  args: { hitRateMax: undefined, damagePerHitMax: undefined },
  play: async ({ canvasElement }) => {
    const valueBar = (column: string) =>
      canvasElement.querySelector<SVGRectElement>(
        `svg[data-column="${column}"] rect[fill="var(--ak-viz-emphasis-value)"]`,
      );
    const tick = (column: string) =>
      canvasElement.querySelector<SVGRectElement>(
        `svg[data-column="${column}"] rect[fill="var(--ak-viz-emphasis-reference)"]`,
      );
    // Track 80 wide: 32.6% of 100 → 26.08; 9.3 of 12.9 → 57.67; the 12.9 tick ends the track.
    await expect(Number(valueBar('hit-rate')?.getAttribute('width'))).toBeCloseTo(26.08, 2);
    await expect(Number(valueBar('damage-per-hit')?.getAttribute('width'))).toBeCloseTo(
      (9.3 / 12.9) * 80,
      2,
    );
    await expect(Number(tick('damage-per-hit')?.getAttribute('x'))).toBeCloseTo(79, 2);
  },
};

// Boundary: an attack with under 30 casts and hits; its rates read "적음" in low-sample color.
export const LowSample: Story = {
  args: {
    rows: [ROWS[0], { ...ROWS[1], casts: 24, hits: 3 }],
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByText('적음')).toHaveLength(2);
  },
};

// Boundary: no data.
export const Empty: Story = {
  args: { rows: [] },
};

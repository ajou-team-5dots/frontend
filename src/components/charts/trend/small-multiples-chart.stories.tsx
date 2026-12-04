import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

import { probeXLabelRows } from '../parts/chart-probes';
import { SmallMultiplesChart, type SmallMultiplePanel } from './small-multiples-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// 10/12–11/16, 36 days as in Figma 326:984.
const DATES = [
  ...Array.from({ length: 20 }, (_, i) => `10/${String(12 + i)}`),
  ...Array.from({ length: 16 }, (_, i) => `11/${String(1 + i).padStart(2, '0')}`),
];

// Shapes read off the Figma lines (fixed example values, not real data).
const ENCOUNTERS = [
  1210, 4180, 2350, 3020, 3760, 2050, 3330, 4450, 4590, 3700, 1950, 2800, 3560, 2420, 1120, 1480,
  860, 2100, 1050, 1620, 1700, 2010, 1150, 1310, 1000, 1180, 2420, 1500, 1350, 660, 1160, 2480,
  1600, 1900, 1430, 2290,
];
const ENTRIES = [
  16, 44, 48, 66, 34, 40, 27, 54, 58, 32, 35, 59, 30, 56, 21, 37, 17, 25, 21, 33, 34, 16, 17, 22,
  18, 14, 27, 28, 24, 9, 22, 30, 31, 16, 28, 26,
];
const DEATH_RATE = [
  1.6, 1.52, 1.52, 1.25, 0.9, 0.92, 0.35, 0.33, 0.34, 0.36, 0.38, 0.31, 0.36, 0.28, 0.34, 0.3, 0.31,
  0.33, 0.3, 0.29, 0.32, 0.36, 0.31, 0.35, 0.29, 0.33, 0.3, 0.32, 0.36, 0.28, 0.3, 0.37, 0.35, 0.3,
  0.34, 0.33,
];

const PANELS: SmallMultiplePanel[] = [
  { key: 'encounters', title: '교전 수 · 회', values: ENCOUNTERS, max: 6000 },
  { key: 'entries', title: '입장 수 · 런', values: ENTRIES, max: 80 },
  {
    key: 'deathRate',
    title: '사망률 · 100교전당',
    values: DEATH_RATE,
    max: 2,
    formatValue: (value) => value.toLocaleString('ko-KR', { maximumFractionDigits: 2 }),
  },
];

// A 3-day query padded to 7 days ending on the last day; only the queried days are banded.
const WEEK = ['11/10', '11/11', '11/12', '11/13', '11/14', '11/15', '11/16'];
const SHORT_PANELS: SmallMultiplePanel[] = PANELS.map((panel) => ({
  ...panel,
  values: panel.values.slice(-7),
}));

const meta = {
  title: 'Charts/추이/작은 배수 선 그래프',
  component: SmallMultiplesChart,
  args: {
    label: '던전의 최근 변화',
    dates: DATES,
    panels: PANELS,
    patches: [{ date: '10/14' }, { date: '10/22' }],
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-984` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SmallMultiplesChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('사망률 · 100교전당')).toBeInTheDocument();
    await expect(canvas.getByText('패치')).toBeInTheDocument();
    await expect((await canvas.findAllByText('11/16')).length).toBe(3);
    // Each panel has its own 3-tick axis (Figma 0 · 40 · 80 for entries).
    await expect(await canvas.findByText('40')).toBeInTheDocument();
  },
};

// The card's "패치 표시" checkbox off: no patch lines and no patch legend item.
export const PatchesHidden: Story = {
  args: { showPatches: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('패치')).not.toBeInTheDocument();
  },
};

// Under 7 days queried: filled to 7 days ending on the last day, queried days banded.
export const ShortPeriod: Story = {
  args: {
    dates: WEEK,
    panels: SHORT_PANELS,
    patches: [{ date: '11/12' }],
    highlight: { from: '11/14', to: '11/16' },
  },
};

export const Empty: Story = {
  args: { dates: [], panels: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('표시할 데이터가 없습니다.')).toBeInTheDocument();
  },
};

// Five-digit values in every panel (not a Figma variant): each panel's y label column widens
// past 48 and its x label row follows, so the first and last dates sit on the line ends.
export const LargeValues: Story = {
  args: {
    // Tops: 60,000 · 80,000 · 20,000.
    panels: PANELS.map((panel, i) => {
      const factor = [10, 1000, 10000][i];
      return {
        ...panel,
        values: panel.values.map((value) => (value == null ? null : value * factor)),
        max: (panel.max ?? 0) * factor,
        formatValue: undefined,
      };
    }),
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('80,000')).toBeInTheDocument();
    await waitFor(() => {
      const rows = probeXLabelRows(canvasElement);
      expect(rows).toHaveLength(3);
      rows.forEach((row) => {
        // Wider than the Figma 48 (a 48 column measures 48 ± 0.1 here).
        expect(row.yColumn).toBeGreaterThan(49);
        expect(Math.abs(row.firstLabel.left - row.firstPoint)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(row.lastLabel.right - row.lastPoint)).toBeLessThanOrEqual(0.5);
      });
    });
  },
};

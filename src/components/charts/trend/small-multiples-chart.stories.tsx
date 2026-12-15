import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

import { probeXLabelRows } from '../parts/chart-probes';
import { SmallMultiplesChart, type SmallMultiplePanel } from './small-multiples-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// 11/23–11/29, the 7 query days of Figma 326:984 (values read off its markers).
const DATES = ['11/23', '11/24', '11/25', '11/26', '11/27', '11/28', '11/29'];
// Encounters per day; 11/29 has under 30, so its points are hollow in every panel.
const ENCOUNTERS = [1460, 610, 1540, 360, 70, 310, 20];
const ENTRIES = [12, 6, 23, 9, 4, 5, 2];
const DEATH_RATE = [0, 0, 0, 0.29, 1.65, 0.33, 0];

const twoDecimals = (value: number) =>
  value.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const PANELS: SmallMultiplePanel[] = [
  { key: 'encounters', title: '교전 수 · 회', values: ENCOUNTERS, max: 2000 },
  { key: 'entries', title: '입장 수 · 런', values: ENTRIES, max: 30 },
  {
    key: 'deathRate',
    title: '사망률 · 100교전당',
    values: DEATH_RATE,
    max: 2,
    formatValue: twoDecimals,
    // Only the rate is low-sample: under 30 encounters that day.
    samples: ENCOUNTERS,
  },
];

// 36 days (10/25–11/29): longer than the Figma week, labels thin out to about 4.
const LONG_DATES = [
  ...Array.from({ length: 7 }, (_, i) => `10/${String(25 + i)}`),
  ...Array.from({ length: 29 }, (_, i) => `11/${String(1 + i).padStart(2, '0')}`),
];
const LONG_PANELS: SmallMultiplePanel[] = PANELS.map((panel) => ({
  ...panel,
  values: LONG_DATES.map((_, i) => panel.values[i % 7]),
}));

const meta = {
  title: 'Charts/추이/작은 배수 선 그래프',
  component: SmallMultiplesChart,
  args: {
    label: '던전의 최근 변화',
    dates: DATES,
    panels: PANELS,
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
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('사망률 · 100교전당')).toBeInTheDocument();
    // Figma Patch is off by default: legend "일별 값" only.
    await expect(canvas.queryByText('패치')).not.toBeInTheDocument();
    // Every other date under each panel: 11/23 · 25 · 27 · 29 (AK/Caption).
    await expect((await canvas.findAllByText('11/25')).length).toBe(3);
    await expect(canvas.queryByText('11/24')).toBeNull();
    await expect(getComputedStyle(canvas.getAllByText('11/29')[0]).fontSize).toBe('13px');
    // Each panel has its own 3-tick axis (Figma 0 · 15 · 30 for entries).
    await expect(await canvas.findByText('15')).toBeInTheDocument();
    // A point every day; hollow (bg/surface fill) only in the rate panel on 11/29 (under 30
    // encounters), count panels keep filled points.
    const dots = [...canvasElement.querySelectorAll('.recharts-line-dots circle')];
    await expect(dots).toHaveLength(21);
    await expect(
      dots.filter((dot) => dot.getAttribute('fill') === 'var(--ak-bg-surface)'),
    ).toHaveLength(1);
    await waitFor(() => {
      const rows = probeXLabelRows(canvasElement);
      expect(rows).toHaveLength(3);
      rows.forEach((row) => {
        expect(
          Math.abs(row.firstLabel.left + row.firstLabel.width / 2 - row.firstPoint),
        ).toBeLessThanOrEqual(0.5);
        expect(
          Math.abs(row.lastLabel.left + row.lastLabel.width / 2 - row.lastPoint),
        ).toBeLessThanOrEqual(0.5);
      });
    });
    // Figma Plot 150 under each 18 title, 6 apart.
    const plot = canvasElement.querySelector('[data-slot="chart"]');
    await expect(plot?.getBoundingClientRect().height).toBe(150);
  },
};

// Figma Patch on: dashed patch line at the same date in every panel and the "패치" legend item.
export const WithPatch: Story = {
  args: { patches: [{ date: '11/26' }] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('패치')).toBeInTheDocument();
  },
};

// The card's "패치 표시" checkbox off: no patch lines and no patch legend item.
export const PatchesHidden: Story = {
  args: { patches: [{ date: '11/26' }], showPatches: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('패치')).not.toBeInTheDocument();
  },
};

// A day without encounters: no point and the line breaks; the low-sample legend item is on.
export const MissingDay: Story = {
  args: {
    panels: PANELS.map((panel) => ({
      ...panel,
      values: panel.values.map((value, i) => (i === 4 ? null : value)),
      samples: panel.samples?.map((value, i) => (i === 4 ? 0 : value)),
    })),

    lowSampleLabel: '표본 부족(그날 교전 30회 미만)',
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('표본 부족(그날 교전 30회 미만)')).toBeInTheDocument();
    await expect(canvasElement.querySelectorAll('.recharts-line-dots circle')).toHaveLength(18);
  },
};

// Under 7 days queried: filled to 7 days ending on the last day, queried days banded.
export const ShortPeriod: Story = {
  args: { highlight: { from: '11/27', to: '11/29' } },
};

// More days than the Figma week: about 4 labels per panel, the last date always shown.
export const LongPeriod: Story = {
  args: {
    dates: LONG_DATES,
    panels: LONG_PANELS.map((panel) => ({ ...panel, samples: undefined })),
  },
  play: async ({ canvas }) => {
    await expect((await canvas.findAllByText('11/29')).length).toBe(3);
    await expect((await canvas.findAllByText('10/25')).length).toBe(3);
  },
};

export const Empty: Story = {
  args: { dates: [], panels: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

// Five-digit values in every panel (not a Figma variant): each panel's y label column widens
// past 48; the first and last dates stay centered under the line ends.
export const LargeValues: Story = {
  args: {
    // Tops: 20,000 · 30,000 · 20,000.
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
    await expect(await canvas.findByText('30,000')).toBeInTheDocument();
    await waitFor(() => {
      const rows = probeXLabelRows(canvasElement);
      expect(rows).toHaveLength(3);
      rows.forEach((row) => {
        // Wider than the Figma 48 (a 48 column measures 48 ± 0.1 here).
        expect(row.yColumn).toBeGreaterThan(49);
        expect(
          Math.abs(row.firstLabel.left + row.firstLabel.width / 2 - row.firstPoint),
        ).toBeLessThanOrEqual(0.5);
        expect(
          Math.abs(row.lastLabel.left + row.lastLabel.width / 2 - row.lastPoint),
        ).toBeLessThanOrEqual(0.5);
      });
    });
  },
};

/** Panel subtitles (던전 상세 309:101 Chart header, not in the 326:984 component). */
export const WithSubtitles: Story = {
  args: {
    panels: PANELS.map((panel, i) => ({
      ...panel,
      subtitle: ['날마다 던전 교전 · 7일', '날마다 던전 입장 · 7일', '날마다 사망 ÷ 교전 · 7일'][i],
    })),
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}309-140` } },
  play: async ({ canvasElement }) => {
    const subtitle = Array.from(canvasElement.querySelectorAll('p')).find(
      (p) => p.textContent === '날마다 던전 교전 · 7일',
    );
    if (!subtitle) throw new Error('Subtitle not found');
    const style = getComputedStyle(subtitle);
    // AK/Body/S text/secondary, 2 under the panel title.
    await expect([style.fontSize, style.lineHeight, style.color]).toEqual([
      '14px',
      '20px',
      'rgb(69, 101, 101)',
    ]);
    const title = subtitle.previousElementSibling?.getBoundingClientRect();
    await expect(subtitle.getBoundingClientRect().top - (title?.bottom ?? 0)).toBe(2);
  },
};

/** 던전 상세 section frame (309:140): Chart headers, Plot 170, 5 ticks, every date labeled. */
export const DetailLayout: Story = {
  args: {
    layout: 'detail',
    lowSampleLabel: '표본 부족(그날 교전 30회 미만)',
    panels: PANELS.map((panel, i) => ({
      ...panel,
      subtitle: ['날마다 던전 교전 · 7일', '날마다 던전 입장 · 7일', '날마다 사망 ÷ 교전 · 7일'][i],
    })),
  },
  decorators: [
    (Story) => (
      // Figma section row 1602.
      <div className="w-400.5">
        <Story />
      </div>
    ),
  ],
  parameters: { design: { type: 'figma', url: `${FIGMA}309-140` } },
  play: async ({ canvasElement }) => {
    const figure = canvasElement.querySelector('[role="figure"]');
    // Figma 309:140: legend 20 + 20 + panel 228 (header 46 + 12 + plot 170).
    await expect(figure?.getBoundingClientRect().height).toBe(268);
    const panel = figure?.children[1]?.firstElementChild;
    await expect(panel?.getBoundingClientRect().height).toBe(228);
    await waitFor(async () => {
      const labels = [...(panel?.querySelectorAll('svg text') ?? [])].filter((text) =>
        /^\d\d\/\d\d$/.test(text.textContent ?? ''),
      );
      await expect(labels).toHaveLength(7);
    });
  },
};

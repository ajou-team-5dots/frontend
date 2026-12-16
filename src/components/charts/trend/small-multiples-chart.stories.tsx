import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

import { probeXLabelRows } from '../parts/chart-probes';
import { pointerTooltipCheck } from '../parts/tooltip-play';
import { SmallMultiplesChart, type SmallMultiplePanel } from './small-multiples-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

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

// Figma Chart / 기간 비교 / 날짜별 선 그래프 (1451:11026): 교전 수 of 숲, A 11/23–11/29 (the real
// answer) over B 11/16–11/22 (read off the Figma markers), B's 11/17 patch. A 11/29 has no
// encounter, so its point is faded (Marker Fill=Faded).
const B_DATES = ['11/16', '11/17', '11/18', '11/19', '11/20', '11/21', '11/22'];
const A_ENC = [1451, 603, 1531, 359, 66, 306, 0];
const B_ENC = [980, 1620, 1240, 860, 540, 420, 690];

export const TwoPeriods: Story = {
  args: {
    layout: 'detail',
    lowSampleLabel: '표본 부족(그날 교전 30회 미만)',
    compare: { dates: B_DATES, patches: [{ date: '11/17', label: '패치 11/17' }] },
    legendAside: '조회 기간 중 패치 없음 · 비교 기간 11/17 패치: 레벨 상한 500',
    panels: [
      {
        key: 'enc',
        title: '교전 수 · 회',
        subtitle: '던전 교전 · 날짜별(가로축 위 조회 A · 아래 비교 B)',
        values: A_ENC,
        samples: A_ENC,
        compareValues: B_ENC,
        compareSamples: B_ENC,
      },
    ],
  },
  decorators: [
    (Story) => (
      // Figma chart width 518.
      <div className="w-129.5">
        <Story />
      </div>
    ),
  ],
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11026` } },
  play: async ({ canvas, canvasElement }) => {
    const svg = await waitFor(() => {
      const found = canvasElement.querySelector('svg.recharts-surface');
      if (!found) throw new Error('no chart yet');
      return found;
    });
    // Plot 224 (Figma 1451:10996).
    await expect(svg.getBoundingClientRect().height).toBe(224);
    // y label column 44 (labels end at 38), the grid to 4 short of the 518 edge, so Day 1's
    // points at 77.6 and Day 7's at 480.5 (Figma Marker 11/23 · 11/29).
    const baseline = svg.querySelector('[data-chart-line="baseline"]');
    await expect([baseline?.getAttribute('x1'), baseline?.getAttribute('x2')].map(Number)).toEqual([
      44, 514,
    ]);
    const { left } = svg.getBoundingClientRect();
    const xs = [...svg.querySelectorAll('[data-period="A"][data-part="dot"]')].map((dot) => {
      const r = dot.getBoundingClientRect();
      return r.left + r.width / 2 - left;
    });
    await expect(xs[0]).toBeCloseTo(77.6, 0);
    await expect(xs[6]).toBeCloseTo(480.5, 0);
    // Shared axis 0–2,000 in 5 ticks (both periods under 2,000).
    ['0', '500', '1,000', '1,500', '2,000'].forEach((tick) =>
      expect(canvas.getByText(tick)).toBeInTheDocument(),
    );
    // A: 2.5 solid viz/period/current; B: 2 dashed 6/4 compare-ink.
    const curves = [...svg.querySelectorAll('path.recharts-line-curve')];
    const b = curves.find(
      (path) => path.getAttribute('stroke') === 'var(--ak-viz-period-compare-ink)',
    );
    const a = curves.find((path) => path.getAttribute('stroke') === 'var(--ak-viz-period-current)');
    await expect(a?.getAttribute('stroke-width')).toBe('2.5');
    await expect(a?.getAttribute('stroke-dasharray')).toBeNull();
    await expect(b?.getAttribute('stroke-width')).toBe('2');
    await expect(b?.getAttribute('stroke-dasharray')).toBe('6 4');
    // 7 B points hollow, 6 A points solid and 11/29 faded.
    await expect(svg.querySelectorAll('[data-fill="hollow"]')).toHaveLength(7);
    await expect(svg.querySelectorAll('[data-fill="solid"]')).toHaveLength(6);
    await expect(svg.querySelectorAll('[data-fill="faded"]')).toHaveLength(1);
    // Two-line x labels: A axis label, B compare-text #6d6964.
    const labels = [...svg.querySelectorAll('[data-part="x-label"]')];
    await expect(labels).toHaveLength(7);
    const [top, bottom] = labels[0].querySelectorAll('text');
    await expect(top.textContent).toBe('11/23');
    await expect(bottom.textContent).toBe('11/16');
    await expect(getComputedStyle(bottom).fill).toBe('rgb(109, 105, 100)');
    // B's patch at Day 2, named for its period.
    // Its name centered at 17 (Figma 8–26), 6 right of the line.
    const patchLabel = canvas.getByText('비교 B · 11/17 패치');
    // B's patch line 1px compare-ink dashed 2/3 (Figma 1451:11007).
    const patchLine = svg.querySelector('line[stroke="var(--ak-viz-period-compare-ink)"]');
    await expect(patchLine).toHaveAttribute('stroke-dasharray', '2 3');
    await expect(patchLine).toHaveAttribute('stroke-width', '1');
    await expect(Number(patchLabel.getAttribute('y'))).toBeCloseTo(17, 5);
    // Legend row: the faded low-sample item left, the patch note right.
    await expect(canvas.getByText('표본 부족(그날 교전 30회 미만)')).toBeVisible();
    await expect(canvas.queryByText('일별 값')).not.toBeInTheDocument();
  },
};

// A patch in each period on the same Day N (A 11/24, B 11/17): two lines at that x, B's name one
// line under A's so they do not overlap.
export const TwoPeriodsSameDayPatches: Story = {
  ...TwoPeriods,
  args: {
    ...TwoPeriods.args,
    patches: [{ date: '11/24', label: '패치 11/24' }],
  },
  play: async ({ canvas, canvasElement }) => {
    const a = await canvas.findByText('조회 A · 11/24 패치');
    const b = canvas.getByText('비교 B · 11/17 패치');
    await expect(Number(b.getAttribute('y')) - Number(a.getAttribute('y'))).toBeCloseTo(18, 5);
    await expect(Number(b.getAttribute('x'))).toBe(Number(a.getAttribute('x')));
    await expect(canvasElement.querySelectorAll('[data-part="patch-label"]')).toHaveLength(2);
  },
};

// Hover follows the pointer (issue #91). The panels share the chart's tooltip box: at a panel's
// right edge the box stays 12 right of the pointer and runs over the next panel (above it), and
// only at the chart's right edge (the last panel) does it flip left. A then B.
export const TwoPeriodsTooltip: Story = {
  args: {
    ...TwoPeriods.args,
    // Three panels as on the dungeon card (교전 수 · 입장 수 · 100교전당 사망).
    panels: ['enc', 'runs', 'death'].map((key) => ({
      ...(TwoPeriods.args?.panels?.[0] ?? { key, title: key, values: [] }),
      key,
    })),
  },
  decorators: [
    (Story) => (
      // The dungeon card's chart at the 1512 presentation screen (Tailwind w-298.5, 1194).
      <div className="w-298.5">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const panels = [...canvasElement.querySelectorAll('[data-slot="chart"]')];
    const first = panels[0]?.querySelector('svg.recharts-surface');
    const last = panels.at(-1)?.querySelector('svg.recharts-surface');
    if (!first || !last) throw new Error('chart not rendered');
    await expectPointerTooltip(canvasElement, first, {
      fx: 0.95,
      fy: 0.6,
      rows: ['조회 A', '비교 B'],
    });
    const box = canvasElement
      .querySelector('[data-slot="chart-tooltip-layer"] [data-slot="chart-tooltip"]')
      ?.getBoundingClientRect();
    // Past the first panel's right edge, over the next panel.
    await expect(box?.right).toBeGreaterThan(panels[0].getBoundingClientRect().right);
    // The shared layer sits above the panels (their svgs never cover the box).
    const layer = canvasElement.querySelector('[data-slot="chart-tooltip-layer"]:not(:empty)');
    await expect(layer ? getComputedStyle(layer).zIndex : '').toBe('10');
    await expectPointerTooltip(canvasElement, last, { fx: 0.95, fy: 0.6, side: 'left' });
  },
};

/** `days` consecutive MM/DD dates ending on `last` (November). */
const novemberDays = (days: number, last: number) =>
  Array.from({ length: days }, (_, i) => {
    const day = last - days + 1 + i;
    const month = day > 0 ? 11 : 10;
    const date = day > 0 ? day : day + 31;
    return `${month}/${String(date).padStart(2, '0')}`;
  });

/** The dungeon card's three panels over A (to 11/29) and B (the days right before). */
function twoPeriodArgs(days: number): Story['args'] {
  const series = (offset: number) =>
    Array.from({ length: days }, (_, i) => 400 + ((i * 37 + offset) % 300));
  return {
    ...TwoPeriods.args,
    dates: novemberDays(days, 29),
    compare: { dates: novemberDays(days, 29 - days), patches: [] },
    legendAside: undefined,
    panels: ['enc', 'runs', 'death'].map((key, k) => ({
      key,
      title: key,
      values: series(k * 11),
      compareValues: series(k * 11 + 90),
    })),
  };
}

/**
 * Two-line x labels per panel (A's date, B's date), checked: every `step`-th date from Day 1,
 * both lines together, and no label touching the next one.
 */
async function expectLabelStep(canvasElement: HTMLElement, days: number, step: number) {
  const dates = novemberDays(days, 29);
  const compareDates = novemberDays(days, 29 - days);
  const want = dates.filter((_, i) => i % step === 0);
  await waitFor(() => {
    const panels = [...canvasElement.querySelectorAll('[data-slot="chart"]')];
    expect(panels).toHaveLength(3);
    panels.forEach((panel) => {
      const labels = [...panel.querySelectorAll('[data-part="x-label"]')];
      const lines = labels.map((label) => [...label.querySelectorAll('text')]);
      expect(lines.map(([a]) => a.textContent)).toEqual(want);
      expect(lines.map(([, b]) => b.textContent)).toEqual(
        compareDates.filter((_, i) => i % step === 0),
      );
      const boxes = lines.flatMap((pair) => pair.map((text) => text.getBoundingClientRect()));
      const rows = [0, 1].map((row) => boxes.filter((_, i) => i % 2 === row));
      rows.forEach((row) =>
        row.slice(1).forEach((box, i) => expect(box.left).toBeGreaterThan(row[i].right)),
      );
    });
  });
}

/** The dungeon card's chart at 1440 and 1920 screens (sidebar and paddings take the rest). */
const chartAt = (screen: 1440 | 1920): Story['decorators'] => [
  (Story) => (
    // 1100 and 1600 wide.
    <div className={screen === 1440 ? 'w-275' : 'w-400'}>
      <Story />
    </div>
  ),
];

// Issue #136: up to 7 days every date is labeled.
export const TwoPeriodLabels7Days: Story = {
  args: twoPeriodArgs(7),
  decorators: chartAt(1440),
  play: async ({ canvasElement }) => expectLabelStep(canvasElement, 7, 1),
};

// 8–14 days: every 2nd date from Day 1, A's and B's lines together; the points stay daily.
export const TwoPeriodLabels14Days: Story = {
  args: twoPeriodArgs(14),
  decorators: chartAt(1440),
  play: async ({ canvasElement }) => {
    await expectLabelStep(canvasElement, 14, 2);
    // Every day keeps its point: one dot per date and period in each panel.
    const dots = canvasElement
      .querySelectorAll('[data-slot="chart"]')[0]
      ?.querySelectorAll('.recharts-line-dots > *');
    await expect(dots?.length).toBe(28);
  },
};

// Past 14 days: every 3rd date (28 days: 10 labels a panel) where the plot has room (1920).
export const TwoPeriodLabels28Days: Story = {
  args: twoPeriodArgs(28),
  decorators: chartAt(1920),
  play: async ({ canvasElement }) => expectLabelStep(canvasElement, 28, 3),
};

// At 1440 a panel is about 300 wide: every 3rd date would touch, so every 4th.
export const TwoPeriodLabels28DaysAt1440: Story = {
  args: twoPeriodArgs(28),
  decorators: chartAt(1440),
  play: async ({ canvasElement }) => expectLabelStep(canvasElement, 28, 4),
};

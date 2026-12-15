import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

import { formatCount } from '../parts/chart-config';
import { probeTooltip, probeXLabelRows } from '../parts/chart-probes';
import { pointerTooltipCheck } from '../parts/tooltip-play';
import { MultiLineChart, type DungeonTrendDatum } from './multi-line-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

// Figma 326:842 example (read off the markers; 11/25 carries the Data tooltip example values).
const WEEK: DungeonTrendDatum[] = [
  { date: '11/23', values: { forest: 1570, rock: 1650, mine: 570, nether: 120 } },
  { date: '11/24', values: { forest: 340, rock: 20, mine: 1180, nether: 540 } },
  { date: '11/25', values: { forest: 612, rock: 1661, mine: 1598, nether: 498 } },
  { date: '11/26', values: { forest: 1140, rock: 1400, mine: 680, nether: 290 } },
  { date: '11/27', values: { forest: 570, rock: 60, mine: 810, nether: 1240 } },
  { date: '11/28', values: { forest: 1400, rock: 720, mine: 910, nether: 1060 } },
  { date: '11/29', values: { forest: 870, rock: 40, mine: 330, nether: 1690 } },
];

// Same week with the encounter counts behind each point: rock has under 30 on 11/24 and 11/29.
const WITH_SAMPLES: DungeonTrendDatum[] = WEEK.map((datum) => ({
  ...datum,
  samples: Object.fromEntries(
    Object.entries(datum.values).map(([key, value]) => [key, Math.round(value / 2)]),
  ),
}));

// 14 days: more than 7 dates, so the plot scrolls sideways.
const TWO_WEEKS: DungeonTrendDatum[] = [
  ...WEEK.map((datum, i) => ({ ...datum, date: `11/${String(16 + i).padStart(2, '0')}` })),
  ...WEEK,
];

/**
 * Focuses `target` and presses keys as a real user (Playwright) when the story runs under
 * Vitest browser mode, so the browser's own arrow-key scrolling happens; testing-library's
 * synthetic key events do not scroll. A real click on `frameAnchor` (plain text) first gives
 * the story frame focus. Returns false in the Storybook UI, where vitest/browser cannot load.
 */
async function pressRealKeys(
  frameAnchor: Element,
  target: HTMLElement,
  keys: string,
): Promise<boolean> {
  try {
    const { userEvent } = await import('vitest/browser');
    await userEvent.click(frameAnchor);
    target.focus();
    await userEvent.keyboard(keys);
    return true;
  } catch {
    return false;
  }
}

const meta = {
  title: 'Charts/추이/다중 선 그래프',
  component: MultiLineChart,
  args: {
    label: '던전별 전투 추이',
    data: WEEK,
    metricLabel: '교전 수',
    formatValue: (value: number) => `${formatCount(value)}회`,
    axisTitle: '교전 수 (회)',
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-842` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MultiLineChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('바위산')).toBeInTheDocument();
    await expect(await canvas.findByText('2,000')).toBeInTheDocument();
    // Figma 326:842 is 700×302: legend 20 + 16 + axis title 20 + 16 + plot 230.
    await expect(canvas.getByRole('figure').getBoundingClientRect().height).toBe(302);
    // Axis title: AK/Body/S (14/20) in viz/axis/label (Figma 1073:17556).
    const title = canvas.getByText('교전 수 (회)');
    await expect(getComputedStyle(title).fontSize).toBe('14px');
    await expect(getComputedStyle(title).color).toBe('rgb(69, 101, 101)');
    await waitFor(() => {
      const [row] = probeXLabelRows(canvasElement);
      if (!row) throw new Error('x labels not found');
      // Figma X Axis Labels rule: each date centered under its point.
      expect(row.labels).toHaveLength(7);
      expect(
        Math.abs(row.firstLabel.left + row.firstLabel.width / 2 - row.firstPoint),
      ).toBeLessThanOrEqual(0.5);
      expect(
        Math.abs(row.lastLabel.left + row.lastLabel.width / 2 - row.lastPoint),
      ).toBeLessThanOrEqual(0.5);
    });
    // The label line box (18) starts 8 below the baseline: its middle is 17 below the top edge.
    const baseline = canvasElement.querySelector('[data-chart-line="baseline"]');
    const label = canvas.getByText('11/23');
    if (!baseline) throw new Error('baseline not found');
    const baselineTop = baseline.getBoundingClientRect().top - 0.5;
    const box = label.getBoundingClientRect();
    await expect(Math.abs(box.top + box.height / 2 - baselineTop - 17)).toBeLessThanOrEqual(1);
  },
};

// Points with fewer than 30 encounters are hollow, with the low-sample legend item (Figma Legend
// Item rule: Circle · Hollow, last in the legend).
export const LowSample: Story = {
  args: { data: WITH_SAMPLES, lowSampleLabel: '표본 부족(그날 교전 30회 미만)' },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('표본 부족(그날 교전 30회 미만)')).toBeInTheDocument();
  },
};

// A dungeon without encounters that day: no point, the line breaks, and the tooltip reads "–".
export const MissingValue: Story = {
  args: {
    data: WEEK.map((datum, i) =>
      i === 2 ? { ...datum, values: { ...datum.values, nether: undefined } } : datum,
    ),
    defaultTooltipIndex: 2,
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText('11/25 · 교전 수, 숲 612회, 바위산 1,661회, 광산 1,598회, 네더 –'),
    ).toBeInTheDocument();
  },
};

// Patch line as in the anatomy sample (298:384), on 11/26.
export const WithPatch: Story = {
  args: { patches: [{ date: '11/26', label: '패치 11/26 HP 조정' }] },
  parameters: { design: { type: 'figma', url: `${FIGMA}298-384` } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('패치 11/26 HP 조정')).toBeInTheDocument();
  },
};

// 8 days or more: the plot keeps the Figma date spacing and scrolls (issue #12 rule).
export const LongPeriod: Story = {
  args: { data: TWO_WEEKS },
  play: async ({ canvas, canvasElement }) => {
    const region = canvas.getByRole('region', { name: '던전별 전투 추이, 가로로 스크롤' });
    const legend = canvas.getByText('숲');
    await expect(region).toHaveAttribute('tabindex', '0');
    // Scrolls inside ChartContainer (whose overflow-visible reaches only the svg).
    await expect(getComputedStyle(region).overflowX).toBe('auto');
    await expect(region.scrollWidth).toBeGreaterThan(region.clientWidth);
    // Dates keep the Figma spacing (620 / 6 = 103.33 at 700 wide) while scrolling.
    const forestX = [
      ...canvasElement.querySelectorAll('path[fill="var(--ak-viz-dungeon-forest)"]'),
    ].map((dot) => dot.getBoundingClientRect().left);
    await expect(forestX).toHaveLength(TWO_WEEKS.length);
    await expect(forestX[1] - forestX[0]).toBeCloseTo(620 / 6, 2);
    // Keyboard users scroll the dates with ← → once the region has focus.
    region.focus();
    await expect(region).toHaveFocus();
    const keysPressed = await pressRealKeys(legend, region, '{ArrowRight}{ArrowRight}{ArrowRight}');
    // Skipped in the Storybook UI: vitest/browser only loads under `pnpm test:stories`
    // (Vitest browser mode), and synthetic key events cannot drive the browser's own scroll.
    if (!keysPressed) return;
    await expect(region).toHaveFocus();
    // Keyboard scrolling is animated, so wait for it to settle.
    await waitFor(() => expect(region.scrollLeft).toBeGreaterThan(0));
    let right = 0;
    await waitFor(async () => {
      right = region.scrollLeft;
      await new Promise((resolve) => {
        setTimeout(resolve, 100);
      });
      await expect(region.scrollLeft).toBe(right);
    });
    await pressRealKeys(legend, region, '{ArrowLeft}');
    await waitFor(() => expect(region.scrollLeft).toBeLessThan(right));
  },
};

// No dates: same height, empty-state text instead of the plot (no Figma rule yet).
export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

// Tooltip held open on 11/25 with the Figma Data tooltip values (292:289), placed as Hover
// Target Kind=Column (1043:13815): guide 1px viz/axis/baseline, tooltip top at the plot top,
// 8 right of the guide.
export const Tooltip: Story = {
  args: { defaultTooltipIndex: 2 },
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-13815` } },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('11/25 · 교전 수')).toBeInTheDocument();
    const guide = canvasElement.querySelector('.recharts-tooltip-cursor');
    if (!guide) throw new Error('guide not found');
    await expect(guide).toHaveAttribute('stroke', 'var(--ak-viz-axis-baseline)');
    await expect(guide).toHaveAttribute('stroke-width', '1');
    await waitFor(() => {
      const probe = probeTooltip(canvasElement);
      const gridTop = Math.min(
        ...[...canvasElement.querySelectorAll('[data-chart-line="grid"]')].map(
          (line) => line.getBoundingClientRect().top,
        ),
      );
      if (!probe) throw new Error('tooltip not found');
      // Opened without a pointer (defaultIndex, as the keyboard): 12 right of the guide, and 12
      // under the plot top (the top grid line, drawn half a pixel into its row) as there is no
      // room above it.
      const guideX = guide.getBoundingClientRect().left;
      expect(Math.abs(probe.tooltip.left - guideX - 12)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(probe.tooltip.top - (gridTop - 0.5) - 12)).toBeLessThanOrEqual(0.5);
    });
    // The tooltip stays inside the chart box, unclipped.
    await waitFor(() => {
      const probe = probeTooltip(canvasElement);
      if (!probe) throw new Error('tooltip not found');
      expect(probe.clippedBy).toBeNull();
      expect(probe.tooltip.left).toBeGreaterThanOrEqual(probe.chart.left);
      expect(probe.tooltip.right).toBeLessThanOrEqual(probe.chart.right);
      expect(probe.tooltip.top).toBeGreaterThanOrEqual(probe.chart.top);
      expect(probe.tooltip.bottom).toBeLessThanOrEqual(probe.chart.bottom);
    });

    await expect(await canvas.findByText('1,661회')).toBeInTheDocument();
    // The same text reaches screen readers through the live region.
    await expect(
      await canvas.findByText(
        '11/25 · 교전 수, 숲 612회, 바위산 1,661회, 광산 1,598회, 네더 498회',
      ),
    ).toBeInTheDocument();
  },
};

// Hover follows the pointer (issue #91): 12 right of and above it, flipped left at the right
// edge, never taking the pointer; the dungeons in legend order.
export const TooltipFollowsPointer: Story = {
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-13815` } },
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector('svg.recharts-surface');
    if (!svg) throw new Error('chart not rendered');
    await expectPointerTooltip(canvasElement, svg, {
      fx: 0.3,
      fy: 0.8,
      rows: ['숲', '바위산', '광산', '네더'],
    });
    await expectPointerTooltip(canvasElement, svg, { fx: 0.97, fy: 0.8, side: 'left' });
  },
};

// Five-digit counts over 14 days (not a Figma variant): the y label column widens past 48, and
// the scrolling width follows it; the first and last dates stay centered under the line ends.
export const LargeValuesLongPeriod: Story = {
  args: {
    data: TWO_WEEKS.map((datum) => ({
      ...datum,
      values: Object.fromEntries(
        Object.entries(datum.values).map(([key, value]) => [key, value * 10]),
      ),
    })),
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('20,000')).toBeInTheDocument();
    await waitFor(() => {
      const rows = probeXLabelRows(canvasElement);
      expect(rows).toHaveLength(1);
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

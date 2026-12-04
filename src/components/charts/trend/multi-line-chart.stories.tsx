import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

import { formatCount } from '../parts/chart-config';
import { probeTooltip, probeXLabelRows } from '../parts/chart-probes';
import { MultiLineChart, type DungeonTrendDatum } from './multi-line-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma 326:842 example (read off the markers; 11/12 matches the Data tooltip example).
const WEEK: DungeonTrendDatum[] = [
  { date: '11/10', values: { forest: 1570, rock: 1650, mine: 570, nether: 120 } },
  { date: '11/11', values: { forest: 340, rock: 20, mine: 1180, nether: 540 } },
  { date: '11/12', values: { forest: 612, rock: 1661, mine: 1598, nether: 498 } },
  { date: '11/13', values: { forest: 1140, rock: 1400, mine: 680, nether: 290 } },
  { date: '11/14', values: { forest: 570, rock: 60, mine: 810, nether: 1240 } },
  { date: '11/15', values: { forest: 1400, rock: 720, mine: 910, nether: 1060 } },
  { date: '11/16', values: { forest: 870, rock: 40, mine: 330, nether: 1690 } },
];

// Same week with the encounter counts behind each point: rock has under 30 on 11/11 and 11/16.
const WITH_SAMPLES: DungeonTrendDatum[] = WEEK.map((datum) => ({
  ...datum,
  samples: Object.fromEntries(
    Object.entries(datum.values).map(([key, value]) => [key, Math.round(value / 2)]),
  ),
}));

// 14 days: more than 7 dates, so the plot scrolls sideways.
const TWO_WEEKS: DungeonTrendDatum[] = [
  ...WEEK.map((datum, i) => ({ ...datum, date: `11/${String(3 + i).padStart(2, '0')}` })),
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
    // Figma 326:842 is 700×266: legend 20 + 16 + plot 230 (x labels included).
    await expect(canvas.getByRole('figure').getBoundingClientRect().height).toBe(266);
    // The x label row starts 8 below the baseline.
    const baseline = canvasElement.querySelector('[data-chart-line="baseline"]');
    const labelRow = canvas.getByText('11/10').parentElement;
    await expect(baseline).not.toBeNull();
    if (!baseline || !labelRow) return;
    // The 1px baseline is a line centered half a pixel into its pixel row; its top edge is 0.5 up.
    const baselineTop = baseline.getBoundingClientRect().top - 0.5;
    await expect(labelRow.getBoundingClientRect().top - baselineTop).toBe(8);
  },
};

// Points with fewer than 30 encounters are hollow (issue #12 rule; no Figma variant).
export const LowSample: Story = {
  args: { data: WITH_SAMPLES },
};

// Patch line as in the anatomy sample (298:384, "패치 11/13 HP 조정").
export const WithPatch: Story = {
  args: { patches: [{ date: '11/13', label: '패치 11/13 HP 조정' }] },
  parameters: { design: { type: 'figma', url: `${FIGMA}298-384` } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('패치 11/13 HP 조정')).toBeInTheDocument();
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
    await expect(canvas.getByText('표시할 데이터가 없습니다.')).toBeInTheDocument();
  },
};

// Tooltip held open on 11/12, as the Figma Data tooltip example (292:289).
export const Tooltip: Story = {
  args: { defaultTooltipIndex: 2 },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-289` } },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('11/12 · 교전 수')).toBeInTheDocument();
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
        '11/12 · 교전 수, 숲 612회, 바위산 1,661회, 광산 1,598회, 네더 498회',
      ),
    ).toBeInTheDocument();
  },
};

// Five-digit counts over 14 days (not a Figma variant): the y label column widens past 48, and
// the x label row and the scrolling width follow it, so the first and last dates still sit on
// the line ends (the row's edges are the plot's edges).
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
        expect(Math.abs(row.firstLabel.left - row.firstPoint)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(row.lastLabel.right - row.lastPoint)).toBeLessThanOrEqual(0.5);
      });
    });
  },
};

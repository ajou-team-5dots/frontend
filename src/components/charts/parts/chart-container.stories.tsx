import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BarChart, Line, LineChart, XAxis, YAxis } from 'recharts';
import { expect } from 'storybook/test';

import { DATAVIZ, STROKE } from '@/styles/tokens';

import { CHART_GEOMETRY, DUNGEON_SERIES, NO_ANIMATION, type ChartConfig } from './chart-config';
import { ChartContainer } from './chart-container';
import { ChartBar } from './bar';
import { ChartAxisTick } from './chart-axis-tick';
import { chartActiveDot, chartDot } from './chart-dot';
import { ChartPatchLine } from './patch-line';
import { ChartReferenceLine } from './reference-line';
import { ChartTooltip } from './tooltip';
import { ChartXAxisLabels } from './x-axis-labels';
import { ChartYAxis } from './y-axis';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Daily encounters per dungeon; n is the sample behind each point (under 30 = hollow dot).
const DATA = [
  { day: '11/10', forest: 612, rock: 1661, mine: 1598, nether: 498, n: 120 },
  { day: '11/11', forest: 580, rock: 1702, mine: 1510, nether: 23, n: 23 },
  { day: '11/12', forest: 655, rock: 1590, mine: 1622, nether: 410, n: 98 },
  { day: '11/13', forest: 701, rock: 1488, mine: 1570, nether: 452, n: 105 },
];

const KEYS = ['forest', 'rock', 'mine', 'nether'] as const;

// ChartContainer is the shared setup (Figma 08 차트 부품 section) rather than a Figma component,
// so the story shows the Data Viz series config driving a plain recharts chart.
const meta = {
  title: 'ChartParts/Chart Container',
  component: ChartContainer,
  parameters: {
    design: { type: 'figma', url: `${FIGMA}327-967` },
  },
  args: { config: DUNGEON_SERIES, label: '던전별 일별 교전 수' },
} satisfies Meta<typeof ChartContainer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DungeonSeries: Story = {
  render: (args) => (
    <div className="w-120">
      <ChartContainer {...args}>
        <LineChart responsive width="100%" height={200} data={DATA} margin={CHART_GEOMETRY.margin}>
          <XAxis dataKey="day" hide />
          <YAxis hide domain={[0, 'auto']} />
          {KEYS.map((key) => (
            <Line
              key={key}
              dataKey={key}
              stroke={DUNGEON_SERIES[key].color}
              strokeWidth={STROKE.chartLine}
              dot={chartDot({ sampleKey: key === 'nether' ? 'n' : undefined })}
              {...NO_ANIMATION}
            />
          ))}
        </LineChart>
      </ChartContainer>
    </div>
  ),
};

// Not a Figma node: a chart wider than its card scrolls sideways inside the container. The
// container only unclips the svg (axis labels may overflow the plot inset, as in Figma); a
// scroll wrapper below it keeps its own overflow-x-auto.
export const ScrollRegion: Story = {
  render: (args) => (
    <div className="w-120">
      <ChartContainer {...args}>
        {/* A scrollable region must be focusable for keyboard users (axe; lint allows region). */}
        <div role="region" aria-label="가로 스크롤" tabIndex={0} className="overflow-x-auto">
          <LineChart width={800} height={200} data={DATA} margin={CHART_GEOMETRY.margin}>
            <ChartYAxis tickCount={5} max={2000} />
            <XAxis dataKey="day" hide />
            {KEYS.map((key) => (
              <Line
                key={key}
                dataKey={key}
                stroke={DUNGEON_SERIES[key].color}
                strokeWidth={STROKE.chartLine}
                dot={false}
                {...NO_ANIMATION}
              />
            ))}
          </LineChart>
        </div>
      </ChartContainer>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const region = await canvas.findByRole('region', { name: '가로 스크롤' });
    await expect(getComputedStyle(region).overflowX).toBe('auto');
    const svg = canvasElement.querySelector('svg.recharts-surface');
    if (!svg) throw new Error('chart svg not found');
    await expect(getComputedStyle(svg).overflow).toBe('visible');
  },
};

// The parts together, as in the Figma anatomy (03 · 데이터 시각화 해부도 298:376): y axis with
// grid and baseline, x labels, a patch line, and the data tooltip held open on 11/12.
export const LineAnatomy: Story = {
  parameters: { design: { type: 'figma', url: `${FIGMA}298-376` } },
  render: (args) => (
    <div className="w-175">
      <ChartContainer {...args}>
        <LineChart
          responsive
          width="100%"
          height={240}
          data={DATA}
          margin={{ ...CHART_GEOMETRY.margin, top: CHART_GEOMETRY.patchMarginTop }}
        >
          <ChartYAxis tickCount={5} max={2000} />
          <XAxis dataKey="day" hide />
          <ChartPatchLine x="11/11" label="패치 11/11" />
          {KEYS.map((key) => (
            <Line
              key={key}
              dataKey={key}
              stroke={DUNGEON_SERIES[key].color}
              strokeWidth={STROKE.chartLine}
              dot={chartDot({ sampleKey: key === 'nether' ? 'n' : undefined })}
              activeDot={chartActiveDot()}
              {...NO_ANIMATION}
            />
          ))}
          <ChartTooltip
            defaultIndex={2}
            formatTitle={(day) => `${String(day)} · 교전 수`}
            formatValue={(value) => `${value.toLocaleString('ko-KR')}회`}
          />
        </LineChart>
        {/* 4 under the plot inset (4) = 8 below the baseline, inset by the y label column. */}
        <ChartXAxisLabels labels={DATA.map((d) => d.day)} className="mt-ak-4 pl-ak-48" />
      </ChartContainer>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('11/12 · 교전 수')).toBeInTheDocument();
    await expect(await canvas.findByText('1,622회')).toBeInTheDocument();
    // nether on 11/11 has n = 23 (< 30): the only hollow dot, at the second day's x.
    const hollow = canvasElement.querySelectorAll(
      'circle[fill="var(--ak-bg-surface)"][stroke="var(--ak-viz-dungeon-nether)"]',
    );
    await expect(hollow).toHaveLength(1);
    const forestDots = [
      ...canvasElement.querySelectorAll('circle[fill="var(--ak-viz-dungeon-forest)"]'),
    ].map((dot) => Number(dot.getAttribute('cx')));
    await expect(Number(hollow[0].getAttribute('cx'))).toBe(forestDots.sort((a, b) => a - b)[1]);
  },
};

// Kill rate by weapon tier: bars 55% of their category (barCategoryGap 22.5% each side, Figma
// 298:587 "50–60%"), on a 0-based axis, the overall value as a reference line, and a
// tier with fewer than 30 encounters drawn as low-sample.
const RATES = [
  { tier: '일반', rate: 96.1, n: 1204 },
  { tier: '고급', rate: 93.8, n: 811 },
  { tier: '희귀', rate: 88.5, n: 142 },
  { tier: '유일', rate: 71.4, n: 21 },
];

// The tooltip reads the series name from the config, so the rate series needs its own entry.
const RATE_SERIES = {
  rate: { label: '처치 비율', color: DATAVIZ.emphasis.value, marker: 'bar' },
} satisfies ChartConfig;

export const BarAnatomy: Story = {
  args: { config: RATE_SERIES, label: '무기 등급별 처치 비율' },
  parameters: { design: { type: 'figma', url: `${FIGMA}298-376` } },
  render: (args) => (
    <div className="w-120">
      <ChartContainer {...args}>
        <BarChart
          responsive
          width="100%"
          height={240}
          data={RATES}
          barCategoryGap="22.5%"
          margin={{ ...CHART_GEOMETRY.margin, top: CHART_GEOMETRY.barLabelMarginTop, right: 72 }}
        >
          <ChartYAxis tickCount={5} max={100} />
          {/* Bars are band-centered, so this axis centers its labels under them. */}
          <XAxis
            dataKey="tier"
            height={CHART_GEOMETRY.tickGap + CHART_GEOMETRY.xAxisHeight}
            axisLine={false}
            tickLine={false}
            tickSize={0}
            tickMargin={CHART_GEOMETRY.tickGap}
            interval={0}
            tick={<ChartAxisTick axis="x" />}
          />
          <ChartBar dataKey="rate" sampleKey="n" formatValue={(value) => `${value}%`} />
          <ChartReferenceLine y={94.3} label="전체 94.3%" />
          <ChartTooltip cursor="band" defaultIndex={3} formatValue={(value) => `${value}%`} />
        </BarChart>
      </ChartContainer>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('전체 94.3%')).toBeInTheDocument();
    // Tooltip held open on '유일': the row is named from the config, not the raw key "rate".
    await expect(await canvas.findByText('처치 비율')).toBeInTheDocument();
    await expect(canvas.queryByText('rate')).toBeNull();
    // BarChart band cursor: recharts measures the band; it must have a width.
    const cursor = canvasElement.querySelector<SVGRectElement>('rect.recharts-tooltip-cursor');
    await expect(cursor?.getBBox().width ?? 0).toBeGreaterThan(0);
    // '유일' has n = 21 (< 30): the only low-sample bar, with a text/secondary label.
    // The bar label (svg text); the open tooltip shows 71.4% too.
    const barLabel = (await canvas.findAllByText('71.4%')).find((el) => el.tagName === 'text');
    await expect(barLabel).toHaveClass('fill-ak-text-secondary');
    const lowSample = canvasElement.querySelectorAll(
      '.recharts-bar-rectangle path.recharts-rectangle[fill="var(--ak-viz-low-sample)"]',
    );
    await expect(lowSample).toHaveLength(1);
    const bars = canvasElement.querySelectorAll<SVGPathElement>(
      '.recharts-bar-rectangle path.recharts-rectangle',
    );
    await expect(bars).toHaveLength(4);
    // Figma 298:587: a bar takes 50–60% of its category. Plot = 480 − 48 (y labels) − 72
    // (reference label room) = 360 wide, 4 categories of 90.
    const share = bars[0].getBBox().width / 90;
    await expect(share).toBeGreaterThanOrEqual(0.5);
    await expect(share).toBeLessThanOrEqual(0.6);
  },
};

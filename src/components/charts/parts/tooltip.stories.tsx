import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ComposedChart, Line, LineChart, XAxis, YAxis } from 'recharts';
import { expect, waitFor } from 'storybook/test';

import { STROKE } from '@/styles/tokens';

import { DUNGEON_SERIES, NO_ANIMATION } from './chart-config';
import { ChartBar } from './bar';
import { ChartContainer } from './chart-container';
import { probeBandCursor } from './chart-probes';
import { ChartTooltip, ChartTooltipContent } from './tooltip';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const VALUES = { forest: 612, rock: 1661, mine: 1598, nether: 498 } as const;

// The Figma Tooltip set (292:311) has Type=Value (Display/Tooltip, #9) and Type=Data (here, the
// chart tooltip). ChartTooltip renders this content inside a chart; see Chart Container stories.
const meta = {
  title: 'ChartParts/Tooltip',
  component: ChartTooltipContent,
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-311` },
  },
} satisfies Meta<typeof ChartTooltipContent>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Data: Story = {
  args: {
    title: '11/12 · 교전 수',
    rows: (['forest', 'rock', 'mine', 'nether'] as const).map((key) => ({
      key,
      ...DUNGEON_SERIES[key],
      value: `${VALUES[key].toLocaleString('ko-KR')}회`,
    })),
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-289` } },
  play: async ({ canvas }) => {
    await document.fonts.ready;
    // Text widths differ by 1–2px between macOS and Linux Chromium, so this checks structure,
    // not Figma's text-derived numbers (values 34 · 44 · 46 · 37, box 214).
    // Values use proportional figures (Figma 292:295 · 300 · 305 · 310).
    await Promise.all(
      ['612회', '1,661회', '1,598회', '498회'].map(async (text) =>
        expect(getComputedStyle(canvas.getByText(text)).fontVariantNumeric).toBe('normal'),
      ),
    );
    // Figma 292:289 hugs its content: box = widest child + padding 16 × 2 + border 1 × 2,
    // and clearly narrower than its parent (not stretched).
    const box = canvas.getByText('11/12 · 교전 수').parentElement;
    if (!box?.parentElement) throw new Error('tooltip box not found');
    const widest = Math.max(
      ...[...box.children].map((child) => child.getBoundingClientRect().width),
    );
    const { width } = box.getBoundingClientRect();
    await expect(Math.abs(width - (widest + 16 * 2 + 1 * 2))).toBeLessThanOrEqual(0.5);
    await expect(width).toBeLessThan(box.parentElement.getBoundingClientRect().width - 1);
  },
};

// Same Figma variant (292:289) rendered by ChartTooltip inside a chart. The dashed average line
// is drawn with tooltipType="none", so it gets no row: the tooltip keeps Figma's 4 rows.
const DAYS = [
  { day: '11/12', ...VALUES, avg: 1092 },
  { day: '11/13', forest: 701, rock: 1488, mine: 1570, nether: 452, avg: 1053 },
];

export const DataInChart: Story = {
  args: Data.args,
  parameters: { design: { type: 'figma', url: `${FIGMA}292-289` } },
  render: () => (
    <ChartContainer config={DUNGEON_SERIES} label="던전별 교전 수" className="w-120">
      <LineChart responsive width="100%" height={240} data={DAYS}>
        <XAxis dataKey="day" hide />
        <YAxis hide domain={[0, 'auto']} />
        {(['forest', 'rock', 'mine', 'nether'] as const).map((key) => (
          <Line
            key={key}
            dataKey={key}
            stroke={DUNGEON_SERIES[key].color}
            strokeWidth={STROKE.chartLine}
            {...NO_ANIMATION}
          />
        ))}
        <Line
          dataKey="avg"
          name="평균"
          tooltipType="none"
          stroke={DUNGEON_SERIES.rock.color}
          strokeDasharray="4 3"
          dot={false}
          {...NO_ANIMATION}
        />
        <ChartTooltip
          defaultIndex={0}
          formatTitle={(day) => `${String(day)} · 교전 수`}
          formatValue={(value) => `${value.toLocaleString('ko-KR')}회`}
        />
      </LineChart>
    </ChartContainer>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('11/12 · 교전 수')).toBeInTheDocument();
    // Figma 292:289 rows: 숲 612회 · 바위산 1,661회 · 광산 1,598회 · 네더 498회, nothing else.
    await Promise.all(
      ['612회', '1,661회', '1,598회', '498회'].map(async (value) =>
        expect(canvas.getByText(value)).toBeInTheDocument(),
      ),
    );
    await expect(canvas.queryByText('평균')).toBeNull();
    await expect(canvas.queryByText('1,092회')).toBeNull();
  },
};

// Not a Figma node: the band cursor in a ComposedChart (bars + line). recharts only draws a band
// in BarChart, so ChartTooltip rebuilds it from the category width; it must not collapse to 0.
export const BandInComposedChart: Story = {
  args: Data.args,
  parameters: { design: { type: 'figma', url: `${FIGMA}292-289` } },
  render: () => (
    <ChartContainer config={DUNGEON_SERIES} label="던전별 교전 수" className="w-120">
      <ComposedChart
        responsive
        width="100%"
        height={240}
        data={DAYS}
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
      >
        <XAxis dataKey="day" hide />
        <YAxis hide domain={[0, 'auto']} />
        <ChartBar dataKey="forest" showValue={false} />
        <Line dataKey="rock" stroke={DUNGEON_SERIES.rock.color} {...NO_ANIMATION} />
        <ChartTooltip cursor="band" defaultIndex={0} />
      </ComposedChart>
    </ChartContainer>
  ),
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByText('11/12');
    const cursor = canvasElement.querySelector<SVGRectElement>('rect.recharts-tooltip-cursor');
    if (!cursor) throw new Error('band cursor not found');
    await expect(cursor).toHaveAttribute('fill', 'var(--ak-viz-track)');
    // 480 wide plot, 2 categories: a 240 band.
    await expect(cursor.getBBox().width).toBeGreaterThan(0);
    await expect(cursor.getBBox().width).toBe(240);
    // recharts puts a ComposedChart cursor above the bars; the band must stay under them.
    await waitFor(() => {
      const probe = probeBandCursor(canvasElement);
      expect(probe?.barsInBand).toHaveLength(1);
      expect(probe?.barsUnderCursor).toBe(0);
    });
  },
};

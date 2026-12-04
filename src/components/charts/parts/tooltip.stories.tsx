import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Line, LineChart, XAxis, YAxis } from 'recharts';
import { expect } from 'storybook/test';

import { STROKE } from '@/styles/tokens';

import { DUNGEON_SERIES, NO_ANIMATION } from './chart-config';
import { ChartContainer } from './chart-container';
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
    // Figma 292:295 · 300 · 305 · 310: value widths 34 · 44 · 46 · 37 with proportional figures.
    // Allowed error: under 1px per character.
    const widths: [string, number][] = [
      ['612회', 34],
      ['1,661회', 44],
      ['1,598회', 46],
      ['498회', 37],
    ];
    await Promise.all(
      widths.map(async ([text, figma]) => {
        const { width } = canvas.getByText(text).getBoundingClientRect();
        await expect(Math.abs(width - figma)).toBeLessThan(text.length);
      }),
    );
    // Figma 292:289 hugs its content: 214 wide (row 180 + padding 16 × 2 + border 1 × 2),
    // not the width of the canvas.
    const box = canvas.getByText('11/12 · 교전 수').parentElement?.getBoundingClientRect();
    await expect(Math.abs((box?.width ?? 0) - 214)).toBeLessThan(1);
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

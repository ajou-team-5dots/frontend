import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Line, LineChart, XAxis, YAxis } from 'recharts';

import { STROKE } from '@/styles/tokens';

import { CHART_GEOMETRY, DUNGEON_SERIES, NO_ANIMATION } from './chart-config';
import { ChartContainer } from './chart-container';
import { chartDot } from './chart-dot';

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
  args: { config: DUNGEON_SERIES },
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

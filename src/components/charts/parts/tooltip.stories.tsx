import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { DUNGEON_SERIES } from './chart-config';
import { ChartTooltipContent } from './tooltip';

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
    await expect(canvas.getByText('1,661회')).toBeInTheDocument();
  },
};

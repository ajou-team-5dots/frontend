import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { ReferenceColumn, type ReferenceColumnDatum } from './reference-column';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const GROUPS = ['맨손', '나무', '돌', '철', '금', '다이아', '네더'] as const;
// Fixed example values from the monster detail frames (M 315:587–315:708): encounters and
// distinct players per weapon tier. 맨손 has 19 encounters, so it is low-sample.
const ENCOUNTERS = [19, 271, 394, 6124, 3151, 3823, 281];
const PLAYERS = [1, 11, 12, 23, 15, 12, 3];

function byWeapon(values: readonly number[], players = PLAYERS): ReferenceColumnDatum[] {
  return GROUPS.map((group, i) => ({
    group,
    value: values[i],
    players: players[i],
    encounters: ENCOUNTERS[i],
  }));
}

// One story per Figma node: the component (326:1692) and the four small-multiple frames on the
// monster detail screen that use it, plus an empty-state boundary.
const meta = {
  title: 'Charts/분포와 비교/기준선 세로 막대',
  component: ReferenceColumn,
  args: {
    label: '무기 등급별 처치 비율',
    seriesLabel: '처치 비율',
    // Figma component values (326:1692); its player counts differ from the screen.
    data: byWeapon([100, 55.7, 93.7, 95.3, 95.4, 94.9, 92.2], [5, 19, 12, 23, 15, 12, 3]),
    reference: { value: 94.3, label: '전체 94.3%' },
    max: 100,
    valueSuffix: '%',
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1692` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ReferenceColumn>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('전체 94.3%', { selector: 'text' })).toBeInTheDocument();
    await expect(await canvas.findByText('표본 부족(교전 30회 미만)')).toBeInTheDocument();
    const label = await canvas.findByText('5명');
    // Measuring the y labels must not redraw the bars: the found label node stays in place.
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    await expect(label).toBeInTheDocument();
    // 맨손 (19 encounters) is the only low-sample bar; its label stays visible.
    await expect(await canvas.findByText('100%')).toBeInTheDocument();
    const lowSample = canvasElement.querySelectorAll(
      'path.recharts-rectangle[fill="var(--ak-viz-low-sample)"]',
    );
    await expect(lowSample).toHaveLength(1);
    // Figma bar width 48.
    await expect(lowSample[0].getBoundingClientRect().width).toBeCloseTo(48, 0);
  },
};

// Screen: 교전 수 has no reference line.
export const EncounterCount: Story = {
  args: {
    label: '교전 수',
    seriesLabel: '교전 수',
    data: byWeapon(ENCOUNTERS),
    reference: undefined,
    max: 8000,
    valueSuffix: '회',
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}315-587` } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('6,124회')).toBeInTheDocument();
  },
};

// Screen: deaths per 100 encounters; a value of 0 is still drawn as 0.
export const DeathRate: Story = {
  args: {
    label: '사망 비율',
    seriesLabel: '사망 비율',
    data: byWeapon([0, 21.25, 1.27, 0.57, 0.32, 0.16, 0]),
    reference: { value: 0.81, label: '전체 0.81' },
    max: 30,
    valueSuffix: '',
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}315-626` } },
  // Figma draws 맨손 and 네더 (0) as 1px bars on the baseline.
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('21.25')).toBeInTheDocument();
    const bars = canvasElement.querySelectorAll('path.recharts-rectangle');
    await expect(bars).toHaveLength(7);
    await expect(bars[0].getBoundingClientRect().height).toBeCloseTo(1, 0);
  },
};

export const KillRate: Story = {
  args: {
    label: '처치 비율',
    data: byWeapon([100, 55.7, 93.7, 95.3, 95.4, 94.9, 92.2]),
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}315-667` } },
};

export const Duration: Story = {
  args: {
    label: '지속 시간',
    seriesLabel: '지속 시간',
    data: byWeapon([14.3, 4.4, 3.2, 2.5, 1.5, 1.3, 0.5]),
    reference: { value: 2.1, label: '전체 2.1초' },
    max: 16,
    valueSuffix: '초',
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}315-708` } },
};

// Boundary: no data.
export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('표시할 데이터가 없습니다.')).toBeInTheDocument();
  },
};

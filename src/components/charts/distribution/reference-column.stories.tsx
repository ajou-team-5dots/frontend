import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { ReferenceColumn, type ReferenceColumnDatum } from './reference-column';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const GROUPS = ['맨손', '나무', '돌', '철', '금', '다이아', '네더라이트'] as const;
// Fixed example values from the monster detail frames (M 315:587–315:708): players and
// encounters per weapon tier. 맨손 · 나무 · 돌 have no encounters in the screen period.
const SCREEN_PLAYERS = [0, 0, 0, 2, 4, 6, 3];
const SCREEN_ENCOUNTERS = [0, 0, 0, 445, 192, 477, 148];

function byWeapon(
  values: readonly (number | null)[],
  players: readonly number[] = SCREEN_PLAYERS,
  encounters: readonly number[] = SCREEN_ENCOUNTERS,
): ReferenceColumnDatum[] {
  return GROUPS.map((group, i) => ({
    group,
    value: values[i],
    players: players[i],
    encounters: encounters[i],
  }));
}

// One story per Figma node: the component (326:1692) and the four small-multiple frames on the
// monster detail screen that use it, plus an empty-state boundary.
const meta = {
  title: 'Charts/분포와 비교/기준선 세로 막대',
  component: ReferenceColumn,
  args: {
    label: '무기 등급별 처치율',
    seriesLabel: '처치율',
    // Figma component values (326:1692). 맨손 has 19 encounters, so it is low-sample.
    data: byWeapon(
      [100, 55.7, 93.7, 95.3, 95.4, 94.9, 92.2],
      [5, 19, 12, 23, 15, 12, 3],
      [19, 271, 394, 6124, 3151, 3823, 281],
    ),
    reference: { value: 95.9, label: '전체 95.9%' },
    max: 100,
    valueSuffix: '%',
    decimals: 1,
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
    await expect(await canvas.findByText('전체 95.9%', { selector: 'text' })).toBeInTheDocument();
    await expect(await canvas.findByText('표본 부족(교전 30회 미만)')).toBeInTheDocument();
    const label = await canvas.findByText('5명');
    // Measuring the y labels must not redraw the bars: the found label node stays in place.
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    await expect(label).toBeInTheDocument();
    // % axis ticks carry the unit (Figma 0% · 50% · 100%).
    await expect(await canvas.findByText('50%')).toBeInTheDocument();
    // 맨손 (19 encounters) is the only low-sample bar; values keep one decimal (monster.js).
    await expect(await canvas.findByText('100.0%')).toBeInTheDocument();
    const lowSample = canvasElement.querySelectorAll(
      'path.recharts-rectangle[fill="var(--ak-viz-low-sample)"]',
    );
    await expect(lowSample).toHaveLength(1);
    // Figma bar width 48.
    await expect(lowSample[0].getBoundingClientRect().width).toBeCloseTo(48, 0);
    // Value labels sit on a bg/surface box 16 high that breaks the reference line.
    const box = canvasElement.querySelector('[data-part="value-label"] rect');
    await expect(box?.getAttribute('fill')).toBe('var(--ak-bg-surface)');
    await expect(box?.getBoundingClientRect().height).toBe(16);
  },
};

// Screen: 교전 수 per day has no reference line but keeps its gutter for the 2×2 layout.
export const EncounterCount: Story = {
  args: {
    label: '교전 수',
    seriesLabel: '교전 수',
    data: byWeapon([0, 0, 0, 63.6, 27.4, 68.1, 21.1]),
    reference: undefined,
    referenceGutter: true,
    max: 80,
    valueSuffix: '회/일',
    decimals: 1,
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}315-587` } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('63.6회/일')).toBeInTheDocument();
    await expect(await canvas.findAllByText('0.0회/일')).toHaveLength(3);
  },
};

// Screen: deaths per 100 encounters. Groups without encounters read "–"; 0 is still 0.00.
export const DeathRate: Story = {
  args: {
    label: '100교전당 사망',
    seriesLabel: '100교전당 사망',
    data: byWeapon([null, null, null, 0, 0, 0, 0]),
    reference: { value: 0, label: '전체 0.00' },
    max: 1,
    valueSuffix: '',
    decimals: 2,
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}315-626` } },
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByText('–')).toHaveLength(3);
    await expect(await canvas.findAllByText('0.00')).toHaveLength(4);
  },
};

export const KillRate: Story = {
  args: {
    label: '처치율',
    data: byWeapon([null, null, null, 96.2, 97.4, 95.0, 95.9]),
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}315-667` } },
};

export const Duration: Story = {
  args: {
    label: '지속 시간',
    seriesLabel: '지속 시간',
    data: byWeapon([null, null, null, 1.5, 2.1, 1.1, 1.2]),
    reference: { value: 1.4, label: '전체 1.4초' },
    max: 3,
    valueSuffix: '초',
    decimals: 1,
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}315-708` } },
};

// Boundary: no data.
export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

// Boundary (API readiness): player counts under 5 are hidden (`players: null`) and read
// "5명 미만"; a group without encounters keeps 0명.
export const HiddenPlayers: Story = {
  args: {
    data: byWeapon([null, null, null, 96.2, 97.4, 95, 95.9]).map((datum) => ({
      ...datum,
      players: datum.encounters > 0 && datum.group !== '다이아' ? null : datum.players,
    })),
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByText('5명 미만')).toHaveLength(3);
    await expect(await canvas.findByText('6명')).toBeInTheDocument();
    await expect(await canvas.findAllByText('0명')).toHaveLength(3);
  },
};

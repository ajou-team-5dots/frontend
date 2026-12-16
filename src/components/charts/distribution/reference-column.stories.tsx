import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';

import { probeTooltipText } from '../parts/chart-probes';
import { probeLayout } from '../parts/layout-probes';
import { pointerTooltipCheck } from '../parts/tooltip-play';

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
/** Plot left (grid start) and the y labels' right end, relative to the chart's left (Figma 44 / 38). */
function axisEdges(root: Element) {
  const svg = root.querySelector('svg.recharts-surface');
  const grid = root.querySelector('[data-chart-line="grid"]');
  const label = root.querySelector(
    '.recharts-yAxis-tick-labels text, .recharts-cartesian-axis-tick text',
  );
  if (!svg || !grid || !label) throw new Error('axis parts not found');
  const { left } = svg.getBoundingClientRect();
  return {
    gridLeft: grid.getBoundingClientRect().left - left,
    labelRight: label.getBoundingClientRect().right - left,
  };
}

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

/** The chart svg and where a group's column sits in it (shares of its box), from its name. */
async function groupPoint(root: Element, group: string) {
  const name = await waitFor(() => {
    const text = [...root.querySelectorAll('svg.recharts-surface text')].find(
      (item) => item.textContent === group,
    );
    if (!text) throw new Error(`${group} not found`);
    return text;
  });
  const svg = name.closest('svg.recharts-surface');
  if (!svg) throw new Error('chart not rendered');
  const box = svg.getBoundingClientRect();
  const at = name.getBoundingClientRect();
  return { svg, fx: (at.left + at.width / 2 - box.left) / box.width };
}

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
    // Four 0.00 bars and the 0.00 tick: fractional ticks in the values' decimals (Figma 315:630
    // "0.00 · 0.50 · 1.00", #109).
    await expect(await canvas.findAllByText('0.00')).toHaveLength(5);
    await expect(await canvas.findByText('0.50')).toBeInTheDocument();
  },
};

// Deaths per 100, A and B all 0 (no max): the axis is Figma 315:630's 0.00 · 0.50 · 1.00, every
// tick in the values' 2 digits (#110 review: it read 0 · 1 · 2).
export const DeathRateAllZero: Story = {
  args: {
    label: '100교전당 사망',
    seriesLabel: '100교전당 사망',
    data: byWeapon([null, null, null, 0, 0, 0, 0]),
    compare: byWeapon([null, null, 0, 0, 0, 0, 0]),
    reference: { value: 0, label: 'A 전체 0.00' },
    valueSuffix: '',
    decimals: 2,
    fixedTicks: true,
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}315-630` } },
  // No max: the axis top comes from the values (the meta's max is the kill rate's 100).
  render: (args) => <ReferenceColumn {...args} max={undefined} />,
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      const ticks = [...canvasElement.querySelectorAll('.recharts-yAxis-tick-labels text')].map(
        (tick) => tick.textContent,
      );
      expect(ticks).toEqual(['0.00', '0.50', '1.00']);
    });
  },
};

// A whole top with fixed ticks: 0.00 · 1.00 · 2.00 (the values read 1.90), not 0 · 1 · 2.
export const DeathRateWholeTop: Story = {
  args: {
    label: '100교전당 사망',
    seriesLabel: '100교전당 사망',
    data: byWeapon([null, null, null, 1.9, 0.4, 0, 0]),
    valueSuffix: '',
    decimals: 2,
    fixedTicks: true,
  },
  // No max and no reference line: the axis top comes from the values alone (the meta's are
  // the kill rate's 100 and 95.9).
  render: (args) => <ReferenceColumn {...args} max={undefined} reference={undefined} />,
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      const ticks = [...canvasElement.querySelectorAll('.recharts-yAxis-tick-labels text')].map(
        (tick) => tick.textContent,
      );
      expect(ticks).toEqual(['0.00', '1.00', '2.00']);
    });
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

// Figma 1451:11856 / 315:587 (Chart / 기간 비교 / 묶은 세로 막대, 교전 수): A 11/23–11/29 and B
// 11/16–11/22 per weapon tier. B 돌 has 14 encounters (hatched).
const COMPARE_ENC = byWeapon([0, 0, 0, 63.6, 27.4, 68.1, 21.1]);
const COMPARE_ENC_B = byWeapon(
  [0, 0, 2, 56, 18, 62, 10],
  [0, 0, 1, 3, 3, 5, 2],
  [0, 0, 14, 392, 126, 434, 70],
);

/** Figma frame 789 wide; w-197 (788) is the nearest width. */
const compareFrame: Story['decorators'] = [
  (Story) => (
    <div className="w-197">
      <Story />
    </div>
  ),
];

export const Compare: Story = {
  args: {
    label: '교전 수',
    seriesLabel: '교전 수',
    data: COMPARE_ENC,
    compare: COMPARE_ENC_B,
    reference: undefined,
    referenceGutter: true,
    max: 80,
    valueSuffix: '',
    decimals: 1,
    showLegend: false,
  },
  decorators: compareFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11856` } },
  play: async ({ canvas, canvasElement }) => {
    // A and B bars 32 wide, B 4 right of A; B compare-fill with a compare-ink border.
    const a = canvasElement.querySelectorAll<SVGRectElement>('[data-period="A"] [data-part="bar"]');
    const b = canvasElement.querySelectorAll<SVGRectElement>(
      '[data-period="B"][data-part="bar"], [data-period="B"] [data-part="bar"]',
    );
    await expect(a.length).toBeGreaterThan(0);
    const aIron = a[0].getBBox();
    const bIron = [...b].find((bar) => Math.abs(bar.getBBox().x - 0.5 - aIron.x - 36) < 0.01);
    if (!bIron) throw new Error('B bar beside A 철 not found');
    await expect(aIron.width).toBe(32);
    await expect(getComputedStyle(bIron).fill).toBe('rgb(235, 231, 225)');
    // Values: A bold teal, B regular compare-text.
    // Figma 315:587: plot from 44, y labels ending at 38.
    await waitFor(() => {
      const edges = axisEdges(canvasElement);
      expect(edges.gridLeft).toBeCloseTo(44, 0);
      expect(edges.labelRight).toBeCloseTo(38, 0);
    });
    const a63 = await canvas.findByText('63.6');
    // Figma: the value's 18 box ends 1 above the bar (middle 10 above it).
    await expect(Number(a63.getAttribute('y'))).toBeCloseTo(aIron.y - 10, 5);
    await expect(a63).toHaveClass('fill-ak-viz-period-current', 'text-ak-label-s-strong');
    await expect(await canvas.findByText('56.0')).toHaveClass('fill-ak-viz-period-compare-text');
    // "A명" ends 3 left of the group middle, "B명" starts 3 right of it.
    const ticks = [...canvasElement.querySelectorAll('[data-part="group-tick"]')];
    const iron = ticks.find((tick) => tick.textContent?.startsWith('철'));
    if (!iron) throw new Error('철 tick not found');
    const [name, aPlayers, bPlayers] = [...iron.querySelectorAll('text')];
    const middle = Number(name.getAttribute('x'));
    await expect(Number(aPlayers.getAttribute('x'))).toBe(middle - 3);
    await expect(aPlayers).toHaveAttribute('text-anchor', 'end');
    await expect(aPlayers.textContent).toBe('2명');
    await expect(Number(bPlayers.getAttribute('x'))).toBe(middle + 3);
    await expect(bPlayers.textContent).toBe('3명');
    // B 돌 (14 encounters): seq-gray-3 #c2bdb6 under the hatch.
    const low = canvasElement.querySelector(
      '[data-period="B"][data-sample="low"] [data-part="bar"]',
    );
    if (!low) throw new Error('low-sample B bar not found');
    await expect(getComputedStyle(low).fill).toBe('rgb(194, 189, 182)');
  },
};

// Figma 315:626 (100교전당 사망): no A deaths, "A 전체 0.00" as the solid teal line behind the bars;
// groups without encounters read "–".
export const CompareReference: Story = {
  args: {
    label: '100교전당 사망',
    seriesLabel: '100교전당 사망',
    data: byWeapon([null, null, null, 0, 0, 0, 0]),
    compare: byWeapon(
      [null, null, 0, 0.51, 0, 0.23, 0],
      [0, 0, 1, 3, 3, 5, 2],
      [0, 0, 14, 392, 126, 434, 70],
    ),
    reference: { value: 0, label: 'A 전체 0.00' },
    max: 1,
    valueSuffix: '',
    decimals: 2,
    showLegend: false,
  },
  decorators: compareFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}315-626` } },
  play: async ({ canvas, canvasElement }) => {
    const label = await canvas.findByText('A 전체 0.00');
    await expect(label).toHaveClass('fill-ak-viz-period-current', 'text-ak-label-s-strong');
    const line = canvasElement.querySelector('.recharts-reference-line-line');
    await expect(line).toHaveAttribute('stroke', 'var(--ak-viz-period-current)');
    await expect(line).toHaveAttribute('stroke-width', '1.5');
    await expect(line).not.toHaveAttribute('stroke-dasharray');
    // 맨손: "–" for both, A in text/secondary.
    const dashes = await canvas.findAllByText('–');
    await expect(dashes.length).toBeGreaterThanOrEqual(5);
    await expect(await canvas.findByText('0.51')).toBeInTheDocument();
  },
};

// Defensive: B pairs with A by group. A B datum in another group's slot is dropped, so 철 and 금
// (swapped here) show no B count or bar.
export const CompareMismatch: Story = {
  args: {
    ...Compare.args,
    compare: COMPARE_ENC_B.map((datum, i, all) => {
      if (i === 3) return all[4];
      if (i === 4) return all[3];
      return datum;
    }),
  },
  decorators: compareFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-11856` } },
  play: async ({ canvasElement }) => {
    const tickOf = (name: string) =>
      [...canvasElement.querySelectorAll('[data-part="group-tick"]')].find(
        (tick) => tick.querySelector('text')?.textContent === name,
      );
    await expect(tickOf('철')?.querySelector('[data-period="B"]')).toBeNull();
    await expect(tickOf('금')?.querySelector('[data-period="B"]')).toBeNull();
    await expect(tickOf('다이아')?.querySelector('[data-period="B"]')?.textContent).toBe('5명');
  },
};

/** The same chart instance with B, then without, then with B again (the period changed). */
function PeriodSwitch() {
  const [withB, setWithB] = useState(true);
  return (
    <div className="flex flex-col gap-ak-12">
      <button type="button" onClick={() => setWithB((on) => !on)}>
        기간 바꾸기
      </button>
      {/* A 2×2 cell of the readiness section on the 1280 screen (about 470 wide). */}
      <div data-frame className="w-117.5">
        <ReferenceColumn
          label="교전 수"
          seriesLabel="교전 수"
          data={COMPARE_ENC}
          compare={withB ? COMPARE_ENC_B : null}
          referenceGutter
          max={80}
          decimals={1}
        />
      </div>
    </div>
  );
}

// #97 review: when B comes back the two-period chart is measured again (a callback ref), so its
// bars, counts and value labels fit the 1280 width.
export const PeriodSwitchAt1280: Story = {
  name: 'B 있음 → 없음 → 있음(1280)',
  render: () => <PeriodSwitch />,
  decorators: [(Story) => <Story />],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const frame = canvasElement.querySelector('[data-frame]');
    if (!frame) throw new Error('frame not found');
    const clean = () => waitFor(() => expect(probeLayout(frame)).toEqual([]));
    const pairs = () => frame.querySelectorAll('[data-part="value-label"][data-period="B"]').length;
    await waitFor(() => expect(pairs()).toBeGreaterThan(0));
    await clean();
    await userEvent.click(canvas.getByRole('button', { name: '기간 바꾸기' }));
    await waitFor(() => expect(pairs()).toBe(0));
    await clean();
    await userEvent.click(canvas.getByRole('button', { name: '기간 바꾸기' }));
    await waitFor(() => expect(pairs()).toBeGreaterThan(0));
    await clean();
    // Measured again: the bars are narrower than Figma's 32 in this narrow cell.
    const bar = frame.querySelector('.recharts-bar-rectangle path, .recharts-bar-rectangle rect');
    await expect(bar?.getBoundingClientRect().width ?? 32).toBeLessThan(32);
  },
};

// Hover (Figma Tooltip Type=Data by the pointer): the group's value with the encounters and
// players behind it; 맨손 (19 encounters) is low-sample.
export const TooltipHover: Story = {
  play: async ({ canvasElement }) => {
    const { svg, fx } = await groupPoint(canvasElement, '맨손');
    await expectPointerTooltip(canvasElement, svg, { fx, fy: 0.5, rows: ['처치율'] });
    await expect(probeTooltipText(canvasElement)).toEqual({
      title: '맨손',
      rows: [['처치율', '100.0% · 교전 19회 · 5명 · 표본 부족']],
    });
    const iron = await groupPoint(canvasElement, '철');
    await expectPointerTooltip(canvasElement, svg, { fx: iron.fx, fy: 0.5 });
    await waitFor(() =>
      expect(probeTooltipText(canvasElement).rows).toEqual([
        ['처치율', '95.3% · 교전 6,124회 · 23명'],
      ]),
    );
  },
};

// Keyboard (guide: tooltip values open on keyboard focus too): focusing the chart opens the
// first group, → steps to the next.
export const TooltipKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const { svg } = await groupPoint(canvasElement, '맨손');
    (svg as SVGSVGElement).focus();
    await waitFor(() => expect(probeTooltipText(canvasElement).title).toBe('맨손'));
    fireEvent.keyDown(svg, { key: 'ArrowRight' });
    await waitFor(() => expect(probeTooltipText(canvasElement).title).toBe('나무'));
    await expect(probeTooltipText(canvasElement).rows).toEqual([
      ['처치율', '55.7% · 교전 271회 · 19명'],
    ]);
  },
};

// Hover with B: A then B per group, a missing value "–" without a sample, B's hidden count "<5명".
export const CompareTooltipHover: Story = {
  ...Compare,
  args: {
    ...Compare.args,
    compare: COMPARE_ENC_B.map((datum) =>
      datum.group === '금' ? { ...datum, players: null } : datum,
    ),
  },
  play: async ({ canvasElement }) => {
    const stone = await groupPoint(canvasElement, '돌');
    await expectPointerTooltip(canvasElement, stone.svg, {
      fx: stone.fx,
      fy: 0.5,
      rows: ['교전 수 · 조회 A', '교전 수 · 비교 B'],
    });
    await expect(probeTooltipText(canvasElement)).toEqual({
      title: '돌',
      rows: [
        ['교전 수 · 조회 A', '0.0'],
        ['교전 수 · 비교 B', '2.0 · 교전 14회 · 1명 · 표본 부족'],
      ],
    });
    const gold = await groupPoint(canvasElement, '금');
    await expectPointerTooltip(canvasElement, gold.svg, { fx: gold.fx, fy: 0.5 });
    await waitFor(() =>
      expect(probeTooltipText(canvasElement).rows).toEqual([
        ['교전 수 · 조회 A', '27.4 · 교전 192회 · 4명'],
        ['교전 수 · 비교 B', '18.0 · 교전 126회 · <5명'],
      ]),
    );
  },
};

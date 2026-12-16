import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { getRouter } from '@storybook/nextjs-vite/navigation.mock';

import { resetRequests } from '@/lib/url-requests';
import { expect, fireEvent, screen, userEvent, waitFor, within } from 'storybook/test';

import { probeFrames, SECTION_WIDTHS, WIDTHS_A11Y } from '@/components/charts/parts/layout-probes';
import type {
  DungeonDeathsCardData,
  DungeonFlowCardData,
  DungeonMonstersCardData,
  DungeonPlayersCardData,
  DungeonTrendCardData,
  StageShareRow,
} from '@/server/data/dungeon-transform';

import {
  ARMOR_BINS,
  ENC_PER_RUN_BINS,
  LEVEL_BINS,
  RUN_TYPE_BINS,
  TO_FIRST_BINS,
  TO_NEXT_BINS,
  TO_NEXT_NONE,
} from './dungeon-bins';
import { DungeonDeathsCard } from './dungeon-deaths-card';
import { DungeonFlowCard } from './dungeon-flow-card';
import { DungeonMonstersCard } from './dungeon-monsters-card';
import { DungeonPageFilters } from './dungeon-page-filters';
import { DungeonPlayersCard } from './dungeon-players-card';
import { DungeonSectionError } from './dungeon-section-states';
import { DungeonSectionSkeleton } from './dungeon-section-skeleton';
import { DungeonTrendCard } from './dungeon-trend-card';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Values of the backend answer for 숲, 11/23 – 11/29, every stage (the Figma 309:101 sample);
// the data layer's transforms are tested on the same answer (dungeon-transform.test.ts).
const PERIOD = { from: '2026-11-23', to: '2026-11-29', days: 7 };
const STAGES = [0, 2, 3, 4, 5];
const LOW = [false, true, false, true, true];
const PER_DAY = [7.1429, 0.4286, 4.2857, 1.2857, 1.1429];

const stageRows = (
  bins: readonly { key: string }[],
  shares: readonly (readonly number[])[],
): StageShareRow[] =>
  STAGES.map((stage, i) => ({
    key: String(stage),
    stage,
    label: stage === 0 ? '전체' : `${stage}단계`,
    values: Object.fromEntries(bins.map((bin, b) => [bin.key, shares[i][b]])),
    perDay: PER_DAY[i],
    lowSample: LOW[i],
  }));

const TREND: DungeonTrendCardData = {
  dates: ['11/23', '11/24', '11/25', '11/26', '11/27', '11/28', '11/29'],
  enc: [1451, 603, 1531, 359, 66, 306, 0],
  runs: [12, 6, 23, 3, 2, 4, 0],
  death: [0, 0, 0, 0.2786, 1.5152, 0.3268, null],
  encounters: [1451, 603, 1531, 359, 66, 306, 0],
  patches: [],
  patchNote: '조회 기간(11.23 – 11.29) 중 패치 없음',
  highlight: null,
  empty: false,
  comparePeriod: null,
  compare: null,
};

const PLAYERS: DungeonPlayersCardData = {
  period: PERIOD,
  comparePeriod: null,
  level: stageRows(LEVEL_BINS, [
    [4, 0, 0, 0, 96],
    [66.7, 0, 0, 0, 33.3],
    [0, 0, 0, 0, 100],
    [0, 0, 0, 0, 100],
    [0, 0, 0, 0, 100],
  ]),
  armor: stageRows(ARMOR_BINS, [
    [0, 4, 96],
    [0, 0, 100],
    [0, 6.7, 93.3],
    [0, 0, 100],
    [0, 0, 100],
  ]),
  empty: false,
};

const FLOW: DungeonFlowCardData = {
  period: PERIOD,
  comparePeriod: null,
  runType: stageRows(RUN_TYPE_BINS, [
    [21.3, 66, 12.8],
    [100, 0, 0],
    [13.8, 79.3, 6.9],
    [0, 50, 50],
    [50, 50, 0],
  ]),
  encPerRun: stageRows(ENC_PER_RUN_BINS, [
    [4, 6, 28, 62],
    [33.3, 0, 0, 66.7],
    [0, 10, 43.3, 46.7],
    [11.1, 0, 11.1, 77.8],
    [0, 0, 0, 100],
  ]),
  toFirst: [],
  toNext: [],
  sankey: {
    nodes: [
      { key: 'entry', label: '입장' },
      { key: 'noMining', label: '채굴 없이 교전' },
      { key: 'mined', label: '채굴 후 교전' },
      { key: 'first', label: '첫 교전' },
      { key: 'mining', label: '채굴' },
      { key: 'next', label: '다음 전투' },
    ],
    links: [
      { source: 'entry', target: 'noMining', value: 11 },
      { source: 'entry', target: 'mined', value: 39 },
      { source: 'noMining', target: 'first', value: 11 },
      { source: 'mined', target: 'first', value: 39 },
      { source: 'first', target: 'mining', value: 42 },
      { source: 'first', target: 'next', value: 8 },
    ],
  },
  empty: false,
};

const ring = (values: readonly number[]) => Array.from({ length: 12 }, (_, i) => values[i % 3]);

const DEATHS: DungeonDeathsCardData = {
  period: PERIOD,
  comparePeriod: null,
  compareStages: null,
  compareMaps: null,
  stages: [
    { stage: '2단계', count: 1, total: 3 },
    { stage: '3단계', count: 0, total: 30 },
    { stage: '4단계', count: 2, total: 9 },
    { stage: '5단계', count: 0, total: 8 },
  ],
  mapStage: 3,
  maps: [
    {
      key: 'layer0',
      label: '이동 기록',
      total: 14660,
      cells: [1, 2, 3, 4].map((r) => ring([r * 40, r * 90, r * 20])),
      outsideText: '0건',
    },
    {
      key: 'layer1',
      label: '교전 시작',
      total: 1714,
      cells: [1, 2, 3, 4].map((r) => ring([r * 5, r * 12, r * 2])),
      outsideText: '0건',
    },
    {
      key: 'layer2',
      label: '사망',
      total: 0,
      cells: [1, 2, 3, 4].map(() => ring([0, 0, 0])),
      outsideText: '0건',
    },
  ],
  empty: false,
};

const MONSTERS: DungeonMonstersCardData = {
  period: PERIOD,
  comparePeriod: null,
  rows: Array.from({ length: 12 }, (_, i) => ({
    monster: `monster_${String(i)}`,
    name:
      ['고대의 균열 추적자', '각성한 균열 추적자', '각성한 나무껍질 허물'][i % 3] +
      (i > 2 ? ` ${String(i)}` : ''),
    role: 'mob',
    grade: ['strong', 'medium', 'weak'][i % 3],
    roleGrade: ['일반 · 강', '일반 · 중', '일반 · 약'][i % 3],
    encPerDay: 110.4 - i * 9,
    death100: 0,
    ttk: 1.3 - i * 0.05,
    hp: 2.4 - i * 0.1,
    level: 245 - i,
    lowSample: i === 11,
    compare: null,
  })),
};

// ---------- with the compare period B (Figma 309:101, 03.8 기간 비교 차트) ----------

// B = 11/16 – 11/22, the Figma sample (values read off its charts where Figma has them).
const B_PERIOD = { from: '2026-11-16', to: '2026-11-22', days: 7 };
const B_PER_DAY = [8.9, 1.1, 4.6, 1.7, 1.4];
const B_LOW = [false, true, false, true, true];

const withCompare = (
  rows: readonly StageShareRow[],
  bins: readonly { key: string }[],
  shares: readonly (readonly number[])[],
): StageShareRow[] =>
  rows.map((row, i) => ({
    ...row,
    compare: {
      values: Object.fromEntries(bins.map((bin, b) => [bin.key, shares[i][b]])),
      perDay: B_PER_DAY[i],
      lowSample: B_LOW[i],
    },
  }));

const TREND_B: DungeonTrendCardData = {
  ...TREND,
  patchNote: '조회 기간 중 패치 없음 · 비교 기간 11/17 패치: 레벨 상한 500',
  comparePeriod: B_PERIOD,
  compare: {
    dates: ['11/16', '11/17', '11/18', '11/19', '11/20', '11/21', '11/22'],
    enc: [980, 1620, 1240, 860, 540, 420, 690],
    runs: [9, 14, 11, 8, 6, 5, 7],
    death: [0.1, 0.43, 0.24, 0, 0.56, 0.24, 0.14],
    encounters: [980, 1620, 1240, 860, 540, 420, 690],
    patches: [{ date: '11/17', label: '패치 11/17' }],
  },
};

const PLAYERS_B: DungeonPlayersCardData = {
  ...PLAYERS,
  comparePeriod: B_PERIOD,
  level: withCompare(PLAYERS.level, LEVEL_BINS, [
    [6, 5, 2, 11, 76],
    [50, 12.5, 0, 12.5, 25],
    [0, 6, 3, 9, 82],
    [0, 0, 0, 17, 83],
    [0, 0, 0, 10, 90],
  ]),
  armor: withCompare(PLAYERS.armor, ARMOR_BINS, [
    [2, 10, 88],
    [12.5, 25, 62.5],
    [0, 9, 91],
    [0, 17, 83],
    [0, 10, 90],
  ]),
};

const FLOW_B: DungeonFlowCardData = {
  ...FLOW,
  comparePeriod: B_PERIOD,
  // B: 58 runs entered; each flow carries B's runs (compareValue).
  sankey: FLOW.sankey && {
    nodes: FLOW.sankey.nodes,
    links: FLOW.sankey.links.map((link, i) => ({
      ...link,
      compareValue: [31, 27, 31, 27, 40, 18][i],
    })),
  },
  runType: withCompare(FLOW.runType, RUN_TYPE_BINS, [
    [24, 55, 21],
    [57, 29, 14],
    [10, 72, 18],
    [17, 50, 33],
    [10, 60, 30],
  ]),
  toFirst: withCompare(
    stageRows(TO_FIRST_BINS, [
      [40, 30, 20, 10],
      [67, 33, 0, 0],
      [37, 33, 20, 10],
      [44, 33, 22, 0],
      [50, 25, 25, 0],
    ]),
    TO_FIRST_BINS,
    [
      [35, 30, 25, 10],
      [50, 25, 25, 0],
      [31, 34, 22, 13],
      [42, 33, 17, 8],
      [40, 30, 20, 10],
    ],
  ),
  toNext: withCompare(
    stageRows(
      [...TO_NEXT_BINS, TO_NEXT_NONE],
      [
        [68, 16, 14, 0, 2],
        [67, 0, 0, 0, 33],
        [70, 13, 13, 0, 4],
        [56, 22, 11, 0, 11],
        [63, 25, 12, 0, 0],
      ],
    ),
    [...TO_NEXT_BINS, TO_NEXT_NONE],
    [
      [48, 24, 16, 3, 9],
      [50, 25, 0, 0, 25],
      [47, 28, 16, 3, 6],
      [50, 17, 17, 8, 8],
      [40, 30, 20, 0, 10],
    ],
  ),
  encPerRun: withCompare(FLOW.encPerRun, ENC_PER_RUN_BINS, [
    [14, 21, 34, 31],
    [25, 25, 25, 25],
    [6, 13, 41, 40],
    [8, 17, 25, 50],
    [0, 10, 30, 60],
  ]),
};

const DEATHS_B: DungeonDeathsCardData = {
  ...DEATHS,
  comparePeriod: B_PERIOD,
  compareStages: [
    { stage: '2단계', count: 2, total: 8 },
    { stage: '3단계', count: 3, total: 32 },
    { stage: '4단계', count: 1, total: 12 },
    { stage: '5단계', count: 1, total: 10 },
  ],
  compareMaps: DEATHS.maps.map((map, i) => ({
    ...map,
    total: [15930, 2410, 4][i],
    cells: map.cells.map((cells, r) =>
      cells.map((count, s) => {
        if (i === 2) return r === 2 && [2, 3, 9, 10].includes(s) ? 1 : 0;
        return Math.max(0, count + ((s % 3) - 1) * (i === 0 ? 60 : 6) + r * 2);
      }),
    ),
  })),
};

const MONSTERS_B: DungeonMonstersCardData = {
  ...MONSTERS,
  comparePeriod: B_PERIOD,
  rows: MONSTERS.rows.map((row, i) => ({
    ...row,
    compare:
      i === 4
        ? { encPerDay: 0, death100: null, ttk: null, hp: null, level: null, lowSample: true }
        : {
            encPerDay: (row.encPerDay ?? 0) - 24.6 + i * 3,
            death100: 0.22,
            ttk: (row.ttk ?? 0) + 0.2,
            hp: (row.hp ?? 0) + 0.35,
            level: (row.level ?? 0) - 31,
            lowSample: row.lowSample,
          },
  })),
};

// Sections of 던전 상세 (Figma 309:101), each with the Figma sample values. Sections are not a
// Figma component; each story points at its section frame.
const meta = {
  title: 'Dungeon/Sections',
  // The sections change the page URL (useRouter · useSearchParams): Storybook's App Router mock.
  parameters: {
    layout: 'fullscreen',
    nextjs: { appDirectory: true, navigation: { pathname: '/dungeons/forest', query: {} } },
  },
  decorators: [
    (Story) => (
      // Figma Content 1676 with 16 each side: the section 1644, its body 1602.
      <div className="w-419 bg-ak-bg-canvas p-ak-16">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Trend: Story = {
  render: () => <DungeonTrendCard data={TREND} />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-140` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('조회 기간(11.23 – 11.29) 중 패치 없음')).toBeVisible();
    await expect(canvas.getByText('날마다 던전 교전 · 7일')).toBeVisible();
  },
};

export const Players: Story = {
  render: () => <DungeonPlayersCard data={PLAYERS} stage={3} />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-157` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Wide segments name their bin (310:421 · 310:493).
    await expect(await canvas.findByText('101 이상 96%')).toBeVisible();
    await expect(canvas.getByText('6칸 모두 96%')).toBeVisible();
    await expect(canvasElement.querySelectorAll('[data-selected]')).toHaveLength(2);
    await expect(canvas.getByText(/런 수 = 조회 기간 7일 일평균/)).toBeVisible();
  },
};

export const Flow: Story = {
  render: () => <DungeonFlowCard data={FLOW} />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-167` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The sankey writes the share that fought on the hub (Figma 1451:11350 "첫 교전 94%").
    await expect(await canvas.findByText('첫 교전 100%')).toBeVisible();
    // Without B: one notice for the section (not a second one in the sankey), A only.
    await expect(canvasElement.querySelectorAll('[data-slot="no-record-notice"]')).toHaveLength(1);
    await expect(canvasElement.querySelector('[data-flow-part="rise"]')).toBeNull();
    await expect(canvas.getByRole('button', { name: /런 분류 기준/ })).toBeVisible();
  },
};

/**
 * Every stage: the maps show the stage the backend picked (most movement, 3단계 here) and the rate
 * chart bands it. No 지도 단계 of the section's own (Figma 309:101 313:475), no note.
 */
export const Deaths: Story = {
  render: () => <DungeonDeathsCard data={DEATHS} />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-188` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('group', { name: '지도 단계' })).toBeNull();
    await expect(canvas.queryByText('지도 단계')).toBeNull();
    await expect(canvas.queryByRole('button', { name: /단계$/ })).toBeNull();
    await expect(canvas.queryByText(/부터 보여 줍니다/)).toBeNull();
    await expect(canvasElement.querySelector('[data-part="map-stage-note"]')).toBeNull();
    // The rate chart bands the maps' stage.
    await expect(canvasElement.querySelector('[data-part="stage-band"]')).not.toBeNull();
  },
};

const NOTICE = '비교 기간(B)의 기록이 없어 조회 기간(A)만 보여 줍니다.';

export const TrendTwoPeriods: Story = {
  render: () => <DungeonTrendCard data={TREND_B} />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-140` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Three panels side by side, 24 apart (Figma 518 · 542 · 1084).
    const panels = await waitFor(() => {
      const found = canvasElement.querySelectorAll('svg.recharts-surface');
      if (found.length !== 3) throw new Error('charts not drawn yet');
      return found;
    });
    await expect(panels[0].getBoundingClientRect().height).toBe(224);
    // Only the death rate fades a low day (dungeon.js): 11/29 has no encounter, yet its 교전 수
    // and 입장 수 points stay solid.
    await expect(panels[0].querySelectorAll('[data-fill="faded"]')).toHaveLength(0);
    await expect(panels[1].querySelectorAll('[data-fill="faded"]')).toHaveLength(0);
    await expect(panels[0].querySelectorAll('[data-fill="solid"]')).toHaveLength(7);
    await expect(canvas.getByText('100교전당 사망 · 회')).toBeVisible();
    // The patch note of both periods on the legend row, not in the header.
    await expect(
      canvas.getByText('조회 기간 중 패치 없음 · 비교 기간 11/17 패치: 레벨 상한 500'),
    ).toBeVisible();
    await expect(canvas.getAllByText('비교 B · 11/17 패치')).toHaveLength(3);
    await expect(canvas.queryByText(NOTICE)).not.toBeInTheDocument();
  },
};

export const PlayersTwoPeriods: Story = {
  render: () => <DungeonPlayersCard data={PLAYERS_B} stage={3} />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-157` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelectorAll('table[data-layout="compare"]')).toHaveLength(2);
    // Each chart 789 wide at the Figma 1644 (two side by side, 24 apart): bars 636.
    const bars = await waitFor(() => {
      const found = canvasElement.querySelector('table[data-layout="compare"] tbody svg');
      if (!found) throw new Error('bars not drawn yet');
      return found;
    });
    await expect(bars.getBoundingClientRect().width).toBe(636);
    await expect(canvas.getAllByText('8.9')).toHaveLength(2);
    await expect(canvas.getByText(/범례 견본은 왼쪽이 A, 오른쪽이 B/)).toBeVisible();
  },
};

export const FlowTwoPeriods: Story = {
  render: () => <DungeonFlowCard data={FLOW_B} />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-167` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The four share charts get B bars (activity-compare, seq-gray) and the sankey its A − B
    // change: 채굴 없이 교전 A 22% · B 53% → −31%p as a fall, 채굴 후 교전 +31%p as a rise.
    await expect(canvasElement.querySelectorAll('table[data-layout="compare"]')).toHaveLength(4);
    await expect(canvas.getByText('분류 런')).toBeVisible();
    await expect(await canvas.findByText('첫 교전 100%')).toBeVisible();
    await expect(canvas.getByText('A 50런 · B 58런')).toBeVisible();
    await expect(
      canvasElement.querySelector('[data-flow-band="noMining-first"] [data-flow-part="fall"]'),
    ).not.toBeNull();
    await expect(
      canvasElement.querySelector('[data-flow-band="mined-first"] [data-flow-part="rise"]'),
    ).not.toBeNull();
    await expect(canvasElement.querySelector('[data-slot="no-record-notice"]')).toBeNull();
    await expect(canvas.getByText(/변화 = 조회 − 비교\(%p\)/)).toBeVisible();
    await waitFor(() =>
      expect(
        canvasElement.querySelector('rect[fill="var(--ak-viz-activity-compare-mixed)"]'),
      ).not.toBeNull(),
    );
  },
};

// B exists but had no run in the stage: the four share charts compare, the sankey is A's alone
// and its block says so (the section has no notice: B exists).
export const FlowTwoPeriodsNoStageB: Story = {
  render: () => <DungeonFlowCard data={{ ...FLOW_B, sankey: FLOW.sankey }} />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-167` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('첫 교전 100%')).toBeVisible();
    await expect(canvasElement.querySelectorAll('table[data-layout="compare"]')).toHaveLength(4);
    const notices = canvasElement.querySelectorAll('[data-slot="no-record-notice"]');
    await expect(notices).toHaveLength(1);
    await expect(notices[0].textContent).toBe(
      '비교 기간(B)에 이 단계 기록이 없어 조회 기간(A)만 보여 줍니다.',
    );
    await expect(
      canvas.getByText('입장 런 = 100% · 띠에 마우스를 올리면 런 수와 일평균'),
    ).toBeVisible();
    await expect(canvas.queryByText(/변화 = 조회 − 비교/)).toBeNull();
    await expect(canvasElement.querySelector('[data-flow-part="rise"]')).toBeNull();
    await expect(canvas.getByText('50런')).toBeVisible();
  },
};

export const DeathsTwoPeriods: Story = {
  render: () => <DungeonDeathsCard data={DEATHS_B} />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-188` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // From 2xl the dot-line 520 and the 3×2 maps 1058 side by side, 24 apart (Figma 313:437 ·
    // 313:475); under it the maps take the whole width under the rate chart.
    const maps = canvasElement
      .querySelector('table[data-layout="compare"]')
      ?.closest('[role="figure"]');
    const wide = window.matchMedia('(min-width: 96rem)').matches;
    await expect(maps?.getBoundingClientRect().width).toBe(wide ? 1058 : 1602);
    // The section itself: Figma 829 from 2xl, 1503 with the rate chart above the maps under it.
    const section = canvasElement.querySelector('section');
    await expect(section?.getBoundingClientRect().height).toBe(wide ? 829 : 1503);
    await expect(canvas.getByText('A 1/3런')).toBeVisible();
    await expect(canvas.getByText('B 2/8런')).toBeVisible();
    await expect(canvas.getByText('전체 −1,270건', { exact: false })).toBeVisible();
    await expect(canvas.getByText(/384블록 이상은 두 기간 모두 0건/)).toBeVisible();
    // The maps' stage is in their accessible name (every stage: the backend's, 3단계 here).
    await expect(canvas.getByRole('figure', { name: /3단계$/ })).toBeInTheDocument();
  },
};

export const MonstersTwoPeriods: Story = {
  render: () => <DungeonMonstersCard data={MONSTERS_B} dungeon="forest" />,
  parameters: {
    design: { type: 'figma', url: `${FIGMA}309-198` },
    // A change over a low-sample B is text/low-sample (about 2.2:1), the recorded hold of the
    // low-sample rows (Table Row / 몬스터 점검 Sample=Low); only those skip color-contrast.
    a11y: {
      config: { rules: [{ id: 'color-contrast', selector: '*:not([data-sample="low"])' }] },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText('+ / − = 조회 A(11.23 – 11.29) − 비교 B(11.16 – 11.22)'),
    ).toBeVisible();
    await expect(canvas.getByText(/HP 소모 = .*\(증감은 %p\)$/)).toBeVisible();
    // First row: 110.4 vs 85.8 → +24.6 (increase-3); 0.00 vs 0.22 → −0.22 (decrease-3).
    const first = canvasElement.querySelector('tbody tr');
    const changes = [...(first?.querySelectorAll('[data-slot="table-cell-change"]') ?? [])];
    await expect(changes.map((item) => item.firstChild?.textContent)).toEqual([
      '+24.6',
      '\u22120.22',
      '\u22120.2',
      '\u22120.35',
      '+31',
    ]);
    await expect(getComputedStyle(changes[0]).color).toBe('rgb(175, 43, 37)');
    // A monster not met in B (B low-sample): its changes read "–" except 교전 수, all faint
    // (text/low-sample) and named so for screen readers.
    const fifth = canvasElement.querySelectorAll('tbody tr')[4];
    const fifthChanges = [...fifth.querySelectorAll('[data-slot="table-cell-change"]')];
    fifthChanges.forEach((item) => expect(item).toHaveAttribute('data-sample', 'low'));
    await expect(getComputedStyle(fifthChanges[0]).color).toBe('rgb(157, 179, 179)');
    await expect(fifthChanges[0]).toHaveTextContent('(비교 B 표본 부족)');
    await expect(changes[0]).not.toHaveAttribute('data-sample');
    await expect(fifthChanges.slice(1).map((c) => c.firstChild?.textContent)).toEqual([
      '–',
      '–',
      '–',
      '–',
    ]);
    // Rows 49 apart (48 cells + the 1px line), the table 55 + 49 × 10 = 545 (Figma 313:618).
    const table = canvasElement.querySelector('[data-slot="monster-table"] table');
    const rowTops = [...(table?.querySelectorAll('tbody tr') ?? [])].map(
      (tr) => tr.getBoundingClientRect().top,
    );
    await expect(rowTops[1] - rowTops[0]).toBe(49);
    await expect(table?.getBoundingClientRect().height).toBe(545);
    // Columns 372 · 190 · 200 × 5 · 40 at the Figma 1602.
    const cells = [...(first?.querySelectorAll('td') ?? [])].map(
      (td) => td.getBoundingClientRect().width,
    );
    await expect(cells).toEqual([372, 190, 200, 200, 200, 200, 200, 40]);
  },
};

/** B empty: each section says so under its header and draws the view alone. */
export const WithoutComparePeriod: Story = {
  render: () => (
    <div className="flex flex-col gap-ak-24">
      <DungeonTrendCard data={TREND} />
      <DungeonPlayersCard data={PLAYERS} />
      <DungeonDeathsCard data={DEATHS} />
      <DungeonMonstersCard data={MONSTERS} dungeon="forest" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByText(NOTICE)).toHaveLength(4);
    await expect(canvasElement.querySelectorAll('[data-slot="period-chip"]')).toHaveLength(0);
    await expect(canvasElement.querySelectorAll('[data-slot="table-cell-change"]')).toHaveLength(0);
    await expect(canvas.queryByText(/^\+ \/ −/)).not.toBeInTheDocument();
    await expect(canvasElement.querySelector('table[data-layout="compare"]')).toBeNull();
  },
};

/** Whether anything in the section reaches past its right edge (a page scrolling sideways). */
const overflowsRight = (section: Element | null) => {
  if (!section) return true;
  const { right } = section.getBoundingClientRect();
  return [...section.querySelectorAll('*')].some(
    (el) => !el.closest('.sr-only') && el.getBoundingClientRect().right > right + 0.5,
  );
};

/**
 * Narrow screens (the section is 1004 wide at 1280, 1090 at 1366): the map-stage note goes under
 * the chips and the chart on the left gives way, so nothing sticks out of the page. The monster
 * table's toolbar wraps the same way (MonstersAt1280).
 */
export const DeathsAt1280: Story = {
  render: () => <DungeonDeathsCard data={DEATHS} />,
  decorators: [
    (Story) => (
      <div className="w-251">
        <Story />
      </div>
    ),
  ],
  parameters: { design: { type: 'figma', url: `${FIGMA}309-188` } },
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector('section');
    await expect(section?.getBoundingClientRect().width).toBe(1004);
    await expect(overflowsRight(section)).toBe(false);
  },
};

export const DeathsAt1366: Story = {
  ...DeathsAt1280,
  decorators: [
    (Story) => (
      <div className="w-272.5">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector('section');
    await expect(section?.getBoundingClientRect().width).toBe(1090);
    await expect(overflowsRight(section)).toBe(false);
  },
};

export const MonstersAt1280: Story = {
  render: () => <DungeonMonstersCard data={MONSTERS} dungeon="forest" />,
  decorators: [
    (Story) => (
      <div className="w-251">
        <Story />
      </div>
    ),
  ],
  parameters: { design: { type: 'figma', url: `${FIGMA}309-198` } },
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector('section');
    await expect(section?.getBoundingClientRect().width).toBe(1004);
    await expect(overflowsRight(section)).toBe(false);
  },
};

/**
 * With B at 1280 (section 1004) and 1536 (1260, the first 2xl width): nothing sticks out of the
 * page; under 2xl the rate chart sits above the 3×2 maps.
 */
export const DeathsTwoPeriodsAt1280: Story = {
  render: () => <DungeonDeathsCard data={DEATHS_B} />,
  decorators: DeathsAt1280.decorators,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-188` } },
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector('section');
    await expect(section?.getBoundingClientRect().width).toBe(1004);
    await expect(overflowsRight(section)).toBe(false);
  },
};

export const DeathsTwoPeriodsAt1536: Story = {
  render: () => <DungeonDeathsCard data={DEATHS_B} />,
  decorators: [
    (Story) => (
      <div className="w-315">
        <Story />
      </div>
    ),
  ],
  parameters: { design: { type: 'figma', url: `${FIGMA}309-188` } },
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector('section');
    await expect(section?.getBoundingClientRect().width).toBe(1260);
    await expect(overflowsRight(section)).toBe(false);
  },
};

/**
 * With B on the 2xl layout at 1536, 1680 and 1920 (sections 1260 · 1404 · 1644): the 3×2 maps'
 * scales fit their columns (swatches under 35 where the column is narrower), so no scale label
 * runs into the next map's or past the box (#89).
 */
export const DeathsTwoPeriodsWidths: Story = {
  name: 'Deaths Two Periods 폭별(1536 · 1680 · 1920)',
  render: () => (
    <div className="flex flex-col gap-ak-24">
      {[
        { screen: '1536', className: 'w-315' },
        { screen: '1680', className: 'w-351' },
        { screen: '1920', className: 'w-411' },
      ].map(({ screen: width, className }) => (
        <div key={width} data-screen={width} className={className}>
          <DungeonDeathsCard data={DEATHS_B} />
        </div>
      ))}
    </div>
  ),
  // A 1920 viewport, so the 2xl layout (rate chart beside the maps) applies to every frame.
  parameters: {
    design: { type: 'figma', url: `${FIGMA}309-188` },
    a11y: WIDTHS_A11Y,
    viewport: {
      options: { figma: { name: '1920 × 1080', styles: { width: '1920px', height: '1080px' } } },
    },
  },
  globals: { viewport: { value: 'figma' } },
  play: async ({ canvasElement }) => {
    await expect(window.innerWidth).toBe(1920);
    await waitFor(() => {
      if (canvasElement.querySelectorAll('[data-part="scale"]').length < 18) {
        throw new Error('no scales yet');
      }
    });
    await document.fonts.ready;
    const frames = probeFrames(canvasElement);
    await expect(frames).toEqual(frames.map((frame) => ({ screen: frame.screen, issues: [] })));
    // 1920 keeps Figma's 35 swatches (the first, outlined one is 34 inside its stroke).
    const wide = canvasElement.querySelectorAll('[data-screen="1920"] [data-part="swatch"]')[1];
    await expect(wide?.getBoundingClientRect().width).toBe(35);
  },
};

/** A stage chosen in the pinned 던전 단계: the maps are that stage's; still no control of their own. */
export const DeathsStageChosen: Story = {
  render: () => <DungeonDeathsCard data={{ ...DEATHS, mapStage: 4 }} />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-188` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button', { name: /단계$/ })).toBeNull();
    // The maps say their stage (the backend answered 4단계 for stage=4).
    await expect(canvas.getByText(/4단계 · 조회 기간/)).toBeInTheDocument();
    await expect(canvas.getByRole('figure', { name: /4단계$/ })).toBeInTheDocument();
    // The rate chart's band sits on 4단계.
    const band = await waitFor(() => {
      const found = canvasElement.querySelector('[data-part="stage-band"]');
      if (!found) throw new Error('no band yet');
      return found.getBoundingClientRect();
    });
    const stage4 = canvas.getByText('4단계', { selector: 'text' }).getBoundingClientRect();
    await expect(
      Math.abs(band.left + band.width / 2 - (stage4.left + stage4.width / 2)),
    ).toBeLessThan(1);
  },
};

export const Monsters: Story = {
  render: () => <DungeonMonstersCard data={MONSTERS} dungeon="forest" />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-198` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // 10 rows, then "더 보기" for the other 2.
    await expect(canvasElement.querySelectorAll('tbody tr')).toHaveLength(10);
    await expect(canvas.getByRole('button', { name: '몬스터 2종 더 보기' })).toBeVisible();
    await expect(canvas.getByText('12종 · 전체 단계 · 교전 수 많은 순')).toBeVisible();
    const link = canvasElement.querySelector('tbody a');
    await expect(link?.getAttribute('href')).toBe('/dungeons/forest/monsters/monster_0');
  },
};

const searchBox = (canvasElement: HTMLElement) =>
  within(canvasElement).getByRole('searchbox', { name: '이 던전의 몬스터 검색' });

/** Type into a controlled input the way an IME does: set the value, then an input event. */
function inputValue(input: HTMLElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

const bodyRows = (canvasElement: HTMLElement) => canvasElement.querySelectorAll('tbody tr').length;

/** A word no monster has: the header stays and one row says so; the card keeps its height. */
export const MonstersNoMatch: Story = {
  render: () => <DungeonMonstersCard data={MONSTERS} dungeon="forest" />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-198` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const section = canvasElement.querySelector('section');
    const before = section?.getBoundingClientRect().height;
    await userEvent.type(searchBox(canvasElement), 'xyz');
    // The rows follow at once; the address bar about 300 ms after the last key.
    await expect(new URLSearchParams(window.location.search).get('monstersQ')).toBeNull();
    await waitFor(() =>
      expect(new URLSearchParams(window.location.search).get('monstersQ')).toBe('xyz'),
    );
    await expect(canvas.getByRole('columnheader', { name: /몬스터/ })).toBeVisible();
    await expect(canvas.getAllByRole('columnheader')).toHaveLength(8);
    await expect(
      canvas.getByText('조건에 맞는 몬스터가 없습니다 · 검색어나 역할 · 등급 조건을 바꿔 보세요.'),
    ).toBeVisible();
    await expect(bodyRows(canvasElement)).toBe(1);
    // The count still shows, 0 included (aria-live).
    await expect(canvas.getByText('0종 · 전체 단계 · 교전 수 많은 순')).toBeVisible();
    await expect(section?.getBoundingClientRect().height).toBe(before);
    // Fewer rows (3 match) keep it too.
    await userEvent.clear(searchBox(canvasElement));
    await userEvent.type(searchBox(canvasElement), '고대');
    await expect(canvas.getByText(/^\d+종 · 전체 단계/)).not.toHaveTextContent(/^0종/);
    await expect(section?.getBoundingClientRect().height).toBe(before);
  },
};

/** A Korean syllable being composed does not filter; the finished one does. */
export const MonstersComposing: Story = {
  render: () => <DungeonMonstersCard data={MONSTERS} dungeon="forest" />,
  parameters: { design: { type: 'figma', url: `${FIGMA}309-198` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = searchBox(canvasElement);
    input.focus();
    fireEvent.compositionStart(input);
    inputValue(input, '고대ㅇ');
    await expect(input).toHaveValue('고대ㅇ');
    // Still composing: every row stays (10 shown of 12).
    await expect(bodyRows(canvasElement)).toBe(10);
    await expect(canvas.getByText('12종 · 전체 단계 · 교전 수 많은 순')).toBeVisible();
    inputValue(input, '고대의');
    fireEvent.compositionEnd(input);
    // Safari sends one more input with the same text after compositionend.
    inputValue(input, '고대의');
    await waitFor(() =>
      expect(canvas.getByText(/^\d+종 · 전체 단계/)).not.toHaveTextContent(/^12종/),
    );
    await expect(input).toHaveValue('고대의');
  },
};

/**
 * Waits until the 던전 단계 Select's popup has closed (its focus guards gone), so the a11y check
 * after play does not catch them half-way (aria-hidden-focus).
 */
const selectClosed = () =>
  waitFor(() => expect(document.querySelector('[data-base-ui-focus-guard]')).toBeNull());

/**
 * Two changes within 100 ms, before the page shows the first URL (던전 단계 3, then 4): both reach
 * the router and the last one wins (each change builds on the last one asked for, not on the URL
 * the page still shows).
 */
export const QuickChanges: Story = {
  render: () => <DungeonPageFilters />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { replace } = getRouter();
    replace.mockClear();
    // The mock router never shows a URL, so start and end with no requests left over (module
    // state shared by every story in this file).
    resetRequests();
    await userEvent.click(canvas.getByRole('combobox', { name: '던전 단계' }));
    await userEvent.click(await screen.findByRole('option', { name: '3단계' }));
    await userEvent.click(canvas.getByRole('combobox', { name: '던전 단계' }));
    await userEvent.click(await screen.findByRole('option', { name: '4단계' }));
    await expect(replace).toHaveBeenCalledTimes(2);
    const last = String(replace.mock.lastCall?.[0] ?? '');
    const params = new URLSearchParams(last.split('?')[1]);
    await expect(params.get('stage')).toBe('4');
    await expect(params.has('mapStage')).toBe(false);
    await selectClosed();
    resetRequests();
  },
};

/**
 * Table search, then the 던전 단계 within 300 ms: the table's address-bar write waits until the
 * stage's URL shows, so it lands on top of it and the stage is kept. (The mock router never shows
 * a URL; resetRequests stands in for "it showed".)
 */
export const TableWaitsForStage: Story = {
  render: () => (
    <div className="flex flex-col gap-ak-24">
      <DungeonPageFilters />
      <DungeonMonstersCard data={MONSTERS} dungeon="forest" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    resetRequests();
    // Start without a search an earlier story wrote to this frame's address.
    const start = new URLSearchParams(window.location.search);
    start.delete('monstersQ');
    window.history.replaceState(null, '', `${window.location.pathname}?${start.toString()}`);
    const canvas = within(canvasElement);
    const q = () => new URLSearchParams(window.location.search).get('monstersQ');
    await userEvent.type(searchBox(canvasElement), '고대');
    await userEvent.click(canvas.getByRole('combobox', { name: '던전 단계' }));
    await userEvent.click(await screen.findByRole('option', { name: '4단계' }));
    // Past the 300 ms: the stage is still on its way, so the table has not written.
    await new Promise((resolve) => {
      setTimeout(resolve, 500);
    });
    await expect(q()).toBeNull();
    resetRequests();
    await waitFor(() => expect(q()).toBe('고대'));
    await selectClosed();
  },
};

export const SectionError: Story = {
  render: () => (
    <DungeonSectionError
      section="players"
      error={{ kind: 'network', status: null, retryAfter: null }}
    />
  ),
  parameters: { design: { type: 'figma', url: `${FIGMA}306-1043` } },
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector('section');
    // The error keeps the section's Figma height (605, with B).
    await expect(section?.getBoundingClientRect().height).toBe(605);
    await expect(within(canvasElement).getByRole('button', { name: '다시 시도' })).toBeVisible();
  },
};

export const SectionSkeleton: Story = {
  render: () => <DungeonSectionSkeleton section="trend" />,
  parameters: { design: { type: 'figma', url: `${FIGMA}1105-6345` } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('section')?.getBoundingClientRect().height).toBe(495);
  },
};

/**
 * 사망 섹션 자리: under 2xl (1536) it holds 1503 (the rate chart above the 3×2 maps), from 2xl
 * the Figma 829, the same as the loaded two-period section at that width (CSS, so before
 * hydration too).
 */
export const DeathsSectionSkeleton: Story = {
  render: () => <DungeonSectionSkeleton section="deaths" />,
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector('section');
    const wide = window.matchMedia('(min-width: 96rem)').matches;
    await expect(section?.getBoundingClientRect().height).toBe(wide ? 829 : 1503);
  },
};

export const PageFilters: Story = {
  render: () => <DungeonPageFilters />,
  parameters: { design: { type: 'figma', url: `${FIGMA}1433-9435` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('combobox', { name: '던전 단계' })).toHaveTextContent(
      '전체 단계',
    );
    // Every condition at its default: 조건 초기화 is disabled.
    await expect(canvas.getByRole('button', { name: '조건 초기화' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
};

/**
 * 조건 초기화 clears the page's values and an old URL's section scopes and map stage, and keeps
 * both periods.
 */
export const PageFiltersReset: Story = {
  render: () => <DungeonPageFilters stage={3} />,
  parameters: {
    design: { type: 'figma', url: `${FIGMA}1433-9478` },
    nextjs: {
      appDirectory: true,
      navigation: {
        pathname: '/dungeons/forest',
        query: {
          to: '2026-11-29',
          days: '7',
          compareTo: '2026-11-08',
          compareDays: '7',
          stage: '3',
          playersScope: 'all',
          monstersScope: 'all',
          mapStage: '4',
        },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const { replace } = getRouter();
    replace.mockClear();
    resetRequests();
    await userEvent.click(within(canvasElement).getByRole('button', { name: '조건 초기화' }));
    await expect(replace).toHaveBeenCalledTimes(1);
    const params = new URLSearchParams(String(replace.mock.lastCall?.[0] ?? '').split('?')[1]);
    await expect(params.toString()).toBe('to=2026-11-29&days=7&compareTo=2026-11-08&compareDays=7');
    resetRequests();
  },
};

/**
 * An old URL with only a map stage (the 지도 단계 chips Figma dropped): ignored, so 조건 초기화
 * stays off; changing the 던전 단계 drops it too.
 */
export const PageFiltersOldMapStage: Story = {
  render: () => <DungeonPageFilters />,
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: {
        pathname: '/dungeons/forest',
        query: { to: '2026-11-29', days: '7', mapStage: '4', playersScope: 'all' },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('combobox', { name: '던전 단계' })).toHaveTextContent(
      '전체 단계',
    );
    await expect(canvas.getByRole('button', { name: '조건 초기화' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    const { replace } = getRouter();
    replace.mockClear();
    resetRequests();
    await userEvent.click(canvas.getByRole('combobox', { name: '던전 단계' }));
    await userEvent.click(await screen.findByRole('option', { name: '3단계' }));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    const params = new URLSearchParams(String(replace.mock.lastCall?.[0] ?? '').split('?')[1]);
    await expect(params.toString()).toBe('to=2026-11-29&days=7&stage=3');
    await selectClosed();
    resetRequests();
  },
};

/** A role and a grade the filters do not offer (a shared URL) read as 전체. */
export const MonstersUnknownFilter: Story = {
  render: () => <DungeonMonstersCard data={MONSTERS} dungeon="forest" />,
  parameters: {
    design: { type: 'figma', url: `${FIGMA}309-198` },
    nextjs: {
      appDirectory: true,
      navigation: {
        pathname: '/dungeons/forest',
        query: { monstersRole: 'foo', monstersGrade: 'toString', monstersSort: 'ttk' },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('combobox', { name: '역할' })).toHaveTextContent('역할 전체');
    await expect(canvas.getByRole('combobox', { name: '등급' })).toHaveTextContent('등급 전체');
    await expect(canvas.getByText('12종 · 전체 단계 · 처치 시간 긴 순')).toBeVisible();
  },
};

/**
 * The bars were drawn again for the svg's current width (#116): B's outline is that width less its
 * 1px line, and A's last segment ends at it (half a pixel in for an outlined "다음 없음").
 */
const drawnFor = (svg: Element, width: number) => {
  const outline = svg.querySelector('[data-part="compare-outline"]');
  if (outline) expect(Number(outline.getAttribute('width'))).toBeCloseTo(width - 1, 3);
  const aSegments = [...svg.querySelectorAll('[data-period="A"] [data-part="segment"]')];
  const last = aSegments.at(-1);
  if (last) {
    const end = Number(last.getAttribute('x')) + Number(last.getAttribute('width'));
    expect(Math.abs(end - width)).toBeLessThanOrEqual(0.5);
  }
};

/**
 * 입장한 플레이어 and 활동과 전투 흐름 (two-period 100% bars, Figma 1451:11206) on the 1280 · 1512 ·
 * 1536 · 1920 · 2560 screens (sections 1004 · 1236 · 1260 · 1644 · 2284, #115): in every chart the
 * bars start 64 in, the 89 runs-per-day column ends at the chart's right edge and the bars fill the
 * rest (1920: 64–700 of 789, as Figma); the lines between A and B end inside the bars; nothing
 * runs past the section, is cut or overlaps.
 */
export const ShareBarsWidths: Story = {
  name: '100% 막대 폭별(1280 · 1512 · 1536 · 1920 · 2560)',
  parameters: { a11y: WIDTHS_A11Y, design: { type: 'figma', url: `${FIGMA}1451-11206` } },
  render: () => (
    <div className="flex flex-col gap-ak-24">
      {[...SECTION_WIDTHS, { screen: 2560, className: 'w-571' }].map(
        ({ screen: width, className }) => (
          <div key={width} className="flex flex-col gap-ak-24">
            <div data-screen={`${width} players`} className={className}>
              <DungeonPlayersCard data={PLAYERS_B} />
            </div>
            <div data-screen={`${width} flow`} className={className}>
              <DungeonFlowCard data={FLOW_B} />
            </div>
          </div>
        ),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    await waitFor(() => {
      const frames = probeFrames(canvasElement);
      expect(frames).toHaveLength(10);
      expect(frames).toEqual(frames.map((frame) => ({ screen: frame.screen, issues: [] })));
      canvasElement.querySelectorAll('table[data-layout="compare"]').forEach((table) => {
        const box = table.getBoundingClientRect();
        const value = table.querySelector('td:last-child span[data-period="A"]');
        expect(Math.round((value?.getBoundingClientRect().right ?? 0) - box.right)).toBe(0);
        table.querySelectorAll('tbody svg').forEach((svg) => {
          const bar = svg.getBoundingClientRect();
          expect(bar.left - box.left).toBe(64);
          expect(bar.width).toBe(box.width - 64 - 89);
          drawnFor(svg, bar.width);
          svg.querySelectorAll('[data-part="boundary"]').forEach((line) => {
            expect(Number(line.getAttribute('x2'))).toBeLessThanOrEqual(bar.width);
          });
        });
      });
    });
    // 2560: the section 2284, each chart (2284 − 42 − 24) / 2 = 1109, the bars 956.
    const wide = canvasElement.querySelector('[data-screen="2560 players"]');
    await expect(wide?.querySelector('section')?.getBoundingClientRect().width).toBe(2284);
    await expect(
      wide?.querySelector('table[data-layout="compare"] tbody svg')?.getBoundingClientRect().width,
    ).toBe(956);
    // 1920: Figma 1451:11206, the chart 789 with the bars 636.
    const figma = canvasElement.querySelector(
      '[data-screen="1920 players"] table[data-layout="compare"]',
    );
    await expect(figma?.getBoundingClientRect().width).toBe(789);
    await expect(figma?.querySelector('tbody svg')?.getBoundingClientRect().width).toBe(636);
  },
};

/**
 * Every section with B on the 1280, 1512, 1536 and 1920 screens (sections 1004 · 1236 · 1260 ·
 * 1644; the story's viewport is under 2xl, so 사망 stacks as on 1280 and 1512, its 2xl layout is
 * DeathsTwoPeriodsWidths): nothing runs past its section, is cut, overlaps or scrolls (#89).
 */
export const SectionsWidths: Story = {
  name: '섹션 폭별(1280 · 1512 · 1536 · 1920)',
  // As MonstersTwoPeriods: the low-sample B changes keep their recorded contrast hold.
  parameters: {
    a11y: {
      config: {
        rules: [
          ...WIDTHS_A11Y.config.rules,
          { id: 'color-contrast', selector: '*:not([data-sample="low"])' },
        ],
      },
    },
  },
  render: () => (
    <div className="flex flex-col gap-ak-24">
      {SECTION_WIDTHS.map(({ screen: width, className }) => (
        <div key={width} className="flex flex-col gap-ak-24">
          {[
            ['trend', <DungeonTrendCard key="trend" data={TREND_B} />],
            ['players', <DungeonPlayersCard key="players" data={PLAYERS_B} />],
            ['flow', <DungeonFlowCard key="flow" data={FLOW_B} />],
            ['deaths', <DungeonDeathsCard key="deaths" data={DEATHS_B} />],
            ['monsters', <DungeonMonstersCard key="monsters" data={MONSTERS_B} dungeon="forest" />],
          ].map(([name, card]) => (
            <div
              key={`${width}-${String(name)}`}
              data-screen={`${width} ${String(name)}`}
              className={className}
            >
              {card}
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      if (canvasElement.querySelectorAll('svg.recharts-surface').length === 0) {
        throw new Error('no chart yet');
      }
    });
    await document.fonts.ready;
    // Charts measure their width after the first paint: wait until every frame is clean.
    await waitFor(() => {
      const frames = probeFrames(canvasElement);
      expect(frames).toHaveLength(SECTION_WIDTHS.length * 5);
      expect(frames).toEqual(frames.map((frame) => ({ screen: frame.screen, issues: [] })));
    });
  },
};

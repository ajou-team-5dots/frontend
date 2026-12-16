import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { probeTooltipText, tooltipOpen } from '../parts/chart-probes';
import { probeLayout } from '../parts/layout-probes';
import { pointerTooltipCheck } from '../parts/tooltip-play';

import { InlineTableBar, type InlineTableBarRow } from './inline-table-bar';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

/** The n-th value cell of a column (hover target), counting every line drawn. */
function cellOf(root: Element, column: string, n = 0) {
  const cell = root.querySelectorAll(`[data-tooltip-column="${column}"]`)[n];
  if (!cell) throw new Error(`${column} cell ${n} not found`);
  return cell;
}

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Fixed example values drawn in Figma 326:1832. Hit counts are not drawn: 근접 공격 has enough,
// 순간이동 공격 under 30 (its damage per hit reads "명중 적음(25번)"). The medians come from every
// kind.
const ROWS: InlineTableBarRow[] = [
  {
    key: 'melee',
    label: '근접 공격',
    casts: 1539,
    hits: 442,
    useShare: 49.3,
    damageShare: 91.3,
    hitRate: 28.7,
    hitRateNormal: 28.9,
    damagePerHit: 6.6,
    damagePerHitNormal: 7.4,
    normalFromAllKinds: true,
  },
  {
    key: 'blink',
    label: '순간이동 공격',
    casts: 1581,
    hits: 25,
    useShare: 50.7,
    damageShare: 8.7,
    hitRate: 1.6,
    hitRateNormal: 28.9,
    damagePerHit: 9.4,
    damagePerHitNormal: 7.4,
    normalFromAllKinds: true,
  },
];

// Single Figma component (no variants): one story for it, plus boundary stories. The default
// story passes the hit-rate track end read off the Figma bars (Figma 예시값: 50%); DefaultScale
// shows the built-in column scales.
const meta = {
  title: 'Charts/분포와 비교/표 속 미니 막대',
  component: InlineTableBar,
  args: {
    label: '공격 종류별 사용 · 피해 · 명중',
    rows: ROWS,
    hitRateMax: 50,
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1832` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InlineTableBar>;

export default meta;

type Story = StoryObj<typeof meta>;

const widthOf = (element: Element | null | undefined) =>
  Number(element?.getAttribute('width') ?? Number.NaN);

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('시전 1,539회')).toBeInTheDocument();
    await expect(await canvas.findByText('사용 49.3%')).toBeInTheDocument();
    await expect(await canvas.findByText('피해 91.3%')).toHaveClass('text-ak-label-s-strong');
    // Medians as the period table (#106): "중앙값 n%", no "· 모든 기술" and, every median being
    // of every kind, no "*"; the legend's tick is "동등급 중앙값".
    await expect(await canvas.findAllByText('중앙값 28.9%')).toHaveLength(2);
    await expect(canvas.queryByText(/모든 기술/)).toBeNull();
    await expect(canvas.queryByText('*')).toBeNull();
    await expect(canvas.getByText('동등급 중앙값')).toBeInTheDocument();
    await expect(canvas.queryByText(/비교 중앙값/)).toBeNull();
    // 순간이동 공격 has under 30 hits: "명중 적음(25번)", no bar, the track and median tick stay.
    await expect(await canvas.findByText('명중 적음(25번)')).toHaveClass('text-ak-text-secondary');
    const damage = canvasElement.querySelectorAll('svg[data-column="damage-per-hit"]');
    await expect(damage[1].querySelector('[data-part="bar"]')).toBeNull();
    await expect(damage[1].querySelector('[data-part="tick"]')).not.toBeNull();
    // Figma bars: hit 28.7 of 50 on 80 → 45.92; damage 6.6 of 10 (m6 nice top) → 52.8; the pair
    // 49.3% of 120 → 59.16, all 18 high on a track.
    const bar = (column: string) =>
      canvasElement.querySelector(`svg[data-column="${column}"] [data-part="bar"]`);
    await expect(widthOf(bar('hit-rate'))).toBeCloseTo(45.92, 2);
    await expect(widthOf(bar('damage-per-hit'))).toBeCloseTo(52.8, 2);
    await expect(bar('hit-rate')?.getAttribute('height')).toBe('18');
    const tracks = canvasElement.querySelectorAll('td svg [data-part="track"]');
    await expect(widthOf(tracks[0])).toBe(120);
    // Columns 170 / 230 / 160 / 140 at 700.
    const heads = [...canvasElement.querySelectorAll('thead th')].map(
      (head) => head.getBoundingClientRect().width,
    );
    await expect(heads).toEqual([170, 230, 160, 140]);
    // Each row is named by its attack (row header).
    await expect(await canvas.findByRole('rowheader', { name: /근접 공격/ })).toBeInTheDocument();
  },
};

// Default column scales: the rate column ends at 100%, the damage column at the m6 nice top 10.
export const DefaultScale: Story = {
  args: { hitRateMax: undefined },
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector('svg[data-column="hit-rate"] [data-part="bar"]');
    await expect(widthOf(bar)).toBeCloseTo(22.96, 2);
  },
};

// Boundary: an attack with under 30 casts and hits, and one without a comparison group.
export const LowSampleAndNoComparator: Story = {
  args: {
    rows: [
      { ...ROWS[0], hitRateNormal: null, damagePerHitNormal: null },
      { ...ROWS[1], casts: 24, hits: 3 },
    ],
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('시전 적음(24번)')).toBeInTheDocument();
    await expect(await canvas.findByText('명중 적음(3번)')).toBeInTheDocument();
    await expect(await canvas.findAllByText('비교 대상 없음')).toHaveLength(2);
  },
};

// Boundary: an attack that never hit: "맞힌 기록 없음" for the hit rate, "–" for the damage.
export const NoHits: Story = {
  args: {
    rows: [{ ...ROWS[1], hits: 0, hitRate: 0, damagePerHit: null }],
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('맞힌 기록 없음')).toHaveClass('text-ak-text-secondary');
    await expect(await canvas.findByText('–')).toHaveClass('text-ak-text-secondary');
    await expect(
      canvasElement.querySelector('[data-part="bar"][fill="var(--ak-viz-period-current)"]'),
    ).toBeNull();
  },
};

// Boundary: no data.
export const Empty: Story = {
  args: { rows: [] },
};

// Monster screen section (Figma 315:768, 1602 wide): layout="wide".
export const Wide: Story = {
  args: { layout: 'wide' },
  parameters: { design: { type: 'figma', url: `${FIGMA}315-768` } },
  decorators: [
    (Story) => (
      <div className="w-400">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const figure = canvasElement.querySelector('[role="figure"]');
    if (!figure) throw new Error('chart not found');
    const top = figure.querySelector('table')?.getBoundingClientRect().y ?? 0;
    const lines = [...figure.querySelectorAll('thead, tbody tr')].map((row) =>
      Math.round(row.getBoundingClientRect().bottom - top),
    );
    // Figma 315:768: the head's 1px line at 46 (so its box ends at 47). Its rows are 76 and 70
    // apart (Figma 오타 판단); here every row is 75 (16 + tick 26 + 6 + median 18 + 8 + line 1).
    await expect(lines[0]).toBe(47);
    await expect(lines[1] - lines[0]).toBe(75);
    const pair = figure.querySelector('tbody svg');
    await expect(pair?.getAttribute('width')).toBe('353');
    await expect(figure.querySelector('svg[data-column="hit-rate"]')?.getAttribute('width')).toBe(
      '192',
    );
  },
};

// Figma 1451:12595 (Chart / 기간 비교 / 표 속 미니 막대): A 11/23–11/29 and B 11/16–11/22, each
// with its own same-grade medians. Hit counts are not drawn: enough in both periods.
const ability = (
  key: string,
  label: string,
  [
    casts,
    useShare,
    damageShare,
    hitRate,
    hitRateNormal,
    damagePerHit,
    damagePerHitNormal,
  ]: number[],
): InlineTableBarRow => ({
  key,
  label,
  casts,
  hits: 300,
  useShare,
  damageShare,
  hitRate,
  hitRateNormal,
  damagePerHit,
  damagePerHitNormal,
});
const PERIOD_A: InlineTableBarRow[] = [
  ability('melee', '근접 공격', [1539, 49.3, 91.3, 28.7, 28.9, 6.6, 7.4]),
  ability('blink', '순간이동 공격', [1581, 50.7, 8.7, 3.4, 28.9, 4.9, 7.4]),
];
const PERIOD_B: InlineTableBarRow[] = [
  ability('melee', '근접 공격', [1204, 46.8, 88.4, 31.2, 30.4, 7.1, 7.8]),
  ability('blink', '순간이동 공격', [1368, 53.2, 11.6, 4.1, 30.4, 5.3, 7.8]),
];

export const Compare: Story = {
  args: { rows: PERIOD_A, compareRows: PERIOD_B, hitRateMax: undefined },
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-12595` } },
  decorators: [
    (Story) => (
      // Figma frame 1602 wide; w-400 (1600) is the nearest width.
      <div className="w-400">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('동등급 중앙값')).toBeInTheDocument();
    await expect(canvas.getByText('플레이어 최대 HP 중 % · 막대 끝 = 10%')).toBeInTheDocument();
    // A and B lines with their chips; the name spans both.
    await expect(canvas.getAllByText('A')).toHaveLength(2);
    await expect(canvas.getAllByText('B')).toHaveLength(2);
    const melee = canvas.getByText('근접 공격').closest('th');
    await expect(melee).toHaveAttribute('rowspan', '2');
    // Row: A line 30 under the row line, B 32 under A, the next line 30 under B (92).
    const lines = [...canvasElement.querySelectorAll('tbody tr')];
    const rowHeight =
      lines[1].getBoundingClientRect().bottom - lines[0].getBoundingClientRect().top;
    await expect(rowHeight).toBe(92);
    // Tracks 170 × 14; A use 49.3% → 83.81; B compare-fill with a compare-ink border.
    const aUse = lines[0].querySelector('svg[data-column="share"] [data-part="bar"]');
    const bUse = lines[1].querySelector<SVGRectElement>(
      'svg[data-column="share"] [data-part="bar"]',
    );
    if (!(aUse instanceof SVGRectElement) || !bUse) throw new Error('share bars not found');
    await expect(aUse.getBBox().width).toBeCloseTo(83.81, 2);
    await expect(aUse.getBBox().height).toBe(14);
    await expect(getComputedStyle(aUse).fill).toBe('rgb(58, 170, 166)');
    await expect(getComputedStyle(bUse).fill).toBe('rgb(235, 231, 225)');
    await expect(getComputedStyle(bUse).stroke).toBe('rgb(151, 145, 139)');
    // Values: A Label/S-Strong text/primary 13, B Body/S compare-text 14.
    const a = canvas.getByText('49.3%');
    const b = canvas.getByText('46.8%');
    await expect(getComputedStyle(a).fontSize).toBe('13px');
    await expect(getComputedStyle(a).fontWeight).toBe('700');
    await expect(getComputedStyle(b).fontSize).toBe('14px');
    await expect(getComputedStyle(b).color).toBe('rgb(109, 105, 100)');
    // Median tick 2 × 22 at 28.9% of 170 (Figma left edge 48.13), the value 8 right of the track.
    const hit = lines[0].querySelector('svg[data-column="hit-rate"]');
    const tick = hit?.querySelectorAll('[data-part="tick"] rect')[1];
    if (!(tick instanceof SVGRectElement)) throw new Error('tick not found');
    await expect(tick.getBBox().x).toBeCloseTo(48.13, 2);
    await expect(tick.getBBox().height).toBe(22);
    await expect(canvas.getAllByText('중앙값 28.9%')).toHaveLength(2);
    await expect(canvas.getAllByText('중앙값 30.4%')).toHaveLength(2);
    // Columns at Figma x: shares 353, hit rate 900, damage 1253 (of 1602; the story is 1600).
    const table = canvasElement.querySelector('table');
    const left = table?.getBoundingClientRect().left ?? 0;
    const heads = [...canvasElement.querySelectorAll('thead th')].map(
      (th) => th.getBoundingClientRect().left - left,
    );
    await expect(heads[2]).toBeCloseTo(353, 0);
    const scale = 1600 / 1602;
    await expect(heads[3]).toBeCloseTo(353 + 547 * scale, 0);
    await expect(heads[4]).toBeCloseTo(353 + (547 + 353) * scale, 0);
  },
};

// An ability not used in B (SCREEN_API_GUIDE.md: use 0, hit 0, null rates and B shares that may
// be 0 or null): its B line reads "–" with no bar where there is no value.
export const CompareUnused: Story = {
  args: {
    rows: PERIOD_A,
    compareRows: [
      {
        ...PERIOD_B[0],
        casts: 0,
        hits: 0,
        useShare: null,
        damageShare: 0,
        hitRate: null,
        damagePerHit: null,
      },
      PERIOD_B[1],
    ],
    hitRateMax: undefined,
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-12595` } },
  decorators: Compare.decorators,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('시전 0회')).toBeInTheDocument();
    const unused = canvasElement.querySelectorAll('tbody tr')[1];
    // Use share null, hit rate null, damage per hit null: three "–", no bars there.
    await expect(
      [...unused.querySelectorAll('span')].filter((span) => span.textContent === '–'),
    ).toHaveLength(3);
    await expect(unused.querySelector('svg[data-column="hit-rate"] [data-part="bar"]')).toBeNull();
    await expect(unused.querySelector('svg[data-column="share"] [data-part="bar"]')).toBeNull();
  },
};

// Defensive: B pairs with A by ability key. B rows in the other order are dropped: A lines only,
// no chips.
export const CompareMismatch: Story = {
  args: { rows: PERIOD_A, compareRows: [...PERIOD_B].reverse(), hitRateMax: undefined },
  parameters: { design: { type: 'figma', url: `${FIGMA}1451-12595` } },
  decorators: Compare.decorators,
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('tbody tr[data-period="B"]')).toHaveLength(0);
    await expect(canvasElement.querySelector('[data-slot="period-chip"]')).toBeNull();
  },
};

/** The same table instance with B, then without (the period changed): B goes and comes back. */
function PeriodSwitch() {
  const [withB, setWithB] = useState(true);
  return (
    <div className="flex flex-col gap-ak-12">
      <button type="button" onClick={() => setWithB((on) => !on)}>
        기간 바꾸기
      </button>
      {/* The 1280 screen's table: section 1004 less 2 × 20 padding and the 1 borders. */}
      <div data-frame className="w-240.5">
        <InlineTableBar
          label="공격 종류별 사용 · 피해 · 명중"
          rows={PERIOD_A}
          compareRows={withB ? PERIOD_B : null}
          layout="wide"
        />
      </div>
    </div>
  );
}

// #97 review: the wide table that appears when B goes is measured too (a callback ref), so it
// fits the 1280 width instead of falling back to Figma's 1602 tracks.
export const PeriodSwitchAt1280: Story = {
  name: 'B 있음 → 없음 → 있음(1280)',
  render: () => <PeriodSwitch />,
  decorators: [(Story) => <Story />],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const frame = canvasElement.querySelector('[data-frame]');
    if (!frame) throw new Error('frame not found');
    const clean = () => waitFor(() => expect(probeLayout(frame)).toEqual([]));
    await expect(canvas.getAllByText('B')).toHaveLength(2);
    await clean();
    await userEvent.click(canvas.getByRole('button', { name: '기간 바꾸기' }));
    await expect(canvas.queryAllByText('B')).toHaveLength(0);
    await waitFor(() =>
      expect(Number(frame.querySelector('tbody svg')?.getAttribute('width'))).toBeLessThan(353),
    );
    await clean();
    await userEvent.click(canvas.getByRole('button', { name: '기간 바꾸기' }));
    await expect(canvas.getAllByText('B')).toHaveLength(2);
    await clean();
  },
};

// One period, mixed medians (#106): only the every-kind row's medians get "*", read as
// "(모든 기술 중앙값)" by screen readers.
export const MixedMedians: Story = {
  args: {
    rows: ROWS.map((row, i) => ({ ...row, normalFromAllKinds: i === 0 })),
  },
  play: async ({ canvasElement }) => {
    const lines = [...canvasElement.querySelectorAll('tbody tr')];
    const stars = (line: Element) =>
      [...line.querySelectorAll('span')].filter((span) => span.textContent === '*');
    await expect(stars(lines[0])).toHaveLength(2);
    await expect(stars(lines[1])).toHaveLength(0);
    stars(lines[0]).forEach((star) => {
      expect(star).toHaveAttribute('aria-hidden', 'true');
      expect(star.parentElement?.textContent).toMatch(/^중앙값 \d+\.\d%\* \(모든 기술 중앙값\)$/);
    });
  },
};

// Hover (Figma Tooltip Type=Data by the pointer): a cell's values as the table writes them, with
// the casts or hits behind them and the same-grade median (every kind here).
export const TooltipHover: Story = {
  play: async ({ canvasElement }) => {
    await expectPointerTooltip(canvasElement, cellOf(canvasElement, 'share'), {
      fx: 0.3,
      rows: ['사용 비중', '피해 비중'],
    });
    await expect(probeTooltipText(canvasElement)).toEqual({
      title: '근접 공격 · 사용 · 피해 비중',
      rows: [
        ['사용 비중', '49.3% · 시전 1,539회'],
        ['피해 비중', '91.3%'],
      ],
    });
    await expectPointerTooltip(canvasElement, cellOf(canvasElement, 'hit-rate'), { fx: 0.3 });
    await waitFor(() =>
      expect(probeTooltipText(canvasElement)).toEqual({
        title: '근접 공격 · 명중률',
        rows: [
          ['명중률', '28.7% · 시전 1,539회'],
          ['동등급 중앙값', '28.9% (모든 기술)'],
        ],
      }),
    );
    // Under 30 hits: the table's note in place of the value.
    await expectPointerTooltip(canvasElement, cellOf(canvasElement, 'damage-per-hit', 1), {
      fx: 0.3,
      side: 'left',
    });
    await waitFor(() =>
      expect(probeTooltipText(canvasElement).rows[0]).toEqual([
        '맞은 한 번의 피해',
        '명중 적음(25번)',
      ]),
    );
  },
};

// Keyboard: the table is one tab stop; focus opens the first cell, → steps through the cells row
// by row, Escape closes.
export const TooltipKeyboard: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    await waitFor(() =>
      expect(probeTooltipText(canvasElement).title).toBe('근접 공격 · 사용 · 피해 비중'),
    );
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    await waitFor(() =>
      expect(probeTooltipText(canvasElement).title).toBe('순간이동 공격 · 사용 · 피해 비중'),
    );
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(tooltipOpen(canvasElement)).toBe(false));
  },
};

// Hover with B: A's then B's value and median, whichever line the pointer is on.
export const CompareTooltipHover: Story = {
  ...Compare,
  play: async ({ canvasElement }) => {
    // B's line of 근접 공격 (the second hit-rate cell).
    await expectPointerTooltip(canvasElement, cellOf(canvasElement, 'hit-rate', 1), {
      fx: 0.3,
      rows: [
        '명중률 · 조회 A',
        '명중률 · 비교 B',
        '동등급 중앙값 · 조회 A',
        '동등급 중앙값 · 비교 B',
      ],
    });
    await expect(probeTooltipText(canvasElement)).toEqual({
      title: '근접 공격 · 명중률',
      rows: [
        ['명중률 · 조회 A', '28.7% · 시전 1,539회'],
        ['명중률 · 비교 B', '31.2% · 시전 1,204회'],
        ['동등급 중앙값 · 조회 A', '28.9%'],
        ['동등급 중앙값 · 비교 B', '30.4%'],
      ],
    });
  },
};

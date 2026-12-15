import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { probeFrames, SECTION_WIDTHS, WIDTHS_A11Y } from '@/components/charts/parts/layout-probes';

import { STORY_OUTCOMES, STORY_OUTCOMES_COMPARE } from './monster-story-data';
import { COLLIDING_OUTCOMES } from './monster-collision-story-data';
import { OutcomesSection } from './outcomes-section';

import { MONSTER_SECTIONS } from './monster-layout';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma Section · 전투 결과와 최근 변화 (309:268): the frame (A and B), A only when B has no
// record (비교 기록 없음 1073:18033), plus a boundary.
const meta = {
  title: 'Monster/Section · 전투 결과와 최근 변화',
  component: OutcomesSection,
  args: { data: STORY_OUTCOMES_COMPARE },
  parameters: {
    nextjs: { appDirectory: true },
    design: { type: 'figma', url: `${FIGMA}309-268` },
  },
  decorators: [
    (Story) => (
      <div className="w-411 pb-ak-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof OutcomesSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByText('조회 기간 중 패치 없음 · 비교 기간 11/17 패치: 레벨 상한 500'),
    ).toBeInTheDocument();
    await expect(
      canvas.getByText(
        '날짜별(가로축 위 조회 A · 아래 비교 B) · 100교전당 사망 = 그날 플레이어 사망 ÷ 그날 교전 × 100',
      ),
    ).toBeInTheDocument();
    await expect(canvasElement.querySelector('[data-slot="no-record-notice"]')).toBeNull();
    // B in every chart: the dashed line, the B histogram text, the B end values.
    await expect(await canvas.findByText('비교 B · 11/17 패치')).toBeInTheDocument();
    await expect(canvas.getByText('B 971회 · 중앙값 1.7초')).toBeInTheDocument();
    // The duration axis is fixed 0–100% on both rows (Figma 1451:11623).
    const histogram = canvasElement.querySelector('[aria-label="처치 여부별 교전 지속 시간"]');
    await expect(
      [...(histogram?.querySelectorAll('text') ?? [])].filter((t) => t.textContent === '100%'),
    ).toHaveLength(2);
    await expect(await canvas.findByText('55.4% · 36회')).toBeInTheDocument();
    await expect(
      canvas.getByText('미처치 교전 = 100% · 조회 A 52회 · 비교 B 65회'),
    ).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: '판정 순서' })).toBeInTheDocument();
    await expect(canvasElement.querySelectorAll('[data-period="B"]').length).toBeGreaterThan(0);
    // Figma 309:268 with A and B: 1051 (legend to plot 12, the annotated plot 388).
    await expect(canvasElement.querySelector('section')?.getBoundingClientRect().height).toBe(
      MONSTER_SECTIONS.outcomes.height,
    );
  },
};

// B has no record: the notice under the header, each chart A only (no B legend, line or bars).
export const WithoutCompare: Story = {
  args: { data: STORY_OUTCOMES },
  parameters: { design: { type: 'figma', url: `${FIGMA}1073-18033` } },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByText('비교 기간(B)의 기록이 없어 조회 기간(A)만 보여 줍니다.'),
    ).toBeInTheDocument();
    await expect(canvas.getByText('조회 기간 중 패치 없음')).toBeInTheDocument();
    await expect(await canvas.findByText('67.3% · 35회')).toBeInTheDocument();
    await expect(canvas.getByText('미처치 교전 52회 = 100% · 조회 기간 7일')).toBeInTheDocument();
    await expect(canvas.getByText('A 1,210회 · 중앙값 1.4초')).toBeInTheDocument();
    await expect(canvas.queryByText(/^B /)).toBeNull();
    await expect(canvas.queryByText(/A 실선 · B 점선/)).toBeNull();
    await expect(canvasElement.querySelector('[data-period="B"]')).toBeNull();
  },
};

// Boundary: every encounter was killed in both periods, so there is nothing to split by how it
// ended.
export const AllKilled: Story = {
  args: {
    data: {
      ...STORY_OUTCOMES_COMPARE,
      durationRows: STORY_OUTCOMES_COMPARE.durationRows.map((row) =>
        row.key === 'unkilled'
          ? {
              ...row,
              current: { count: 0, median: null, pct: row.current.pct.map(() => 0) },
              compare: null,
            }
          : row,
      ),
      unkilledEnd: [],
      unkilledCount: 0,
      compareUnkilledCount: 0,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('처치하지 못한 교전이 없습니다')).toBeInTheDocument();
    await expect(canvas.getByText('A 0회 · 중앙값 –')).toBeInTheDocument();
  },
};

const WIDTH_CASES = [
  ['A와 B', STORY_OUTCOMES_COMPARE],
  ['겹치던 값', COLLIDING_OUTCOMES],
  ['A만', STORY_OUTCOMES],
] as const;

// The section on the 1280, 1512, 1536 and 1920 screens, with the values whose labels collided
// on production (지속 시간 A 19% · B 20%처럼 붙은 값): nothing runs past the section, is cut, overlaps or scrolls
// (#89).
export const Widths: Story = {
  name: '폭별(1280 · 1512 · 1536 · 1920)',
  parameters: { a11y: WIDTHS_A11Y },
  render: () => (
    <div className="flex flex-col gap-ak-24">
      {SECTION_WIDTHS.flatMap(({ screen, className }) =>
        WIDTH_CASES.map(([caseName, data]) => (
          <div
            key={`${screen}-${caseName}`}
            data-screen={`${screen} ${caseName}`}
            className={className}
          >
            <OutcomesSection data={data} />
          </div>
        )),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    // Charts measure their width after the first paint.
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    const frames = probeFrames(canvasElement);
    await expect(frames).toHaveLength(SECTION_WIDTHS.length * WIDTH_CASES.length);
    await expect(frames).toEqual(frames.map(({ screen }) => ({ screen, issues: [] })));
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { getRouter } from '@storybook/nextjs-vite/navigation.mock';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { resetRequests } from '@/lib/url-requests';

import { probeFrames, SECTION_WIDTHS, WIDTHS_A11Y } from '@/components/charts/parts/layout-probes';

import { STORY_READINESS, STORY_READINESS_COMPARE } from './monster-story-data';
import { COLLIDING_READINESS } from './monster-collision-story-data';
import { ReadinessSection } from './readiness-section';

import { MONSTER_SECTIONS } from './monster-layout';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma Section · 플레이어의 준비 상태와 전투 결과 (309:294): the frame (A and B), A only when B
// has no record (비교 기록 없음 1073:18033), plus a boundary.
const meta = {
  title: 'Monster/Section · 플레이어의 준비 상태와 전투 결과',
  component: ReadinessSection,
  args: { data: STORY_READINESS_COMPARE, placeLabel: '모든 장소 · 전체 단계' },
  parameters: {
    nextjs: { appDirectory: true },
    design: { type: 'figma', url: `${FIGMA}309-294` },
  },
  decorators: [
    (Story) => (
      <div className="w-411 pb-ak-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ReadinessSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    // Figma 980:13054 (no "조회 기간 7일": the periods are in the page header).
    await expect(
      canvas.getByText(
        '무기별 전투 결과 · 모든 장소 · 전체 단계 · 무기 = 교전 때 든 무기 등급(11/16 아이템 정의)',
      ),
    ).toBeInTheDocument();
    // Figma 315:573 legend; "A 전체" lines in the A color.
    await expect(canvas.getByText('조회 A 전체')).toBeInTheDocument();
    // Figma 315:578: the hatched swatch in viz/axis/label.
    const lowSample = canvas.getByText('표본 부족(교전 30회 미만)').querySelector('svg, span');
    await expect(getComputedStyle(lowSample ?? document.body).color).toBe('rgb(69, 101, 101)');
    await expect(await canvas.findByText('A 전체 95.9%')).toBeInTheDocument();
    // Paired values: no 회/일 (the subtitle names it), % and 초 kept (Figma 315:587 · 315:667).
    await expect(canvas.getByText('무기별 교전 횟수(회/일)')).toBeInTheDocument();
    await expect(await canvas.findByText('63.6')).toBeInTheDocument();
    // Figma 315:591 Plot 250: the top grid 18 under the plot top (Figma rect 18–19).
    const chart = canvasElement.querySelector('[aria-label="무기별 교전 수"]');
    const plot = chart?.parentElement;
    const grid = [...(chart?.querySelectorAll('[data-chart-line="grid"]') ?? [])].map(
      (line) => line.getBoundingClientRect().top,
    );
    if (!plot || grid.length === 0) throw new Error('plot not found');
    // (The 1px line is drawn on the half pixel under its value, 18.5–19.5.)
    await expect(Math.min(...grid) - plot.getBoundingClientRect().top).toBe(18.5);
    await expect(plot.getBoundingClientRect().height).toBe(250);
    await expect(await canvas.findByText('93.4%')).toBeInTheDocument();
    await expect(await canvas.findByText('3.4초')).toBeInTheDocument();
    await expect(canvas.getByText(/'<5명'/)).toBeInTheDocument();
    await expect(canvasElement.querySelector('[data-slot="no-record-notice"]')).toBeNull();
    // Figma 968:12115, then the backend's fewer-than-5 rule (#109).
    await expect(
      canvas.getByText(
        /^가로축 아래 숫자 = 그 기준으로 교전한 서로 다른 플레이어 수\(기간 전체, 왼쪽 A · 오른쪽 B\) · – = 그 기간에 교전 없음 · 5명 미만은 숫자 대신/,
      ),
    ).toBeInTheDocument();
    // The loading and error boxes keep this height (MONSTER_SECTIONS, A and B measured).
    await expect(canvasElement.querySelector('section')?.getBoundingClientRect().height).toBe(
      MONSTER_SECTIONS.readiness.height,
    );
  },
};

// B has no record: the notice right under the header (before 플레이어 조건), A only with the
// dashed overall line; no B bars, values or players.
export const WithoutCompare: Story = {
  args: { data: STORY_READINESS },
  parameters: { design: { type: 'figma', url: `${FIGMA}1073-18033` } },
  play: async ({ canvas, canvasElement }) => {
    const notice = canvasElement.querySelector('[data-slot="no-record-notice"]');
    await expect(notice?.parentElement?.firstElementChild).toBe(notice);
    await expect(
      canvas.getByText(
        '무기별 전투 결과 · 모든 장소 · 전체 단계 · 조회 기간 7일 · 무기 = 교전 때 든 무기 등급(11/16 아이템 정의)',
      ),
    ).toBeInTheDocument();
    await expect(await canvas.findByText('전체 95.9%')).toBeInTheDocument();
    await expect(await canvas.findByText('63.6회/일')).toBeInTheDocument();
    await expect(canvas.queryByText('조회 A 전체')).toBeNull();
    await expect(canvasElement.querySelector('[data-period="B"]')).toBeNull();
  },
};

// Boundary: no encounter in any band.
export const NoEncounters: Story = {
  args: { data: { ...STORY_READINESS, empty: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('이 기간에 교전 기록이 없습니다')).toBeInTheDocument();
  },
};

const WIDTH_CASES = [
  ['A와 B', STORY_READINESS_COMPARE],
  ['겹치던 값', COLLIDING_READINESS],
  ['A만', STORY_READINESS],
] as const;

// The section on the 1280, 1512, 1536 and 1920 screens, with the values whose labels collided
// on production (처치율 A 98.5 · B 92.9처럼 붙은 값과 「<5명」 「0명」): nothing runs past the section, is cut, overlaps or scrolls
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
            <ReadinessSection data={data} placeLabel="모든 장소 · 전체 단계" />
          </div>
        )),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    // Charts measure their width after the first paint: wait until every frame is clean.
    await waitFor(() => {
      const frames = probeFrames(canvasElement);
      expect(frames).toHaveLength(SECTION_WIDTHS.length * WIDTH_CASES.length);
      expect(frames).toEqual(frames.map(({ screen }) => ({ screen, issues: [] })));
    });
  },
};

// 플레이어 조건 defaults to 레벨 (#109): picking 레벨 takes readinessBy out of the URL (the default
// is never written), picking another writes it.
export const DefaultByLevel: Story = {
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: { pathname: '/monsters/small_zombie', query: { readinessBy: 'weapon' } },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { replace } = getRouter();
    replace.mockClear();
    // The mock router never shows a URL, so start and end with no requests left over.
    resetRequests();
    const lastParams = () =>
      new URLSearchParams(String(replace.mock.lastCall?.[0] ?? '').split('?')[1]);
    await userEvent.click(canvas.getByRole('button', { name: '레벨' }));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    await expect(lastParams().has('readinessBy')).toBe(false);
    await userEvent.click(canvas.getByRole('button', { name: '방어구' }));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(2));
    await expect(lastParams().get('readinessBy')).toBe('armor');
    resetRequests();
  },
};

/** Section widths of the 1280 · 1512 · 1920 · 2560 screens (and 1536), Tailwind w-n = n × 4. */
const HEADER_WIDTHS = [...SECTION_WIDTHS, { screen: 2560, className: 'w-571' }] as const;

// 플레이어 조건 in the header (#109; Figma Card Header Action=Segmented + Show action label,
// 309:296): on the title's row at the right end, the label 8 before the control, at every screen
// from 1280 to 2560, with and without B. It used to be a field row under the header, on the left.
export const HeaderControl: Story = {
  parameters: { a11y: WIDTHS_A11Y },
  render: () => (
    <div className="flex flex-col gap-ak-24">
      {HEADER_WIDTHS.flatMap(({ screen, className }) =>
        [STORY_READINESS_COMPARE, STORY_READINESS].map((data) => (
          <div key={`${screen}-${data.compareCharts ? 'AB' : 'A'}`} className={className}>
            <ReadinessSection data={data} placeLabel="모든 장소 · 전체 단계" />
          </div>
        )),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const sections = [...canvasElement.querySelectorAll('section')];
    await expect(sections).toHaveLength(HEADER_WIDTHS.length * 2);
    sections.forEach((section) => {
      const box = section.getBoundingClientRect();
      const title = section.querySelector('h2')?.getBoundingClientRect();
      const label = [...section.querySelectorAll('span')]
        .find((span) => span.textContent === '플레이어 조건')
        ?.getBoundingClientRect();
      const control = within(section)
        .getByRole('button', { name: '레벨' })
        .parentElement?.getBoundingClientRect();
      if (!title || !label || !control) throw new Error('header parts not found');
      // Same row as the title (Figma header 60: control 36 from the top, title 36).
      expect(control.top).toBeLessThan(title.bottom);
      expect(Math.abs(control.top - (box.top + 21))).toBeLessThanOrEqual(0.5);
      // Right end: 20 padding + 1 border (Figma x 21 … 1623 of 1644).
      expect(Math.abs(box.right - 21 - control.right)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(control.left - 8 - label.right)).toBeLessThanOrEqual(0.5);
      expect(
        Math.abs(label.top + label.height / 2 - (control.top + control.height / 2)),
      ).toBeLessThanOrEqual(0.5);
    });
    // Figma 309:294: 887 with A and B (no field row).
    await expect(sections[6].getBoundingClientRect().height).toBe(
      MONSTER_SECTIONS.readiness.height,
    );
  },
};

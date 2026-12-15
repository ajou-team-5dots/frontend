import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { probeLayout, SECTION_WIDTHS, WIDTHS_A11Y } from '@/components/charts/parts/layout-probes';

import type { MonsterAbilitiesData } from '@/server/data/monster-transform';

import { AbilitiesSection } from './abilities-section';
import { STORY_ABILITIES, STORY_ABILITIES_COMPARE } from './monster-story-data';

import { MONSTER_SECTIONS } from './monster-layout';

/** Figma 309:313 Card Footnote, and with its last clause (some median of every kind). */
const FOOTNOTE =
  '명중률 = 플레이어를 맞힌 시전 ÷ 시전 · 맞은 한 번의 피해 = 맞힌 시전 한 번에 받은 피해 ÷ 플레이어 최대 HP의 평균';
const FOOTNOTE_ALL_KINDS = `${FOOTNOTE} · 같은 종류 기술이 3개 미만이라 모든 기술의 중앙값을 씀`;
/**
 * A table mixing same-kind and every-kind medians: the clause explains the cells' "*" (#106). On
 * screen "* = …"; screen readers skip the star and read "(모든 기술 중앙값) 표시 = …" (#107).
 */
const MIXED_CLAUSE = '같은 종류 기술이 3개 미만이라 모든 기술의 중앙값을 씀';
const FOOTNOTE_MIXED_SEEN = `${FOOTNOTE} · * = ${MIXED_CLAUSE}`;
const FOOTNOTE_MIXED_READ = `${FOOTNOTE} · (모든 기술 중앙값) 표시 = ${MIXED_CLAUSE}`;

/** The footnote's text as seen (no sr-only) and as read (no aria-hidden). */
function footnoteTexts(root: Element) {
  const note = root.querySelector('[data-slot="card-footnote"] p');
  if (!note) throw new Error('footnote not found');
  const without = (selector: string) => {
    const copy = note.cloneNode(true) as Element;
    copy.querySelectorAll(selector).forEach((el) => el.remove());
    return copy.textContent;
  };
  return { seen: without('.sr-only'), read: without('[aria-hidden]') };
}

/** The "*" marks drawn in the table's cells (each hidden from screen readers). */
const starsIn = (root: Element) =>
  [...root.querySelectorAll('td span')].filter((span) => span.textContent === '*');

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma Section · 공격 패턴별 부담 (309:313): the frame (A and B), A only when B has no record
// (비교 기록 없음 1073:18033), plus a boundary.
const meta = {
  title: 'Monster/Section · 공격 패턴별 부담',
  component: AbilitiesSection,
  args: { data: STORY_ABILITIES_COMPARE },
  parameters: {
    nextjs: { appDirectory: true },
    design: { type: 'figma', url: `${FIGMA}309-313` },
  },
  decorators: [
    (Story) => (
      <div className="w-411 pb-ak-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AbilitiesSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('근접 공격')).toBeInTheDocument();
    await expect(canvas.getByText(/^동등급 중앙값 = 같은 기간/)).toBeInTheDocument();
    // A and B lines with their chips and values (Figma 1451:12595).
    await expect(canvas.getAllByText('B')).toHaveLength(2);
    await expect(canvas.getByText('49.3%')).toBeInTheDocument();
    await expect(canvas.getByText('46.8%')).toBeInTheDocument();
    await expect(canvas.getByText('시전 1,204회')).toBeInTheDocument();
    await expect(canvasElement.querySelector('[data-slot="no-record-notice"]')).toBeNull();
    // These medians are of every kind: the cells read "중앙값 n%" only (Figma 309:313) and the
    // footnote says so; the tracks keep Figma's 170 and the section Figma's 494.
    const hit = canvasElement.querySelector('svg[data-column="hit-rate"]');
    await expect(hit?.getAttribute('width')).toBe('170');
    await expect(canvas.queryByText(/모든 기술$/)).toBeNull();
    await expect(canvas.getAllByText(/^중앙값 \d+\.\d%$/).length).toBeGreaterThan(0);
    await expect(canvas.getByText(FOOTNOTE_ALL_KINDS)).toBeInTheDocument();
    // Every median is of every kind: no "*" (the footnote says it for all of them).
    await expect(starsIn(canvasElement)).toHaveLength(0);
    await expect(canvasElement.querySelector('section')?.getBoundingClientRect().height).toBe(
      MONSTER_SECTIONS.abilities.height,
    );
  },
};

// Figma 1451:12595's B lines: medians of the same kind, so the footnote has no last clause; the
// section is Figma's height, the one its loading and error boxes keep.
const SAME_KIND = (rows: MonsterAbilitiesData['rows']) =>
  rows.map((row) => ({ ...row, normalFromAllKinds: false }));

export const FigmaExample: Story = {
  args: {
    data: {
      ...STORY_ABILITIES_COMPARE,
      rows: SAME_KIND(STORY_ABILITIES_COMPARE.rows),
      compareRows: SAME_KIND(STORY_ABILITIES_COMPARE.compareRows ?? []),
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText(FOOTNOTE)).toBeInTheDocument();
    await expect(starsIn(canvasElement)).toHaveLength(0);
    await expect(canvasElement.querySelector('section')?.getBoundingClientRect().height).toBe(
      MONSTER_SECTIONS.abilities.height,
    );
  },
};

// Mixed like cindermaw_stage_1–4 (A and B 12 days): the first ability's median is of every kind,
// the second's of its own kind. Only the first ability's cells (A and B lines) get "*", read as
// "(모든 기술 중앙값)", and the footnote explains the mark.
const MIXED = (rows: MonsterAbilitiesData['rows']) =>
  rows.map((row, i) => ({ ...row, normalFromAllKinds: i === 0 }));

export const MixedMedians: Story = {
  args: {
    data: {
      ...STORY_ABILITIES_COMPARE,
      rows: MIXED(STORY_ABILITIES_COMPARE.rows),
      compareRows: MIXED(STORY_ABILITIES_COMPARE.compareRows ?? []),
    },
  },
  play: async ({ canvasElement }) => {
    await expect(footnoteTexts(canvasElement)).toEqual({
      seen: FOOTNOTE_MIXED_SEEN,
      read: FOOTNOTE_MIXED_READ,
    });
    await expect(
      canvasElement.querySelector('[data-slot="card-footnote"] p [aria-hidden]')?.textContent,
    ).toBe('*');
    const lines = [...canvasElement.querySelectorAll('tbody tr')];
    const stars = starsIn(canvasElement);
    // Hit rate and damage, on the A and B lines of the first ability only.
    await expect(stars).toHaveLength(4);
    stars.forEach((star) => {
      const line = lines.indexOf(star.closest('tr') as HTMLTableRowElement);
      expect(line === 0 || line === 1).toBe(true);
      expect(star).toHaveAttribute('aria-hidden', 'true');
      expect(star.parentElement?.textContent).toMatch(/^중앙값 \d+\.\d%\* \(모든 기술 중앙값\)$/);
      expect(star.nextElementSibling).toHaveClass('sr-only');
    });
    // The second ability's medians are plain.
    await expect(starsIn(lines[2])).toHaveLength(0);
    await expect(starsIn(lines[3])).toHaveLength(0);
  },
};

// A B row of another ability (its key does not match) is not drawn, so it does not count: its
// every-kind median once made this same-kind table "mixed" in the footnote (#107 review).
export const StrayCompareRow: Story = {
  args: {
    data: {
      ...STORY_ABILITIES_COMPARE,
      rows: SAME_KIND(STORY_ABILITIES_COMPARE.rows),
      compareRows: SAME_KIND(STORY_ABILITIES_COMPARE.compareRows ?? []).map((row, i) =>
        i === 0 ? { ...row, key: 'other_ability', normalFromAllKinds: true } : row,
      ),
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText(FOOTNOTE)).toBeInTheDocument();
    await expect(starsIn(canvasElement)).toHaveLength(0);
    // The first ability has no B line; the second has its own.
    await expect(canvasElement.querySelectorAll('[data-period="B"]').length).toBeGreaterThan(0);
  },
};

// B has no record: the notice, then the single-period table (no chips, no B lines).
export const WithoutCompare: Story = {
  args: { data: STORY_ABILITIES },
  parameters: { design: { type: 'figma', url: `${FIGMA}1073-18033` } },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByText('비교 기간(B)의 기록이 없어 조회 기간(A)만 보여 줍니다.'),
    ).toBeInTheDocument();
    await expect(canvas.getByText('피해 91.3%')).toBeInTheDocument();
    await expect(canvasElement.querySelector('[data-slot="period-chip"]')).toBeNull();
    await expect(canvasElement.querySelector('[data-period="B"]')).toBeNull();
    // Worded as the period table (#106): "동등급 중앙값" line and legend, "중앙값 n%" cells with no
    // "모든 기술" tail, Figma's footnote (every median here is of every kind, so no "*").
    await expect(
      canvas.getByText(/^동등급 중앙값 = 같은 기간, .* · 조회 기간 \d+일$/),
    ).toBeInTheDocument();
    await expect(canvas.getByText('동등급 중앙값')).toBeInTheDocument();
    await expect(canvas.queryByText(/비교 중앙값/)).toBeNull();
    await expect(canvas.queryByText(/모든 기술$/)).toBeNull();
    await expect(canvas.getAllByText(/^중앙값 \d+\.\d%$/).length).toBeGreaterThan(0);
    await expect(starsIn(canvasElement)).toHaveLength(0);
    await expect(canvas.getByText(FOOTNOTE_ALL_KINDS)).toBeInTheDocument();
  },
};

// Boundary: no attack in the period.
export const NoAttacks: Story = {
  args: { data: { ...STORY_ABILITIES_COMPARE, rows: [], compareRows: [] } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('이 기간에 공격 기록이 없습니다')).toBeInTheDocument();
    // No median shown, so no "모든 기술" clause either.
    await expect(canvas.getByText(FOOTNOTE)).toBeInTheDocument();
  },
};

// Production's rift_stalker_strong (12-15): B's 순간이동 공격 with 25 hits reads "명중 적음(25번)"
// beside "중앙값 7.4%", the longest text of a rate column.
const LOW_HITS_COMPARE: MonsterAbilitiesData = {
  ...STORY_ABILITIES_COMPARE,
  compareRows:
    STORY_ABILITIES_COMPARE.compareRows?.map((row, i) =>
      i === 1
        ? { ...row, hits: 25, normalFromAllKinds: true }
        : { ...row, normalFromAllKinds: true },
    ) ?? null,
};

const WIDTH_CASES = [
  ['A와 B', STORY_ABILITIES_COMPARE],
  ['명중 적음', LOW_HITS_COMPARE],
  ['A만', STORY_ABILITIES],
] as const;

// The section on the 1280, 1512, 1536 and 1920 screens, with B and without: nothing runs past
// the section, is cut, overlaps or scrolls (#89; the tracks give way to the columns).
export const Widths: Story = {
  name: '폭별(1280 · 1512 · 1536 · 1920)',
  parameters: { a11y: WIDTHS_A11Y },
  render: () => (
    <div className="flex flex-col gap-ak-24">
      {SECTION_WIDTHS.flatMap(({ screen, className }) =>
        WIDTH_CASES.map(([name, data]) => (
          <div key={`${screen}-${name}`} data-screen={screen} className={className}>
            <AbilitiesSection data={data} />
          </div>
        )),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const frames = [...canvasElement.querySelectorAll('[data-screen]')];
    await expect(frames).toHaveLength(12);
    frames.forEach((frame) => {
      const section = frame.querySelector('section');
      if (!section) throw new Error('section not found');
      expect({ screen: frame.getAttribute('data-screen'), issues: probeLayout(section) }).toEqual({
        screen: frame.getAttribute('data-screen'),
        issues: [],
      });
    });
    // 1920 (the 1602 table, A and B): Figma's columns at x 353 · 900 · 1253 and 170 tracks.
    const wide = canvasElement.querySelector('[data-screen="1920"]');
    const table = wide?.querySelector('table');
    if (!table) throw new Error('1920 table not found');
    await expect(table.getBoundingClientRect().width).toBe(1602);
    const { left } = table.getBoundingClientRect();
    const heads = [...table.querySelectorAll('thead th')].map((th) =>
      Math.round(th.getBoundingClientRect().left - left),
    );
    await expect(heads.slice(2)).toEqual([353, 900, 1253]);
    await expect(
      ['share', 'hit-rate', 'damage-per-hit'].map((column) =>
        Number(table.querySelector(`svg[data-column="${column}"]`)?.getAttribute('width')),
      ),
    ).toEqual([170, 170, 170]);
  },
};

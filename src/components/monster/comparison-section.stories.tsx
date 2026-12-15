import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor, within } from 'storybook/test';

import { SegmentedControl } from '@/components/controls/segmented-control';
import { DetailSection } from '@/components/detail/detail-section';

import { probeFrames, SECTION_WIDTHS, WIDTHS_A11Y } from '@/components/charts/parts/layout-probes';

import { COLLIDING_COMPARISON } from './monster-collision-story-data';
import { ComparisonSection } from './comparison-section';
import { MONSTER_SECTIONS } from './monster-layout';
import { STORY_COMPARISON } from './monster-story-data';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma Section · 다른 몬스터와의 차이 (309:284): one story for the frame, plus a boundary.
const meta = {
  title: 'Monster/Section · 다른 몬스터와의 차이',
  component: ComparisonSection,
  args: { data: STORY_COMPARISON, defaultPeers: 'grade' },
  parameters: {
    nextjs: { appDirectory: true },
    design: { type: 'figma', url: `${FIGMA}309-284` },
  },
  decorators: [
    (Story) => (
      <div className="w-411 pb-ak-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ComparisonSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    // Figma 309:286 Card Header subtitle (#112).
    await expect(
      canvas.getByText('선택한 비교 집단에서 이 몬스터는 어떤 전투 지표가 두드러지나?'),
    ).toBeInTheDocument();
    await expect(canvas.getByText('동등급(모든 던전·단계)')).toBeInTheDocument();
    await expect(canvas.getByText('같은 장소(숲 · 5단계)의 모든 몬스터')).toBeInTheDocument();
    await expect(canvas.getByText('이 몬스터 · 숲 5단계')).toBeInTheDocument();
    await expect(canvas.getByText('95.7회/일')).toBeInTheDocument();
    await expect(canvas.getByText('평균보다 ▲304%')).toBeInTheDocument();
  },
};

// Boundary: nothing to compare with in the period.
export const NothingToCompare: Story = {
  args: { data: { ...STORY_COMPARISON, empty: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('비교할 몬스터가 없습니다')).toBeInTheDocument();
  },
};

const WIDTH_CASES = [
  ['기본', STORY_COMPARISON],
  ['겹치던 값', COLLIDING_COMPARISON],
] as const;

// The section on the 1280, 1512, 1536 and 1920 screens, with the values whose labels collided
// on production (처치율 최소 98.2 · 최대 100.0과 모두 0인 범위): nothing runs past the section, is cut, overlaps or scrolls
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
            <ComparisonSection data={data} defaultPeers="grade" />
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

const HEADER_CASES = [
  ['기본', STORY_COMPARISON],
  // No place for this monster: 같은 장소 is off (disabled), the control keeps its place.
  ['장소 없음', { ...STORY_COMPARISON, mePlace: null, areaPeersLabel: '같은 장소의 모든 몬스터' }],
  // A long place name: the widest control, so the title column is the narrowest.
  [
    '긴 장소 이름',
    {
      ...STORY_COMPARISON,
      areaPeersLabel: '같은 장소(알 수 없는 장소 · 필드와 던전 밖)의 모든 몬스터',
    },
  ],
] as const;

/** The header's parts of a section: its box, the label, the control, the title and subtitle. */
function headerParts(section: Element, label: string, firstItem: string) {
  const box = section.getBoundingClientRect();
  const caption = [...section.querySelectorAll('span')]
    .find((span) => span.textContent === label)
    ?.getBoundingClientRect();
  const control = within(section as HTMLElement)
    .getByRole('button', { name: firstItem })
    .parentElement?.getBoundingClientRect();
  const title = section.querySelector('h2')?.getBoundingClientRect();
  const subtitle = section.querySelector('h2 + p')?.getBoundingClientRect();
  if (!caption || !control || !title || !subtitle) throw new Error('header not found');
  return { box, caption, control, title, subtitle };
}

const overlaps = (a: DOMRect, b: DOMRect) =>
  Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;

/** The control 21 under the top and 21 in from the right, its label 8 before it, no overlaps. */
function expectHeaderControl(section: Element, label: string, firstItem: string) {
  const { box, caption, control, title, subtitle } = headerParts(section, label, firstItem);
  expect(Math.abs(control.top - (box.top + 21))).toBeLessThanOrEqual(0.5);
  expect(Math.abs(box.right - 21 - control.right)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(control.left - 8 - caption.right)).toBeLessThanOrEqual(0.5);
  expect(
    Math.abs(caption.top + caption.height / 2 - (control.top + control.height / 2)),
  ).toBeLessThanOrEqual(0.5);
  [title, subtitle].forEach((text) => {
    expect(overlaps(text, control)).toBe(false);
    expect(overlaps(text, caption)).toBe(false);
  });
}

// 비교 집단 in the header (#112; Figma Card Header Action=Segmented + Show action label, 309:286):
// at the header's right end on the 1280 · 1512 · 1536 · 1920 screens, with 같은 장소 off, and with
// the widest control (the title column narrowest: the subtitle wraps, nothing overlaps). It used to
// be a field row under the header, on the left.
export const HeaderControl: Story = {
  parameters: { a11y: WIDTHS_A11Y },
  render: () => (
    <div className="flex flex-col gap-ak-24">
      {SECTION_WIDTHS.flatMap(({ screen, className }) =>
        HEADER_CASES.map(([caseName, data]) => (
          <div
            key={`${screen}-${caseName}`}
            data-screen={`${screen} ${caseName}`}
            className={className}
          >
            <ComparisonSection data={data} defaultPeers="grade" />
          </div>
        )),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const frames = [...canvasElement.querySelectorAll('[data-screen]')];
    await expect(frames).toHaveLength(SECTION_WIDTHS.length * HEADER_CASES.length);
    frames.forEach((frame) => {
      const section = frame.querySelector('section');
      if (!section) throw new Error('section not found');
      expectHeaderControl(section, '비교 집단', '동등급(모든 던전·단계)');
    });
    // 같은 장소 is off without a place, in place all the same.
    const off = canvasElement.querySelector('[data-screen="1280 장소 없음"] section');
    await expect(
      within(off as HTMLElement).getByRole('button', { name: '같은 장소의 모든 몬스터' }),
    ).toBeDisabled();
    // At 1920 the loading and error boxes' height (no field row; Figma 309:284 705, see layout).
    const figma = canvasElement.querySelector('[data-screen="1920 기본"] section');
    await expect(figma?.getBoundingClientRect().height).toBe(MONSTER_SECTIONS.comparison.height);
    await waitFor(() => {
      const issues = probeFrames(canvasElement).filter((f) => f.issues.length > 0);
      expect(issues).toEqual([]);
    });
  },
};

// A long title and subtitle beside the same control at 1280: the text wraps in its column and
// never runs under the control.
export const HeaderLongText: Story = {
  render: () => (
    <div className="w-251">
      <DetailSection
        id="long-header"
        title="다른 몬스터와의 차이 · 아주 긴 제목이 제목 줄을 거의 다 차지하는 경우"
        subtitle="선택한 비교 집단에서 이 몬스터는 어떤 전투 지표가 두드러지나? 부제가 길어 두 줄로 넘어가는 경우까지"
        actionLabel="비교 집단"
        action={
          <SegmentedControl
            label="비교 집단"
            items={[
              { value: 'grade', label: '동등급(모든 던전·단계)' },
              { value: 'area', label: '같은 장소(숲 · 5단계)의 모든 몬스터' },
            ]}
            value="grade"
          />
        }
      >
        <p>본문</p>
      </DetailSection>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector('section');
    if (!section) throw new Error('section not found');
    expectHeaderControl(section, '비교 집단', '동등급(모든 던전·단계)');
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor, within } from 'storybook/test';

import { SkeletonChart } from './skeleton-chart';
import type { SkeletonChartKind } from './skeleton-chart-layouts';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// The Figma variant widths: 700, KPI 카드 540, 몬스터 정보 1200.
const WIDTH: Partial<Record<SkeletonChartKind, string>> = {
  'kpi-card': 'w-135',
  'monster-info': 'w-300',
};

const meta = {
  title: 'Feedback/Skeleton Chart',
  component: SkeletonChart,
  // The variant stories draw at once; WithinOneSecond shows the default 1 second wait.
  args: { chart: 'multi-line', delay: 0 },
  parameters: { design: { type: 'figma', url: `${FIGMA}1171-6800` } },
  render: (args) => (
    <div className="bg-ak-bg-canvas p-ak-24">
      <div className={WIDTH[args.chart] ?? 'w-175'}>
        <SkeletonChart {...args} />
      </div>
    </div>
  ),
} satisfies Meta<typeof SkeletonChart>;

export default meta;

type Story = StoryObj<typeof meta>;

interface Expected {
  width: number;
  height: number;
  padY?: number;
  /** Figma shape counts: rectangles (without Box), ellipses, vectors. */
  rects: number;
  circles?: number;
  vectors?: number;
  header?: boolean;
}

// Values from each Figma variant node: size, box (radius 12, padding 20, bg/skeleton white),
// silhouettes in bg/skeleton-shape (#f3f3f3) and the number of shapes Figma draws.
const check =
  ({ width, height, padY = 20, rects, circles = 0, vectors = 0, header = true }: Expected) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const root = canvasElement.querySelector<HTMLElement>('[data-slot="skeleton-chart"]');
    const svg = root?.querySelector('svg');
    if (!root || !svg) throw new Error('Skeleton Chart not found');
    const box = root.getBoundingClientRect();
    const style = getComputedStyle(root);
    await expect({
      width: box.width,
      height: box.height,
      radius: style.borderTopLeftRadius,
      padding: [style.paddingTop, style.paddingLeft],
      bg: style.backgroundColor,
      hidden: svg.getAttribute('aria-hidden'),
      status: root.querySelector('[role="status"]')?.textContent,
    }).toEqual({
      width,
      height,
      radius: '12px',
      padding: [`${padY}px`, '20px'],
      bg: 'rgb(255, 255, 255)',
      hidden: 'true',
      status: '불러오는 중',
    });
    const shapes = Array.from(svg.querySelectorAll('rect'));
    await expect({
      rects: shapes.length,
      circles: svg.querySelectorAll('circle').length,
      vectors: svg.querySelectorAll('line, polyline, path').length,
    }).toEqual({ rects, circles, vectors });
    if (header) {
      // Header: Title 200×16 at 6 and Subtitle 320×10 at 40, radius 4, bg/skeleton-shape.
      const [title, subtitle] = shapes;
      const read = (el: Element) =>
        ['x', 'y', 'width', 'height', 'rx'].map((a) => Number(el.getAttribute(a)));
      await expect([read(title), read(subtitle)]).toEqual([
        [0, 6, 200, 16, 4],
        [0, 40, 320, 10, 4],
      ]);
      await expect(getComputedStyle(title).fill).toBe('rgb(243, 243, 243)');
    }
  };

export const MultiLine: Story = {
  name: '다중 선 그래프',
  args: { chart: 'multi-line' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1168-6796` } },
  play: check({ width: 700, height: 424, rects: 19, vectors: 9 }),
};

export const SmallMultiples: Story = {
  name: '작은 배수 선 그래프',
  args: { chart: 'small-multiples' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1168-6829` } },
  play: check({ width: 700, height: 332, rects: 31, vectors: 12 }),
};

export const BarLine: Story = {
  name: '막대 + 선 복합',
  args: { chart: 'bar-line' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1168-6906` } },
  play: check({ width: 700, height: 412, rects: 27, vectors: 4 }),
};

export const DotLine: Story = {
  name: '점 선 그래프',
  args: { chart: 'dot-line' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1168-6949` } },
  play: check({ width: 700, height: 362, rects: 20, vectors: 7 }),
};

export const GroupedStackedColumn: Story = {
  name: '묶은 누적 세로 막대',
  args: { chart: 'grouped-stacked-column' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1168-6986` } },
  play: check({ width: 700, height: 424, rects: 84, vectors: 3 }),
};

export const CategoricalShareBar: Story = {
  name: '100% 가로 막대 · 범주형',
  args: { chart: 'categorical-share-bar' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1168-7065` } },
  play: check({ width: 700, height: 424, rects: 35 }),
};

export const SequentialShareBar: Story = {
  name: '100% 가로 막대 · 순차형',
  args: { chart: 'sequential-share-bar' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1168-7107` } },
  play: check({ width: 700, height: 372, rects: 43 }),
};

export const Sankey: Story = {
  name: '생키',
  args: { chart: 'sankey' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1169-6796` } },
  play: check({ width: 700, height: 526, rects: 26, vectors: 6 }),
};

export const GroupedHistogram: Story = {
  name: '묶은 히스토그램',
  args: { chart: 'grouped-histogram' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1168-7162` } },
  play: check({ width: 700, height: 388, rects: 34, vectors: 3 }),
};

export const AnnotatedBar: Story = {
  name: '가로 막대(설명)',
  args: { chart: 'annotated-bar' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1169-6817` } },
  play: check({ width: 700, height: 444, rects: 31 }),
};

export const ReferenceColumn: Story = {
  name: '기준선 세로 막대',
  args: { chart: 'reference-column' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1169-6852` } },
  play: check({ width: 700, height: 378, rects: 37, vectors: 4 }),
};

export const RangeDot: Story = {
  name: '범위 점 그래프',
  args: { chart: 'range-dot' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1169-6893` } },
  play: async (context) => {
    await check({ width: 700, height: 518, rects: 45, circles: 5 })(context);
    // Captions sit under both ends of the range: row 1 ends at Figma 360.5 (content 340.5).
    const captions = Array.from(context.canvasElement.querySelectorAll('svg rect')).filter(
      (r) => r.getAttribute('y') === '155.8' && r.getAttribute('width') === '31.1',
    );
    await expect(captions.map((r) => Number(r.getAttribute('x')))).toEqual([175.6, 340.5]);
  },
};

export const InlineTableBar: Story = {
  name: '표 속 미니 막대',
  args: { chart: 'inline-table-bar' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1169-6963` } },
  play: check({ width: 700, height: 399, rects: 51 }),
};

export const RatioTrackBar: Story = {
  name: '비율 막대',
  args: { chart: 'ratio-track-bar' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1169-7036` } },
  play: check({ width: 700, height: 252, rects: 14 }),
};

export const RadialHeatmap: Story = {
  name: '방사형 히트맵',
  args: { chart: 'radial-heatmap' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1169-7067` } },
  play: check({ width: 700, height: 446, rects: 29, circles: 12, vectors: 24 }),
};

export const ChangeHeatmapTable: Story = {
  name: '변화 히트맵 표',
  args: { chart: 'change-heatmap-table' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1169-7089` } },
  play: check({ width: 700, height: 588, rects: 38 }),
};

export const KpiCard: Story = {
  name: 'KPI 카드',
  args: { chart: 'kpi-card' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1169-7168` } },
  play: check({ width: 540, height: 120, padY: 16, rects: 4, header: false }),
};

export const MonsterInfo: Story = {
  name: '몬스터 정보',
  args: { chart: 'monster-info' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1169-7176` } },
  play: check({ width: 1200, height: 162, rects: 10, header: false }),
};

export const Table: Story = {
  name: '표',
  args: { chart: 'table' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1169-7192` } },
  play: check({ width: 700, height: 480, rects: 35 }),
};

// Not a variant: the card 'loading' state of 04.2 (instance 1178:11860, 574×180, Show header
// off), so the legend moves up and the plot takes the height.
export const InCardLoading: Story = {
  name: '카드 안 불러오는 중 (Show header 끔)',
  args: { chart: 'multi-line', showHeader: false, height: 180, label: '전투 추이 불러오는 중' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1178-11860` } },
  // The card content area that loads carries aria-busy; the skeleton says what is loading.
  render: (args) => (
    <div className="bg-ak-bg-canvas p-ak-24">
      <section aria-label="던전별 전투 추이" aria-busy="true" className="w-175">
        <SkeletonChart {...args} />
      </section>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = canvas.getByRole('region', { name: '던전별 전투 추이' });
    const root = region.querySelector<HTMLElement>('[data-slot="skeleton-chart"]');
    const first = root?.querySelector('svg rect');
    if (!root || !first) throw new Error('Skeleton Chart not found');
    await expect(region).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getByRole('status')).toHaveTextContent('전투 추이 불러오는 중');
    await expect(root.getBoundingClientRect().height).toBe(180);
    // Legend first: 40×8 at 6 (no title or subtitle bars).
    await expect(['y', 'width', 'height'].map((a) => Number(first.getAttribute(a)))).toEqual([
      6, 40, 8,
    ]);
  },
};

// Not a variant: Figma 04.2 "1초 안에 끝나면 표시하지 않습니다". With the default delay the place
// keeps its height and shows nothing (CSS: opacity 0 held by the animation delay, so it also
// works in a server-streamed Suspense fallback before hydration) and announces nothing for
// 1 second; then the silhouette shows at once (no transition values in Figma).
// storybook/test has no fake timers, so this waits on the real clock.
export const WithinOneSecond: Story = {
  name: '1초 전에는 빈 자리',
  args: { chart: 'multi-line', delay: undefined },
  play: async ({ canvasElement }) => {
    const start = performance.now();
    const root = canvasElement.querySelector<HTMLElement>('[data-slot="skeleton-chart"]');
    if (!root) throw new Error('Skeleton Chart not found');
    await expect({
      state: root.dataset.state,
      height: root.getBoundingClientRect().height,
      opacity: getComputedStyle(root).opacity,
      status: root.querySelector('[role="status"]')?.textContent,
    }).toEqual({ state: 'waiting', height: 424, opacity: '0', status: '' });
    await waitFor(() => expect(root.dataset.state).toBe('shown'), { timeout: 2000 });
    await expect(performance.now() - start).toBeGreaterThanOrEqual(900);
    await waitFor(() => expect(getComputedStyle(root).opacity).toBe('1'), { timeout: 500 });
    await expect({
      height: root.getBoundingClientRect().height,
      bg: getComputedStyle(root).backgroundColor,
      rects: root.querySelectorAll('svg rect').length,
      status: root.querySelector('[role="status"]')?.textContent,
    }).toEqual({ height: 424, bg: 'rgb(255, 255, 255)', rects: 19, status: '불러오는 중' });
  },
};

// Not a variant: no measuring. The silhouette is drawn in Figma coordinates (700 wide) and the
// viewBox stretches it to the parent, so a 1050 wide place keeps the Figma proportions.
export const Stretched: Story = {
  name: '부모 폭에 맞춤 (1050)',
  args: { chart: 'multi-line' },
  render: (args) => (
    <div className="bg-ak-bg-canvas p-ak-24">
      <div className="w-262.5">
        <SkeletonChart {...args} />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>('[data-slot="skeleton-chart"]');
    const svg = root?.querySelector('svg');
    if (!root || !svg) throw new Error('Skeleton Chart not found');
    await expect({
      root: root.getBoundingClientRect().width,
      svg: svg.getBoundingClientRect().width,
      viewBox: svg.getAttribute('viewBox'),
    }).toEqual({ root: 1050, svg: 1010, viewBox: '0 0 660 384' });
  },
};

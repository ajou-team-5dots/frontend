import { type ReactNode, Suspense } from 'react';

import { PageHeader, PageHeaderField } from '@/components/layout/page-header';
import { CardError, CardLoading } from '@/components/overview/card-states';
import { DifficultyCard } from '@/components/overview/difficulty-card';
import { OverviewPeriodFilter } from '@/components/overview/overview-period-filter';
import { PlayCard } from '@/components/overview/play-card';
import { ProgressCard } from '@/components/overview/progress-card';
import { TrendCard } from '@/components/overview/trend-card';
import { type CatalogData, getCatalog } from '@/server/data/catalog';
import {
  type DifficultyArgs,
  getDifficultyCard,
  getPlayCard,
  getProgressCard,
  getTrendCard,
  type PeriodArgs,
} from '@/server/data/overview';
import { resolveOverviewPeriod } from '@/server/data/period';

// Figma 전체 대시보드 (338:603): Page Header (조회 기간) and two card rows. Row 1 = trend (8 of
// 12 columns) + difficulty (4); row 2 = progress + play (6 + 6). Each card is its own Suspense
// boundary and shows its own error, so one failed call does not take the page down.

const TITLE = '전체 대시보드';

// Responsive: the Figma layout (8 + 4, 6 + 6) from 2xl (1536); row 2 stays side by side from xl
// (1280); below that every card takes the full width. The difficulty table needs about 480.
const CARDS = {
  trend: { title: '던전별 전투 추이', span: 'col-span-12 2xl:col-span-8' },
  difficulty: { title: '특정 기간과 달라진 난이도', span: 'col-span-12 2xl:col-span-4' },
  progress: { title: '처치 · 수집 진행 현황', span: 'col-span-12 xl:col-span-6' },
  play: { title: '던전별 플레이 양상', span: 'col-span-12 xl:col-span-6' },
} as const;

const CARD_KEYS = ['trend', 'difficulty', 'progress', 'play'] as const;

async function TrendSlot({ args }: { args: PeriodArgs }) {
  const { title, span } = CARDS.trend;
  const result = await getTrendCard(args);
  return result.ok ? (
    <TrendCard data={result.data} className={span} />
  ) : (
    <CardError title={title} error={result.error} className={span} />
  );
}

async function DifficultySlot({ args, catalog }: { args: DifficultyArgs; catalog: CatalogData }) {
  const { title, span } = CARDS.difficulty;
  const result = await getDifficultyCard(args, catalog.dungeonNames);
  return result.ok ? (
    <DifficultyCard
      data={result.data}
      customCompare={args.compareTo !== undefined}
      minDate={catalog.dates.from}
      maxDate={catalog.dates.to}
      className={span}
    />
  ) : (
    <CardError title={title} error={result.error} className={span} />
  );
}

async function ProgressSlot({ args }: { args: PeriodArgs }) {
  const { title, span } = CARDS.progress;
  const result = await getProgressCard(args);
  return result.ok ? (
    <ProgressCard data={result.data.days} className={span} />
  ) : (
    <CardError title={title} error={result.error} className={span} />
  );
}

async function PlaySlot({ args, catalog }: { args: PeriodArgs; catalog: CatalogData }) {
  const { title, span } = CARDS.play;
  const result = await getPlayCard(args, catalog.dungeonNames);
  return result.ok ? (
    <PlayCard data={result.data} className={span} />
  ) : (
    <CardError title={title} error={result.error} className={span} />
  );
}

/**
 * On a wide screen (2xl, two rows) the rows share the height left under the header, so on a
 * screen taller than the content (1920 × 1080 and up) the cards reach the bottom edge.
 */
function HeaderTop({ children }: { children: ReactNode }) {
  return <div className="pt-ak-4">{children}</div>;
}

function CardGrid({ children }: { children: ReactNode }) {
  return <div className="grid flex-1 grid-cols-12 gap-ak-12 2xl:auto-rows-fr">{children}</div>;
}

async function Overview({ searchParams }: Pick<PageProps<'/'>, 'searchParams'>) {
  const [params, catalog] = await Promise.all([searchParams, getCatalog()]);
  if (!catalog.ok) {
    // Without /catalog there is no date range or data version to ask the cards with.
    return (
      <>
        <HeaderTop>
          <PageHeader title={TITLE} />
        </HeaderTop>
        <CardGrid>
          {CARD_KEYS.map((key) => (
            <CardError
              key={key}
              title={CARDS[key].title}
              error={catalog.error}
              className={CARDS[key].span}
            />
          ))}
        </CardGrid>
      </>
    );
  }

  const { view, compare } = resolveOverviewPeriod(params, catalog.data.dates);
  // Each card gets only the values it uses, so its cache key holds nothing else.
  const periodArgs: PeriodArgs = { to: view.to, days: view.days, v: catalog.data.dataVersion };
  const difficultyArgs: DifficultyArgs = compare
    ? { ...periodArgs, compareTo: compare.to, compareDays: compare.days }
    : periodArgs;

  return (
    <>
      <HeaderTop>
        <PageHeader
          title={TITLE}
          filters={
            <PageHeaderField label="조회 기간">
              <OverviewPeriodFilter
                from={view.from}
                to={view.to}
                minDate={catalog.data.dates.from}
                maxDate={catalog.data.dates.to}
              />
            </PageHeaderField>
          }
        />
      </HeaderTop>
      <CardGrid>
        <Suspense fallback={<CardLoading title={CARDS.trend.title} className={CARDS.trend.span} />}>
          <TrendSlot args={periodArgs} />
        </Suspense>
        <Suspense
          fallback={
            <CardLoading title={CARDS.difficulty.title} className={CARDS.difficulty.span} />
          }
        >
          <DifficultySlot args={difficultyArgs} catalog={catalog.data} />
        </Suspense>
        <Suspense
          fallback={<CardLoading title={CARDS.progress.title} className={CARDS.progress.span} />}
        >
          <ProgressSlot args={periodArgs} />
        </Suspense>
        <Suspense fallback={<CardLoading title={CARDS.play.title} className={CARDS.play.span} />}>
          <PlaySlot args={periodArgs} catalog={catalog.data} />
        </Suspense>
      </CardGrid>
    </>
  );
}

// Figma: content padding 28 top (no 28 token: main 24 + HeaderTop 4), 40 bottom, 16 sides; the
// 68 Page Header sits 24 above the cards.
export default function Home({ searchParams }: PageProps<'/'>) {
  return (
    <main className="flex min-h-dvh min-w-0 flex-1 flex-col gap-ak-24 px-ak-16 pt-ak-24 pb-ak-40">
      <Suspense
        fallback={
          <HeaderTop>
            <PageHeader title={TITLE} />
          </HeaderTop>
        }
      >
        <Overview searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

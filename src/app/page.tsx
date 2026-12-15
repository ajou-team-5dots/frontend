import { type ReactNode, Suspense } from 'react';

import { SkeletonBlock } from '@/components/display/skeleton-block';
import { PageHeader } from '@/components/layout/page-header';
import { CardError } from '@/components/overview/card-error';
import { CardSkeleton, BLOCK_REVEAL } from '@/components/overview/card-states';
import { DifficultyCard } from '@/components/overview/difficulty-card';
import { cardPlace, OVERVIEW_CARD_KEYS } from '@/components/overview/overview-layout';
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

// Figma 전체 대시보드 (338:603): Page Header (조회 기간/비교 기간 Calendar Button) and two card rows. Each card is its own
// Suspense boundary (fallback = its Skeleton / Chart, Loading / 메인 1104:6095) and shows its own
// error, so one failed call does not take the page down.

const TITLE = '전체 대시보드';

async function TrendSlot({ args }: { args: PeriodArgs }) {
  const result = await getTrendCard(args);
  return result.ok ? (
    <TrendCard data={result.data} className={cardPlace('trend')} />
  ) : (
    <CardError card="trend" error={result.error} />
  );
}

async function DifficultySlot({ args, catalog }: { args: DifficultyArgs; catalog: CatalogData }) {
  const result = await getDifficultyCard(args, catalog.dungeonNames);
  return result.ok ? (
    <DifficultyCard data={result.data} className={cardPlace('difficulty')} />
  ) : (
    <CardError card="difficulty" error={result.error} />
  );
}

async function ProgressSlot({ args }: { args: PeriodArgs }) {
  const result = await getProgressCard(args);
  return result.ok ? (
    <ProgressCard data={result.data} className={cardPlace('progress')} />
  ) : (
    <CardError card="progress" error={result.error} />
  );
}

async function PlaySlot({ args, catalog }: { args: PeriodArgs; catalog: CatalogData }) {
  const result = await getPlayCard(args, catalog.dungeonNames);
  return result.ok ? (
    <PlayCard data={result.data} className={cardPlace('play')} />
  ) : (
    <CardError card="play" error={result.error} />
  );
}

/** Figma content padding top 28: no 28 token, so main 24 + 4 here. */
function HeaderTop({ children }: { children: ReactNode }) {
  return <div className="pt-ak-4">{children}</div>;
}

function CardGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-12 gap-ak-12">{children}</div>;
}

/**
 * Figma Loading / 메인 (1104:6095) while /catalog loads: the page title, a Skeleton / Block where
 * the 조회 기간/비교 기간 label and Calendar Button go (no Figma variable for its 160 × 36: Tailwind
 * scale), and every card's Skeleton / Chart.
 */
function OverviewLoading() {
  return (
    <>
      <HeaderTop>
        <PageHeader
          title={TITLE}
          filters={
            <div data-delayed-reveal className={`flex h-13.5 items-center ${BLOCK_REVEAL}`}>
              <SkeletonBlock className="h-(--ak-size-control-md) w-40" />
            </div>
          }
          aria-busy
        />
      </HeaderTop>
      <CardGrid>
        {OVERVIEW_CARD_KEYS.map((key) => (
          <CardSkeleton key={key} card={key} />
        ))}
      </CardGrid>
    </>
  );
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
          {OVERVIEW_CARD_KEYS.map((key) => (
            <CardError key={key} card={key} error={catalog.error} />
          ))}
        </CardGrid>
      </>
    );
  }

  const { view, compare, compareShown } = resolveOverviewPeriod(params, catalog.data.dates);
  // Each card gets only the values it uses, so its cache key holds nothing else. Only a picked
  // compare period goes to /overview/difficulty: without one the backend uses its default (the
  // same days right before the view, or none), the same as compareShown.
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
            <OverviewPeriodFilter
              view={view}
              compare={compareShown}
              minDate={catalog.data.dates.from}
              maxDate={catalog.data.dates.to}
            />
          }
        />
      </HeaderTop>
      <CardGrid>
        <Suspense fallback={<CardSkeleton card="trend" />}>
          <TrendSlot args={periodArgs} />
        </Suspense>
        <Suspense fallback={<CardSkeleton card="difficulty" />}>
          <DifficultySlot args={difficultyArgs} catalog={catalog.data} />
        </Suspense>
        <Suspense fallback={<CardSkeleton card="progress" />}>
          <ProgressSlot args={periodArgs} />
        </Suspense>
        <Suspense fallback={<CardSkeleton card="play" />}>
          <PlaySlot args={periodArgs} catalog={catalog.data} />
        </Suspense>
      </CardGrid>
    </>
  );
}

// Figma: content padding 28 top (main 24 + HeaderTop 4), 40 bottom, 16 sides; the 68 Page Header
// sits 24 above the cards, the card rows 12 apart.
export default function Home({ searchParams }: PageProps<'/'>) {
  return (
    <main className="flex min-h-dvh min-w-0 flex-1 flex-col gap-ak-24 px-ak-16 pt-ak-24 pb-ak-40">
      <Suspense fallback={<OverviewLoading />}>
        <Overview searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

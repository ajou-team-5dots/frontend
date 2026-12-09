import { type ReactNode, Suspense } from 'react';

import { notFound } from 'next/navigation';

import { PageHeader, PageHeaderField } from '@/components/layout/page-header';
import { OverviewPeriodFilter } from '@/components/overview/overview-period-filter';
import { dungeonTrail } from '@/lib/breadcrumbs';
import { isDungeonId, periodParams } from '@/lib/screen-links';
import { getCatalog } from '@/server/data/catalog';
import { resolveOverviewPeriod } from '@/server/data/period';

// Figma 던전 상세 (309:101): Page Header (breadcrumb 메인 › 던전 › {이름}, title, 던전 단계, 조회
// 기간) and the dungeon's cards. The view period comes from the URL like the main screen's, so a
// link from 메인 opens the same days.

/** Figma content padding top 28: main 24 + 4 here (as on the main screen). */
function HeaderTop({ children }: { children: ReactNode }) {
  return <div className="pt-ak-4">{children}</div>;
}

async function Dungeon({
  params,
  searchParams,
}: Pick<PageProps<'/dungeons/[dungeonId]'>, 'params' | 'searchParams'>) {
  const [{ dungeonId }, query, catalog] = await Promise.all([params, searchParams, getCatalog()]);
  if (!isDungeonId(dungeonId)) notFound();

  const period = periodParams(query);
  if (!catalog.ok) {
    return (
      <HeaderTop>
        <PageHeader
          title="던전"
          breadcrumb={dungeonTrail({ id: dungeonId, name: dungeonId }, period)}
        />
      </HeaderTop>
    );
  }

  const name = catalog.data.dungeonNames[dungeonId];
  const { view } = resolveOverviewPeriod(query, catalog.data.dates);
  return (
    <HeaderTop>
      <PageHeader
        title={`${name} 던전`}
        breadcrumb={dungeonTrail({ id: dungeonId, name }, period)}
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
  );
}

// Figma: content padding 28 top (main 24 + HeaderTop 4), 40 bottom, 16 sides (as on 메인).
export default function DungeonPage({ params, searchParams }: PageProps<'/dungeons/[dungeonId]'>) {
  return (
    <main className="flex min-h-dvh min-w-0 flex-1 flex-col gap-ak-24 px-ak-16 pt-ak-24 pb-ak-40">
      <Suspense fallback={null}>
        <Dungeon params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

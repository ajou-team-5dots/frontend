import { type ReactNode, Suspense } from 'react';

import { notFound } from 'next/navigation';

import { SkeletonBlock } from '@/components/display/skeleton-block';
import { DungeonAnchorBar } from '@/components/dungeon/dungeon-anchor-bar';
import { DungeonDeathsCard } from '@/components/dungeon/dungeon-deaths-card';
import { DungeonFlowCard } from '@/components/dungeon/dungeon-flow-card';
import { DUNGEON_SECTION_KEYS } from '@/components/dungeon/dungeon-layout';
import { DungeonMonstersCard } from '@/components/dungeon/dungeon-monsters-card';
import { DungeonPageFilters } from '@/components/dungeon/dungeon-page-filters';
import { DungeonPlayersCard } from '@/components/dungeon/dungeon-players-card';
import { DungeonSectionError } from '@/components/dungeon/dungeon-section-states';
import { DungeonSectionSkeleton } from '@/components/dungeon/dungeon-section-skeleton';
import { DungeonTrendCard } from '@/components/dungeon/dungeon-trend-card';
import { PageHeader, PageHeaderField } from '@/components/layout/page-header';
import { BLOCK_REVEAL } from '@/components/overview/card-states';
import { OverviewPeriodFilter } from '@/components/overview/overview-period-filter';
import { dungeonTrail } from '@/lib/breadcrumbs';
import { DUNGEON_IDS, isDungeonId, periodParams } from '@/lib/screen-links';
import { getCatalog } from '@/server/data/catalog';
import {
  type DungeonCardArgs,
  type DungeonDeathsArgs,
  type DungeonScopeArgs,
  type DungeonScopeStageArgs,
  type DungeonStageArgs,
  getDungeonDeathsCard,
  getDungeonFlowCard,
  getDungeonMonstersCard,
  getDungeonPlayersCard,
  getDungeonTrendCard,
  resolveDungeonState,
} from '@/server/data/dungeon';
import { resolveOverviewPeriod } from '@/server/data/period';
import type { DungeonId } from '@/types/screen-api';

// Figma 던전 상세 (309:101): Page Header (breadcrumb 메인 › 던전 › {이름}, title, 던전 단계 ·
// 조건 초기화, 조회 기간), Anchor bar, then five sections. Each section is its own Suspense
// boundary (fallback = its Skeleton / Chart, Loading / 던전 상세 1105:6345) and shows its own
// error. The page reads the URL once and passes each section only the values it uses
// (SCREEN_API_GUIDE.md 5장 「프론트에서 부르는 법」 4): the stage reaches trend · flow · deaths ·
// monsters, a section's scope and the map stage only that section.

/** Figma content padding top 28: main 24 + 4 here (as on 메인). */
function HeaderTop({ children }: { children: ReactNode }) {
  return <div className="pt-ak-4">{children}</div>;
}

/** Sections 24 apart (Figma 712 → 736). */
function Sections({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-ak-24">{children}</div>;
}

async function TrendSlot({ args }: { args: DungeonStageArgs }) {
  const result = await getDungeonTrendCard(args);
  return result.ok ? (
    <DungeonTrendCard data={result.data} />
  ) : (
    <DungeonSectionError section="trend" error={result.error} />
  );
}

async function PlayersSlot({ args, stage }: { args: DungeonScopeArgs; stage?: number }) {
  const result = await getDungeonPlayersCard(args);
  return result.ok ? (
    <DungeonPlayersCard data={result.data} stage={stage} />
  ) : (
    <DungeonSectionError section="players" error={result.error} />
  );
}

async function FlowSlot({ args }: { args: DungeonScopeStageArgs }) {
  const result = await getDungeonFlowCard(args);
  return result.ok ? (
    <DungeonFlowCard data={result.data} stage={args.stage} />
  ) : (
    <DungeonSectionError section="flow" error={result.error} />
  );
}

async function DeathsSlot({ args }: { args: DungeonDeathsArgs }) {
  const result = await getDungeonDeathsCard(args);
  return result.ok ? (
    <DungeonDeathsCard data={result.data} stage={args.stage} mapStage={args.mapStage} />
  ) : (
    <DungeonSectionError section="deaths" error={result.error} />
  );
}

async function MonstersSlot({ args }: { args: DungeonScopeStageArgs }) {
  const result = await getDungeonMonstersCard(args);
  return result.ok ? (
    <DungeonMonstersCard data={result.data} dungeon={args.dungeon} stage={args.stage} />
  ) : (
    <DungeonSectionError section="monsters" error={result.error} />
  );
}

/**
 * While /catalog loads (Figma Loading / 던전 상세 1105:6345): a Skeleton / Block where the Page
 * Header goes (152 high), the Anchor bar disabled and every section's Skeleton / Chart.
 */
function DungeonLoading() {
  return (
    <>
      <HeaderTop>
        <div aria-busy data-delayed-reveal className={BLOCK_REVEAL}>
          <SkeletonBlock className="h-38 w-64" />
        </div>
      </HeaderTop>
      <DungeonAnchorBar disabled />
      <Sections>
        {DUNGEON_SECTION_KEYS.map((key) => (
          <DungeonSectionSkeleton key={key} section={key} />
        ))}
      </Sections>
    </>
  );
}

interface DungeonProps extends Pick<PageProps<'/dungeons/[dungeonId]'>, 'searchParams'> {
  dungeonId: DungeonId;
}

async function Dungeon({ dungeonId, searchParams }: DungeonProps) {
  const [query, catalog] = await Promise.all([searchParams, getCatalog()]);
  const period = periodParams(query);

  if (!catalog.ok) {
    // Without /catalog there is no date range or data version to ask the sections with.
    return (
      <>
        <HeaderTop>
          {/* No name without /catalog: the trail stops at 던전 (메인 › 던전). */}
          <PageHeader
            title="던전"
            breadcrumb={dungeonTrail({ id: dungeonId, name: '' }, period).slice(0, 2)}
          />
        </HeaderTop>
        <DungeonAnchorBar />
        <Sections>
          {DUNGEON_SECTION_KEYS.map((key) => (
            <DungeonSectionError key={key} section={key} error={catalog.error} />
          ))}
        </Sections>
      </>
    );
  }

  const name = catalog.data.dungeonNames[dungeonId];
  const { view } = resolveOverviewPeriod(query, catalog.data.dates);
  const { stage, scopes, mapStage } = resolveDungeonState(query);
  // Each section gets only the values it uses, so its cache key holds nothing else.
  const base: DungeonCardArgs = {
    dungeon: dungeonId,
    to: view.to,
    days: view.days,
    v: catalog.data.dataVersion,
  };

  return (
    <>
      <HeaderTop>
        <PageHeader
          title={`${name} 던전`}
          breadcrumb={dungeonTrail({ id: dungeonId, name }, period)}
          pageFilters={<DungeonPageFilters stage={stage} />}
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
      <DungeonAnchorBar />
      <Sections>
        <Suspense fallback={<DungeonSectionSkeleton section="trend" />}>
          <TrendSlot args={{ ...base, stage }} />
        </Suspense>
        <Suspense fallback={<DungeonSectionSkeleton section="players" />}>
          <PlayersSlot args={{ ...base, scope: scopes.players }} stage={stage} />
        </Suspense>
        <Suspense fallback={<DungeonSectionSkeleton section="flow" />}>
          <FlowSlot args={{ ...base, scope: scopes.flow, stage }} />
        </Suspense>
        <Suspense fallback={<DungeonSectionSkeleton section="deaths" />}>
          <DeathsSlot
            args={{
              ...base,
              scope: scopes.deaths,
              stage,
              mapStage: stage === undefined ? mapStage : undefined,
            }}
          />
        </Suspense>
        <Suspense fallback={<DungeonSectionSkeleton section="monsters" />}>
          <MonstersSlot args={{ ...base, scope: scopes.monsters, stage }} />
        </Suspense>
      </Sections>
    </>
  );
}

/**
 * The four dungeons are known ahead (SCREEN_API_GUIDE.md 5장 식별자). Listing them lets the page
 * read its id outside Suspense (Cache Components) and call notFound() there, but that alone does
 * not give HTTP 404: the prerendered shell has already answered 200 by then, so the page only
 * draws the not-found UI. The 404 comes from src/proxy.ts, which rewrites any other id before
 * rendering; without that proxy an unknown id would answer 200 again. This check stays as a
 * backstop (and narrows the id's type).
 */
export function generateStaticParams() {
  return DUNGEON_IDS.map((dungeonId) => ({ dungeonId }));
}

export default async function DungeonPage({
  params,
  searchParams,
}: PageProps<'/dungeons/[dungeonId]'>) {
  const { dungeonId } = await params;
  if (!isDungeonId(dungeonId)) notFound();
  // Figma: content padding 28 top (main 24 + HeaderTop 4), 40 bottom, 16 sides (as on 메인); the
  // Page Header, Anchor bar and sections 24 apart.
  return (
    <main className="flex min-h-dvh min-w-0 flex-1 flex-col gap-ak-24 px-ak-16 pt-ak-24 pb-ak-40">
      <Suspense fallback={<DungeonLoading />}>
        <Dungeon dungeonId={dungeonId} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

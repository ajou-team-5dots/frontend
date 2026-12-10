import { type ReactNode, Suspense } from 'react';

import { notFound } from 'next/navigation';

import { SkeletonBlock } from '@/components/display/skeleton-block';
import type { BreadcrumbItem } from '@/components/layout/breadcrumb';
import { PageHeader, PageHeaderField } from '@/components/layout/page-header';
import { BLOCK_REVEAL } from '@/components/overview/card-states';
import { OverviewPeriodFilter } from '@/components/overview/overview-period-filter';
import { dungeonTrail, homeCrumb } from '@/lib/breadcrumbs';
import { periodParams, type PeriodParams } from '@/lib/screen-links';
import { type CatalogData, getCatalog } from '@/server/data/catalog';
import {
  getAbilitiesCard,
  getComparisonCard,
  getMonsterInfo,
  getMonsterKpis,
  getOutcomesCard,
  getReadinessCard,
  type MonsterCardArgs,
} from '@/server/data/monster';
import {
  type MonsterControls,
  monsterIdSchema,
  parseDungeonStage,
  parseMonsterControls,
  parsePlaceParams,
  resolveDungeonPlace,
} from '@/server/data/monster-query';
import {
  type MonsterInfoData,
  type MonsterPlaceOption,
  placeLabel,
  placeOptions,
  placeValue,
} from '@/server/data/monster-transform';
import { resolveOverviewPeriod, type SearchParamValue } from '@/server/data/period';
import type { DungeonId, MonsterPlace } from '@/types/screen-api';

import { AbilitiesSection } from './abilities-section';
import { ComparisonSection } from './comparison-section';
import { MonsterAnchorBar } from './monster-anchor-bar';
import { MonsterInfoCard } from './monster-info-card';
import { MonsterKpiRow } from './monster-kpi-row';
import { MONSTER_INFO_HEIGHT, MONSTER_KPI_HEIGHT, MONSTER_SECTION_KEYS } from './monster-layout';
import { MonsterPlaceSelect } from './monster-place-select';
import { OutcomesSection } from './outcomes-section';
import { ReadinessSection } from './readiness-section';
import {
  BlockError,
  InfoSkeleton,
  KpiSkeleton,
  SectionError,
  SectionSkeleton,
} from './section-states';

// Figma 몬스터 상세 (309:209): Page Header (breadcrumb, title, 집계 범위, 조회 기간), the Anchor bar,
// monster info, three KPI cards and four sections, 24 apart. Two routes share it:
// /monsters/{id} (sidebar, main screen, search: compared with the same grade) and
// /dungeons/{dungeonId}/monsters/{id}?stage= (from a dungeon: compared with the same place, the
// place picked by SCREEN_API_GUIDE.md 5장 9번 when the dungeon is on 전체). Each card is its own
// Suspense boundary and gets only its own values, so a card's control calls that card alone.

type Query = Readonly<Record<string, SearchParamValue>>;

export type MonsterRoute = { kind: 'monster' } | { kind: 'dungeon'; dungeonId: DungeonId };

interface MonsterScreenProps {
  monsterId: string;
  query: Query;
  route: MonsterRoute;
}

/** Figma content padding top 28: main 24 + 4 here (as on 메인 and 던전). */
function HeaderTop({ children }: { children: ReactNode }) {
  return <div className="pt-ak-4">{children}</div>;
}

/** The monster's name and breadcrumb level from the sidebar list, for the loading header. */
function sidebarEntry(catalog: CatalogData, monsterId: string) {
  const href = `/monsters/${monsterId}`;
  return catalog.sidebar.monsterGroups.flatMap((group) =>
    group.monsters
      .filter((monster) => monster.href === href)
      .map((monster) => ({ name: monster.label, group: group.label })),
  )[0];
}

function breadcrumbOf(
  route: MonsterRoute,
  period: PeriodParams,
  catalog: CatalogData | null,
  name: string,
  group: string | null,
  backStage: number | undefined,
): BreadcrumbItem[] {
  if (route.kind === 'dungeon') {
    // No name without /catalog: the trail stops at 던전 (as on the dungeon page).
    const trail = catalog
      ? dungeonTrail({ id: route.dungeonId, name: catalog.dungeonNames[route.dungeonId] }, period, {
          back: { stage: backStage },
        })
      : dungeonTrail({ id: route.dungeonId, name: '' }, period).slice(0, 2);
    return [...trail, { label: name }];
  }
  return [
    homeCrumb(period),
    { label: '몬스터' },
    ...(group ? [{ label: group }] : []),
    { label: name },
  ];
}

/**
 * Figma Loading / 몬스터 상세 (1104:7756): the page header (title and breadcrumb when known), a
 * Skeleton / Block where the filters go, Disabled anchor tabs, the info and KPI skeletons and the
 * first section's. Later sections are not drawn (Figma: they show their own 불러오는 중).
 */
export function MonsterLoading({
  title = '',
  breadcrumb,
}: {
  title?: string;
  breadcrumb?: readonly BreadcrumbItem[];
}) {
  return (
    <>
      <HeaderTop>
        <PageHeader
          title={title}
          breadcrumb={breadcrumb ?? [{ label: '메인' }, { label: '몬스터' }]}
          pageFilters={
            <div data-delayed-reveal className={BLOCK_REVEAL}>
              <SkeletonBlock className="h-14.5 w-50" />
            </div>
          }
          filters={
            <div data-delayed-reveal className={BLOCK_REVEAL}>
              <SkeletonBlock className="h-14.5 w-64" />
            </div>
          }
          aria-busy
        />
      </HeaderTop>
      <MonsterAnchorBar disabled />
      <InfoSkeleton />
      <KpiSkeleton />
      <SectionSkeleton section="outcomes" />
    </>
  );
}

async function KpiSlot({ args }: { args: MonsterCardArgs }) {
  const result = await getMonsterKpis(args);
  return result.ok ? (
    <MonsterKpiRow kpis={result.data} />
  ) : (
    <BlockError label="핵심 숫자" height={MONSTER_KPI_HEIGHT} error={result.error} />
  );
}

async function OutcomesSlot({
  args,
  controls,
  allDays,
}: {
  args: MonsterCardArgs;
  controls: MonsterControls;
  allDays: number;
}) {
  const result = await getOutcomesCard({ ...args, scope: controls.outcomesScope }, allDays);
  return result.ok ? (
    <OutcomesSection data={result.data} />
  ) : (
    <SectionError section="outcomes" error={result.error} />
  );
}

async function ComparisonSlot({
  args,
  controls,
  info,
  catalog,
  defaultPeers,
}: {
  args: MonsterCardArgs;
  controls: MonsterControls;
  info: MonsterInfoData | null;
  catalog: CatalogData;
  defaultPeers: MonsterControls['comparisonPeers'];
}) {
  const result = await getComparisonCard(
    { ...args, scope: controls.comparisonScope, peers: controls.comparisonPeers },
    { role: info?.role ?? null, grade: info?.grade ?? null },
    catalog.dungeonNames,
  );
  return result.ok ? (
    <ComparisonSection data={result.data} defaultPeers={defaultPeers} />
  ) : (
    <SectionError section="comparison" error={result.error} />
  );
}

async function ReadinessSlot({
  args,
  controls,
  label,
}: {
  args: MonsterCardArgs;
  controls: MonsterControls;
  label: string;
}) {
  const result = await getReadinessCard({
    ...args,
    scope: controls.readinessScope,
    by: controls.readinessBy,
  });
  return result.ok ? (
    <ReadinessSection data={result.data} placeLabel={label} />
  ) : (
    <SectionError section="readiness" error={result.error} />
  );
}

async function AbilitiesSlot({
  args,
  controls,
}: {
  args: MonsterCardArgs;
  controls: MonsterControls;
}) {
  const result = await getAbilitiesCard({ ...args, scope: controls.abilitiesScope });
  return result.ok ? (
    <AbilitiesSection data={result.data} />
  ) : (
    <SectionError section="abilities" error={result.error} />
  );
}

/** 집계 범위 options of the route: every place, or from a dungeon that dungeon's stages. */
function scopeOptions(
  route: MonsterRoute,
  info: MonsterInfoData | null,
  place: MonsterPlace | null,
  catalog: CatalogData,
): MonsterPlaceOption[] {
  const places = info?.places ?? [];
  if (route.kind === 'monster') {
    const options = placeOptions(places, catalog.dungeonNames);
    // A place in a shared URL that is not one of the 20+ places still shows as selected.
    return place && !options.some((option) => option.value === placeValue(place))
      ? [...options, { value: placeValue(place), label: placeLabel(place, catalog.dungeonNames) }]
      : options;
  }
  const here: MonsterPlace[] = places.filter((item) => item.area === route.dungeonId);
  if (place && !here.some((item) => item.stage === place.stage)) here.push(place);
  here.sort((a, b) => a.stage - b.stage);
  return here.length > 0
    ? here.map((item) => ({
        value: placeValue(item),
        label: placeLabel(item, catalog.dungeonNames),
      }))
    : placeOptions([], catalog.dungeonNames);
}

async function MonsterBody({
  monsterId,
  query,
  route,
  catalog,
}: MonsterScreenProps & { catalog: CatalogData }) {
  const v = catalog.dataVersion;
  const infoResult = await getMonsterInfo({ monsterId, v }, catalog.dungeonNames);
  if (!infoResult.ok && infoResult.error.kind === 'not-found') notFound();
  const info = infoResult.ok ? infoResult.data : null;

  const period = periodParams(query);
  const { view } = resolveOverviewPeriod(query, catalog.dates);
  const backStage = route.kind === 'dungeon' ? parseDungeonStage(query.stage) : undefined;
  const place =
    route.kind === 'dungeon'
      ? resolveDungeonPlace(route.dungeonId, backStage, info?.places ?? [])
      : parsePlaceParams(query);
  const defaultPeers = route.kind === 'dungeon' ? 'area' : 'grade';
  const controls = parseMonsterControls(query, defaultPeers);
  const args: MonsterCardArgs = { monsterId, to: view.to, days: view.days, v, place };
  const label = placeLabel(place, catalog.dungeonNames);
  const fallbackName = sidebarEntry(catalog, monsterId);
  const name = info?.name ?? fallbackName?.name ?? monsterId;

  return (
    <>
      <HeaderTop>
        <PageHeader
          title={name}
          breadcrumb={breadcrumbOf(
            route,
            period,
            catalog,
            name,
            info?.roleGroup ?? fallbackName?.group ?? null,
            backStage,
          )}
          pageFilters={
            <PageHeaderField label="집계 범위">
              <MonsterPlaceSelect
                value={placeValue(place)}
                options={scopeOptions(route, info, place, catalog)}
                mode={route.kind === 'dungeon' ? 'dungeon-stage' : 'place'}
              />
            </PageHeaderField>
          }
          filters={
            <PageHeaderField label="조회 기간">
              <OverviewPeriodFilter
                from={view.from}
                to={view.to}
                minDate={catalog.dates.from}
                maxDate={catalog.dates.to}
              />
            </PageHeaderField>
          }
        />
      </HeaderTop>
      <MonsterAnchorBar />
      {infoResult.ok ? (
        <MonsterInfoCard data={infoResult.data} />
      ) : (
        <BlockError label="몬스터 정보" height={MONSTER_INFO_HEIGHT} error={infoResult.error} />
      )}
      <Suspense fallback={<KpiSkeleton />}>
        <KpiSlot args={args} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton section="outcomes" />}>
        <OutcomesSlot args={args} controls={controls} allDays={catalog.dates.list.length} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton section="comparison" />}>
        <ComparisonSlot
          args={args}
          controls={controls}
          info={info}
          catalog={catalog}
          defaultPeers={defaultPeers}
        />
      </Suspense>
      <Suspense fallback={<SectionSkeleton section="readiness" />}>
        <ReadinessSlot args={args} controls={controls} label={label} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton section="abilities" />}>
        <AbilitiesSlot args={args} controls={controls} />
      </Suspense>
    </>
  );
}

/**
 * The monster screen of either route. Waits for /catalog (cached, re-read every minute), then
 * for the info card (it names the page and holds the places), then streams the other cards.
 */
export async function MonsterScreen({ monsterId, query, route }: MonsterScreenProps) {
  if (!monsterIdSchema.safeParse(monsterId).success) notFound();
  const catalog = await getCatalog();
  const period = periodParams(query);
  if (!catalog.ok) {
    // Without /catalog there is no data version or date range to ask the cards with: every card
    // shows the error, as on 메인.
    return (
      <>
        <HeaderTop>
          <PageHeader
            title={monsterId}
            breadcrumb={breadcrumbOf(route, period, null, monsterId, null, undefined)}
          />
        </HeaderTop>
        <MonsterAnchorBar />
        <BlockError label="몬스터 정보" height={MONSTER_INFO_HEIGHT} error={catalog.error} />
        <BlockError label="핵심 숫자" height={MONSTER_KPI_HEIGHT} error={catalog.error} />
        {MONSTER_SECTION_KEYS.map((key) => (
          <SectionError key={key} section={key} error={catalog.error} />
        ))}
      </>
    );
  }
  const known = sidebarEntry(catalog.data, monsterId);
  const backStage = route.kind === 'dungeon' ? parseDungeonStage(query.stage) : undefined;
  return (
    <Suspense
      fallback={
        <MonsterLoading
          title={known?.name}
          breadcrumb={
            known
              ? breadcrumbOf(route, period, catalog.data, known.name, known.group, backStage)
              : undefined
          }
        />
      }
    >
      <MonsterBody monsterId={monsterId} query={query} route={route} catalog={catalog.data} />
    </Suspense>
  );
}

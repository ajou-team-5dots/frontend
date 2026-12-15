import { type ReactNode, Suspense } from 'react';

import { notFound } from 'next/navigation';

import { DetailControlField, DetailControls } from '@/components/detail/detail-controls';
import { DetailTopBar } from '@/components/detail/detail-top-bar';
import { PeriodLegend } from '@/components/display/period-legend';
import { SkeletonBlock } from '@/components/display/skeleton-block';
import type { BreadcrumbItem } from '@/components/layout/breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { BLOCK_REVEAL } from '@/components/overview/card-states';
import { PeriodFilter } from '@/components/overview/overview-period-filter';
import { dungeonTrail, homeCrumb } from '@/lib/breadcrumbs';
import { periodParams, type PeriodParams } from '@/lib/screen-links';
import { type CatalogData, getCatalog } from '@/server/data/catalog';
import type { ScreenApiError, ScreenApiResult } from '@/server/data/screen-api';
import {
  getAbilitiesCard,
  getComparisonCard,
  getMonsterInfo,
  getMonsterKpis,
  getOutcomesCard,
  getReadinessCard,
  type MonsterCardArgs,
  type RoleGrade,
} from '@/server/data/monster';
import {
  DEFAULT_READINESS_BY,
  type MonsterControls,
  monsterIdSchema,
  parseDungeonStage,
  parseMonsterControls,
  parsePlaceParams,
  placeAmong,
  resolveDungeonPlace,
} from '@/server/data/monster-query';
import {
  type MonsterInfoData,
  type MonsterPlaceOption,
  placeLabel,
  placeOptions,
  placeValue,
  roleGroupLabel,
} from '@/server/data/monster-transform';
import { resolveOverviewPeriod, type SearchParamValue } from '@/server/data/period';
import type { DungeonId, MonsterPlace } from '@/types/screen-api';

import { AbilitiesSection } from './abilities-section';
import { ComparisonSection } from './comparison-section';
import { MonsterAnchorBar } from './monster-anchor-bar';
import { MonsterInfoCard } from './monster-info-card';
import { MonsterKpiRow } from './monster-kpi-row';
import {
  MONSTER_INFO_HEIGHT,
  MONSTER_KPI_HEIGHT,
  MONSTER_SECTION_KEYS,
  type MonsterSectionKey,
} from './monster-layout';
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

// Figma 몬스터 상세 (309:209): the pinned top area (Page Header: breadcrumb, title, Period Legend;
// Anchor bar with the Detail Controls: 집계 범위, Calendar Button), then monster info, three KPI
// cards and four sections, 24 apart. Two routes share it:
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

/** Monster info, KPI cards and sections, 24 apart (the page puts them 20 under the top area). */
function Blocks({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-ak-24">{children}</div>;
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
 * Figma Loading / 몬스터 상세 (1104:7756): the pinned top area (title and breadcrumb when known, a
 * Skeleton / Block where the Period Legend and the Detail Controls go, Disabled anchor tabs), the
 * info and KPI skeletons and the first section's. Later sections are not drawn (Figma: they show
 * their own 불러오는 중).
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
      <DetailTopBar
        header={
          <PageHeader
            title={title}
            breadcrumb={breadcrumb ?? [{ label: '메인' }, { label: '몬스터' }]}
            filters={
              <div data-delayed-reveal className={BLOCK_REVEAL}>
                <SkeletonBlock className="h-ak-20 w-80" />
              </div>
            }
            aria-busy
          />
        }
        anchorBar={
          <MonsterAnchorBar
            disabled
            controls={
              <div data-delayed-reveal className={BLOCK_REVEAL}>
                <SkeletonBlock className="h-(--ak-size-control-md) w-75" />
              </div>
            }
          />
        }
      />
      <Blocks>
        <InfoSkeleton />
        <KpiSkeleton />
        <SectionSkeleton section="outcomes" />
      </Blocks>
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

async function OutcomesSlot({ args }: { args: MonsterCardArgs }) {
  const result = await getOutcomesCard(args);
  return result.ok ? (
    <OutcomesSection data={result.data} />
  ) : (
    <SectionError section="outcomes" error={result.error} />
  );
}

async function ComparisonSlot({
  args,
  controls,
  grade,
  catalog,
  defaultPeers,
}: {
  args: MonsterCardArgs;
  controls: MonsterControls;
  /** Role and grade for the caption: from /catalog, or GET /monsters/{id} for a rare monster. */
  grade: RoleGrade;
  catalog: CatalogData;
  defaultPeers: MonsterControls['comparisonPeers'];
}) {
  const result = await getComparisonCard(
    { ...args, peers: controls.comparisonPeers },
    grade,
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
  const result = await getReadinessCard({ ...args, by: controls.readinessBy });
  return result.ok ? (
    <ReadinessSection data={result.data} placeLabel={label} defaultBy={DEFAULT_READINESS_BY} />
  ) : (
    <SectionError section="readiness" error={result.error} />
  );
}

async function AbilitiesSlot({ args }: { args: MonsterCardArgs }) {
  const result = await getAbilitiesCard(args);
  return result.ok ? (
    <AbilitiesSection data={result.data} />
  ) : (
    <SectionError section="abilities" error={result.error} />
  );
}

/** 집계 범위 options of the route: every place, or from a dungeon that dungeon's stages. */
function scopeOptions(
  route: MonsterRoute,
  places: readonly MonsterPlace[],
  place: MonsterPlace | null,
  catalog: CatalogData,
): MonsterPlaceOption[] {
  // /monsters: a place outside the monster's places is already every place (placeAmong).
  if (route.kind === 'monster') return placeOptions(places, catalog.dungeonNames);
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

/** The info card, its own Suspense boundary (its call starts with the others). */
async function InfoSlot({ info }: { info: Promise<ScreenApiResult<MonsterInfoData>> }) {
  const result = await info;
  return result.ok ? (
    <MonsterInfoCard data={result.data} />
  ) : (
    <BlockError label="몬스터 정보" height={MONSTER_INFO_HEIGHT} error={result.error} />
  );
}

/** Every place-dependent card shows why the place is not known (다시 시도 asks again). */
function PlaceUnknown({ error }: { error: ScreenApiError }) {
  return (
    <>
      <BlockError label="핵심 숫자" height={MONSTER_KPI_HEIGHT} error={error} />
      {MONSTER_SECTION_KEYS.map((key) => (
        <SectionError key={key} section={key} error={error} />
      ))}
    </>
  );
}

async function MonsterBody({
  monsterId,
  query,
  route,
  catalog,
}: MonsterScreenProps & { catalog: CatalogData }) {
  const v = catalog.dataVersion;
  // GET /monsters/{id} starts now and is awaited only where it is needed, so the cards are asked
  // at the same time (SCREEN_API_GUIDE.md 5장: 화면을 열 때는 카드들을 동시에).
  const infoPromise = getMonsterInfo({ monsterId, v }, catalog.dungeonNames);
  const entry = catalog.monsters.get(monsterId);
  // A monster under 30 encounters is not in /catalog: its name and places come from
  // GET /monsters/{id} first (and an unknown id is a 404 there).
  const infoFirst = entry ? null : await infoPromise;
  if (infoFirst && !infoFirst.ok && infoFirst.error.kind === 'not-found') notFound();
  const firstInfo = infoFirst?.ok ? infoFirst.data : null;
  const places: readonly MonsterPlace[] = entry?.places ?? firstInfo?.places ?? [];

  const period = periodParams(query);
  const { view, compare, compareShown } = resolveOverviewPeriod(query, catalog.dates);
  // From a dungeon, `stage` is the dungeon page's stage (where the breadcrumb goes back to, none =
  // 전체) and `placeStage` the 집계 범위 picked here; without it the place follows `stage`
  // (5장 9번 on 전체).
  const backStage = route.kind === 'dungeon' ? parseDungeonStage(query.stage) : undefined;
  const pickedStage = route.kind === 'dungeon' ? parseDungeonStage(query.placeStage) : undefined;
  const basePlace =
    route.kind === 'dungeon' ? resolveDungeonPlace(route.dungeonId, backStage, places) : null;
  // A picked stage counts only when it is one of the Select's options (the monster's stages in this
  // dungeon and the stage it came in with), so a hand-made URL cannot ask for other places.
  const picked =
    route.kind === 'dungeon' && pickedStage !== undefined
      ? placeAmong({ area: route.dungeonId, stage: pickedStage }, [
          ...places,
          ...(basePlace ? [basePlace] : []),
        ])
      : null;
  const place =
    route.kind === 'dungeon' ? (picked ?? basePlace) : placeAmong(parsePlaceParams(query), places);
  // Without /catalog's entry and GET /monsters/{id} the places are not known: the cards would
  // silently add up every place, so they show the info card's error instead.
  const placeError = infoFirst && !infoFirst.ok ? infoFirst.error : null;
  const defaultPeers = route.kind === 'dungeon' ? 'area' : 'grade';
  const controls = parseMonsterControls(query, defaultPeers);
  // B from the URL when it was picked; otherwise the backend's default (the days right before).
  const args: MonsterCardArgs = {
    monsterId,
    to: view.to,
    days: view.days,
    v,
    place,
    ...(compare ? { compareTo: compare.to, compareDays: compare.days } : {}),
  };
  const label = placeLabel(place, catalog.dungeonNames);
  const name = entry?.name ?? firstInfo?.name ?? monsterId;
  const role = entry ? entry.role : (firstInfo?.role ?? null);
  const roleGrade: RoleGrade = entry
    ? { role: entry.role, grade: entry.grade }
    : { role: firstInfo?.role ?? null, grade: firstInfo?.grade ?? null };

  // Each section's slot by key; the page draws them in MONSTER_SECTION_KEYS order.
  const sectionSlots: Record<MonsterSectionKey, ReactNode> = {
    outcomes: <OutcomesSlot args={args} />,
    readiness: <ReadinessSlot args={args} controls={controls} label={label} />,
    abilities: <AbilitiesSlot args={args} />,
    comparison: (
      <ComparisonSlot
        args={args}
        controls={controls}
        grade={roleGrade}
        catalog={catalog}
        defaultPeers={defaultPeers}
      />
    ),
  };

  return (
    <>
      <DetailTopBar
        header={
          <PageHeader
            title={name}
            breadcrumb={breadcrumbOf(
              route,
              period,
              catalog,
              name,
              entry || firstInfo ? roleGroupLabel(role) : null,
              backStage,
            )}
            filters={<PeriodLegend view={view} compare={compareShown} />}
          />
        }
        anchorBar={
          <MonsterAnchorBar
            controls={
              <DetailControls>
                <DetailControlField label="집계 범위">
                  <MonsterPlaceSelect
                    value={placeValue(place)}
                    options={scopeOptions(route, places, place, catalog)}
                    mode={route.kind === 'dungeon' ? 'dungeon-stage' : 'place'}
                    baseValue={placeValue(basePlace)}
                  />
                </DetailControlField>
                <PeriodFilter
                  view={view}
                  compare={compareShown}
                  minDate={catalog.dates.from}
                  maxDate={catalog.dates.to}
                />
              </DetailControls>
            }
          />
        }
      />
      <Blocks>
        <Suspense fallback={<InfoSkeleton />}>
          <InfoSlot info={infoPromise} />
        </Suspense>
        {placeError ? (
          <PlaceUnknown error={placeError} />
        ) : (
          <>
            <Suspense fallback={<KpiSkeleton />}>
              <KpiSlot args={args} />
            </Suspense>
            {/* In MONSTER_SECTION_KEYS order (Figma 309:209): the one list the tabs read too. */}
            {MONSTER_SECTION_KEYS.map((key) => (
              <Suspense key={key} fallback={<SectionSkeleton section={key} />}>
                {sectionSlots[key]}
              </Suspense>
            ))}
          </>
        )}
      </Blocks>
    </>
  );
}

/**
 * The monster screen of either route. Waits for /catalog (cached, re-read every minute): it names
 * the monster and holds its places, so the info card and the other cards are then asked at once
 * and stream in. Only a monster missing from /catalog (under 30 encounters) waits for
 * GET /monsters/{id} first.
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
        <DetailTopBar
          header={
            <PageHeader
              title={monsterId}
              breadcrumb={breadcrumbOf(route, period, null, monsterId, null, undefined)}
            />
          }
          anchorBar={<MonsterAnchorBar />}
        />
        <Blocks>
          <BlockError label="몬스터 정보" height={MONSTER_INFO_HEIGHT} error={catalog.error} />
          <BlockError label="핵심 숫자" height={MONSTER_KPI_HEIGHT} error={catalog.error} />
          {MONSTER_SECTION_KEYS.map((key) => (
            <SectionError key={key} section={key} error={catalog.error} />
          ))}
        </Blocks>
      </>
    );
  }
  const entry = catalog.data.monsters.get(monsterId);
  const known = entry ? { name: entry.name, group: roleGroupLabel(entry.role) } : undefined;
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

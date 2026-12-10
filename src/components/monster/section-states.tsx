'use client';

import { DetailSection } from '@/components/detail/detail-section';
import { RetryErrorState, useRetry } from '@/components/feedback/retry-error';
import { SkeletonChart } from '@/components/feedback/skeleton-chart';
import type { ScreenApiError } from '@/server/data/screen-api';

import {
  MONSTER_INFO_HEIGHT,
  MONSTER_KPI_HEIGHT,
  MONSTER_SECTIONS,
  type MonsterSectionKey,
} from './monster-layout';

// Loading and error stand-ins of the monster screen: thin layers over G (SkeletonChart,
// ErrorState) at the Figma heights, so the page does not jump when the data comes.

/**
 * Section height outside its body: border 1 × 2, padding 20 × 2, Card Header 60 (title 36 + 4 +
 * subtitle 20), header–body gap 20. An error panel takes the rest of the Figma height.
 */
const SECTION_CHROME = 122;

/** A section's Skeleton / Chart at its Figma height (1-second hold as on 메인). */
export function SectionSkeleton({ section }: { section: MonsterSectionKey }) {
  const { id, title, height, skeleton } = MONSTER_SECTIONS[section];
  // The section's id while it loads too (as 던전 상세), so the anchor bar finds where it will be.
  return (
    <section id={id} aria-label={title} aria-busy className="flex flex-col">
      <SkeletonChart chart={skeleton} height={height} label={`${title} 불러오는 중`} />
    </section>
  );
}

/** Figma Loading / 몬스터 상세: Skeleton / Chart 몬스터 정보 (1169:7176). */
export function InfoSkeleton() {
  return (
    <div aria-busy className="flex flex-col">
      <SkeletonChart
        chart="monster-info"
        height={MONSTER_INFO_HEIGHT}
        label="몬스터 정보 불러오는 중"
      />
    </div>
  );
}

/** Figma Loading / 몬스터 상세: three Skeleton / Chart KPI 카드 (1169:7168), 12 apart. */
export function KpiSkeleton() {
  return (
    <div aria-busy className="grid grid-cols-3 gap-ak-12">
      {['교전 수', '100교전당 사망', '몬스터 처치율'].map((label) => (
        <SkeletonChart
          key={label}
          chart="kpi-card"
          height={MONSTER_KPI_HEIGHT}
          label={`${label} 불러오는 중`}
        />
      ))}
    </div>
  );
}

/**
 * A section whose call failed (Figma 오류 306:1043): the error stays in this section at its Figma
 * height. 다시 시도 asks again (failures are not cached) and moves focus into the section.
 */
export function SectionError({
  section,
  error,
}: {
  section: MonsterSectionKey;
  error: ScreenApiError;
}) {
  const { id, title, subtitle, height } = MONSTER_SECTIONS[section];
  const { contentRef, pending, retry } = useRetry();
  return (
    <DetailSection id={id} title={title} subtitle={subtitle} contentRef={contentRef} busy={pending}>
      <RetryErrorState
        error={error}
        height={height - SECTION_CHROME}
        pending={pending}
        onRetry={retry}
      />
    </DetailSection>
  );
}

/**
 * Monster info or the KPI row could not be filled: one error box at that row's Figma height (the
 * panel grows if its text needs more room).
 */
export function BlockError({
  label,
  height,
  error,
}: {
  label: string;
  height: number;
  error: ScreenApiError;
}) {
  const { contentRef, pending, retry } = useRetry();
  return (
    <section
      aria-label={label}
      className="flex rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface"
    >
      <div
        ref={contentRef}
        tabIndex={-1}
        aria-busy={pending || undefined}
        className="flex flex-1 outline-hidden"
      >
        <RetryErrorState error={error} height={height - 2} pending={pending} onRetry={retry} />
      </div>
    </section>
  );
}

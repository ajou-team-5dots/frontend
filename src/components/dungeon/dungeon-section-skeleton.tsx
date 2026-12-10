import { SkeletonChart } from '@/components/feedback/skeleton-chart';
import { cn } from '@/lib/utils';

import { DUNGEON_SECTIONS, type DungeonSectionKey } from './dungeon-layout';

/**
 * Where a section is taller than its Figma height on some screens, the place it holds there (CSS
 * breakpoints, so it is right before hydration too). The silhouette stays at the Figma height and
 * its box fills the rest. 사망: under 2xl the note under the map chips and, at 1440, the subtitle
 * add a line each (643 → 685).
 */
const TALLER: Partial<Record<DungeonSectionKey, string>> = {
  deaths: 'min-h-171.25 2xl:min-h-0',
};

/**
 * Suspense fallback of one section (Figma Loading / 던전 상세 1105:6345): the section's Skeleton /
 * Chart at the section's Figma height, empty for the first second (SkeletonChart's hold).
 */
export function DungeonSectionSkeleton({ section }: { section: DungeonSectionKey }) {
  const { id, title, height, skeleton } = DUNGEON_SECTIONS[section];
  return (
    <section id={id} aria-label={title} aria-busy className={cn('flex flex-col', TALLER[section])}>
      <SkeletonChart chart={skeleton} height={height} label={`${title} 불러오는 중`} />
    </section>
  );
}

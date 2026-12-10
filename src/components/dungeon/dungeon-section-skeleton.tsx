import { SkeletonChart } from '@/components/feedback/skeleton-chart';

import { DUNGEON_SECTIONS, type DungeonSectionKey } from './dungeon-layout';

/**
 * Suspense fallback of one section (Figma Loading / 던전 상세 1105:6345): the section's Skeleton /
 * Chart at the section's Figma height, empty for the first second (SkeletonChart's hold).
 */
export function DungeonSectionSkeleton({ section }: { section: DungeonSectionKey }) {
  const { id, title, height, skeleton } = DUNGEON_SECTIONS[section];
  return (
    <section id={id} aria-label={title} aria-busy className="flex flex-col">
      <SkeletonChart chart={skeleton} height={height} label={`${title} 불러오는 중`} />
    </section>
  );
}

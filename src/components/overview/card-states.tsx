import { SkeletonChart } from '@/components/feedback/skeleton-chart';
import { cn } from '@/lib/utils';

import { cardPlace, minCardHeight, type OverviewCardKey, OVERVIEW_CARDS } from './overview-layout';

/**
 * Skeleton / Block has no delay of its own: the same 1-second hold as SkeletonChart's default
 * (Figma 04.2: a load that ends within 1 second shows no skeleton), as a CSS animation delay so it
 * also holds in a server-streamed fallback. No transition (Figma gives no values).
 */
export const BLOCK_REVEAL = 'animate-in fade-in duration-0 fill-mode-backwards delay-1000';

/**
 * Suspense fallback of one card (Figma Loading / 메인 1104:6095): the card's Skeleton / Chart at
 * the card's Figma height, in a place as tall as the loaded card will be (min-height: the row
 * height of the screen). Where the rows are shorter than Figma's (overview-short) the silhouette
 * is drawn at the row's minimum instead, so it never pushes the place past the loaded card; the
 * box still fills the place. SkeletonChart keeps the place empty for the first second.
 */
export function CardSkeleton({ card }: { card: OverviewCardKey }) {
  const { title, height, skeleton } = OVERVIEW_CARDS[card];
  const label = `${title} 불러오는 중`;
  return (
    <section aria-label={title} aria-busy className={cn('flex flex-col', cardPlace(card))}>
      <div className="flex flex-1 flex-col overview-short:hidden">
        <SkeletonChart chart={skeleton} height={height} label={label} />
      </div>
      <div className="hidden flex-1 flex-col overview-short:flex">
        <SkeletonChart chart={skeleton} height={minCardHeight(card)} label={label} />
      </div>
    </section>
  );
}

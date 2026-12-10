import { SkeletonChart } from '@/components/feedback/skeleton-chart';
import { cn } from '@/lib/utils';

import { cardPlace, type OverviewCardKey, OVERVIEW_CARDS } from './overview-layout';

// Moved to feedback (shared by every screen); kept here for existing imports.
export { describeScreenApiError, isRetryable } from '@/components/feedback/screen-api-error';

/**
 * Skeleton / Block has no delay of its own: the same 1-second hold as SkeletonChart's default
 * (Figma 04.2: a load that ends within 1 second shows no skeleton), as a CSS animation delay so it
 * also holds in a server-streamed fallback. No transition (Figma gives no values).
 */
export const BLOCK_REVEAL = 'animate-in fade-in duration-0 fill-mode-backwards delay-1000';

/**
 * Suspense fallback of one card (Figma Loading / 메인 1104:6095): the card's Skeleton / Chart at
 * the card's Figma height, in a place as tall as the loaded card will be (min-height with the
 * row's share of a taller screen). SkeletonChart keeps the place empty for the first second.
 */
export function CardSkeleton({ card }: { card: OverviewCardKey }) {
  const { title, height, skeleton } = OVERVIEW_CARDS[card];
  return (
    <section aria-label={title} aria-busy className={cn('flex flex-col', cardPlace(card))}>
      <SkeletonChart chart={skeleton} height={height} label={`${title} 불러오는 중`} />
    </section>
  );
}

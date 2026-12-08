import { SkeletonChart } from '@/components/feedback/skeleton-chart';
import { cn } from '@/lib/utils';
import type { ScreenApiError } from '@/server/data/screen-api';

import { cardPlace, type OverviewCardKey, OVERVIEW_CARDS } from './overview-layout';

/** ErrorState description for each failure; the status code is shown so it can be reported. */
export function describeScreenApiError(error: ScreenApiError): string {
  const code = error.status == null ? '' : ` (${error.status})`;
  switch (error.kind) {
    case 'unauthorized':
      return `API 키가 맞지 않아 데이터를 불러오지 못했습니다.${code}`;
    case 'unavailable':
      return `백엔드가 데이터를 준비하고 있습니다. ${
        error.retryAfter == null ? '잠시' : `${error.retryAfter}초`
      } 뒤 다시 시도하세요.${code}`;
    case 'bad-request':
      return `조회 조건이 올바르지 않습니다.${code}`;
    case 'not-found':
      return `데이터를 찾을 수 없습니다.${code}`;
    case 'network':
      return '백엔드에 연결하지 못했습니다. 잠시 후 다시 시도하세요.';
    case 'config':
      return '백엔드 주소나 API 키가 설정되지 않았습니다.';
    default:
      return `백엔드 오류로 데이터를 불러오지 못했습니다.${code}`;
  }
}

/** Failures a second try can fix (the others need a new key, query or setting). */
export const isRetryable = (error: ScreenApiError) =>
  error.kind === 'network' || error.kind === 'unavailable' || error.kind === 'server';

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

import { SkeletonChart } from '@/components/feedback/skeleton-chart';
import type { ScreenApiError } from '@/server/data/screen-api';

import { type OverviewCardKey, OVERVIEW_CARDS } from './overview-layout';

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
 * Figma 04.2: a load that ends within 1 second shows no skeleton. SkeletonChart's own `delay`
 * runs in an effect, and a Suspense fallback streamed from the server is never hydrated while
 * its content is pending, so that timer never fires there. The silhouette is rendered at once
 * (delay 0) and this wrapper keeps it invisible for the first second with a CSS animation delay
 * (tw-animate-css), which needs no script. The place keeps its height all along.
 */
export const DELAYED_REVEAL = 'animate-in fade-in fill-mode-backwards delay-1000';

/**
 * Suspense fallback of one card (Figma Loading / 메인 1104:6095): the card's Skeleton / Chart at
 * the card's Figma height, shown after 1 second.
 */
export function CardSkeleton({ card }: { card: OverviewCardKey }) {
  const { title, span, height, skeleton } = OVERVIEW_CARDS[card];
  return (
    <section aria-label={title} aria-busy className={span}>
      <div className={DELAYED_REVEAL}>
        <SkeletonChart chart={skeleton} height={height} delay={0} label={`${title} 불러오는 중`} />
      </div>
    </section>
  );
}

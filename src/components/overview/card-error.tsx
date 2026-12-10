'use client';

import { RetryErrorState, useRetry } from '@/components/feedback/retry-error';
import type { ScreenApiError } from '@/server/data/screen-api';

import { OverviewCard } from './overview-card';
import { cardPlace, minCardHeight, type OverviewCardKey, OVERVIEW_CARDS } from './overview-layout';

/**
 * Card height outside the content slot of an error card: border 1 × 2, padding 20 × 2, Card
 * Header 36 (title only), header–content gap 16. The panel holds the rest of the row's minimum
 * and fills the slot, so the card keeps the row height of the screen (04.2: the card keeps its
 * height): the Figma height, or less on a shorter screen.
 */
const CARD_CHROME = 94;

interface CardErrorProps {
  card: OverviewCardKey;
  error: ScreenApiError;
}

/**
 * A card whose call failed (Figma 오류 306:1043): the error stays in this card, the others still
 * render. 다시 시도 asks the server again (failures are not cached) and moves focus to the card's
 * content slot, which stays while the button goes away.
 */
export function CardError({ card, error }: CardErrorProps) {
  const { title } = OVERVIEW_CARDS[card];
  const { contentRef, pending, retry } = useRetry();
  return (
    <OverviewCard title={title} contentRef={contentRef} busy={pending} className={cardPlace(card)}>
      <RetryErrorState
        error={error}
        height={minCardHeight(card) - CARD_CHROME}
        pending={pending}
        onRetry={retry}
      />
    </OverviewCard>
  );
}

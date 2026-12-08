'use client';

import { useRef, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { ErrorState } from '@/components/feedback/state-panel';
import type { ScreenApiError } from '@/server/data/screen-api';

import { describeScreenApiError, isRetryable } from './card-states';
import { HeldHeight, OverviewCard } from './overview-card';
import { cardPlace, type OverviewCardKey, OVERVIEW_CARDS } from './overview-layout';

/**
 * Card height outside the content slot of an error card: border 1 × 2, padding 20 × 2, Card
 * Header 36 (title only), header–content gap 16. The panel fills the rest, so the card keeps its
 * Figma height (04.2: the card keeps its height).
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
  const { title, height } = OVERVIEW_CARDS[card];
  const router = useRouter();
  const contentRef = useRef<HTMLDivElement>(null);
  const [pending, startTransition] = useTransition();
  const retry = () => {
    contentRef.current?.focus();
    startTransition(() => router.refresh());
  };
  return (
    <OverviewCard title={title} contentRef={contentRef} busy={pending} className={cardPlace(card)}>
      <HeldHeight height={height - CARD_CHROME}>
        <ErrorState
          description={describeScreenApiError(error)}
          onRetry={isRetryable(error) && !pending ? retry : undefined}
        />
      </HeldHeight>
    </OverviewCard>
  );
}

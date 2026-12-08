'use client';

import { useRef, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { ErrorState } from '@/components/feedback/state-panel';
import type { ScreenApiError } from '@/server/data/screen-api';

import { describeScreenApiError, isRetryable } from './card-states';
import { HeldHeight, OverviewCard } from './overview-card';
import { type OverviewCardKey, OVERVIEW_CARDS } from './overview-layout';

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
  const { title, span, contentHeight } = OVERVIEW_CARDS[card];
  const router = useRouter();
  const contentRef = useRef<HTMLDivElement>(null);
  const [pending, startTransition] = useTransition();
  const retry = () => {
    contentRef.current?.focus();
    startTransition(() => router.refresh());
  };
  return (
    <OverviewCard title={title} contentRef={contentRef} busy={pending} className={span}>
      <HeldHeight height={contentHeight}>
        <ErrorState
          description={describeScreenApiError(error)}
          onRetry={isRetryable(error) && !pending ? retry : undefined}
        />
      </HeldHeight>
    </OverviewCard>
  );
}

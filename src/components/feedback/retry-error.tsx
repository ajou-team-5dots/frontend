'use client';

import { useRef, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import type { ScreenApiError } from '@/server/data/screen-api';

import { HeldHeight } from './held-height';
import { describeScreenApiError, isRetryable } from './screen-api-error';
import { ErrorState } from './state-panel';

/**
 * 다시 시도 of a card or section whose call failed: moves focus to `contentRef` (the content slot,
 * which stays while the button goes away) and asks the server again (failures are not cached).
 * `pending` is true until the new answer is in.
 */
export function useRetry() {
  const router = useRouter();
  const contentRef = useRef<HTMLDivElement>(null);
  const [pending, startTransition] = useTransition();
  const retry = () => {
    contentRef.current?.focus();
    startTransition(() => router.refresh());
  };
  return { contentRef, pending, retry };
}

interface RetryErrorStateProps {
  error: ScreenApiError;
  /** Height the panel keeps (the content's Figma height), so the card does not jump. */
  height: number;
  /** From useRetry: while asking again the button goes away. */
  pending: boolean;
  onRetry: () => void;
}

/**
 * Figma 오류 (306:1043) in a card or section: the failure's words and status code, and 다시 시도
 * only where a second try can help (network · 503 · 5xx), at a held height.
 */
export function RetryErrorState({ error, height, pending, onRetry }: RetryErrorStateProps) {
  return (
    <HeldHeight height={height}>
      <ErrorState
        description={describeScreenApiError(error)}
        onRetry={isRetryable(error) && !pending ? onRetry : undefined}
      />
    </HeldHeight>
  );
}

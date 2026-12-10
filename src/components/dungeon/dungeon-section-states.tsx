'use client';

import { useRef, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { DetailSection } from '@/components/detail/detail-section';
import { ErrorState } from '@/components/feedback/state-panel';
import { HeldHeight } from '@/components/overview/overview-card';
import { describeScreenApiError, isRetryable } from '@/components/overview/card-states';
import type { ScreenApiError } from '@/server/data/screen-api';

import { DUNGEON_SECTIONS, type DungeonSectionKey, SECTION_CHROME } from './dungeon-layout';

interface DungeonSectionErrorProps {
  section: DungeonSectionKey;
  error: ScreenApiError;
}

/**
 * A section whose call failed (Figma 오류 306:1043, as on the main screen): the error stays in
 * this section at its Figma height, the others still render. 다시 시도 (network · 503 · 5xx only)
 * asks the server again and moves focus to the section body.
 */
export function DungeonSectionError({ section, error }: DungeonSectionErrorProps) {
  const { id, title, subtitle, height } = DUNGEON_SECTIONS[section];
  const router = useRouter();
  const contentRef = useRef<HTMLDivElement>(null);
  const [pending, startTransition] = useTransition();
  const retry = () => {
    contentRef.current?.focus();
    startTransition(() => router.refresh());
  };
  return (
    <DetailSection id={id} title={title} subtitle={subtitle} contentRef={contentRef} busy={pending}>
      <HeldHeight height={height - SECTION_CHROME}>
        <ErrorState
          description={describeScreenApiError(error)}
          onRetry={isRetryable(error) && !pending ? retry : undefined}
        />
      </HeldHeight>
    </DetailSection>
  );
}

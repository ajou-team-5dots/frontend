'use client';

import { DetailSection } from '@/components/detail/detail-section';
import { RetryErrorState, useRetry } from '@/components/feedback/retry-error';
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
  const { contentRef, pending, retry } = useRetry();
  return (
    <DetailSection id={id} title={title} subtitle={subtitle} contentRef={contentRef} busy={pending}>
      <RetryErrorState
        error={error}
        height={height - SECTION_CHROME}
        pending={pending}
        onRetry={retry}
      />
    </DetailSection>
  );
}

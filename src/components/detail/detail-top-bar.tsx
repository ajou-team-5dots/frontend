import type { ReactNode } from 'react';

interface DetailTopBarProps {
  /** The Page Header (breadcrumb, title, Period Legend), 78 high. */
  header: ReactNode;
  /** The Anchor bar with the Detail Controls at its right end, 52 high. */
  anchorBar: ReactNode;
}

/**
 * Figma 상단 고정 영역 of the detail pages (던전 상세 1433:10865, 몬스터 상세 1433:10910): the Page
 * Header and the Anchor bar in one frame that stays at the top of the window while the page
 * scrolls. bg/canvas so the sections do not show through, 20 on top, 16 sides (it spans the whole
 * content area, so it reaches past the page's 16 sides), header and bar 8 apart, then a 1px
 * border/subtle line: 20 + 78 + 8 + 52 + 1 = 159. The sections start 20 below it.
 */
export function DetailTopBar({ header, anchorBar }: DetailTopBarProps) {
  return (
    <div
      data-slot="detail-top"
      className="sticky top-0 z-10 -mx-ak-16 flex flex-col gap-ak-8 border-b-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-canvas px-ak-16 pt-ak-20"
    >
      {header}
      {anchorBar}
    </div>
  );
}

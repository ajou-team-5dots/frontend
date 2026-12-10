import type { ReactNode } from 'react';

/**
 * Keeps `height` for a state panel (empty, error) in the content slot, the way EmptyState does
 * for a plot: an invisible svg in the same grid cell, so the panel can still grow past it.
 */
export function HeldHeight({ height, children }: { height: number; children: ReactNode }) {
  return (
    <div className="grid w-full flex-1">
      <svg
        aria-hidden
        focusable="false"
        width={0}
        height={height}
        className="col-start-1 row-start-1"
      />
      <div className="col-start-1 row-start-1 flex">{children}</div>
    </div>
  );
}

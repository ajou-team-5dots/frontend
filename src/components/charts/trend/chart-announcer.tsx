'use client';

import { useEffect } from 'react';
import { useActiveTooltipDataPoints, useActiveTooltipLabel, useIsTooltipActive } from 'recharts';

interface ChartAnnouncerProps {
  /** Text for the active point, e.g. "11/12 · 교전 수, 숲 612회, 바위산 1,661회". */
  describe: (label: unknown, points: readonly unknown[]) => string;
  /** Receives the text ('' when the tooltip closes); show it in a ChartLiveRegion. */
  onAnnounce: (text: string) => void;
}

/**
 * Put inside a recharts chart. Reads the active tooltip point (hover or arrow keys) and hands a
 * text version to onAnnounce, so screen readers hear what the tooltip shows. Renders nothing.
 */
export function ChartAnnouncer({ describe, onAnnounce }: ChartAnnouncerProps) {
  const active = useIsTooltipActive();
  const label = useActiveTooltipLabel();
  const points = useActiveTooltipDataPoints();
  const text = active ? describe(label, points ?? []) : '';
  useEffect(() => {
    onAnnounce(text);
  }, [text, onAnnounce]);
  return null;
}

/** Screen-reader-only polite live region for the tooltip text (kept mounted so it announces). */
export function ChartLiveRegion({ text }: { text: string }) {
  return (
    <p className="sr-only" aria-live="polite">
      {text}
    </p>
  );
}

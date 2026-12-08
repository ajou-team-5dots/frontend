import { cn } from '@/lib/utils';
import { DATAVIZ } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

/** One category and its share, 0–100. */
export interface RatioTrackRow {
  key: string;
  /** AK/Label/M, e.g. "수집 위주". */
  label: string;
  /** Share, %. Shown as a whole number. */
  value: number;
  /** Fill color, a DATAVIZ var (category color as is). */
  color: string;
}

interface RatioTrackBarProps {
  /** Accessible name of the chart (role="figure"). */
  label: string;
  /** Up to 3 rows; a set that sums to 100 reads better as one 100% stacked bar (Figma note). */
  rows: readonly RatioTrackRow[];
  className?: string;
}

// Figma 326:1901: rows 20 high, track 10 high centered in the row, both ends fully round (5).
const ROW_HEIGHT = 20;
const TRACK_HEIGHT = 10;
const TRACK_TOP = (ROW_HEIGHT - TRACK_HEIGHT) / 2;
const TRACK_RADIUS = TRACK_HEIGHT / 2;

/**
 * Figma Chart / 분포와 비교 / 비율 막대(트랙) (326:1901): one share per row on a viz/track
 * background (track end = 100%), the name and the % in a 140 column on the left. Each row is a
 * meter (role="meter", aria-valuenow). Not used on any screen yet (issue #13: low priority).
 */
export function RatioTrackBar({ label, rows, className }: RatioTrackBarProps) {
  if (rows.length === 0) {
    return (
      <div role="figure" aria-label={label} className={cn('w-full', className)}>
        <EmptyState height={ROW_HEIGHT} />
      </div>
    );
  }
  // Rows 42 apart in Figma (gap 22): no 22 token, so gap 20 (Figma 오타 판단). Label column 140
  // (w-35) has no token either.
  return (
    <div
      role="figure"
      aria-label={label}
      className={cn('flex w-full flex-col gap-ak-20 pr-ak-40 font-sans', className)}
    >
      {rows.map((row) => {
        const value = Math.min(Math.max(row.value, 0), 100);
        const text = `${Math.round(value)}%`;
        return (
          <div
            key={row.key}
            role="meter"
            aria-label={row.label}
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={text}
            className="flex items-center"
          >
            <span className="flex w-35 shrink-0 justify-between gap-ak-8 pr-ak-20">
              <span className="text-ak-label-m text-ak-text-primary">{row.label}</span>
              <span className="text-ak-label-m-strong text-ak-text-primary">{text}</span>
            </span>
            <svg height={ROW_HEIGHT} className="min-w-0 flex-1" aria-hidden>
              <rect
                y={TRACK_TOP}
                width="100%"
                height={TRACK_HEIGHT}
                rx={TRACK_RADIUS}
                fill={DATAVIZ.track}
              />
              {value > 0 && (
                <rect
                  y={TRACK_TOP}
                  width={`${value}%`}
                  height={TRACK_HEIGHT}
                  rx={TRACK_RADIUS}
                  fill={row.color}
                />
              )}
            </svg>
          </div>
        );
      })}
    </div>
  );
}

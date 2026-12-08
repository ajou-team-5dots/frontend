import { cn } from '@/lib/utils';

// Figma Ring 12×12: Track and Arc are rings with innerRadius 0.66, so the band is 6 − 3.96 =
// 2.04 wide on a 4.98 radius. Arc = the quarter from 12 o'clock to 3 o'clock.
const RADIUS = 4.98;
const BAND = 2.04;

interface StatusUpdatingProps {
  /** Figma Label. */
  label?: string;
  className?: string;
}

/**
 * Figma Status / 업데이트 중 (1104:6086): shown while the same target reloads its values (section
 * period, comparison period, a filter inside a card), 8 next to the control's label. Ring 12
 * (track border/subtle, quarter arc text/secondary, no motion) + 6 + AK/Caption text/secondary.
 * Not for the page load or the header period change. A polite live region, so the change is
 * announced once.
 */
export function StatusUpdating({ label = '업데이트 중', className }: StatusUpdatingProps) {
  return (
    <span
      role="status"
      className={cn(
        'inline-flex shrink-0 items-center gap-ak-6 text-ak-caption whitespace-nowrap text-ak-text-secondary',
        className,
      )}
    >
      <svg aria-hidden width={12} height={12} viewBox="0 0 12 12" fill="none" className="shrink-0">
        <circle cx={6} cy={6} r={RADIUS} strokeWidth={BAND} className="stroke-ak-border-subtle" />
        <path
          d={`M6 ${6 - RADIUS}A${RADIUS} ${RADIUS} 0 0 1 ${6 + RADIUS} 6`}
          strokeWidth={BAND}
          className="stroke-ak-text-secondary"
        />
      </svg>
      {label}
    </span>
  );
}

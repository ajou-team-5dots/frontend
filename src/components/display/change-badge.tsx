import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

interface NeutralChangeBadgeProps {
  /** Figma Tone=Neutral, Direction=None: within the usual range, shows "평소". */
  tone: 'neutral';
  className?: string;
}

interface DirectedChangeBadgeProps {
  /** Figma Tone: the burden. harder = red, easier = teal. */
  tone: 'harder' | 'easier';
  /** Figma Direction: which way the metric moved (arrow). Independent of tone. */
  direction: 'up' | 'down';
  /** Figma Value, e.g. "3%". */
  value: string;
  className?: string;
}

type ChangeBadgeProps = NeutralChangeBadgeProps | DirectedChangeBadgeProps;

const TONE_LABEL = { harder: '어려워짐', easier: '쉬워짐' } as const;

/**
 * Figma Change Badge (292:286): a change outside the usual range. Tone (burden) and Direction
 * (metric) are separate, e.g. death rate down = easier + down, kill time up = harder + up.
 * Height 28, radius/md, 12 sides. Color, arrow and number together so it does not rely on
 * color alone; the tone is also given to screen readers. Figma defines 5 of the 9 pairs:
 * harder/easier × up/down and neutral alone.
 */
export function ChangeBadge(props: ChangeBadgeProps) {
  const { tone, className } = props;
  if (tone === 'neutral') {
    return (
      <span
        className={cn(
          'inline-flex h-(--ak-size-control-sm) items-center justify-center rounded-md px-ak-12 text-ak-body-s whitespace-nowrap text-ak-viz-diverging-neutral-ink',
          className,
        )}
      >
        평소
      </span>
    );
  }
  const { direction, value } = props;
  return (
    <span
      className={cn(
        'inline-flex h-(--ak-size-control-sm) items-center justify-center gap-ak-4 rounded-md px-ak-12 text-ak-label-m-strong whitespace-nowrap tabular-nums',
        tone === 'harder'
          ? 'bg-ak-viz-diverging-harder-fill text-ak-viz-diverging-harder-ink'
          : 'bg-ak-viz-diverging-easier-fill text-ak-viz-diverging-easier-ink',
        className,
      )}
    >
      <Icon
        name={direction === 'up' ? 'arrow-up' : 'arrow-down'}
        label={direction === 'up' ? '증가' : '감소'}
      />
      {value}
      <span className="sr-only">{`, ${TONE_LABEL[tone]}`}</span>
    </span>
  );
}

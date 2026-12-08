import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, RADIUS } from '@/styles/tokens';

/** Figma Direction. Up = grew, Down = shrank, Zero = no change, Empty = no value ("–"). */
export type ChangeDirection = 'up' | 'down' | 'zero' | 'empty';

/** Figma Sample. Low = fewer than 30 encounters behind the change. */
export type ChangeSample = 'default' | 'low';

interface ChangeBadgeValueProps {
  direction: 'up' | 'down' | 'zero';
  /**
   * Figma Value, already formatted: the relative change (viewed − comparison) ÷ comparison × 100
   * with one decimal and "%" (rates such as the kill rate too), e.g. "3.3%". No value → Empty.
   */
  value: string;
  sample?: ChangeSample;
  className?: string;
}

interface ChangeBadgeEmptyProps {
  direction: 'empty';
  value?: undefined;
  sample?: ChangeSample;
  className?: string;
}

/**
 * @deprecated Old Figma Tone × Direction API (before 12/08). Figma now colors by direction only;
 * tone is ignored and neutral shows as Zero with "평소". Use `direction` + `value` instead.
 */
type LegacyChangeBadgeProps =
  | { tone: 'neutral'; className?: string }
  | { tone: 'harder' | 'easier'; direction: 'up' | 'down'; value: string; className?: string };

type ChangeBadgeProps = ChangeBadgeValueProps | ChangeBadgeEmptyProps | LegacyChangeBadgeProps;

// Fill and ink by direction (Figma viz/diverging/increase-* = red, decrease-* = teal).
const DIRECTION_CLASS: Record<ChangeDirection, { fill?: string; ink: string }> = {
  up: { fill: 'bg-ak-viz-diverging-increase-fill', ink: 'text-ak-viz-diverging-increase-ink' },
  down: { fill: 'bg-ak-viz-diverging-decrease-fill', ink: 'text-ak-viz-diverging-decrease-ink' },
  zero: { ink: 'text-ak-viz-diverging-neutral-ink' },
  empty: { ink: 'text-ak-viz-diverging-neutral-ink' },
};

const DIRECTION_LABEL: Record<ChangeDirection, string> = {
  up: '증가',
  down: '감소',
  zero: '변화 없음',
  empty: '값 없음',
};

const normalize = (props: ChangeBadgeProps): ChangeBadgeValueProps | ChangeBadgeEmptyProps => {
  if (!('tone' in props)) return props;
  if (props.tone === 'neutral') {
    return { direction: 'zero', value: '평소', className: props.className };
  }
  return { direction: props.direction, value: props.value, className: props.className };
};

/**
 * Figma Change Badge (292:286): change between two periods, colored by direction. Height 28,
 * radius/md, 12 sides, icon–value gap 4, AK/Label/M-Strong. Zero has no fill and a 1px
 * border/subtle; Empty shows "–". Sample=Low keeps the ink but fades only the fill to
 * opacity/low-sample and draws a 1px dashed (3/2) viz/low-sample border. Hover (every variant)
 * = a 1px border/control border, plus bg/surface-subtle for Zero and Empty; Low keeps the dash.
 * Strokes are inside in Figma, so they are drawn without changing the size (outline or SVG).
 */
export function ChangeBadge(props: ChangeBadgeProps) {
  const { direction, value, sample = 'default', className } = normalize(props);
  const low = sample === 'low';
  const { fill, ink } = DIRECTION_CLASS[direction];
  const plain = direction === 'zero' || direction === 'empty';

  return (
    <span
      className={cn(
        'group/change-badge relative isolate inline-flex h-(--ak-size-control-sm) items-center justify-center gap-ak-4 rounded-md px-ak-12 text-ak-label-m-strong whitespace-nowrap transition-colors duration-150 ease-out motion-reduce:transition-none',
        ink,
        !low && fill,
        !low &&
          'outline-(length:--ak-border-width-thin) -outline-offset-1 outline-solid hover:outline-ak-border-control',
        !low && (direction === 'zero' ? 'outline-ak-border-subtle' : 'outline-transparent'),
        plain && 'hover:bg-ak-bg-surface-subtle',
        className,
      )}
    >
      {low && fill ? (
        <span
          aria-hidden
          className={cn(
            'absolute inset-0 -z-10 rounded-md opacity-(--ak-opacity-low-sample)',
            fill,
          )}
        />
      ) : null}
      {low ? (
        // 1px dashed border (3/2) inside the box, as Figma's dashed inside stroke.
        <span
          aria-hidden
          className="pointer-events-none absolute top-0 right-(--ak-border-width-thin) bottom-(--ak-border-width-thin) left-0"
        >
          <svg className="block size-full overflow-visible">
            <rect
              x="0.5"
              y="0.5"
              width="100%"
              height="100%"
              rx={RADIUS.md - BORDER_WIDTH.thin / 2}
              fill="none"
              strokeWidth={BORDER_WIDTH.thin}
              strokeDasharray="3 2"
              className="stroke-ak-viz-low-sample transition-colors duration-150 ease-out group-hover/change-badge:stroke-ak-border-control motion-reduce:transition-none"
            />
          </svg>
        </span>
      ) : null}
      {direction === 'up' || direction === 'down' ? (
        <Icon name={direction === 'up' ? 'arrow-up' : 'arrow-down'} />
      ) : null}
      {direction === 'empty' ? <span aria-hidden>–</span> : value}
      <span className="sr-only">{`, ${DIRECTION_LABEL[direction]}${low ? ', 표본 적음' : ''}`}</span>
    </span>
  );
}

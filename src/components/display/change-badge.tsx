import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, RADIUS } from '@/styles/tokens';

/** Figma Direction. Up = grew, Down = shrank, Zero = no change, Empty = no value ("–"). */
export type ChangeDirection = 'up' | 'down' | 'zero' | 'empty';

/** Figma Sample. Low = fewer than 30 encounters behind the change. */
export type ChangeSample = 'default' | 'low';

/**
 * Default = Figma 12 sides, hugging the value. Compact, for a table cell: every badge is the same
 * 88 wide (w-22, Tailwind scale; no token), content centered, so a column of badges lines up
 * (user decision 12/10). 88 holds the widest value the overview writes, "↑ 99.9%p" (4 sides),
 * and the overview change table gives each cell 91–97px between 1536 and 1920. Figma has no
 * compact variant (its badges fill the cell less 6 each side); the height, gap, type and colors
 * stay the same. End = the Figma cell-detail dialog's instance (1043:13976): 12 left, none on the
 * right, so the value ends on the row's right edge like the values above it; it cannot be pressed
 * there, so it has no hover look.
 */
export type ChangeDensity = 'default' | 'compact' | 'end';

interface ChangeBadgeValueProps {
  direction: 'up' | 'down' | 'zero';
  /**
   * Figma Value, already formatted: the change view − compare in the metric's own unit (rates in
   * %p, times in 초), e.g. "0.3%p", "0.2초". No value → Empty.
   */
  value: string;
  sample?: ChangeSample;
  density?: ChangeDensity;
  className?: string;
}

interface ChangeBadgeEmptyProps {
  direction: 'empty';
  value?: undefined;
  sample?: ChangeSample;
  density?: ChangeDensity;
  className?: string;
}

type ChangeBadgeProps = ChangeBadgeValueProps | ChangeBadgeEmptyProps;

// Ink by direction (Figma viz/diverging/increase-ink = red, decrease-ink = blue). No fill.
const DIRECTION_INK: Record<ChangeDirection, string> = {
  up: 'text-ak-viz-diverging-increase-ink',
  down: 'text-ak-viz-diverging-decrease-ink',
  zero: 'text-ak-viz-diverging-neutral-ink',
  empty: 'text-ak-viz-diverging-neutral-ink',
};

const DIRECTION_LABEL: Record<ChangeDirection, string> = {
  up: '증가',
  down: '감소',
  zero: '변화 없음',
  empty: '값 없음',
};

/**
 * Figma Change Badge (292:286): the change between two periods (view − compare), colored by
 * direction, no fill (the table has no background). Height 28, radius/md, 12 sides, icon–value
 * gap 4, AK/Label/M-Strong. Empty shows "–". Sample=Low (fewer than 30 encounters) adds only a 1px
 * dashed (3/2) viz/low-sample border; the value and arrow keep their ink. Hover (every variant) =
 * bg/surface-subtle and a 1px border/control border (dashed for Low), also while a parent named
 * group/cell is hovered (the change table's cell button). Strokes are inside in Figma,
 * so they are drawn without changing the size (outline or SVG).
 */
export function ChangeBadge(props: ChangeBadgeProps) {
  const { direction, value, sample = 'default', density = 'default', className } = props;
  const low = sample === 'low';
  // The end badge sits in the cell detail, where it cannot be pressed: no hover look.
  const hoverable = density !== 'end';

  return (
    <span
      data-direction={direction}
      data-sample={sample}
      data-density={density}
      className={cn(
        'group/change-badge relative isolate inline-flex h-(--ak-size-control-sm) items-center justify-center gap-ak-4 rounded-md text-ak-label-m-strong whitespace-nowrap transition-colors duration-150 ease-out motion-reduce:transition-none',
        hoverable && 'group-hover/cell:bg-ak-bg-surface-subtle hover:bg-ak-bg-surface-subtle',
        density === 'compact' && 'w-22 px-ak-4',
        density === 'default' && 'px-ak-12',
        density === 'end' && 'pl-ak-12',
        DIRECTION_INK[direction],
        !low &&
          'outline-(length:--ak-border-width-thin) -outline-offset-1 outline-transparent outline-solid',
        !low &&
          hoverable &&
          'group-hover/cell:outline-ak-border-control hover:outline-ak-border-control',
        className,
      )}
    >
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
              className="stroke-ak-viz-low-sample transition-colors duration-150 ease-out group-hover/cell:stroke-ak-border-control group-hover/change-badge:stroke-ak-border-control motion-reduce:transition-none"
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

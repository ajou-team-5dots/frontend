import { Toggle } from '@base-ui/react/toggle';

import { cn } from '@/lib/utils';

interface SegmentProps extends Omit<Toggle.Props, 'className'> {
  className?: string;
}

/**
 * Figma Segment (290:93): one item of a Segmented Control. Height 28 (size/control/sm),
 * padding 16, radius 8. Selected (data-pressed) = action/primary + AK/Label/M-Strong on-action.
 * Inside SegmentedControl it gets its pressed state and arrow-key focus from the group.
 */
export function Segment({ className, ...props }: SegmentProps) {
  return (
    <Toggle
      className={cn(
        'inline-flex h-(--ak-size-control-sm) shrink-0 cursor-pointer items-center justify-center rounded-md px-ak-16 text-ak-label-m whitespace-nowrap text-ak-text-secondary outline-hidden transition-colors duration-150 ease-out focus-visible:shadow-ak-focus-ring enabled:not-data-pressed:hover:bg-ak-action-secondary-hover disabled:cursor-not-allowed disabled:text-ak-text-disabled data-pressed:bg-ak-action-primary data-pressed:text-ak-label-m-strong data-pressed:text-ak-text-on-action motion-reduce:transition-none',
        className,
      )}
      {...props}
    />
  );
}

import type { ComponentProps } from 'react';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

interface InfoTriggerProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** Figma Label, e.g. "판정 기준", "런 분류 기준". It is also the button's accessible name. */
  label: string;
}

/**
 * Figma Info Trigger (292:196): text + info icon that opens a criteria Dialog. Sits on the
 * right of a Card Header, centered on the title line. Use it as the Dialog trigger:
 * `<DialogTrigger render={<InfoTrigger label="판정 기준" />} />`.
 */
export function InfoTrigger({ label, className, ...props }: InfoTriggerProps) {
  return (
    <button
      type="button"
      className={cn(
        'group/info-trigger inline-flex h-(--ak-size-target-min) shrink-0 cursor-pointer items-center gap-ak-4 rounded-sm text-ak-body-s whitespace-nowrap text-ak-text-secondary outline-hidden transition-colors duration-150 ease-out hover:text-ak-text-primary focus-visible:shadow-ak-focus-ring',
        className,
      )}
      {...props}
    >
      {label}
      <Icon
        name="info"
        className="text-ak-icon-secondary transition-colors duration-150 ease-out group-hover/info-trigger:text-ak-icon-primary"
      />
    </button>
  );
}

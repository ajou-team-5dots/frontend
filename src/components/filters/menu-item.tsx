import { Select as SelectPrimitive } from '@base-ui/react/select';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

// Figma Menu Item (392:1782). Height 36, padding 12, label–check gap 8, radius 8, AK/Label/M.
// Hover and keyboard highlight share action/secondary-hover (no focus ring: Figma has none and the
// first item is focused on open); Selected keeps bg/selected on hover
// (Figma has no Selected+Hover variant). Disabled items get no hover.
// Selected uses data-[selected]: (attribute present). shadcn/tailwind.css redefines data-selected:
// as [data-selected="true"], which Base UI's empty data-selected="" never matches.
const MENU_ITEM_CLASS =
  'flex h-(--ak-size-control-md) w-full cursor-pointer items-center gap-ak-8 rounded-md px-ak-12 text-ak-label-m text-ak-text-primary transition-colors duration-150 ease-out outline-hidden select-none motion-reduce:transition-none not-data-disabled:not-data-[selected]:hover:bg-ak-action-secondary-hover not-data-disabled:not-data-[selected]:data-highlighted:bg-ak-action-secondary-hover data-disabled:cursor-not-allowed data-disabled:text-ak-text-disabled data-[selected]:bg-ak-bg-selected data-[selected]:font-ak-bold data-[selected]:text-ak-text-action';

interface MenuItemProps extends Omit<
  SelectPrimitive.Item.Props,
  'children' | 'className' | 'render' | 'label'
> {
  /** Figma Label. Also used for keyboard typeahead. */
  label: string;
  className?: string;
}

/**
 * Figma Menu Item. One option inside a Select Menu (Select.Item). The check icon on the right
 * appears only on the selected item.
 */
export function MenuItem({ label, className, ...props }: MenuItemProps) {
  return (
    <SelectPrimitive.Item label={label} className={cn(MENU_ITEM_CLASS, className)} {...props}>
      <SelectPrimitive.ItemText className="min-w-0 flex-1 truncate">
        {label}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="flex shrink-0 text-ak-icon-action">
        <Icon name="check" size={16} />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

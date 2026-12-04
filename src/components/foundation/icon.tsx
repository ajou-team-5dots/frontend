import type { SVGProps } from 'react';

import { STROKE } from '@/styles/tokens';

import { ICON_PATHS, type IconName, type IconSize } from './icon-paths';

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  name: IconName;
  /** Figma Size property. 16 for controls and table cells, 20 for navigation. */
  size?: IconSize;
  /** Accessible name. Without it the icon is decorative and hidden from screen readers. */
  label?: string;
}

/**
 * Figma Icon/<name> (Size=16|20). Draws in currentColor, so the parent's text color sets it
 * (e.g. text-ak-icon-primary). Icons outside these 15 come from lucide-react with
 * strokeWidth={1.5} absoluteStrokeWidth.
 */
export function Icon({ name, size = 16, label, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE.icon}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      {...props}
    >
      {ICON_PATHS[name][size].map((part) =>
        part.fill ? (
          <path key={part.d} d={part.d} fill="currentColor" stroke="none" />
        ) : (
          <path key={part.d} d={part.d} />
        ),
      )}
    </svg>
  );
}

import type { SVGProps } from 'react';

import { STROKE } from '@/styles/tokens';

import { ICON_PATHS, type IconName, type IconSize } from './icon-paths';

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  name: IconName;
  /**
   * Figma Size property. 16 for controls and table cells, 20 for navigation. 12 = the 16 glyph
   * drawn 12 wide with the same 1.5 stroke (Figma Legend Item arrows, e.g. 1043:13731).
   */
  size?: IconSize | 12;
  /** Accessible name. Without it the icon is decorative and hidden from screen readers. */
  label?: string;
}

/**
 * Figma Icon/<name> (Size=16|20). Draws in currentColor, so the parent's text color sets it
 * (e.g. text-ak-icon-primary). Icons outside these 17 come from lucide-react with
 * strokeWidth={1.5} absoluteStrokeWidth.
 */
export function Icon({ name, size = 16, label, ...props }: IconProps) {
  const glyph: IconSize = size === 12 ? 16 : size;
  // At 12 the 16 glyph is scaled down; the stroke stays 1.5 on screen, as in Figma.
  const vectorEffect = size === 12 ? 'non-scaling-stroke' : undefined;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${glyph} ${glyph}`}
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
      {ICON_PATHS[name][glyph].map((part) =>
        part.fill ? (
          <path key={part.d} d={part.d} fill="currentColor" stroke="none" />
        ) : (
          <path key={part.d} d={part.d} vectorEffect={vectorEffect} />
        ),
      )}
    </svg>
  );
}

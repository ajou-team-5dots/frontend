'use client';

import { useId } from 'react';

import { COLOR, OPACITY, STROKE } from '@/styles/tokens';

/**
 * Figma Hatch Style. 'subtle' (the default for new uses): a bg/surface veil with diagonal holes,
 * so the shape under it fades to about 40% and keeps thin diagonal lines in its own color.
 * 'default': bold white diagonal lines (kept for older screens, not for new uses).
 */
export type ChartHatchVariant = 'subtle' | 'default';

/**
 * Subtle veil: holes 1.41 wide every 8.5, measured along x (1 thick, 6 apart across the 45°
 * lines), as in the Figma 1016:4320 vector. Hard values in Figma (no token).
 */
const SUBTLE_PERIOD = 8.5;
const SUBTLE_HOLE = 1.41;
/** The veil lets the shape show at opacity/low-sample (40%), so it covers 60%. */
const VEIL_OPACITY = 1 - OPACITY.lowSample;
/** Default lines: 1.5 thick, every 6 along x (Figma 962:4174). */
const DEFAULT_PERIOD = 6;

/** One pattern tile: the veil square minus two "/" stripes (evenodd), as Figma draws it. */
const SUBTLE_TILE = [
  `M0 0H${SUBTLE_PERIOD}V${SUBTLE_PERIOD}H0Z`,
  `M0 0H${SUBTLE_HOLE}L${SUBTLE_HOLE - SUBTLE_PERIOD} ${SUBTLE_PERIOD}H${-SUBTLE_PERIOD}Z`,
  `M${SUBTLE_PERIOD} 0H${SUBTLE_PERIOD + SUBTLE_HOLE}L${SUBTLE_HOLE} ${SUBTLE_PERIOD}H0Z`,
].join('');

/** "/" lines through one tile and its corners, so neighboring tiles join up. */
const DEFAULT_TILE = [
  `M${-DEFAULT_PERIOD / 4} ${DEFAULT_PERIOD / 4}L${DEFAULT_PERIOD / 4} ${-DEFAULT_PERIOD / 4}`,
  `M0 ${DEFAULT_PERIOD}L${DEFAULT_PERIOD} 0`,
  `M${(DEFAULT_PERIOD * 3) / 4} ${(DEFAULT_PERIOD * 5) / 4}L${(DEFAULT_PERIOD * 5) / 4} ${(DEFAULT_PERIOD * 3) / 4}`,
].join('');

interface ChartHatchProps {
  x?: number;
  y?: number;
  width: number;
  height: number;
  /** Corner radius of the covered shape (e.g. radius/xs on a bar marker). */
  radius?: number;
  variant?: ChartHatchVariant;
}

/**
 * Figma Chart Part / Hatch (1016:4323): the low-sample hatch laid over a shape of the same box
 * (svg). It works on any color, so the shape keeps its own fill; the pattern starts at the
 * shape's top left and is clipped to it. Values on it go in a bg/surface label chip
 * (Stack Segment Sample=Low), never as text/secondary straight on the lines.
 */
export function ChartHatch({
  x = 0,
  y = 0,
  width,
  height,
  radius = 0,
  variant = 'subtle',
}: ChartHatchProps) {
  // useId may contain characters that url(#…) does not accept.
  const id = `ak-hatch-${useId().replace(/[^\w-]/g, '')}`;
  if (width <= 0 || height <= 0) return null;
  const period = variant === 'subtle' ? SUBTLE_PERIOD : DEFAULT_PERIOD;
  return (
    <g data-slot="chart-hatch" data-variant={variant} pointerEvents="none">
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" x={x} y={y} width={period} height={period}>
          {variant === 'subtle' ? (
            <path
              d={SUBTLE_TILE}
              fill={COLOR.bg.surface}
              fillOpacity={VEIL_OPACITY}
              fillRule="evenodd"
            />
          ) : (
            <path d={DEFAULT_TILE} stroke={COLOR.bg.surface} strokeWidth={STROKE.chartReference} />
          )}
        </pattern>
      </defs>
      <rect x={x} y={y} width={width} height={height} rx={radius} fill={`url(#${id})`} />
    </g>
  );
}

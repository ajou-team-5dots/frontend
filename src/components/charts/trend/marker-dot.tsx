'use client';

import type { DotItemDotProps } from 'recharts';

import type { MarkerShape } from '@/components/foundation/marker';
import { COLOR, STROKE } from '@/styles/tokens';

import { isLowSample, readNumber } from '../parts/chart-config';

/** Figma Marker shapes (12 frame) centered on the point: circle 8, square 8, diamond 10, triangle 10×9. */
function shapePath(shape: MarkerShape, cx: number, cy: number, inset: number): string {
  switch (shape) {
    case 'square': {
      const h = 4 - inset;
      return `M${cx - h} ${cy - h}H${cx + h}V${cy + h}H${cx - h}Z`;
    }
    case 'diamond': {
      const h = 5 - inset * Math.SQRT2;
      return `M${cx} ${cy - h}L${cx + h} ${cy}L${cx} ${cy + h}L${cx - h} ${cy}Z`;
    }
    case 'triangle': {
      const w = 5 - inset * 1.8;
      const h = 4.5 - inset * 1.6;
      return `M${cx} ${cy - h}L${cx + w} ${cy + h}H${cx - w}Z`;
    }
    default: {
      const r = 4 - inset;
      return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
    }
  }
}

interface MarkerDotProps {
  cx?: number;
  cy?: number;
  color?: string;
  shape: MarkerShape;
  /** Under 30 draws the marker hollow (surface fill, series stroke). */
  sampleSize?: number;
}

/** A line point drawn as the series' legend marker; hollow when the sample is under 30. */
export function MarkerDot({ cx, cy, color, shape, sampleSize }: MarkerDotProps) {
  if (cx == null || cy == null) return null;
  const hollow = isLowSample(sampleSize);
  return (
    <path
      d={shapePath(shape, cx, cy, hollow ? STROKE.icon / 2 : 0)}
      fill={hollow ? COLOR.bg.surface : color}
      stroke={hollow ? color : 'none'}
      strokeWidth={hollow ? STROKE.icon : 0}
      strokeLinejoin="round"
    />
  );
}

/**
 * recharts `dot` renderer drawing the marker shape: `<Line dot={markerDot({ shape: 'square',
 * sampleKey: 'rockN' })} />`.
 */
export function markerDot({ shape, sampleKey }: { shape: MarkerShape; sampleKey?: string }) {
  function renderDot({ cx, cy, stroke, payload, index }: DotItemDotProps) {
    return (
      <MarkerDot
        key={index}
        cx={cx}
        cy={cy}
        color={stroke}
        shape={shape}
        sampleSize={sampleKey ? readNumber(payload, sampleKey) : undefined}
      />
    );
  }
  return renderDot;
}

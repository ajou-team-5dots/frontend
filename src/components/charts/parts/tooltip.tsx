'use client';

import type { ReactNode } from 'react';
import { Tooltip, type TooltipContentProps, type TooltipProps } from 'recharts';

import { Marker, type MarkerShape } from '@/components/foundation/marker';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, DATAVIZ } from '@/styles/tokens';

import { formatCount, vizTextClass } from './chart-config';
import { useChartConfig } from './chart-container';

/** One series row: marker, name, value (value may carry the raw count, e.g. "3.2% · 12/340"). */
export interface ChartTooltipRow {
  key: string;
  label: string;
  value: ReactNode;
  /** A DATAVIZ var. */
  color?: string;
  marker?: MarkerShape;
}

interface ChartTooltipContentProps {
  /** e.g. "11/12 · 교전 수". */
  title?: ReactNode;
  rows: readonly ChartTooltipRow[];
  className?: string;
}

/**
 * Figma Tooltip Type=Data (292:289): every series at one x. bg/surface, 1px border/subtle,
 * radius/md, Elevation/1, padding 12×16, rows 8 apart. Row: Marker 12, name AK/Body/S
 * text/secondary, value AK/Label/S-Strong text/primary right-aligned (proportional figures, as
 * Figma draws them).
 */
export function ChartTooltipContent({ title, rows, className }: ChartTooltipContentProps) {
  return (
    <div
      className={cn(
        'flex w-fit flex-col gap-ak-8 rounded-md border border-ak-border-subtle bg-ak-bg-surface px-ak-16 py-ak-12 shadow-ak-elevation-1',
        className,
      )}
    >
      {title != null && (
        <p className="text-ak-label-s-strong whitespace-nowrap text-ak-text-secondary">{title}</p>
      )}
      {rows.map((row) => (
        <div key={row.key} className="flex h-ak-20 min-w-45 items-center gap-ak-6">
          <Marker
            shape={row.marker ?? 'circle'}
            className={row.color ? vizTextClass(row.color) : undefined}
          />
          <span className="flex-1 text-ak-body-s whitespace-nowrap text-ak-text-secondary">
            {row.label}
          </span>
          <span className="text-right text-ak-label-s-strong whitespace-nowrap text-ak-text-primary">
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}

interface TooltipFormatters {
  /** Title from the x value (category or date). Default: the value as is. */
  formatTitle?: (label: unknown) => ReactNode;
  /** Value text per series; gets the series key and the whole datum for raw counts. */
  formatValue?: (value: number, key: string, datum: unknown) => ReactNode;
}

type ChartTooltipAdapterProps = TooltipFormatters & Partial<TooltipContentProps>;

// recharts clones this element with active, payload and label.
function ChartTooltipAdapter({
  active,
  payload,
  label,
  formatTitle = (value) => (value == null ? null : String(value)),
  formatValue = formatCount,
}: ChartTooltipAdapterProps) {
  const config = useChartConfig();
  if (!active || !payload?.length) return null;
  const rows = payload.flatMap((entry): ChartTooltipRow[] => {
    const key = String(entry.dataKey ?? entry.name ?? '');
    const series = config[key];
    // Series drawn with tooltipType="none" (helper lines, invisible carriers) get no row.
    if (entry.type === 'none' || typeof entry.value !== 'number') return [];
    return [
      {
        key,
        label: series?.label ?? String(entry.name ?? key),
        value: formatValue(entry.value, key, entry.payload),
        color: series?.color ?? (typeof entry.color === 'string' ? entry.color : undefined),
        marker: series?.marker,
      },
    ];
  });
  return <ChartTooltipContent title={formatTitle(label)} rows={rows} />;
}

/**
 * Hover cursor. 'line': 1px viz/axis/grid line at the hovered x (line charts). 'band':
 * viz/track band behind the hovered category (bar charts). Both override recharts' grey #ccc.
 */
export type ChartTooltipCursor = 'line' | 'band';

const CURSOR = {
  line: { stroke: DATAVIZ.axis.grid, strokeWidth: BORDER_WIDTH.thin, fill: 'none' },
  band: { fill: DATAVIZ.track, stroke: 'none' },
} as const;

type ChartTooltipProps = TooltipFormatters &
  Omit<TooltipProps, 'content' | 'ref' | 'cursor'> & { cursor?: ChartTooltipCursor | false };

/**
 * recharts Tooltip with the Figma Data tooltip as content. Labels, colors and markers come from
 * the ChartContainer config by data key; series with tooltipType="none" are left out. Opens on hover and on keyboard focus (recharts
 * accessibility layer). No animation.
 */
export function ChartTooltip({
  formatTitle,
  formatValue,
  cursor = 'line',
  ...props
}: ChartTooltipProps) {
  return (
    <Tooltip
      isAnimationActive={false}
      cursor={cursor === false ? false : CURSOR[cursor]}
      content={<ChartTooltipAdapter formatTitle={formatTitle} formatValue={formatValue} />}
      {...props}
    />
  );
}

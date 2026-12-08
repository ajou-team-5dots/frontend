import Link from 'next/link';
import type { ReactNode } from 'react';

import {
  LOW_SAMPLE_MIN,
  isLowSample,
  vizTextClass,
  type DataVizColor,
} from '@/components/charts/parts/chart-config';
import { ChartEmpty } from '@/components/charts/distribution/chart-empty';
import { Table, TableBody } from '@/components/display/table';
import { Icon } from '@/components/foundation/icon';
import { Marker, type MarkerShape } from '@/components/foundation/marker';
import { cn } from '@/lib/utils';

interface ChangeCellBase {
  /**
   * The smaller encounter count of the two periods (kill time: encounters killed alone). Under 30
   * the badge is faded (Change Badge Sample=Low).
   */
  encounters?: number;
}

interface ValueChangeCell extends ChangeCellBase {
  /** Change Badge Direction: up = grew (red), down = shrank (teal), zero = no change. */
  direction: 'up' | 'down' | 'zero';
  /**
   * Already formatted |change| with its unit; the arrow comes from the direction. The screens
   * use the relative change (viewed − comparison) ÷ comparison × 100 with one decimal, as home.js
   * writes it ("0.3%", zero "0.0%"); computed by the data layer.
   */
  value: string;
}

interface EmptyChangeCell extends ChangeCellBase {
  /** No value to compare ("–"). */
  direction: 'empty';
}

/** One row × metric cell: the change between the viewed and the comparison period. */
export type ChangeCell = ValueChangeCell | EmptyChangeCell;

/**
 * Cell for a metric from its viewed and comparison values, as the analysis hub computes and writes
 * the change (period.js line 75, home.js line 65): d = (view − cmp) ÷ cmp × 100 kept to 4 decimals,
 * written as |d| with one decimal and "%", the direction from the sign of d. No value on either
 * side or a comparison of 0 → empty ("–"); only d exactly 0 → zero ("0.0%", no arrow), so 0.04
 * reads "↑ 0.0%" as in the hub. Pure, so the data layer can call it.
 */
export function changeCellOf(
  view: number | null,
  cmp: number | null,
  encounters?: number,
): ChangeCell {
  if (view == null || cmp == null || cmp === 0) return { direction: 'empty', encounters };
  const change = Math.round(((100 * (view - cmp)) / cmp) * 1e4) / 1e4;
  if (change === 0) return { direction: 'zero', value: '0.0%', encounters };
  const text = `${Math.abs(change).toLocaleString('ko-KR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
  return { direction: change > 0 ? 'up' : 'down', value: text, encounters };
}

export interface ChangeHeatmapColumn {
  key: string;
  /** AK/Label/S-Strong text/primary, e.g. "사망률". */
  label: string;
  /** AK/Caption text/secondary line under the name: the unit of the cells (e.g. %). */
  unit: string;
}

export interface ChangeHeatmapRow {
  key: string;
  /** AK/Label/L-Strong, e.g. "광산". */
  label: string;
  /**
   * The summary row (던전 전체): bg/surface-subtle, no marker, no ›, no link (Figma). Other rows
   * are dungeons.
   */
  total?: boolean;
  /** Dungeon marker, e.g. DUNGEON_SERIES.mine (shape + color). */
  marker?: { marker?: MarkerShape; color: DataVizColor };
  /** Dungeon detail. The row name becomes a link "이름 ›" (Figma Row Link). */
  href?: string;
  /** Under 30 encounters for the dungeon: the name is text/tertiary (Row Link Sample=Low). */
  lowSample?: boolean;
  /** Cell per column key. A missing cell reads "–". */
  cells: Readonly<Record<string, ChangeCell>>;
}

interface ChangeHeatmapTableProps {
  /** Accessible name of the table (its caption), e.g. "평소와 달라진 난이도". */
  label: string;
  /** Metrics, left to right; they share the width (4 columns is the card minimum). */
  columns?: readonly ChangeHeatmapColumn[];
  /** Rows, the total first. */
  rows: readonly ChangeHeatmapRow[];
  /** Cell click (cell detail: both periods' values and samples). Without it cells are static. */
  onCellClick?: (rowKey: string, columnKey: string) => void;
  className?: string;
}

// Cells are the relative change in % for every metric (기획서, user decision 12/08), not Figma
// 326:2077's %p · 초; the unit line follows the values.
export const CHANGE_HEATMAP_COLUMNS: readonly ChangeHeatmapColumn[] = [
  { key: 'deathRate', label: '사망률', unit: '%' },
  { key: 'killRate', label: '처치율', unit: '%' },
  { key: 'killTime', label: '처치 시간', unit: '%' },
  { key: 'hpLost', label: 'HP 소모', unit: '%' },
];

/** Empty state keeps the Figma height: header 51 + 5 rows of 64. */
const EMPTY_HEIGHT = 371;
const LINE = 'border-b-(length:--ak-border-width-thin) border-ak-viz-axis-grid';

// Change Badge colors by direction (viz/diverging/increase-* red, decrease-* teal).
const INK = {
  up: 'text-ak-viz-diverging-increase-ink',
  down: 'text-ak-viz-diverging-decrease-ink',
  zero: 'text-ak-viz-diverging-neutral-ink',
  empty: 'text-ak-viz-diverging-neutral-ink',
} as const;

const FILL = {
  up: 'bg-ak-viz-diverging-increase-fill',
  down: 'bg-ak-viz-diverging-decrease-fill',
} as const;

const DIRECTION_LABEL = { up: '증가', down: '감소', zero: '변화 없음', empty: '값 없음' } as const;

/**
 * Figma Change Badge (292:286) by direction: height 28, radius/md, 12 sides, AK/Label/M-Strong.
 * Zero has a 1px border/subtle and no fill; Empty reads "–". Sample=Low fades only the fill
 * (opacity/low-sample) and draws a 1px dashed viz/low-sample border; the ink stays readable.
 * Borders are outlines inside the box, like Figma's inside strokes. Kept here until the shared
 * Change Badge with Direction/Sample (display) is on dev; then this becomes
 * <ChangeBadge direction value sample />.
 */
function CellBadge({ cell }: { cell: ChangeCell }) {
  const low = isLowSample(cell.encounters);
  const { direction } = cell;
  const filled = direction === 'up' || direction === 'down';
  return (
    <span
      className={cn(
        'relative isolate inline-flex h-(--ak-size-control-sm) items-center justify-center gap-ak-4 rounded-md px-ak-12 text-ak-label-m-strong whitespace-nowrap',
        INK[direction],
        filled && !low && FILL[direction],
        (low || direction === 'zero') &&
          'outline-(length:--ak-border-width-thin) -outline-offset-1',
        low && 'outline-ak-viz-low-sample outline-dashed',
        !low && direction === 'zero' && 'outline-ak-border-subtle outline-solid',
      )}
      data-direction={direction}
      data-sample={low ? 'low' : 'default'}
    >
      {low && filled && (
        <span
          aria-hidden
          className={cn(
            'absolute inset-0 -z-10 rounded-md opacity-(--ak-opacity-low-sample)',
            FILL[direction],
          )}
        />
      )}
      {filled && <Icon name={direction === 'up' ? 'arrow-up' : 'arrow-down'} />}
      {direction === 'empty' ? <span aria-hidden>–</span> : cell.value}
      <span className="sr-only">{`, ${DIRECTION_LABEL[direction]}${low ? ', 표본 적음' : ''}`}</span>
    </span>
  );
}

/**
 * Row name. Dungeons: Figma Row Link (filling the 112×52 row-name box) = marker + name + ›
 * (chevron-right 16, text/secondary), 6 sides and gap, radius/sm; hover = bg/surface-subtle and
 * an underlined name. The total row is the plain name, 6 from the left.
 */
function RowName({ row }: { row: ChangeHeatmapRow }) {
  if (row.total) {
    return (
      <span className="flex h-13 items-center pl-ak-6 text-ak-label-l-strong text-ak-text-primary">
        {row.label}
      </span>
    );
  }
  const content: ReactNode = (
    <>
      {row.marker && (
        <Marker shape={row.marker.marker ?? 'circle'} className={vizTextClass(row.marker.color)} />
      )}
      {/* Low sample: Figma Ink=Muted text/tertiary (3.98:1 on bg/surface, under 4.5:1). Kept
          as Figma (보류); story a11y skips color-contrast on [data-contrast-hold]. */}
      <span
        className={cn(
          'text-ak-label-l-strong group-hover/row-link:underline',
          row.lowSample ? 'text-ak-text-tertiary' : 'text-ak-text-primary',
        )}
        data-contrast-hold={row.lowSample ? '' : undefined}
      >
        {row.label}
      </span>
      <Icon name="chevron-right" className="text-ak-text-secondary" />
    </>
  );
  // Figma Row Link instance 112×52 in the 64 row, 6 from the top (the row's 1px line takes one of
  // the 6 below). 52: no space token, so the Tailwind scale h-13.
  const box =
    'group/row-link flex h-13 items-center gap-ak-6 rounded-sm px-ak-6 hover:bg-ak-bg-surface-subtle';
  return row.href ? (
    <Link href={row.href} className={cn(box, 'outline-hidden focus-visible:shadow-ak-focus-ring')}>
      {content}
    </Link>
  ) : (
    <span className={box}>{content}</span>
  );
}

/**
 * Figma Chart / 공간과 매트릭스 / 변화 히트맵 표 (326:2077): rows (total + dungeons) × difficulty
 * metrics, each cell a Change Badge with the change between the viewed and the comparison period
 * (relative %, given as text), colored by direction. Its own frame in Figma: a head row (6
 * top, 8 bottom) with the metric name over its unit, 64 rows, viz/axis/grid lines, a 112
 * row-name column and metric columns sharing the rest. Cells under 30 encounters are faded
 * badges; with onCellClick each cell is a button that opens the detail.
 *
 * Not a client module (no hooks), so it renders in a Server Component and its exports (such as
 * CHANGE_HEATMAP_COLUMNS) stay plain values. onCellClick is a function, so pass it from a Client
 * Component.
 */
export function ChangeHeatmapTable({
  label,
  columns = CHANGE_HEATMAP_COLUMNS,
  rows,
  onCellClick,
  className,
}: ChangeHeatmapTableProps) {
  if (rows.length === 0) {
    return <ChartEmpty label={label} height={EMPTY_HEIGHT} className={className} />;
  }
  return (
    <Table className={cn('table-fixed', className)}>
      <caption className="sr-only">
        {label}. 흐린 칸은 교전 {LOW_SAMPLE_MIN}회 미만.
      </caption>
      <thead className={LINE}>
        <tr>
          {/* Row-name column 112: no token that large. */}
          <th scope="col" className="w-28 p-ak-0 pt-ak-6 pb-ak-8">
            <span className="sr-only">구분</span>
          </th>
          {columns.map((column) => (
            <th
              key={column.key}
              scope="col"
              className="p-ak-0 pt-ak-6 pb-ak-8 text-center font-normal whitespace-nowrap"
            >
              <span className="flex flex-col items-center">
                <span className="text-ak-label-s-strong text-ak-text-primary">{column.label}</span>
                <span className="text-ak-caption text-ak-text-secondary">{column.unit}</span>
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <TableBody>
        {rows.map((row) => (
          <tr key={row.key} className={cn(LINE, row.total && 'bg-ak-bg-surface-subtle')}>
            <th scope="row" className="h-ak-64 p-ak-0 pt-ak-6 text-left align-top font-normal">
              <RowName row={row} />
            </th>
            {columns.map((column) => {
              const cell: ChangeCell = row.cells[column.key] ?? { direction: 'empty' };
              const badge = <CellBadge cell={cell} />;
              return (
                <td key={column.key} className="h-ak-64 p-ak-0">
                  <div className="flex items-center justify-center">
                    {onCellClick ? (
                      <button
                        type="button"
                        onClick={() => onCellClick(row.key, column.key)}
                        className="cursor-pointer rounded-md outline-hidden focus-visible:shadow-ak-focus-ring"
                      >
                        <span className="sr-only">{`${row.label} ${column.label}: `}</span>
                        {badge}
                      </button>
                    ) : (
                      badge
                    )}
                  </div>
                </td>
              );
            })}
          </tr>
        ))}
      </TableBody>
    </Table>
  );
}

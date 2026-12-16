import {
  LOW_SAMPLE_MIN,
  isLowSample,
  vizTextClass,
  type DataVizColor,
} from '@/components/charts/parts/chart-config';
import { ChangeBadge } from '@/components/display/change-badge';
import { Table, TableBody } from '@/components/display/table';
import { Marker, type MarkerShape } from '@/components/foundation/marker';
import { RowLink } from '@/components/layout/row-link';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/feedback/state-panel';

interface ChangeCellBase {
  /**
   * The smaller encounter count of the two periods (kill time: encounters killed alone). Under 30
   * the badge gets the dashed border (Change Badge Sample=Low). Undefined = no sample to judge
   * (e.g. no compare period).
   */
  encounters?: number;
}

interface ValueChangeCell extends ChangeCellBase {
  /** Change Badge Direction: up = grew (red), down = shrank (blue), zero = no change. */
  direction: 'up' | 'down' | 'zero';
  /** Already formatted |change| with its unit ("0.3%p", "0.2초"); the arrow comes from the direction. */
  value: string;
}

interface EmptyChangeCell extends ChangeCellBase {
  /** No value to compare ("–"). */
  direction: 'empty';
}

/** One row × metric cell: the change between the viewed and the comparison period. */
export type ChangeCell = ValueChangeCell | EmptyChangeCell;

/**
 * Cell from a change view − compare already worked out (the backend's `diff`), in the metric's own
 * unit: rates in %p, times in 초 (Figma 326:2077, Change Badge 292:286). Written as |diff| with
 * `digits` decimals and the unit; the direction comes from the sign of the value as written, so a
 * change that rounds to 0 is zero ("0.0%p", no arrow). No value (null) → empty ("–"). Pure, so the
 * data layer can call it.
 */
export function diffCellOf(
  diff: number | null,
  unit: string,
  digits: number,
  encounters?: number,
): ChangeCell {
  if (diff == null || !Number.isFinite(diff)) return { direction: 'empty', encounters };
  const scale = 10 ** digits;
  const rounded = Math.round(Math.abs(diff) * scale) / scale;
  const text = `${rounded.toLocaleString('ko-KR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}${unit}`;
  if (rounded === 0) return { direction: 'zero', value: text, encounters };
  return { direction: diff > 0 ? 'up' : 'down', value: text, encounters };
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

/**
 * Row height. default: Figma's 64 rows. compact: 48 rows with a 36 row name, for a card that
 * has less height than Figma's (the overview on a screen shorter than 1227; Figma has no such
 * variant). fit: the overview's rows, which follow the card row (--overview-heatmap-* in
 * globals.css): compact at the row's minimum, growing back to Figma's 64 by Figma's height and
 * taller above it, so the table fills the card. From CSS, so the server render already has them.
 */
export type ChangeHeatmapDensity = 'default' | 'compact' | 'fit';

interface ChangeHeatmapTableProps {
  /** Accessible name of the table (its caption), e.g. "평소와 달라진 난이도". */
  label: string;
  /** Metrics, left to right; they share the width (4 columns is the card minimum). */
  columns?: readonly ChangeHeatmapColumn[];
  /** Rows, the total first. */
  rows: readonly ChangeHeatmapRow[];
  /** Cell click (cell detail: both periods' values and samples). Without it cells are static. */
  onCellClick?: (rowKey: string, columnKey: string) => void;
  density?: ChangeHeatmapDensity;
  className?: string;
}

// Cells are view − compare in each metric's unit (Figma 326:2077, 기획서 1211): %p · %p · 초 · %p.
export const CHANGE_HEATMAP_COLUMNS: readonly ChangeHeatmapColumn[] = [
  { key: 'deathRate', label: '사망률', unit: '%p' },
  { key: 'killRate', label: '처치율', unit: '%p' },
  { key: 'killTime', label: '처치 시간', unit: '초' },
  { key: 'hpLost', label: 'HP 소모', unit: '%p' },
];

/** Empty state keeps the table height: header 51 + 5 rows of 64 (Figma), or of 48 (compact). */
const EMPTY_HEIGHT = 371;
const COMPACT_EMPTY_HEIGHT = 291;
const LINE = 'border-b-(length:--ak-border-width-thin) border-ak-viz-axis-grid';

/** Row height (each cell): 64 (Figma), 48 compact, the overview's row in fit. */
const ROW_HEIGHT: Record<ChangeHeatmapDensity, string> = {
  default: 'h-ak-64',
  compact: 'h-ak-48',
  fit: 'h-(--overview-heatmap-row)',
};

/**
 * Space above the row-name box: 6 (Figma), and in a taller fit row half the row's growth more,
 * so the name stays level with the centered badges.
 */
const NAME_TOP: Record<ChangeHeatmapDensity, string> = {
  default: 'pt-ak-6',
  compact: 'pt-ak-6',
  fit: 'pt-(--overview-heatmap-name-top)',
};

/**
 * Row-name box: 52 (row 64 − 6 above − 6 below; no space token, so the Tailwind scale h-13), 36
 * in a compact 48 row (size/control/md).
 */
const NAME_HEIGHT: Record<ChangeHeatmapDensity, string> = {
  default: 'h-13',
  compact: 'h-(--ak-size-control-md)',
  fit: 'h-(--overview-heatmap-name)',
};

// Compact badges (4 sides): at 2xl the cells are 91–97px, so "↑ 99.9%p" fits with a gap.
function CellBadge({ cell }: { cell: ChangeCell }) {
  const sample = isLowSample(cell.encounters) ? 'low' : 'default';
  return cell.direction === 'empty' ? (
    <ChangeBadge direction="empty" sample={sample} density="compact" />
  ) : (
    <ChangeBadge direction={cell.direction} value={cell.value} sample={sample} density="compact" />
  );
}

/**
 * Row name. Dungeons: Figma Row Link filling the 112 wide row-name box (marker + name + ›); the
 * total row is the plain name, 6 from the left.
 */
function RowName({ row, density }: { row: ChangeHeatmapRow; density: ChangeHeatmapDensity }) {
  const marker = row.marker ? (
    <Marker shape={row.marker.marker ?? 'circle'} className={vizTextClass(row.marker.color)} />
  ) : undefined;
  if (row.total || !row.href) {
    return (
      <span
        className={cn(
          'flex items-center gap-ak-6 px-ak-6 text-ak-label-l-strong text-ak-text-primary',
          NAME_HEIGHT[density],
        )}
      >
        {marker}
        {row.label}
      </span>
    );
  }
  return (
    <RowLink
      href={row.href}
      label={row.label}
      marker={marker}
      lowSample={row.lowSample}
      className={cn('w-full', NAME_HEIGHT[density])}
    />
  );
}

/**
 * Figma Chart / 공간과 매트릭스 / 변화 히트맵 표 (326:2077): rows (total + dungeons) × difficulty
 * metrics, each cell a Change Badge with the change view − compare (%p, 초; given as text),
 * colored by direction. Its own frame in Figma: a head row (6
 * top, 8 bottom) with the metric name over its unit, 64 rows, viz/axis/grid lines, a 112
 * row-name column and metric columns sharing the rest. Cells under 30 encounters get the dashed
 * border; with onCellClick each cell is a button that opens the detail. Each cell carries
 * `data-tooltip-cell="<row>:<column>"`: wrap the table in ChartCellTooltips for its tooltips.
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
  density = 'default',
  className,
}: ChangeHeatmapTableProps) {
  if (rows.length === 0) {
    return (
      <div role="figure" aria-label={label} className={cn('w-full', className)}>
        {density === 'compact' && <EmptyState height={COMPACT_EMPTY_HEIGHT} />}
        {density === 'default' && <EmptyState height={EMPTY_HEIGHT} />}
        {density === 'fit' && (
          <>
            <div className="overview-short:hidden">
              <EmptyState height={EMPTY_HEIGHT} />
            </div>
            <div className="hidden overview-short:block">
              <EmptyState height={COMPACT_EMPTY_HEIGHT} />
            </div>
          </>
        )}
      </div>
    );
  }
  return (
    <Table className={cn('table-fixed', className)}>
      <caption className="sr-only">
        {label}. 점선 테두리 칸은 교전 {LOW_SAMPLE_MIN}회 미만.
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
            <th
              scope="row"
              className={cn(
                'p-ak-0 text-left align-top font-normal',
                ROW_HEIGHT[density],
                NAME_TOP[density],
              )}
            >
              <RowName row={row} density={density} />
            </th>
            {columns.map((column) => {
              const cell: ChangeCell = row.cells[column.key] ?? { direction: 'empty' };
              const badge = <CellBadge cell={cell} />;
              return (
                <td
                  key={column.key}
                  // The cell's tooltip key for ChartCellTooltips (parts/cell-tooltips.tsx, a client
                  // module this one does not import, so it stays usable in a Server Component).
                  data-tooltip-cell={`${row.key}:${column.key}`}
                  className={cn('p-ak-0', ROW_HEIGHT[density])}
                >
                  <div className="flex items-center justify-center">
                    {onCellClick ? (
                      // The whole cell opens the detail (Figma Cell: the badge's row, full width),
                      // so a click beside the badge or on it does the same.
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => onCellClick(row.key, column.key)}
                        className={cn(
                          // group/cell: hovering anywhere in the cell shows the badge's hover.
                          'group/cell flex w-full cursor-pointer items-center justify-center rounded-md outline-hidden focus-visible:shadow-ak-focus-ring',
                          ROW_HEIGHT[density],
                        )}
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

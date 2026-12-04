import type { ReactNode } from 'react';

import {
  isLowSample,
  vizTextClass,
  type DataVizColor,
} from '@/components/charts/parts/chart-config';
import { ChangeBadge } from '@/components/display/change-badge';
import { Table, TableBody, TableHeader } from '@/components/display/table';
import { TableRow } from '@/components/display/table-row';
import { Marker, type MarkerShape } from '@/components/foundation/marker';
import { ChartEmpty } from '@/components/charts/distribution/chart-empty';
import { cn } from '@/lib/utils';

interface ChangeCellBase {
  /** Encounters behind the current value. Under 30 the cell reads "표본 부족" (not judged). */
  encounters?: number;
  /** The usual (comparison) value. 0 means there is nothing to compare: the cell shows "–". */
  baseline?: number;
}

interface NeutralChangeCell extends ChangeCellBase {
  /** Within the usual range: "평소" text, no badge (Figma Note do). */
  tone: 'neutral';
}

interface DirectedChangeCell extends ChangeCellBase {
  /** Burden: harder = red, easier = teal (Change Badge Tone). */
  tone: 'harder' | 'easier';
  /** Which way the metric moved (Change Badge Direction), independent of tone. */
  direction: 'up' | 'down';
  /** e.g. "3%". */
  value: string;
}

/** One row × metric cell: the change against the usual range. */
export type ChangeCell = NeutralChangeCell | DirectedChangeCell;

export interface ChangeHeatmapColumn {
  key: string;
  /** AK/Label/S-Strong, e.g. "사망률". */
  label: string;
}

export interface ChangeHeatmapRow {
  key: string;
  /** AK/Label/L-Strong, e.g. "광산". The first row is the whole (던전 전체), without a marker. */
  label: string;
  /** Dungeon marker, e.g. DUNGEON_SERIES.mine (shape + color). */
  marker?: { marker?: MarkerShape; color: DataVizColor };
  /** Cell per column key. */
  cells: Readonly<Record<string, ChangeCell>>;
}

interface ChangeHeatmapTableProps {
  /** Accessible name of the table (its caption), e.g. "평소와 달라진 난이도". */
  label: string;
  /** Metrics, left to right (≤ 5). */
  columns?: readonly ChangeHeatmapColumn[];
  /** Rows (≤ 6), the whole first. */
  rows: readonly ChangeHeatmapRow[];
  /** Cell click (cell detail dialog). Without it the cells are not interactive. */
  onCellClick?: (rowKey: string, columnKey: string) => void;
  className?: string;
}

export const CHANGE_HEATMAP_COLUMNS: readonly ChangeHeatmapColumn[] = [
  { key: 'deathRate', label: '사망률' },
  { key: 'killRate', label: '처치율' },
  { key: 'killTime', label: '처치 시간' },
  { key: 'hpLost', label: '잃은 HP' },
];

/** Empty state keeps the Figma height: header 36 + 5 rows of 52. */
const EMPTY_HEIGHT = 296;

function CellContent({ cell }: { cell: ChangeCell | undefined }) {
  if (!cell || cell.baseline === 0) {
    return (
      <span className="text-ak-body-s text-ak-viz-diverging-neutral-ink">
        <span aria-hidden>–</span>
        <span className="sr-only">비교값 없음</span>
      </span>
    );
  }
  // Under 30 encounters the change cannot be judged.
  // Figma 흐림 → 대비 1.79 미달로 글자 표시 ("표본 부족", text/secondary).
  if (isLowSample(cell.encounters)) {
    return <span className="text-ak-body-s text-ak-text-secondary">표본 부족</span>;
  }
  return cell.tone === 'neutral' ? (
    <ChangeBadge tone="neutral" />
  ) : (
    <ChangeBadge tone={cell.tone} direction={cell.direction} value={cell.value} />
  );
}

/**
 * Figma Chart / 공간과 매트릭스 / 변화 히트맵 표 (326:2077): rows (whole + dungeons) × difficulty
 * metrics, each cell a Change Badge against the usual range ("평소" as text only). Its own frame
 * in Figma, not the Table Header Cell / Cell parts: header 36 with text/primary heads, rows with
 * a viz/axis/grid line, a 112 row-head column, metric columns sharing the rest. Cells with under
 * 30 encounters read "표본 부족", cells without a comparison value read "–", and with onCellClick each
 * cell is a button that opens the detail.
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
      <caption className="sr-only">{label}</caption>
      <TableHeader>
        <tr>
          {/* Row-head column 112: no token that large. */}
          <th scope="col" className="h-(--ak-size-control-md) w-28 p-ak-0">
            <span className="sr-only">구분</span>
          </th>
          {columns.map((column) => (
            <th
              key={column.key}
              scope="col"
              className="h-(--ak-size-control-md) p-ak-0 text-center text-ak-label-s-strong whitespace-nowrap text-ak-text-primary"
            >
              {column.label}
            </th>
          ))}
        </tr>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.key}>
            {/* Figma rows are 52: no 52 token, so space/48 (Figma 오타 판단). */}
            <th scope="row" className="h-ak-48 p-ak-0 text-left">
              <span className="flex items-center gap-ak-6 text-ak-label-l-strong text-ak-text-primary">
                {row.marker && (
                  <Marker
                    shape={row.marker.marker ?? 'circle'}
                    className={vizTextClass(row.marker.color)}
                  />
                )}
                {row.label}
              </span>
            </th>
            {columns.map((column) => {
              const content: ReactNode = <CellContent cell={row.cells[column.key]} />;
              return (
                <td key={column.key} className="h-ak-48 p-ak-0">
                  <div className="flex items-center justify-center">
                    {onCellClick ? (
                      <button
                        type="button"
                        onClick={() => onCellClick(row.key, column.key)}
                        className="cursor-pointer rounded-md outline-hidden focus-visible:shadow-ak-focus-ring"
                      >
                        <span className="sr-only">{`${row.label} ${column.label}: `}</span>
                        {content}
                      </button>
                    ) : (
                      content
                    )}
                  </div>
                </td>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

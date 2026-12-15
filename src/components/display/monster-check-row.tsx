import { TableCell, TableCellChange, type TableChangeTone } from './table-cell';
import { TableRow } from './table-row';

/** Values already formatted for the cell (numbers only). null is shown as "–", not 0. */
type CellValue = string | null;

/** A number cell's change against the compare period B, formatted (e.g. "+24.6", tone). */
export interface MonsterCheckChange {
  text: string;
  tone: TableChangeTone;
  /** B has under 30 encounters: the change is shown faint (TableCellChange lowSample). */
  lowSample?: boolean;
}

type NumberKey = 'engagements' | 'deathsPer100' | 'killTime' | 'hpUsed' | 'level';

interface MonsterCheckRowProps {
  /** 몬스터 (Text, fills the rest: 502 in the Figma 1602 table). */
  name: string;
  /** 역할 · 등급 (Text, 180), e.g. "일반 · 강". */
  roleGrade: string;
  /** 교전 수 (Number, 170). */
  engagements: CellValue;
  /** 100교전당 사망 (Number, 190). */
  deathsPer100: CellValue;
  /** 처치 시간 (Number, 180). */
  killTime: CellValue;
  /** HP 소모 (Number, 170). */
  hpUsed: CellValue;
  /** 레벨 (Number, 170). */
  level: CellValue;
  /** Figma Sample=Low: fewer than 30 engagements. Text turns text/tertiary; › and the line stay. */
  lowSample?: boolean;
  /** Where the row goes (monster detail). The › link covers the whole row. */
  href: string;
  /**
   * A − B of each number cell (Figma Table Cell Type=Number change 1441:8533). Omit when there is
   * no compare period: the cells show the value only. A missing key reads "–".
   */
  changes?: Partial<Record<NumberKey, MonsterCheckChange>>;
}

/**
 * Figma Table Row / 몬스터 점검 (1043:15169): one monster in the 던전 상세 몬스터별 점검 table.
 * Columns 몬스터 (372 in the 1602 table) · 역할 · 등급 190 · five numbers 200 each (value + its
 * change against B) · › 40, the same widths as the Table Header Cells. Built from Table Row and
 * Table Cell:
 * height 48 + a 1px border/subtle line, Hover = bg/surface-subtle and › icon/action, Sample=Low =
 * text/tertiary. Cells hold numbers only. Table Row (292:401) shows 4 cells, so this 8-column row
 * is its own part.
 */
export function MonsterCheckRow({
  name,
  roleGrade,
  engagements,
  deathsPer100,
  killTime,
  hpUsed,
  level,
  lowSample = false,
  href,
  changes,
}: MonsterCheckRowProps) {
  const numbers: { key: NumberKey; value: CellValue }[] = [
    { key: 'engagements', value: engagements },
    { key: 'deathsPer100', value: deathsPer100 },
    { key: 'killTime', value: killTime },
    { key: 'hpUsed', value: hpUsed },
    { key: 'level', value: level },
  ];
  return (
    <TableRow lowSample={lowSample}>
      <TableCell type="text">{name}</TableCell>
      <TableCell type="text" className="w-47.5">
        {roleGrade}
      </TableCell>
      {numbers.map(({ key, value }) => (
        <TableCell key={key} type="number" className="w-50">
          <span>{value ?? '–'}</span>
          {changes ? (
            <TableCellChange
              tone={changes[key]?.tone ?? 'none'}
              text={changes[key]?.text ?? '–'}
              lowSample={changes[key]?.lowSample}
            />
          ) : null}
        </TableCell>
      ))}
      <TableCell type="action" href={href} actionLabel={`${name} 상세`} />
    </TableRow>
  );
}

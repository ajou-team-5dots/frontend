import { TableCell } from './table-cell';
import { TableRow } from './table-row';

/** Values already formatted for the cell (numbers only). null is shown as "–", not 0. */
type CellValue = string | null;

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
}

/**
 * Figma Table Row / 몬스터 점검 (1043:15169): one monster in the 던전 상세 몬스터별 점검 table.
 * Columns 몬스터 · 역할 · 등급 180 · 교전 수 170 · 100교전당 사망 190 · 처치 시간 180 · HP 소모 170 ·
 * 레벨 170 · › 40, the same widths as the Table Header Cells. Built from Table Row and Table Cell:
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
}: MonsterCheckRowProps) {
  const numbers: { key: string; value: CellValue; width: string }[] = [
    { key: 'engagements', value: engagements, width: 'w-42.5' },
    { key: 'deathsPer100', value: deathsPer100, width: 'w-47.5' },
    { key: 'killTime', value: killTime, width: 'w-45' },
    { key: 'hpUsed', value: hpUsed, width: 'w-42.5' },
    { key: 'level', value: level, width: 'w-42.5' },
  ];
  return (
    <TableRow lowSample={lowSample}>
      <TableCell type="text">{name}</TableCell>
      <TableCell type="text" className="w-45">
        {roleGrade}
      </TableCell>
      {numbers.map(({ key, value, width }) => (
        <TableCell key={key} type="number" className={width}>
          {value ?? '–'}
        </TableCell>
      ))}
      <TableCell type="action" href={href} actionLabel={`${name} 상세`} />
    </TableRow>
  );
}

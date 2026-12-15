'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

import { Button } from '@/components/controls/button';
import { DetailSection } from '@/components/detail/detail-section';
import { LegendItem } from '@/components/display/legend-item';
import { type MonsterCheckChange, MonsterCheckRow } from '@/components/display/monster-check-row';
import { Table, TableBody, TableHeader } from '@/components/display/table';
import { TableHeaderCell } from '@/components/display/table-header-cell';
import { NoRecordNotice } from '@/components/feedback/no-record-notice';
import { EmptyState } from '@/components/feedback/state-panel';
import { SearchField } from '@/components/filters/search-field';
import { Select } from '@/components/filters/select';
import { usePeriodParams } from '@/hooks/use-period-params';
import { dungeonMonsterHref } from '@/lib/screen-links';
import { hasRequests } from '@/lib/url-requests';
import type {
  DungeonMonsterRowData,
  DungeonMonstersCardData,
} from '@/server/data/dungeon-transform';
import type { DungeonId, Period } from '@/types/screen-api';

import { GRADE_LABELS, ROLE_LABELS, stageLabel } from './dungeon-bins';
import { DUNGEON_PAGE_PARAMS, DUNGEON_SECTIONS, NO_COMPARE_MESSAGE } from './dungeon-layout';

const { id, title, subtitle } = DUNGEON_SECTIONS.monsters;

/** Figma Monster table (313:618): header 55 + 10 rows × 49 + More 52, kept by an empty state. */
const TABLE_HEIGHT = 597;

/** Rows shown before "더 보기" (dungeon.js monTable). */
const FIRST_ROWS = 10;

const ALL = 'all';

const ROLE_OPTIONS = [
  { value: ALL, label: '역할 전체' },
  ...Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label })),
];

const GRADE_OPTIONS = [
  { value: ALL, label: '등급 전체' },
  ...Object.entries(GRADE_LABELS).map(([value, label]) => ({ value, label })),
];

type SortKey = 'encPerDay' | 'death100' | 'ttk' | 'hp' | 'level';

const fixed = (digits: number) => (value: number | null) =>
  value == null
    ? null
    : value.toLocaleString('ko-KR', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });

/**
 * A − B in the column's own digits (Figma 1441:8533: "+24.6", "−0.22", "+31"): increase-3 above
 * 0, decrease-3 below, text/secondary for 0 (as it rounds) or when either side is missing ("–");
 * faint when B has under 30 encounters.
 */
const change =
  (digits: number) =>
  (a: number | null, b: number | null, lowSample = false): MonsterCheckChange => {
    if (a == null || b == null) return { text: '–', tone: 'none', lowSample };
    const diff = Number((a - b).toFixed(digits));
    const text = fixed(digits)(Math.abs(diff)) ?? '';
    if (diff > 0) return { text: `+${text}`, tone: 'increase', lowSample };
    if (diff < 0) return { text: `\u2212${text}`, tone: 'decrease', lowSample };
    return { text, tone: 'none', lowSample };
  };

const dots = (iso: string) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;
const span = ({ from, to }: Period) => (from === to ? dots(from) : `${dots(from)} – ${dots(to)}`);

/**
 * Number columns (Figma 313:619, 200 wide each since the Number change cells): label, sub line;
 * digits as dungeon.js COLS (교전 수 one decimal, 사망 and HP two, 처치 시간 one, 레벨 whole), the
 * change in the same digits.
 */
const COLUMNS: readonly {
  key: SortKey;
  /** MonsterCheckRow's prop of the column. */
  cell: 'engagements' | 'deathsPer100' | 'killTime' | 'hpUsed' | 'level';
  label: string;
  sub?: string;
  /** How the table reads sorted by it (largest first), e.g. "처치 시간 긴 순". */
  sortLabel: string;
  digits: number;
}[] = [
  {
    key: 'encPerDay',
    cell: 'engagements',
    label: '교전 수',
    sub: '일평균',
    sortLabel: '교전 수 많은 순',
    digits: 1,
  },
  {
    key: 'death100',
    cell: 'deathsPer100',
    label: '100교전당 사망',
    sortLabel: '100교전당 사망 많은 순',
    digits: 2,
  },
  {
    key: 'ttk',
    cell: 'killTime',
    label: '처치 시간(초)',
    sub: '혼자 처치 · 중앙값',
    sortLabel: '처치 시간 긴 순',
    digits: 1,
  },
  {
    key: 'hp',
    cell: 'hpUsed',
    label: 'HP 소모(%)',
    sub: '잃은 HP ÷ 최대 HP',
    sortLabel: 'HP 소모 큰 순',
    digits: 2,
  },
  {
    key: 'level',
    cell: 'level',
    label: '레벨',
    sub: '교전 플레이어 · 중앙값',
    sortLabel: '레벨 높은 순',
    digits: 0,
  },
];

const isSortKey = (value: string | null): value is SortKey =>
  COLUMNS.some((column) => column.key === value);

/** The table's own values in the page URL. */
type TableParam = 'monstersQ' | 'monstersRole' | 'monstersGrade' | 'monstersSort';
type TableValues = Readonly<Record<TableParam, string | null>>;

/** How often a table write waits for a section toggle's URL to show before writing. */
const REQUEST_WAIT_MS = 100;

/** The address bar follows the table this long after the last change (the rows follow at once). */
const URL_DELAY_MS = 300;

const readTable = (search: URLSearchParams): TableValues => ({
  monstersQ: search.get('monstersQ'),
  monstersRole: search.get('monstersRole'),
  monstersGrade: search.get('monstersGrade'),
  monstersSort: search.get('monstersSort'),
});

/**
 * Table conditions live in the URL (monstersQ · monstersRole · monstersGrade · monstersSort) so
 * 조건 초기화 and a shared link see them. The table filters rows it already has, so they are
 * written with history.replaceState (no server call), 300 ms after the last change: the rows
 * follow at once from local state, the address bar does not rewrite on every keystroke.
 *
 * When the URL changes from outside (조건 초기화, the stage, Back): if none of the page's own
 * values is left, it was reset, so the table clears and drops what was waiting; otherwise what was
 * waiting is written at once on top of the new URL. Leaving the page drops it (the URL is then
 * another page's).
 */
function useTableParams(): [TableValues, (name: TableParam, value: string | null) => void] {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const [values, setValues] = useState<TableValues>(() => readTable(searchParams));
  const pending = useRef<Partial<Record<TableParam, string | null>>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const written = useRef(search);

  const flush = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    // A section toggle's URL is still on its way (url-requests): writing now would be built
    // without it, and it would then land without the table's values. Wait until it shows.
    if (Object.keys(pending.current).length > 0 && hasRequests(pathname)) {
      timer.current = setTimeout(flush, REQUEST_WAIT_MS);
      return;
    }
    const changes = Object.entries(pending.current);
    pending.current = {};
    if (changes.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    changes.forEach(([name, value]) => {
      if (value === null) params.delete(name);
      else params.set(name, value);
    });
    const next = params.toString();
    written.current = next;
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${next ? `?${next}` : ''}${window.location.hash}`,
    );
  };

  // No page value left after a URL change: 조건 초기화 (or a URL without them). The table's own
  // last write can also leave none, but then its values are all empty already.
  const [seen, setSeen] = useState(search);
  if (search !== seen) {
    setSeen(search);
    if (!DUNGEON_PAGE_PARAMS.some((name) => searchParams.has(name))) {
      setValues(readTable(searchParams));
    }
  }
  useEffect(() => {
    if (search === written.current) return;
    written.current = search;
    if (DUNGEON_PAGE_PARAMS.some((name) => searchParams.has(name))) flush();
    else {
      clearTimeout(timer.current);
      pending.current = {};
    }
    // flush only reads refs; the effect runs for URL changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, [search]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const set = (name: TableParam, value: string | null) => {
    const cleared = value === '' ? null : value;
    setValues((current) => ({ ...current, [name]: cleared }));
    pending.current = { ...pending.current, [name]: cleared };
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, URL_DELAY_MS);
  };
  return [values, set];
}

interface DungeonMonstersCardProps {
  data: DungeonMonstersCardData;
  dungeon: DungeonId;
  stage?: number;
}

/**
 * 몬스터별 점검 (Figma 309:198): every monster fought in the dungeon (the chosen stage, or 2~5),
 * boss summons left out. Search, role and grade filters, sort by any number column (largest
 * first), 10 rows then "더 보기". A row opens the monster from this dungeon (compared with the
 * same place) on the same stage. Over the view period.
 */
export function DungeonMonstersCard({ data, dungeon, stage }: DungeonMonstersCardProps) {
  const period = usePeriodParams();
  const [table, setTable] = useTableParams();
  const query = table.monstersQ;
  const roleParam = table.monstersRole;
  const gradeParam = table.monstersGrade;
  const sortParam = table.monstersSort;
  // A value the filters do not offer (a shared URL) reads as 전체, like the page's other values.
  const role = roleParam !== null && Object.hasOwn(ROLE_LABELS, roleParam) ? roleParam : null;
  const grade = gradeParam !== null && Object.hasOwn(GRADE_LABELS, gradeParam) ? gradeParam : null;
  const [more, setMore] = useState(false);
  const sort: SortKey = isSortKey(sortParam) ? sortParam : 'encPerDay';
  const sortColumn = COLUMNS.find((column) => column.key === sort) ?? COLUMNS[0];

  const needle = (query ?? '').trim();
  const rows = data.rows
    .filter(
      (row) =>
        (!needle || row.name.includes(needle)) &&
        (!role || row.role === role) &&
        (!grade || row.grade === grade),
    )
    .sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1));
  const shown = more ? rows : rows.slice(0, FIRST_ROWS);
  const rest = rows.length - FIRST_ROWS;

  const cell = (row: DungeonMonsterRowData, key: SortKey) =>
    fixed(COLUMNS.find((column) => column.key === key)?.digits ?? 0)(row[key]);
  // A − B per number cell when there is a compare period (Figma Number change).
  const changesOf = (row: DungeonMonsterRowData) => {
    const { compare } = row;
    if (!data.comparePeriod || !compare) return undefined;
    return Object.fromEntries(
      COLUMNS.map((column) => [
        column.cell,
        // B under 30 encounters makes the change low-sample (period.js: nCmp < MIN_N).
        change(column.digits)(row[column.key], compare[column.key], compare.lowSample),
      ]),
    );
  };
  const summary = `${rows.length}종 · ${stage === undefined ? '전체 단계' : stageLabel(stage)} · ${sortColumn.sortLabel}`;

  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      notice={data.comparePeriod ? undefined : <NoRecordNotice message={NO_COMPARE_MESSAGE} />}
      footnote={`교전 수 = 조회 기간 ${data.period.days}일 일평균 · HP 소모 = 교전마다 잃은 HP ÷ 최대 HP의 평균${data.comparePeriod ? '(증감은 %p) · 증감은 반올림 전 값의 차라 보이는 두 값의 차와 끝자리가 1 다를 수 있음' : ''}`}
      // Figma 309:201 Table filters in the header: 역할 · 등급 Selects and the search (rightmost).
      action={
        <div className="flex items-center gap-ak-12">
          <Select
            label="역할"
            options={ROLE_OPTIONS}
            value={role ?? ALL}
            onValueChange={(value) => setTable('monstersRole', value === ALL ? null : value)}
          />
          <Select
            label="등급"
            options={GRADE_OPTIONS}
            value={grade ?? ALL}
            onValueChange={(value) => setTable('monstersGrade', value === ALL ? null : value)}
          />
          <SearchField
            label="이 던전의 몬스터 검색"
            placeholder="이 던전의 몬스터 검색"
            value={query ?? ''}
            onValueChange={(value) => setTable('monstersQ', value)}
            holdWhileComposing
          />
        </div>
      }
    >
      {/* Figma 1045:16613 Table toolbar: the result on the left; on the right how the changes read
          and the low-sample item. Under 1440 the right part goes to the next line. */}
      <div className="flex flex-wrap items-center justify-between gap-x-ak-16 gap-y-ak-8">
        <p aria-live="polite" className="text-ak-body-s whitespace-nowrap text-ak-text-secondary">
          {summary}
        </p>
        <div className="flex items-center gap-ak-16">
          {data.comparePeriod ? (
            <p className="text-ak-body-s whitespace-nowrap text-ak-text-secondary">
              {`+ / − = 조회 A(${span(data.period)}) − 비교 B(${span(data.comparePeriod)})`}
            </p>
          ) : null}
          <LegendItem
            label="흐린 줄 = 표본 부족(교전 30회 미만)"
            shape="square"
            fill="faded"
            markerClassName="text-ak-text-low-sample"
          />
        </div>
      </div>
      {data.rows.length === 0 ? (
        <EmptyState height={TABLE_HEIGHT} />
      ) : (
        // The table keeps its Figma height (597) however many rows the filters leave, so the
        // card does not jump while searching.
        <div data-slot="monster-table" className="flex min-h-149.25 flex-col">
          <Table>
            <caption className="sr-only">{`${title} · ${sortColumn.sortLabel}`}</caption>
            <TableHeader>
              <tr>
                <TableHeaderCell label="몬스터" />
                <TableHeaderCell label="역할 · 등급" className="w-47.5" />
                {COLUMNS.map((column) => (
                  <TableHeaderCell
                    key={column.key}
                    label={column.label}
                    sub={column.sub}
                    align="end"
                    sort={sort === column.key ? 'desc' : 'none'}
                    onSort={() =>
                      setTable('monstersSort', column.key === 'encPerDay' ? null : column.key)
                    }
                    className="w-50"
                  />
                ))}
                <TableHeaderCell label="상세 보기" hideLabel className="w-10" />
              </tr>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={COLUMNS.length + 3}
                    className="py-ak-24 text-center text-ak-body-s text-ak-text-secondary"
                  >
                    조건에 맞는 몬스터가 없습니다 · 검색어나 역할 · 등급 조건을 바꿔 보세요.
                  </td>
                </tr>
              ) : null}
              {shown.map((row) => (
                <MonsterCheckRow
                  key={row.monster}
                  name={row.name}
                  roleGrade={row.roleGrade}
                  engagements={cell(row, 'encPerDay')}
                  deathsPer100={cell(row, 'death100')}
                  killTime={cell(row, 'ttk')}
                  hpUsed={cell(row, 'hp')}
                  level={cell(row, 'level')}
                  lowSample={row.lowSample}
                  href={dungeonMonsterHref(dungeon, row.monster, period, stage)}
                  changes={changesOf(row)}
                />
              ))}
            </TableBody>
          </Table>
          {rest > 0 ? (
            <div className="flex justify-center pt-ak-16">
              <Button variant="ghost" onClick={() => setMore(!more)} aria-expanded={more}>
                {more ? '접기' : `몬스터 ${rest}종 더 보기`}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </DetailSection>
  );
}

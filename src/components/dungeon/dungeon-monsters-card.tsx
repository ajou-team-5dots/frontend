'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';

import { Button } from '@/components/controls/button';
import { DetailSection } from '@/components/detail/detail-section';
import { ScopeToggle } from '@/components/detail/scope-toggle';
import { LegendItem } from '@/components/display/legend-item';
import { MonsterCheckRow } from '@/components/display/monster-check-row';
import { StatusUpdating } from '@/components/display/status-updating';
import { Table, TableBody, TableHeader } from '@/components/display/table';
import { TableHeaderCell } from '@/components/display/table-header-cell';
import { EmptyState } from '@/components/feedback/state-panel';
import { SearchField } from '@/components/filters/search-field';
import { Select } from '@/components/filters/select';
import { usePeriodParams } from '@/hooks/use-period-params';
import { dungeonMonsterHref } from '@/lib/screen-links';
import type {
  DungeonMonsterRowData,
  DungeonMonstersCardData,
} from '@/server/data/dungeon-transform';
import type { DungeonId } from '@/types/screen-api';

import { GRADE_LABELS, ROLE_LABELS, stageLabel } from './dungeon-bins';
import { DUNGEON_SECTIONS } from './dungeon-layout';
import { scopeText, useSectionScope } from './dungeon-scope';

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
 * Number columns (Figma 313:619): label, sub line, width; formats as dungeon.js COLS (교전 수 one
 * decimal, 사망 and HP two, 처치 시간 one, 레벨 whole).
 */
const COLUMNS: readonly {
  key: SortKey;
  label: string;
  sub?: string;
  width: string;
  /** How the table reads sorted by it (largest first), e.g. "처치 시간 긴 순". */
  sortLabel: string;
  format: (value: number | null) => string | null;
}[] = [
  {
    key: 'encPerDay',
    label: '교전 수',
    sub: '일평균',
    width: 'w-42.5',
    sortLabel: '교전 수 많은 순',
    format: fixed(1),
  },
  {
    key: 'death100',
    label: '100교전당 사망',
    width: 'w-47.5',
    sortLabel: '100교전당 사망 많은 순',
    format: fixed(2),
  },
  {
    key: 'ttk',
    label: '처치 시간(초)',
    sub: '혼자 처치 · 중앙값',
    width: 'w-45',
    sortLabel: '처치 시간 긴 순',
    format: fixed(1),
  },
  {
    key: 'hp',
    label: 'HP 소모(%)',
    sub: '잃은 HP ÷ 최대 HP',
    width: 'w-42.5',
    sortLabel: 'HP 소모 큰 순',
    format: fixed(2),
  },
  {
    key: 'level',
    label: '레벨',
    sub: '교전 플레이어 · 중앙값',
    width: 'w-42.5',
    sortLabel: '레벨 높은 순',
    format: fixed(0),
  },
];

const isSortKey = (value: string | null): value is SortKey =>
  COLUMNS.some((column) => column.key === value);

/**
 * Table conditions live in the URL (monstersQ · monstersRole · monstersGrade · monstersSort) so
 * 조건 초기화 and a shared link see them, but they are written with history.replaceState: the
 * table filters rows it already has, so the server is not asked again. The value shown is local
 * state, so a Korean IME composition is not reset by the URL catching up a moment later; the URL
 * only overrides it when the value is cleared from outside (조건 초기화, Back).
 */
function useTableParam(name: string): [string | null, (value: string | null) => void] {
  const urlValue = useSearchParams().get(name);
  const [value, setValue] = useState(urlValue);
  const [seen, setSeen] = useState(urlValue);
  if (urlValue !== seen) {
    setSeen(urlValue);
    if (urlValue === null) setValue(null);
  }
  const set = (next: string | null) => {
    const cleared = next === '' ? null : next;
    setValue(cleared);
    const params = new URLSearchParams(window.location.search);
    if (cleared === null) params.delete(name);
    else params.set(name, cleared);
    const search = params.toString();
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`,
    );
  };
  return [value, set];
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
 * same place) on the same stage. Its 집계 기간 toggle (monstersScope) calls only this section.
 */
export function DungeonMonstersCard({ data, dungeon, stage }: DungeonMonstersCardProps) {
  const { pending, scope, setScope } = useSectionScope('monstersScope', data.scope);
  const period = usePeriodParams();
  const [query, setQuery] = useTableParam('monstersQ');
  const [roleParam, setRole] = useTableParam('monstersRole');
  const [gradeParam, setGrade] = useTableParam('monstersGrade');
  // A value the filters do not offer (a shared URL) reads as 전체, like the page's other values.
  const role = roleParam !== null && Object.hasOwn(ROLE_LABELS, roleParam) ? roleParam : null;
  const grade = gradeParam !== null && Object.hasOwn(GRADE_LABELS, gradeParam) ? gradeParam : null;
  const [sortParam, setSort] = useTableParam('monstersSort');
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
    COLUMNS.find((column) => column.key === key)?.format(row[key]) ?? null;

  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      actionLabel="집계 기간"
      action={<ScopeToggle value={scope} onValueChange={setScope} />}
      status={pending ? <StatusUpdating /> : null}
      busy={pending}
      footnote={`교전 수 = ${scopeText(data.scope, data.period.days)} 일평균 · HP 소모 = 교전마다 잃은 HP ÷ 최대 HP의 평균`}
    >
      <div className="flex items-center justify-between gap-ak-16">
        <div className="flex items-center gap-ak-12">
          <SearchField
            label="이 던전의 몬스터 검색"
            placeholder="이 던전의 몬스터 검색"
            value={query ?? ''}
            onValueChange={(value) => setQuery(value)}
          />
          <Select
            label="역할"
            options={ROLE_OPTIONS}
            value={role ?? ALL}
            onValueChange={(value) => setRole(value === ALL ? null : value)}
          />
          <Select
            label="등급"
            options={GRADE_OPTIONS}
            value={grade ?? ALL}
            onValueChange={(value) => setGrade(value === ALL ? null : value)}
          />
        </div>
        <div className="flex items-center gap-ak-16">
          <LegendItem
            label="흐린 줄 = 표본 부족(교전 30회 미만)"
            shape="square"
            fill="faded"
            markerClassName="text-ak-viz-emphasis-value"
          />
          <p aria-live="polite" className="text-ak-body-s whitespace-nowrap text-ak-text-secondary">
            {`${rows.length}종 · ${stage === undefined ? '전체 단계' : stageLabel(stage)} · ${sortColumn.sortLabel}`}
          </p>
        </div>
      </div>
      {data.rows.length === 0 ? <EmptyState height={TABLE_HEIGHT} /> : null}
      {data.rows.length > 0 && rows.length === 0 ? (
        <EmptyState
          title="조건에 맞는 몬스터가 없습니다"
          description="검색어나 역할 · 등급 조건을 바꿔 보세요."
          height={TABLE_HEIGHT}
        />
      ) : null}
      {rows.length === 0 ? null : (
        <div className="flex flex-col">
          <Table>
            <caption className="sr-only">{`${title} · ${sortColumn.sortLabel}`}</caption>
            <TableHeader>
              <tr>
                <TableHeaderCell label="몬스터" />
                <TableHeaderCell label="역할 · 등급" className="w-45" />
                {COLUMNS.map((column) => (
                  <TableHeaderCell
                    key={column.key}
                    label={column.label}
                    sub={column.sub}
                    align="end"
                    sort={sort === column.key ? 'desc' : 'none'}
                    onSort={() => setSort(column.key === 'encPerDay' ? null : column.key)}
                    className={column.width}
                  />
                ))}
                <TableHeaderCell label="상세 보기" hideLabel className="w-10" />
              </tr>
            </TableHeader>
            <TableBody>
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

'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';

import { DUNGEON_SERIES, formatCount } from '@/components/charts/parts/chart-config';
import {
  ChangeHeatmapTable,
  type ChangeCell,
  type ChangeHeatmapColumn,
  type ChangeHeatmapRow,
} from '@/components/charts/matrix/change-heatmap-table';
import { ChangeBadge } from '@/components/display/change-badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogRow,
  DialogTrigger,
} from '@/components/display/dialog';
import { InfoTrigger } from '@/components/display/info-trigger';
import { HeldHeight } from '@/components/feedback/held-height';
import { NoRecordNotice } from '@/components/feedback/no-record-notice';
import { EmptyState } from '@/components/feedback/state-panel';
import { Icon } from '@/components/foundation/icon';
import { Marker } from '@/components/foundation/marker';
import { TextLink } from '@/components/layout/text-link';
import { dungeonHref, periodParams } from '@/lib/screen-links';
import type { DifficultyCardData } from '@/server/data/overview-transform';
import type { DifficultyMetric, Period } from '@/types/screen-api';

import { OverviewCard } from './overview-card';
import { minContentHeight, OVERVIEW_CARDS } from './overview-layout';
import { fromIsoDate, toIsoDate } from './period-url';

const { title: TITLE } = OVERVIEW_CARDS.difficulty;

function fixed(value: number, digits: number) {
  return value.toLocaleString('ko-KR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** Column order and value text of each metric (home.js DIFF). */
const METRICS: Record<
  DifficultyMetric,
  { label: string; format: (value: number) => string; sample: string }
> = {
  death: {
    label: '사망률',
    format: (value) => `${fixed(value, 2)}회`,
    sample: '교전',
  },
  kill: {
    label: '처치율',
    format: (value) => `${fixed(value, 1)}%`,
    sample: '교전',
  },
  ttk: {
    label: '처치 시간',
    format: (value) => `${fixed(value, 1)}초`,
    // The kill time's sample is the encounters killed alone (its median's sample).
    sample: '혼자 처치한 교전',
  },
  hp: {
    label: 'HP 소모',
    format: (value) => `${fixed(value, 2)}%`,
    sample: '교전',
  },
};

// Every cell is view − compare in the metric's unit (Figma 326:2077, 기획서 1211): the unit line
// reads %p · %p · 초 · %p (overview-transform.ts DIFFICULTY_CHANGE writes the values).
const UNITS: Record<DifficultyMetric, string> = { death: '%p', kill: '%p', ttk: '초', hp: '%p' };
const COLUMNS: readonly ChangeHeatmapColumn[] = (['death', 'kill', 'ttk', 'hp'] as const).map(
  (key) => ({ key, label: METRICS[key].label, unit: UNITS[key] }),
);

const dot = (iso: string) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;
const span = (period: Period) => `${dot(period.from)} – ${dot(period.to)}`;

const isMetric = (key: string): key is DifficultyMetric => Object.hasOwn(METRICS, key);

/** The compare period is the default one: the view's number of days right before it. */
function isDefaultCompare(period: Period, compare: Period) {
  const start = fromIsoDate(period.from);
  const dayBefore = toIsoDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1));
  return compare.days === period.days && compare.to === dayBefore;
}

/** The cell's Change Badge in the cell detail (Figma 1043:13976: colored, 12 on the left only). */
// Always Sample=Default here: the end badge has no right padding, so a dashed Low border would
// touch the value; the rows above already give both samples as numbers.
function ChangeValue({ cell }: { cell: ChangeCell }) {
  return cell.direction === 'empty' ? (
    <ChangeBadge direction="empty" density="end" />
  ) : (
    <ChangeBadge direction={cell.direction} value={cell.value} density="end" />
  );
}

interface SelectedCell {
  row: string;
  metric: DifficultyMetric;
}

interface DifficultyCardProps {
  data: DifficultyCardData;
  className?: string;
}

/**
 * 특정 기간과 달라진 난이도 (Figma 968:10520): per dungeon and metric, the change view − compare
 * (%p, 초; the backend's diff). Both periods come from the Page Header's Calendar Button (no
 * period control in the card). Without a compare period (Figma 비교 기록 없음 1073:18033) every
 * cell is "–", a notice says why and the cells do not open.
 */
export function DifficultyCard({ data, className }: DifficultyCardProps) {
  const searchParams = useSearchParams();
  const linkPeriod = periodParams(searchParams);
  const [selected, setSelected] = useState<SelectedCell | null>(null);

  const rows: ChangeHeatmapRow[] = data.rows.map((row) => ({
    key: row.key,
    label: row.label,
    total: row.dungeon === null,
    marker: row.dungeon
      ? { marker: DUNGEON_SERIES[row.dungeon].marker, color: DUNGEON_SERIES[row.dungeon].color }
      : undefined,
    href: row.key === 'all' ? undefined : dungeonHref(row.key, linkPeriod),
    lowSample: row.lowSample,
    cells: {
      death: row.cells.death.change,
      kill: row.cells.kill.change,
      ttk: row.cells.ttk.change,
      hp: row.cells.hp.change,
    },
  }));

  const { comparePeriod: compare, period } = data;
  // Figma 338:603: "직전 7일(11.16 – 11.22) 대비 …"; a picked compare period names its dates.
  let question = `직전 ${period.days}일 대비 어떤 지표가 달라졌나?`;
  if (compare && isDefaultCompare(period, compare)) {
    question = `직전 ${compare.days}일(${span(compare)}) 대비 어떤 지표가 달라졌나?`;
  } else if (compare) {
    question = `${span(compare)} 대비 어떤 지표가 달라졌나?`;
  }
  const selectedRow = selected && data.rows.find((row) => row.key === selected.row);
  const selectedCell = selectedRow && selected ? selectedRow.cells[selected.metric] : null;
  const selectedMetric = selected ? METRICS[selected.metric] : null;

  return (
    <OverviewCard
      title={TITLE}
      // The subtitle stays one 20 line on the Figma layout (2xl): the card's height there is the
      // row's, and the table fills it. Where it is too long the question is cut short (…) instead
      // of wrapping. Narrower layouts wrap as before.
      subtitle={<span className="block min-w-0 2xl:truncate">{question}</span>}
      action={
        <Dialog>
          <DialogTrigger render={<InfoTrigger label="계산 방법" />} />
          <DialogContent title="난이도 계산 방법">
            <DialogDescription>
              조회 기간과 비교 기간의 사망률 · 처치율 · 처치 시간 · HP 소모를 같은 던전끼리
              비교합니다.
            </DialogDescription>
            <p className="text-ak-body-m text-ak-text-primary">
              두 기간 모두 날마다 계산해 둔 값을 기간만큼 더한 뒤 비율을 냅니다(예: 사망률 = 기간
              사망 합 ÷ 기간 교전 합 × 100). 처치 시간은 기간 전체 값의 중앙값입니다. 비교 기간은
              조회 기간과 같은 일수입니다.
            </p>
            <p className="text-ak-body-m text-ak-text-primary">
              칸 = 조회 기간 값 − 비교 기간 값. 사망률 · 처치율 · HP 소모는 %p, 처치 시간은 초로
              적습니다. 화살표는 값이 움직인 방향만 나타냅니다. 두 기간은 화면 위의 달력 버튼으로
              고릅니다(처음에는 조회 기간 바로 앞 같은 일수). 교전(처치 시간은 혼자 처치한 교전)이
              30회 미만인 기간이 있으면 칸에 점선 테두리를 그립니다.
            </p>
          </DialogContent>
        </Dialog>
      }
      footnote={
        compare
          ? '칸 = 조회 기간 값 − 비교 기간 값 · – = 값 없음 · 칸을 누르면 두 기간 값'
          : '칸 = 조회 기간 값 − 비교 기간 값 · – = 값 없음'
      }
      className={className}
    >
      {data.empty ? (
        <HeldHeight height={minContentHeight('difficulty')}>
          <EmptyState />
        </HeldHeight>
      ) : (
        <>
          {compare ? null : <NoRecordNotice message="비교할 이전 기간의 기록이 없습니다." />}
          <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-6 text-ak-body-s text-ak-text-secondary">
            <span className="inline-flex items-center gap-ak-6">
              {/* Figma Legend Item arrows are 12 (1043:13731). */}
              <Icon name="arrow-up" size={12} className="text-ak-viz-diverging-increase-ink" />
              커짐
            </span>
            <span className="inline-flex items-center gap-ak-6">
              <Icon name="arrow-down" size={12} className="text-ak-viz-diverging-decrease-ink" />
              작아짐
            </span>
            <span className="inline-flex items-center gap-ak-6">
              {/* The Change Badge Sample=Low it explains: no fill, viz/low-sample dash 3 2. */}
              <Marker shape="bar" fill="faded" dash="3 2" className="text-transparent" />
              표본 부족(교전 30회 미만)
            </span>
          </div>
          <ChangeHeatmapTable
            label={TITLE}
            columns={COLUMNS}
            rows={rows}
            density="fit"
            // Without a compare period there are no two values to show (Figma 1073:18033).
            onCellClick={
              compare
                ? (row, column) => {
                    if (isMetric(column)) setSelected({ row, metric: column });
                  }
                : undefined
            }
          />
        </>
      )}
      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        {selectedRow && selectedCell && selectedMetric ? (
          // Figma 셀 상세 (1061:7649): overline = the card, title = place · metric; the compare
          // period, then the view (each value over its sample), the change, the dungeon link.
          // 516 wide (w-129), as the Figma frame.
          <DialogContent
            overline={TITLE}
            title={`${selectedRow.label} · ${selectedMetric.label}`}
            className="w-129"
          >
            <DialogRow
              label={`비교 기간 (${compare ? span(compare) : '없음'})`}
              value={selectedCell.cmp == null ? '–' : selectedMetric.format(selectedCell.cmp)}
              sample={`${selectedMetric.sample} ${formatCount(selectedCell.nCmp)}회`}
            />
            <DialogRow
              label={`조회 기간 (${span(period)})`}
              value={selectedCell.view == null ? '–' : selectedMetric.format(selectedCell.view)}
              sample={`${selectedMetric.sample} ${formatCount(selectedCell.nView)}회`}
            />
            <DialogRow label="변화" value={<ChangeValue cell={selectedCell.change} />} />
            {selectedRow.key === 'all' ? null : (
              <DialogFooter>
                <TextLink
                  label={`${selectedRow.label} 상세 보기`}
                  href={dungeonHref(selectedRow.key, linkPeriod)}
                />
              </DialogFooter>
            )}
          </DialogContent>
        ) : null}
      </Dialog>
    </OverviewCard>
  );
}

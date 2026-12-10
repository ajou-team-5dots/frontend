'use client';

import { type ReactNode, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

import { DUNGEON_SERIES, formatCount } from '@/components/charts/parts/chart-config';
import {
  ChangeHeatmapTable,
  type ChangeCell,
  type ChangeHeatmapColumn,
  type ChangeHeatmapRow,
} from '@/components/charts/matrix/change-heatmap-table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogRow,
  DialogTrigger,
} from '@/components/display/dialog';
import { InfoTrigger } from '@/components/display/info-trigger';
import { StatusUpdating } from '@/components/display/status-updating';
import { HeldHeight } from '@/components/feedback/held-height';
import { EmptyState } from '@/components/feedback/state-panel';
import { CalendarButton } from '@/components/filters/calendar-button';
import { compareDay, type DateRange } from '@/components/filters/date-range';
import { Icon } from '@/components/foundation/icon';
import { Marker } from '@/components/foundation/marker';
import { TextLink } from '@/components/layout/text-link';
import { useSearchParamUpdate } from '@/hooks/use-search-param-update';
import { dungeonHref, periodParams } from '@/lib/screen-links';
import type { DifficultyCardData } from '@/server/data/overview-transform';
import type { DifficultyMetric, Period } from '@/types/screen-api';

import { OverviewCard } from './overview-card';
import { minContentHeight, OVERVIEW_CARDS } from './overview-layout';
import { fromIsoDate, setPeriod, toDateRange, withPeriod } from './period-url';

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
  { label: string; format: (value: number) => string; definition: string }
> = {
  death: {
    label: '사망률',
    format: (value) => `${fixed(value, 2)}회`,
    definition: '교전 100번당 사망 = 사망 합 ÷ 교전 합 × 100',
  },
  kill: {
    label: '처치율',
    format: (value) => `${fixed(value, 1)}%`,
    definition: '처치 = 몬스터가 죽어서 끝난 교전, 처치 합 ÷ 교전 합 × 100',
  },
  ttk: {
    label: '처치 시간',
    format: (value) => `${fixed(value, 1)}초`,
    definition: '혼자 싸워 잡은 교전의 첫 타격~몬스터 사망 시간, 기간 전체의 중앙값',
  },
  hp: {
    label: 'HP 소모',
    format: (value) => `${fixed(value, 2)}%`,
    definition: '교전 한 번에 잃은 HP ÷ 최대 HP의 평균',
  },
};

// Every cell is the relative change in % (plan and hub, user decision 12/08), so the unit line
// reads % for all four (Figma 326:2077 writes %p · %p · 초 · %p for absolute differences).
const COLUMNS: readonly ChangeHeatmapColumn[] = (['death', 'kill', 'ttk', 'hp'] as const).map(
  (key) => ({ key, label: METRICS[key].label, unit: '%' }),
);

const dot = (iso: string) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;
const span = (period: Period) => `${dot(period.from)} – ${dot(period.to)}`;

const isMetric = (key: string): key is DifficultyMetric => Object.hasOwn(METRICS, key);

const changeText = (cell: ChangeCell) => {
  if (cell.direction === 'empty') return '–';
  if (cell.direction === 'zero') return cell.value;
  return `${cell.direction === 'up' ? '↑' : '↓'} ${cell.value}`;
};

interface SelectedCell {
  row: string;
  metric: DifficultyMetric;
}

interface DifficultyCardProps {
  data: DifficultyCardData;
  /** The compare period was picked (URL compareTo/compareDays), not the default. */
  customCompare: boolean;
  minDate: string;
  maxDate: string;
  className?: string;
}

/**
 * 특정 기간과 달라진 난이도 (Figma 968:10520): per dungeon and metric, the change from the compare
 * period, (view − compare) ÷ compare × 100 (plan, home.js). The Calendar Button changes the
 * compare period in the URL (compareTo/compareDays); only this card asks again, with
 * "업데이트 중" at the end of the subtitle meanwhile.
 */
export function DifficultyCard({
  data,
  customCompare,
  minDate,
  maxDate,
  className,
}: DifficultyCardProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const linkPeriod = periodParams(searchParams);
  const [pending, update] = useSearchParamUpdate();
  const [selected, setSelected] = useState<SelectedCell | null>(null);

  const compareKeys = { to: 'compareTo', days: 'compareDays' } as const;
  const setCompare = (range: DateRange | null) =>
    update((params) => setPeriod(params, compareKeys, range));
  const defaultSearch = withPeriod(searchParams.toString(), compareKeys, null);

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

  const { compare, period } = data;
  let question = '비교할 이전 기간이 없습니다';
  let reset: ReactNode = null;
  if (compare && customCompare) {
    question = `${span(compare)} 대비 어떤 지표가 달라졌나?`;
    reset = (
      <TextLink
        label={`직전 ${period.days}일로`}
        href={`${pathname}${defaultSearch}`}
        replace
        scroll={false}
        density="inline"
        onClick={(event) => {
          event.preventDefault();
          setCompare(null);
        }}
      />
    );
  } else if (compare) {
    question = `직전 ${compare.days}일(${span(compare)}) 대비 어떤 지표가 달라졌나?`;
  }

  const viewStart = fromIsoDate(period.from);
  const viewEnd = fromIsoDate(period.to);
  const selectedRow = selected && data.rows.find((row) => row.key === selected.row);
  const selectedCell = selectedRow && selected ? selectedRow.cells[selected.metric] : null;
  const selectedMetric = selected ? METRICS[selected.metric] : null;

  return (
    <OverviewCard
      title={TITLE}
      // The subtitle stays one 20 line on the Figma layout (2xl), whatever it holds: the card's
      // height there is the row's, and the table fills it. The reset link is inline (20 high)
      // and 업데이트 중 sits at the line's end; where they leave too little room the question is
      // cut short (…) instead of wrapping. Narrower layouts wrap as before.
      subtitle={
        <span className="flex items-center gap-ak-4">
          <span className="min-w-0 2xl:truncate">{question}</span>
          {reset}
          {pending ? <StatusUpdating className="ml-ak-4" /> : null}
        </span>
      }
      busy={pending}
      action={
        <Dialog>
          <DialogTrigger render={<InfoTrigger label="계산 방법" />} />
          <DialogContent title="난이도 계산 방법">
            <DialogDescription>
              조회 기간과 비교 기준 기간의 사망률 · 처치율 · 처치 시간 · HP 소모를 같은 던전끼리
              비교합니다.
            </DialogDescription>
            <p className="text-ak-body-m text-ak-text-primary">
              두 기간 모두 날마다 계산해 둔 값을 기간만큼 더한 뒤 비율을 냅니다(예: 사망률 = 기간
              사망 합 ÷ 기간 교전 합 × 100). 처치 시간은 기간 전체 값의 중앙값입니다. 두 값 모두
              기간 길이와 상관없는 비율이라 두 기간의 길이가 달라도 그대로 비교합니다.
            </p>
            <p className="text-ak-body-m text-ak-text-primary">
              칸 = (조회 기간 값 − 비교 기준 기간 값) ÷ 비교 기준 기간 값 × 100. 화살표는 값이
              움직인 방향만 나타냅니다. 비교 기준 기간은 달력 버튼으로 고릅니다(처음에는 조회 기간
              바로 앞 같은 길이). 교전(처치 시간은 혼자 처치한 교전)이 30회 미만인 기간이 있으면
              칸을 흐리게 표시합니다.
            </p>
          </DialogContent>
        </Dialog>
      }
      aside={
        <CalendarButton
          value={compare ? toDateRange(compare.from, compare.to) : undefined}
          onValueChange={(range) => setCompare(range)}
          minDate={fromIsoDate(minDate)}
          maxDate={fromIsoDate(maxDate)}
          today={fromIsoDate(maxDate)}
          isDateBlocked={(date) =>
            compareDay(date, viewStart) >= 0 && compareDay(date, viewEnd) <= 0
          }
          helper={`이 표에만 적용 · 기본은 직전 ${period.days}일\n취소선 날짜 = 조회 기간(겹칠 수 없음)`}
        />
      }
      footnote="칸 = 비교 기준 기간 대비 변화율 · – = 값 없음·비교 값 0 · 칸을 누르면 두 기간 값"
      className={className}
    >
      {data.empty ? (
        <HeldHeight height={minContentHeight('difficulty')}>
          <EmptyState />
        </HeldHeight>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-6 text-ak-body-s text-ak-text-secondary">
            <span className="inline-flex items-center gap-ak-6">
              <Icon name="arrow-up" className="text-ak-viz-diverging-increase-ink" />
              커짐
            </span>
            <span className="inline-flex items-center gap-ak-6">
              <Icon name="arrow-down" className="text-ak-viz-diverging-decrease-ink" />
              작아짐
            </span>
            <span className="inline-flex items-center gap-ak-6">
              <Marker shape="bar" fill="faded" className="text-ak-viz-diverging-increase-fill" />
              표본 부족(교전 30회 미만)
            </span>
          </div>
          <ChangeHeatmapTable
            label={TITLE}
            columns={COLUMNS}
            rows={rows}
            density="fit"
            onCellClick={(row, column) => {
              if (isMetric(column)) setSelected({ row, metric: column });
            }}
          />
        </>
      )}
      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        {selectedRow && selectedCell && selectedMetric ? (
          <DialogContent title="난이도 지표">
            <DialogDescription>{`${selectedRow.label} / ${selectedMetric.label}`}</DialogDescription>
            <DialogRow
              label={`조회 기간 값 (${span(period)})`}
              value={selectedCell.view == null ? '–' : selectedMetric.format(selectedCell.view)}
            />
            <DialogRow
              label={`비교 기준 기간 값 (${compare ? span(compare) : '없음'})`}
              value={selectedCell.cmp == null ? '–' : selectedMetric.format(selectedCell.cmp)}
            />
            <DialogRow label="차이" value={changeText(selectedCell.change)} />
            <DialogRow
              label={`표본 수 (조회 / 비교, ${selected?.metric === 'ttk' ? '혼자 처치한 교전' : '교전'})`}
              value={`${formatCount(selectedCell.nView)} / ${formatCount(selectedCell.nCmp)}`}
            />
            <p className="text-ak-caption text-ak-text-secondary">{selectedMetric.definition}</p>
            {selectedRow.key === 'all' ? null : (
              <TextLink
                label={`${selectedRow.label} 상세 보기`}
                href={dungeonHref(selectedRow.key, linkPeriod)}
              />
            )}
          </DialogContent>
        ) : null}
      </Dialog>
    </OverviewCard>
  );
}

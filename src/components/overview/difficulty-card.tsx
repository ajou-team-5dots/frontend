'use client';

import { type ReactNode, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Popover } from '@base-ui/react/popover';

import { DUNGEON_SERIES, formatCount } from '@/components/charts/parts/chart-config';
import {
  ChangeHeatmapTable,
  type ChangeHeatmapColumn,
  type ChangeHeatmapRow,
} from '@/components/charts/matrix/change-heatmap-table';
import { IconButton } from '@/components/controls/icon-button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogRow,
  DialogTrigger,
} from '@/components/display/dialog';
import { InfoTrigger } from '@/components/display/info-trigger';
import { Marker } from '@/components/foundation/marker';
import { Icon } from '@/components/foundation/icon';
import { DateRangePicker } from '@/components/filters/date-range-picker';
import { compareDay } from '@/components/filters/date-range';
import type { DifficultyCardData } from '@/server/data/overview-transform';
import type { DifficultyMetric, Period } from '@/types/screen-api';

import { OverviewCard } from './overview-card';
import { fromIsoDate, toDateRange, withPeriod } from './period-url';

const TITLE = '특정 기간과 달라진 난이도';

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

const COLUMNS: readonly ChangeHeatmapColumn[] = (['death', 'kill', 'ttk', 'hp'] as const).map(
  (key) => ({ key, label: METRICS[key].label, unit: '%' }),
);

const dot = (iso: string) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;
const span = (period: Period) => `${dot(period.from)} – ${dot(period.to)}`;

const isMetric = (key: string): key is DifficultyMetric => Object.hasOwn(METRICS, key);

interface SelectedCell {
  row: string;
  metric: DifficultyMetric;
}

interface CompareButtonProps {
  view: Period;
  compare: Period | null;
  minDate: string;
  maxDate: string;
  onApply: (search: string) => void;
}

/**
 * Figma Calendar Button (1162:6872): opens the Date Range Picker 8 below, right edges aligned,
 * to pick the compare period. Days of the view period cannot be picked.
 */
function CompareButton({ view, compare, minDate, maxDate, onApply }: CompareButtonProps) {
  const [open, setOpen] = useState(false);
  const searchParams = useSearchParams();
  const viewStart = fromIsoDate(view.from);
  const viewEnd = fromIsoDate(view.to);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger render={<IconButton icon="calendar" label="비교 기준 기간 바꾸기" />} />
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
          <Popover.Popup aria-label="비교 기준 기간 선택" className="outline-hidden">
            <DateRangePicker
              defaultValue={compare ? toDateRange(compare.from, compare.to) : null}
              minDate={fromIsoDate(minDate)}
              maxDate={fromIsoDate(maxDate)}
              today={fromIsoDate(maxDate)}
              isDateDisabled={(date) =>
                compareDay(date, viewStart) >= 0 && compareDay(date, viewEnd) <= 0
              }
              onCancel={() => setOpen(false)}
              onApply={(range) => {
                setOpen(false);
                onApply(
                  withPeriod(
                    searchParams.toString(),
                    { to: 'compareTo', days: 'compareDays' },
                    range,
                  ),
                );
              }}
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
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
 * period. Values are the API's (view − compare) ÷ compare × 100 (home.js). The calendar button
 * changes the compare period in the URL (compareTo/compareDays); only this card asks again.
 */
export function DifficultyCard({
  data,
  customCompare,
  minDate,
  maxDate,
  className,
}: DifficultyCardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useState<SelectedCell | null>(null);

  const go = (search: string) =>
    startTransition(() => router.replace(`${pathname}${search}`, { scroll: false }));

  const rows: ChangeHeatmapRow[] = data.rows.map((row) => ({
    key: row.key,
    label: row.label,
    marker: row.dungeon
      ? { marker: DUNGEON_SERIES[row.dungeon].marker, color: DUNGEON_SERIES[row.dungeon].color }
      : undefined,
    cells: {
      death: row.cells.death.change,
      kill: row.cells.kill.change,
      ttk: row.cells.ttk.change,
      hp: row.cells.hp.change,
    },
  }));

  const { compare } = data;
  let subtitle: ReactNode = '비교할 이전 기간이 없습니다';
  if (compare && customCompare) {
    subtitle = (
      <>
        {`${span(compare)} 대비 어떤 지표가 달라졌나? `}
        <button
          type="button"
          onClick={() =>
            go(withPeriod(searchParams.toString(), { to: 'compareTo', days: 'compareDays' }, null))
          }
          className="cursor-pointer rounded-sm text-ak-text-action underline outline-hidden focus-visible:shadow-ak-focus-ring"
        >
          {`직전 ${data.period.days}일로`}
        </button>
      </>
    );
  } else if (compare) {
    subtitle = `직전 ${compare.days}일(${span(compare)}) 대비 어떤 지표가 달라졌나?`;
  }

  const selectedRow = selected && data.rows.find((row) => row.key === selected.row);
  const selectedCell = selectedRow && selected ? selectedRow.cells[selected.metric] : null;
  const selectedMetric = selected ? METRICS[selected.metric] : null;

  return (
    <OverviewCard
      title={TITLE}
      subtitle={
        <span aria-busy={pending || undefined}>
          {subtitle}
          {pending ? <span className="ml-ak-8 text-ak-text-secondary">업데이트 중</span> : null}
        </span>
      }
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
              표본 부족으로 표시합니다.
            </p>
          </DialogContent>
        </Dialog>
      }
      aside={
        <CompareButton
          view={data.period}
          compare={compare}
          minDate={minDate}
          maxDate={maxDate}
          onApply={go}
        />
      }
      footnote="칸 = (조회 기간 값 − 비교 기준 기간 값) ÷ 비교 기준 기간 값 × 100 · – = 값이 없거나 비교 기준 기간 값이 0 · 칸을 누르면 두 기간 값"
      className={className}
    >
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
        onCellClick={(row, column) => {
          if (isMetric(column)) setSelected({ row, metric: column });
        }}
      />
      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        {selectedRow && selectedCell && selectedMetric ? (
          <DialogContent title="난이도 지표">
            <DialogDescription>{`${selectedRow.label} / ${selectedMetric.label}`}</DialogDescription>
            <DialogRow
              label={`조회 기간 값 (${span(data.period)})`}
              value={selectedCell.view == null ? '–' : selectedMetric.format(selectedCell.view)}
            />
            <DialogRow
              label={`비교 기준 기간 값 (${compare ? span(compare) : '없음'})`}
              value={selectedCell.cmp == null ? '–' : selectedMetric.format(selectedCell.cmp)}
            />
            <DialogRow
              label="차이"
              value={
                selectedCell.diff == null
                  ? '–'
                  : `${selectedCell.diff > 0 ? '↑ ' : ''}${selectedCell.diff < 0 ? '↓ ' : ''}${fixed(Math.abs(selectedCell.diff), 1)}%`
              }
            />
            <DialogRow
              label={`표본 수 (조회 / 비교, ${selected?.metric === 'ttk' ? '혼자 처치한 교전' : '교전'})`}
              value={`${formatCount(selectedCell.nView)} / ${formatCount(selectedCell.nCmp)}`}
            />
            <p className="text-ak-caption text-ak-text-secondary">{selectedMetric.definition}</p>
          </DialogContent>
        ) : null}
      </Dialog>
    </OverviewCard>
  );
}

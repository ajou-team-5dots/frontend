'use client';

import { useId, useLayoutEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import {
  DUNGEON_SERIES,
  LOW_SAMPLE_MIN,
  formatCount,
} from '@/components/charts/parts/chart-config';
import {
  ChangeHeatmapTable,
  type ChangeCell,
  type ChangeHeatmapColumn,
  type ChangeHeatmapRow,
} from '@/components/charts/matrix/change-heatmap-table';
import { ChartCellTooltips } from '@/components/charts/parts/cell-tooltips';
import { ChartTooltipContent, type ChartTooltipRow } from '@/components/charts/parts/tooltip';
import { ChangeBadge } from '@/components/display/change-badge';
import {
  Dialog,
  DialogContent,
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
import { DEFAULT_COMPARE, DEFAULT_SPLIT_DAY, DEFAULT_VIEW } from '@/lib/default-period';
import { dungeonHref, periodParams } from '@/lib/screen-links';
import { DATAVIZ } from '@/styles/tokens';
import type { DifficultyCardData } from '@/server/data/overview-transform';
import type { DifficultyMetric, Period } from '@/types/screen-api';

import { OverviewCard } from './overview-card';
import { minContentHeight, OVERVIEW_CARDS } from './overview-layout';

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

/**
 * One section of the 계산 방법 dialog (Figma Section · 칸 값 …): a head (AK/Label/S-Strong
 * text/secondary), 6, then the lines as Figma breaks them (AK/Body/M text/primary).
 */
function MethodSection({ title, children }: { title: string; children: string }) {
  const headId = useId();
  return (
    <section aria-labelledby={headId} className="flex flex-col gap-ak-6">
      <h3 id={headId} className="text-ak-label-s-strong text-ak-text-secondary">
        {title}
      </h3>
      <p className="text-ak-body-m whitespace-pre-line text-ak-text-primary">{children}</p>
    </section>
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
  // Next keeps a page the user left in React <Activity> (cacheComponents) with its state, so a
  // dialog open on leaving (by its link, the breadcrumb or the browser's back) came back open
  // (#130). The cleanup runs when the page is hidden, before it shows again (Next guide
  // "Preserving UI state").
  useLayoutEffect(() => () => setSelected(null), []);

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
  // B is not always right before A (the demo pair leaves 11/17 between them), so the subtitle
  // always names B's dates: "비교 기간(11.10 – 11.16) 대비 …" (Figma 338:603 writes "직전 7일
  // (11.16 – 11.22) 대비 …"). Without B: the days before A, which have no record.
  const question = compare
    ? `비교 기간(${span(compare)}) 대비 어떤 지표가 달라졌나?`
    : `직전 ${period.days}일 대비 어떤 지표가 달라졌나?`;
  // A cell's tooltip (Figma Tooltip Type=Data): A's and B's values over their samples, as the
  // detail writes them, "표본 부족" under 30; without B, A's alone (the cells read "–").
  const cellTooltip = (key: string) => {
    const [rowKey, metric] = key.split(':');
    const row = data.rows.find((item) => item.key === rowKey);
    if (!row || !isMetric(metric)) return null;
    const cell = row.cells[metric];
    const { format, label, sample } = METRICS[metric];
    const line = (value: number | null, n: number) =>
      `${value == null ? '–' : format(value)} · ${sample} ${formatCount(n)}회${
        value != null && n < LOW_SAMPLE_MIN ? ' · 표본 부족' : ''
      }`;
    const lines: ChartTooltipRow[] = [
      {
        key: 'view',
        label: '조회 A',
        value: line(cell.view, cell.nView),
        color: DATAVIZ.period.current,
        marker: 'bar',
      },
    ];
    if (compare) {
      lines.push({
        key: 'compare',
        label: '비교 B',
        value: line(cell.cmp, cell.nCmp),
        color: DATAVIZ.period.compareInk,
        marker: 'bar',
      });
    }
    return <ChartTooltipContent title={`${row.label} · ${label}`} rows={lines} />;
  };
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
          {/* Figma 계산 방법 (1061:7652): 580 wide (w-145), three sections 16 apart. */}
          <DialogContent title="계산 방법" className="w-145">
            <div className="flex flex-col gap-ak-16 pt-ak-4">
              <MethodSection title="칸 값">
                {`칸 값 = 조회 기간 값 − 비교 기간 값.
비율 지표(사망률·처치율·HP 소모)는 두 비율의 차(%p),
처치 시간은 두 기간 중앙값의 차(초, 0.1초 단위)로 표시합니다.
예: 바위산 처치율 69.5% → 67.2% = ↓ 2.3%p`}
              </MethodSection>
              <hr className="border-t-(length:--ak-border-width-thin) border-ak-border-subtle" />
              <MethodSection title="색과 표시">
                {`↑ 빨강 = 커짐, ↓ 파랑 = 작아짐.
색은 방향만 뜻하고 좋고 나쁨을 뜻하지 않습니다.
반올림해 0이면 변화 없음(화살표 없는 회색 글자).
표본 부족 칸(점선) = 두 기간 중 한쪽이라도 교전(처치 시간은 혼자 처치한 교전) 30회 미만 · – = 값 없음.`}
              </MethodSection>
              <hr className="border-t-(length:--ak-border-width-thin) border-ak-border-subtle" />
              <MethodSection title="두 기간">
                {`비교 기간은 메인 · 던전 · 몬스터 화면에 함께 적용됩니다.
처음 화면은 ${DEFAULT_SPLIT_DAY} 패치 전후 ${DEFAULT_VIEW.days}일씩을 비교합니다
(조회 ${span(DEFAULT_VIEW)}, 비교 ${span(DEFAULT_COMPARE)}).
조회 기간이 바뀌어 겹치거나, 길이가 달라지거나, 비교 기간이 뒤가 되면
비교 기간은 바로 앞으로 옮겨집니다.
오른쪽 위 달력 버튼에서 비교 기간만 따로 고를 수도 있습니다.
칸을 누르면 두 기간의 값과 표본 수를 볼 수 있습니다.`}
              </MethodSection>
            </div>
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
          <ChartCellTooltips tooltipOf={cellTooltip}>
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
          </ChartCellTooltips>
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

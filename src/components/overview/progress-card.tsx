'use client';

import { useState } from 'react';

import { GroupedStackedColumnChart } from '@/components/charts/composition/grouped-stacked-column-chart';
import {
  GATHER_STACK,
  KILL_STACK,
  type ColumnStack,
} from '@/components/charts/composition/grouped-stacked-column-stacks';
import { formatCount } from '@/components/charts/parts/chart-config';
import { Dialog, DialogContent, DialogDescription, DialogRow } from '@/components/display/dialog';
import { HeldHeight } from '@/components/feedback/held-height';
import { EmptyState } from '@/components/feedback/state-panel';
import { cn } from '@/lib/utils';
import type { ProgressCardData } from '@/server/data/overview-transform';

import { OverviewCard } from './overview-card';
import { CHART_BOX_BEFORE_HYDRATION, minContentHeight, OVERVIEW_CARDS } from './overview-layout';
import { useRowStretch } from './use-row-stretch';

const { title: TITLE, row: ROW } = OVERVIEW_CARDS.progress;

/** Figma 1043:14769 Plot 202 (the dashboard card): the card reaches 467. */
const PLOT_HEIGHT = 202;
/**
 * A shorter screen takes from the plot, never below this. A safety net only: row 2's minimum
 * already stops the plot at 134.
 */
const PLOT_MIN = 120;

const count = (value: number) => `${formatCount(value)}회`;

/** One column of the day's counts: each bin, then the total (home.js 분류별 횟수). */
function StackCounts({ stack, values }: { stack: ColumnStack; values: readonly number[] }) {
  const total = values.reduce((sum, value) => sum + value, 0);
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <p className="pb-ak-8 text-ak-label-s-strong text-ak-text-secondary">{stack.legendTitle}</p>
      {stack.bins.map((bin, i) => (
        <DialogRow key={bin} label={bin} value={count(values[i] ?? 0)} />
      ))}
      <DialogRow label="합계" value={count(total)} />
    </div>
  );
}

interface ProgressCardProps {
  data: ProgressCardData;
  className?: string;
}

/**
 * 처치 · 채집 진행 현황 (Figma 1043:14617): per day, kills stacked by place (field, stage 1–5)
 * and mining stacked by rarity, as counted that day. A click on a day opens its counts.
 */
export function ProgressCard({ data, className }: ProgressCardProps) {
  const stretch = useRowStretch(ROW);
  const [selected, setSelected] = useState<string | null>(null);
  const day = data.days.find((datum) => datum.date === selected);
  return (
    <OverviewCard
      title={TITLE}
      subtitle="날마다 어느 단계까지 처치하고 무엇을 채집했나?"
      footnote="처치는 장소별, 채집은 희귀도별로 쌓음 · 막대를 누르면 그날 횟수"
      className={className}
    >
      {data.empty ? (
        <HeldHeight height={minContentHeight('progress')}>
          <EmptyState />
        </HeldHeight>
      ) : (
        <div className={cn('flex flex-col', stretch === null && CHART_BOX_BEFORE_HYDRATION[ROW])}>
          <GroupedStackedColumnChart
            label={TITLE}
            data={data.days}
            legend="titled"
            plotHeight={Math.max(PLOT_MIN, PLOT_HEIGHT + (stretch ?? 0))}
            onSelectDate={setSelected}
          />
        </div>
      )}
      <Dialog open={day !== undefined} onOpenChange={(open) => !open && setSelected(null)}>
        {day ? (
          <DialogContent title="분류별 횟수">
            <DialogDescription>{day.date}</DialogDescription>
            <div className="flex gap-ak-24">
              <StackCounts stack={KILL_STACK} values={day.values[KILL_STACK.key] ?? []} />
              <StackCounts stack={GATHER_STACK} values={day.values[GATHER_STACK.key] ?? []} />
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </OverviewCard>
  );
}

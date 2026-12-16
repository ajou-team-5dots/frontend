'use client';

import { useId, useLayoutEffect, useState } from 'react';

import { GroupedStackedColumnChart } from '@/components/charts/composition/grouped-stacked-column-chart';
import {
  GATHER_STACK,
  KILL_STACK,
  type ColumnStack,
} from '@/components/charts/composition/grouped-stacked-column-stacks';
import {
  formatCount,
  sequentialColors,
  vizTextClass,
} from '@/components/charts/parts/chart-config';
import { Dialog, DialogContent } from '@/components/display/dialog';
import { LegendItem } from '@/components/display/legend-item';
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

/**
 * One column of the day's counts (Figma Column · 몬스터 처치(장소별)): the head (AK/Label/S-Strong)
 * with the unit 「회」 at its end (AK/Caption), 12, then one 28 row per bin (h-7: no token): the
 * bin's Legend Item and its count (AK/Label/M, end-aligned). No total row (Figma).
 */
function StackCounts({ stack, values }: { stack: ColumnStack; values: readonly number[] }) {
  const colors = sequentialColors(stack.scale, stack.bins.length);
  const title = stack.dialogTitle ?? stack.label;
  const headId = useId();
  return (
    <section aria-labelledby={headId} className="flex min-w-0 flex-1 flex-col gap-ak-12">
      <h3 className="flex items-center text-ak-text-secondary">
        <span id={headId} className="min-w-0 flex-1 text-ak-label-s-strong">
          {title}
        </span>
        <span className="text-ak-caption">회</span>
      </h3>
      <ul className="flex flex-col">
        {stack.bins.map((bin, i) => (
          <li key={bin} className="flex h-7 items-center justify-between gap-ak-12">
            <LegendItem label={bin} shape="bar" markerClassName={vizTextClass(colors[i])} />
            <span className="text-ak-label-m text-ak-text-primary">
              {formatCount(values[i] ?? 0)}
            </span>
          </li>
        ))}
      </ul>
    </section>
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
  // Next keeps a page the user left in React <Activity> (cacheComponents) with its state, so a
  // dialog open on leaving (by its link, the breadcrumb or the browser's back) came back open
  // (#130). The cleanup runs when the page is hidden, before it shows again (Next guide
  // "Preserving UI state").
  useLayoutEffect(() => () => setSelected(null), []);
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
            tooltip="totals"
            plotHeight={Math.max(PLOT_MIN, PLOT_HEIGHT + (stretch ?? 0))}
            onSelectDate={setSelected}
          />
        </div>
      )}
      <Dialog open={day !== undefined} onOpenChange={(open) => !open && setSelected(null)}>
        {day ? (
          // Figma 그날 처치 · 수집 횟수 (1043:15765, 520 wide): the day and the counts in the title,
          // two columns 24 apart, 16 under the head. 「채집」 is the analysis' word (home.js).
          <DialogContent
            title={
              <span className="flex gap-ak-6">
                <span>{day.date}</span>
                {/* The name keeps its space; out of the flow, so only the 6 gap shows. */}
                <span className="sr-only"> </span>
                <span>처치 · 채집 횟수</span>
              </span>
            }
          >
            <div className="flex gap-ak-24 pt-ak-4">
              <StackCounts stack={KILL_STACK} values={day.values[KILL_STACK.key] ?? []} />
              <StackCounts stack={GATHER_STACK} values={day.values[GATHER_STACK.key] ?? []} />
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </OverviewCard>
  );
}

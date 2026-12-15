'use client';

import {
  SequentialShareBarChart,
  type SequentialShareRow,
  type ShareBin,
} from '@/components/charts/composition/sequential-share-bar-chart';
import { ChartBlock } from '@/components/detail/chart-block';

/** Figma 309:101 Column head over the runs-per-day column. */
const RUN_COLUMN = { title: '런 수', unit: '런/일' };

const formatShare = (value: number) => `${Math.round(value)}%`;

interface StageShareProps {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  bins: readonly ShareBin[];
  extraBins?: readonly ShareBin[];
  rows: readonly SequentialShareRow[];
  /** The page's stage (2~5) gets the chart's selected row. */
  stage?: number;
  /** The bin's name before its share where it fits ("101 이상 96%", 입장한 플레이어 310:421). */
  labelBins?: boolean;
  /** Column head title instead of "런 수" (런 유형 312:374: "분류 런"). */
  columnTitle?: string;
  className?: string;
}

/**
 * One "Chart · …" block of stage share bars on 던전 상세 (Figma 310:421 and its siblings): Chart
 * header, then the sequential share chart with the 표본 부족(30런 미만) legend item and the 런 수
 * column head. Shares are whole percents (dungeon.js hbar100).
 */
export function StageShare({
  title,
  subtitle,
  action,
  bins,
  extraBins,
  rows,
  stage,
  labelBins = false,
  columnTitle,
  className,
}: StageShareProps) {
  return (
    <ChartBlock title={title} subtitle={subtitle} action={action} className={className}>
      <SequentialShareBarChart
        label={title}
        bins={bins}
        extraBins={extraBins}
        rows={rows}
        selectedRowKey={stage === undefined ? undefined : String(stage)}
        formatShare={formatShare}
        lowSampleLabel="표본 부족(30런 미만)"
        columnHead={columnTitle ? { ...RUN_COLUMN, title: columnTitle } : RUN_COLUMN}
        layout="detail"
        labelBins={labelBins}
      />
    </ChartBlock>
  );
}

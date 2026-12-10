'use client';

import { useRouter } from 'next/navigation';

import { CategoricalShareBarChart } from '@/components/charts/composition/categorical-share-bar-chart';
import { EmptyState } from '@/components/feedback/state-panel';
import { usePeriodParams } from '@/hooks/use-period-params';
import { dungeonHref, isDungeonId } from '@/lib/screen-links';
import type { PlayCardData } from '@/server/data/overview-transform';

import { OverviewCard } from './overview-card';
import { RunTypeInfo } from './run-type-info';
import { OVERVIEW_CARDS } from './overview-layout';

const { title: TITLE, contentHeight } = OVERVIEW_CARDS.play;

interface PlayCardProps {
  data: PlayCardData;
  className?: string;
}

/**
 * 던전별 플레이 양상 (Figma 980:12873): per dungeon, the share of gathering · mixed · combat runs
 * over the view period (classified runs = 100%), with classified and excluded runs per day.
 * Under 30 classified runs a row is hatched (home.js). The row name (Row Link ›) opens the
 * dungeon on the same view period.
 */
export function PlayCard({ data, className }: PlayCardProps) {
  const router = useRouter();
  const period = usePeriodParams();
  return (
    <OverviewCard
      title={TITLE}
      subtitle="던전마다 플레이 방식이 어떻게 다른가?"
      action={<RunTypeInfo />}
      footnote={`조회 기간 ${data.days}일 합으로 비율 계산 · 제외 런 = 분류에서 뺀 1분 미만 짧은 런`}
      className={className}
    >
      {data.empty ? (
        <EmptyState height={contentHeight} />
      ) : (
        <CategoricalShareBarChart
          label={TITLE}
          rows={data.rows}
          formatShare={(value) => `${Math.round(value)}%`}
          onSelectRow={(key) => {
            if (isDungeonId(key)) router.push(dungeonHref(key, period));
          }}
        />
      )}
    </OverviewCard>
  );
}

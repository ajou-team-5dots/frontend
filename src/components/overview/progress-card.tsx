import type { GroupedStackDatum } from '@/components/charts/composition/grouped-stacked-column-stacks';
import { GroupedStackedColumnChart } from '@/components/charts/composition/grouped-stacked-column-chart';

import { OverviewCard } from './overview-card';

const TITLE = '처치 · 수집 진행 현황';

interface ProgressCardProps {
  data: readonly GroupedStackDatum[];
  className?: string;
}

/**
 * 처치 · 수집 진행 현황 (Figma 1043:14617): per day, kills stacked by place (field, stage 1–5)
 * and mining stacked by rarity, as counted that day.
 */
export function ProgressCard({ data, className }: ProgressCardProps) {
  return (
    <OverviewCard
      title={TITLE}
      subtitle="날마다 어느 단계까지 처치하고 무엇을 수집했나?"
      footnote="왼쪽 막대 = 몬스터 처치(장소별), 오른쪽 막대 = 재료 수집(희귀도별) · 막대에 올리면 그날 횟수"
      className={className}
    >
      <GroupedStackedColumnChart label={TITLE} data={data} />
    </OverviewCard>
  );
}

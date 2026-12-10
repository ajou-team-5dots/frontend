'use client';

import { SmallMultiplesChart } from '@/components/charts/trend/small-multiples-chart';
import { DetailSection } from '@/components/detail/detail-section';
import { EmptyState } from '@/components/feedback/state-panel';
import type { DungeonTrendCardData } from '@/server/data/dungeon-transform';

import { DUNGEON_SECTIONS, SECTION_CHROME } from './dungeon-layout';

const { id, title, subtitle, height } = DUNGEON_SECTIONS.trend;

/** Footnote and legend height in Figma: 20 + 31 (Card Footnote) + 20 + 20 (Legend). */
const EMPTY_HEIGHT = height - SECTION_CHROME - 20 - 31;

const fixed2 = (value: number) =>
  value.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface DungeonTrendCardProps {
  data: DungeonTrendCardData;
}

/**
 * 던전의 최근 변화 (Figma 309:140): encounters, runs and the death rate per day over the view (7
 * days at least, the view banded when it is shorter), the stage's own when a stage is chosen. The
 * header's right end says whether a patch falls in the view. A death-rate point is hollow on a
 * day under 30 encounters (dungeon.js).
 */
export function DungeonTrendCard({ data }: DungeonTrendCardProps) {
  const days = data.dates.length;
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      aside={data.patchNote}
      footnote="사망률 = 그날 사망 ÷ 그날 교전 × 100(교전 100번당 사망) · 교전이 없는 날은 점 없음"
    >
      {data.empty ? (
        <EmptyState height={EMPTY_HEIGHT} />
      ) : (
        <SmallMultiplesChart
          label={title}
          dates={data.dates}
          lowSampleLabel="표본 부족(그날 교전 30회 미만)"
          patches={data.patches}
          highlight={data.highlight ?? undefined}
          layout="detail"
          panels={[
            {
              key: 'enc',
              title: '교전 수 · 회',
              subtitle: `날마다 던전 교전 · ${days}일`,
              values: data.enc,
            },
            {
              key: 'runs',
              title: '입장 수 · 런',
              subtitle: `날마다 던전 입장 · ${days}일`,
              values: data.runs,
            },
            {
              key: 'death',
              title: '사망률 · 100교전당',
              subtitle: `날마다 사망 ÷ 교전 · ${days}일`,
              values: data.death,
              samples: data.encounters,
              formatValue: fixed2,
            },
          ]}
        />
      )}
    </DetailSection>
  );
}

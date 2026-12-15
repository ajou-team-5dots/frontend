'use client';

import { SmallMultiplesChart } from '@/components/charts/trend/small-multiples-chart';
import { DetailSection } from '@/components/detail/detail-section';
import { NoRecordNotice } from '@/components/feedback/no-record-notice';
import { EmptyState } from '@/components/feedback/state-panel';
import type { DungeonTrendCardData } from '@/server/data/dungeon-transform';

import { DUNGEON_SECTIONS, NO_COMPARE_MESSAGE, SECTION_CHROME } from './dungeon-layout';

const { id, title, subtitle, height } = DUNGEON_SECTIONS.trend;

/** Footnote and legend height in Figma: 20 + 31 (Card Footnote) + 20 + 20 (Legend). */
const EMPTY_HEIGHT = height - SECTION_CHROME - 20 - 31;

const fixed2 = (value: number) =>
  value.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Figma 310:358 · 310:379 · 310:400 subtitles end with how the two date lines read. */
const BY_DAY = '날짜별(가로축 위 조회 A · 아래 비교 B)';

interface DungeonTrendCardProps {
  data: DungeonTrendCardData;
}

/**
 * 던전의 최근 변화 (Figma 309:140): encounters, runs and deaths per 100 encounters per day, the
 * stage's own when a stage is chosen. With a compare period the view and B share each panel Day
 * by Day (A solid, B dashed; 03.8 날짜별 선 그래프), the patch note of both periods at the right
 * of the legend row. Without B: the view alone (7 days at least, the view banded when shorter),
 * the note in the header.
 */
export function DungeonTrendCard({ data }: DungeonTrendCardProps) {
  const days = data.dates.length;
  const { compare } = data;
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      notice={data.comparePeriod ? undefined : <NoRecordNotice message={NO_COMPARE_MESSAGE} />}
      aside={compare ? undefined : data.patchNote}
      footnote={
        compare
          ? '100교전당 사망 = 그날 사망 ÷ 그날 교전 × 100 · 교전이 없는 날은 100교전당 사망 점을 찍지 않음'
          : '사망률 = 그날 사망 ÷ 그날 교전 × 100(교전 100번당 사망) · 교전이 없는 날은 점 없음'
      }
    >
      {data.empty ? <EmptyState height={EMPTY_HEIGHT} /> : null}
      {!data.empty && compare ? (
        <SmallMultiplesChart
          label={title}
          dates={data.dates}
          lowSampleLabel="표본 부족(그날 교전 30회 미만)"
          patches={data.patches}
          layout="detail"
          compare={{ dates: compare.dates, patches: compare.patches }}
          legendAside={data.patchNote}
          panels={[
            {
              key: 'enc',
              title: '교전 수 · 회',
              subtitle: `던전 교전 · ${BY_DAY}`,
              values: data.enc,
              samples: data.encounters,
              compareValues: compare.enc,
              compareSamples: compare.encounters,
            },
            {
              key: 'runs',
              title: '입장 수 · 런',
              subtitle: `던전 입장 · ${BY_DAY}`,
              values: data.runs,
              samples: data.encounters,
              compareValues: compare.runs,
              compareSamples: compare.encounters,
            },
            {
              key: 'death',
              title: '100교전당 사망 · 회',
              subtitle: `사망 ÷ 교전 × 100 · ${BY_DAY}`,
              values: data.death,
              samples: data.encounters,
              compareValues: compare.death,
              compareSamples: compare.encounters,
              formatValue: fixed2,
            },
          ]}
        />
      ) : null}
      {!data.empty && !compare ? (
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
      ) : null}
    </DetailSection>
  );
}

'use client';

import { DetailSection } from '@/components/detail/detail-section';
import { NoRecordNotice } from '@/components/feedback/no-record-notice';
import { EmptyState } from '@/components/feedback/state-panel';
import type { DungeonPlayersCardData } from '@/server/data/dungeon-transform';

import { ARMOR_BINS, LEVEL_BINS } from './dungeon-bins';
import { DUNGEON_SECTIONS, NO_COMPARE_MESSAGE, SECTION_CHROME } from './dungeon-layout';
import { StageShare } from './stage-share';

const { id, title, subtitle, height } = DUNGEON_SECTIONS.players;

interface DungeonPlayersCardProps {
  data: DungeonPlayersCardData;
  /** The page's stage: its row is marked (the values do not depend on it). */
  stage?: number;
}

/**
 * 입장한 플레이어 (Figma 309:157): per stage, the level and the armor players entered with (runs =
 * 100%), over the view period, and under each stage's bar the same over the compare period B when
 * there is one (03.8 100% 누적 가로 막대).
 */
export function DungeonPlayersCard({ data, stage }: DungeonPlayersCardProps) {
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      notice={data.comparePeriod ? undefined : <NoRecordNotice message={NO_COMPARE_MESSAGE} />}
      footnote={
        data.comparePeriod
          ? `각 막대는 그 단계의 런을 100%로 표시 · A와 B 사이 선 = 같은 구간의 경계 · 런 수 = 각 기간 ${data.period.days}일 일평균 · 101 이상은 11.17 패치(레벨 상한 500) 뒤에만 나옴 · 반올림해 합이 100%와 다를 수 있음`
          : `각 막대는 그 단계의 런을 100%로 표시 · 런 수 = 조회 기간 ${data.period.days}일 일평균 · 101 이상은 11.17 패치(레벨 상한 500) 뒤에만 나옴`
      }
    >
      {data.empty ? (
        <EmptyState height={height - SECTION_CHROME - 20 - 31} />
      ) : (
        <div className="flex gap-ak-24">
          <StageShare
            title="입장 시 레벨"
            subtitle="입장 시점 기준 · 단계별 분포"
            bins={LEVEL_BINS}
            rows={data.level}
            stage={stage}
            labelBins
            className="flex-1"
          />
          <StageShare
            title="방어구 착용 상태"
            subtitle="입장 시점 기준 · 착용 칸 수"
            bins={ARMOR_BINS}
            rows={data.armor}
            stage={stage}
            labelBins
            className="flex-1"
          />
        </div>
      )}
    </DetailSection>
  );
}

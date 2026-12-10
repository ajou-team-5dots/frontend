'use client';

import { DetailSection } from '@/components/detail/detail-section';
import { ScopeToggle } from '@/components/detail/scope-toggle';
import { StatusUpdating } from '@/components/display/status-updating';
import { EmptyState } from '@/components/feedback/state-panel';
import type { DungeonPlayersCardData } from '@/server/data/dungeon-transform';

import { ARMOR_BINS, LEVEL_BINS } from './dungeon-bins';
import { DUNGEON_SECTIONS, SECTION_CHROME } from './dungeon-layout';
import { scopeText, useSectionScope } from './dungeon-scope';
import { StageShare } from './stage-share';

const { id, title, subtitle, height } = DUNGEON_SECTIONS.players;

interface DungeonPlayersCardProps {
  data: DungeonPlayersCardData;
  /** The page's stage: its row is marked (the values do not depend on it). */
  stage?: number;
}

/**
 * 입장한 플레이어 (Figma 309:157): per stage, the level and the armor players entered with (runs =
 * 100%). Its 집계 기간 toggle (playersScope) calls only this section again.
 */
export function DungeonPlayersCard({ data, stage }: DungeonPlayersCardProps) {
  const { pending, scope, setScope } = useSectionScope('playersScope', data.scope);
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      actionLabel="집계 기간"
      action={<ScopeToggle value={scope} onValueChange={setScope} />}
      status={pending ? <StatusUpdating /> : null}
      busy={pending}
      footnote={`각 막대는 그 단계의 런을 100%로 표시 · 런 수 = ${scopeText(data.scope, data.period.days)} 일평균 · 101 이상은 11/17 패치(레벨 상한 500) 뒤에만 나옴`}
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

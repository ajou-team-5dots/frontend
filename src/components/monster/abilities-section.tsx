'use client';

import { InlineTableBar } from '@/components/charts/distribution/inline-table-bar';
import { ChartBlock } from '@/components/detail/chart-block';
import { DetailSection } from '@/components/detail/detail-section';
import { ScopeToggle } from '@/components/detail/scope-toggle';
import { StatusUpdating } from '@/components/display/status-updating';
import { EmptyState } from '@/components/feedback/state-panel';
import { useSearchParamUpdate } from '@/hooks/use-search-param-update';
import type { MonsterAbilitiesData } from '@/server/data/monster-transform';

import { MONSTER_SECTIONS } from './monster-layout';

const { id, title, subtitle } = MONSTER_SECTIONS.abilities;

/** Figma 315:768 Plot 200 (2 rows); an empty list keeps it. */
const PLOT_HEIGHT = 200;

/**
 * Figma Section · 공격 패턴별 부담 (309:313): per ability, its share of casts and damage, its hit
 * rate and the damage of one hit against the same-grade median (URL `abilitiesScope`).
 */
export function AbilitiesSection({ data }: { data: MonsterAbilitiesData }) {
  const [pending, update] = useSearchParamUpdate();
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      actionLabel="집계 기간"
      action={
        <ScopeToggle
          value={data.scope}
          onValueChange={(scope) =>
            update({ abilitiesScope: scope === 'period' ? undefined : scope })
          }
        />
      }
      status={pending ? <StatusUpdating /> : undefined}
      busy={pending}
      footnote="명중률 = 플레이어를 맞힌 시전 ÷ 시전 · 맞은 한 번의 피해 = 시전 한 번에 받은 피해 ÷ 플레이어 최대 HP의 평균 · 같은 종류 기술이 3개 미만이면 모든 기술의 중앙값과 비교('모든 기술')"
    >
      <ChartBlock
        title="공격 종류별 사용 · 피해 · 명중"
        subtitle={`비교 중앙값 = 동등급 다른 몬스터의 같은 종류 기술 중앙값(위 비교 집단 선택과 별개) · ${data.scopeNote}`}
      >
        {data.rows.length === 0 ? (
          <EmptyState
            title="이 기간에 공격 기록이 없습니다"
            description="조회 기간이나 집계 범위를 바꿔 보세요."
            height={PLOT_HEIGHT}
          />
        ) : (
          <InlineTableBar label="공격 종류별 사용 · 피해 · 명중" rows={data.rows} layout="wide" />
        )}
      </ChartBlock>
    </DetailSection>
  );
}

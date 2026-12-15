'use client';

import type { ReactNode } from 'react';

import {
  InlineTableBar,
  drawnMedianSources,
} from '@/components/charts/distribution/inline-table-bar';
import { ChartBlock } from '@/components/detail/chart-block';
import { DetailSection } from '@/components/detail/detail-section';
import { NoRecordNotice } from '@/components/feedback/no-record-notice';
import { EmptyState } from '@/components/feedback/state-panel';
import type { MonsterAbilitiesData } from '@/server/data/monster-transform';

import { MONSTER_SECTIONS, NO_COMPARE_MESSAGE } from './monster-layout';

const { id, title, subtitle } = MONSTER_SECTIONS.abilities;

/** Figma 315:768 Plot 200 (2 rows); an empty list keeps it. */
const PLOT_HEIGHT = 200;

/**
 * Figma 309:313 Card Footnote. "맞힌 시전 한 번" is one hit: the damage over hits (a cast × each
 * player it hit), as the backend's `pct` (pctSum ÷ hit) and the analysis (period.py m6).
 */
const FOOTNOTE =
  '명중률 = 플레이어를 맞힌 시전 ÷ 시전 · 맞은 한 번의 피해 = 맞힌 시전 한 번에 받은 피해 ÷ 플레이어 최대 HP의 평균';
/** Figma 309:313 chart subtitle: what the "동등급 중앙값" tick is. */
const BENCH_NOTE =
  '동등급 중앙값 = 같은 기간, 동등급 다른 몬스터의 같은 종류 기술 중앙값(다른 몬스터와의 차이의 비교 집단 선택과 별개)';

/** Figma's last clause: some median shown comes from every kind. */
const ALL_KINDS_NOTE = '같은 종류 기술이 3개 미만이라 모든 기술의 중앙값을 씀';

/**
 * The footnote for where the drawn lines' medians come from (#106): every kind only, Figma's
 * sentence; mixed with same-kind ones, the clause explains the "*" on the every-kind cells (the
 * star hidden from screen readers, which read "(모든 기술 중앙값) 표시" as the cells read
 * "(모든 기술 중앙값)"); same kind only (or none drawn), no clause.
 */
function footnoteOf({ rows, compareRows }: MonsterAbilitiesData): ReactNode {
  const sources = drawnMedianSources(rows, compareRows);
  if (sources === 'all') return `${FOOTNOTE} · ${ALL_KINDS_NOTE}`;
  if (sources === 'mixed') {
    return (
      <>
        {`${FOOTNOTE} · `}
        <span aria-hidden>*</span>
        <span className="sr-only">(모든 기술 중앙값) 표시</span>
        {` = ${ALL_KINDS_NOTE}`}
      </>
    );
  }
  return FOOTNOTE;
}

/**
 * Figma Section · 공격 패턴별 부담 (309:313): per ability, its share of casts and damage, its hit
 * rate and the damage of one hit against the same-grade median, an A line and a B line (each
 * with that period's median). Without B (no record) A only, under the No-record notice.
 */
export function AbilitiesSection({ data }: { data: MonsterAbilitiesData }) {
  return (
    <DetailSection
      id={id}
      title={title}
      subtitle={subtitle}
      notice={data.compareRows ? undefined : <NoRecordNotice message={NO_COMPARE_MESSAGE} />}
      footnote={footnoteOf(data)}
    >
      <ChartBlock
        title="공격 종류별 사용 · 피해 · 명중"
        subtitle={
          data.compareRows
            ? BENCH_NOTE
            : // One period: the same line and, as the other sections without B, the view's days.
              `${BENCH_NOTE} · ${data.scopeNote}`
        }
      >
        {data.rows.length === 0 ? (
          <EmptyState
            title="이 기간에 공격 기록이 없습니다"
            description="조회 기간이나 집계 범위를 바꿔 보세요."
            height={PLOT_HEIGHT}
          />
        ) : (
          <InlineTableBar
            label="공격 종류별 사용 · 피해 · 명중"
            rows={data.rows}
            compareRows={data.compareRows}
            layout="wide"
          />
        )}
      </ChartBlock>
    </DetailSection>
  );
}

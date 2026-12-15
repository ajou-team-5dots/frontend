import type { SkeletonChartKind } from '@/components/feedback/skeleton-chart-layouts';

// Figma 몬스터 상세 (309:209) at 1920: the four sections in page order, their anchor ids, titles
// and heights, and what stands in for each while it loads (Loading / 몬스터 상세 1104:7756).
// Plain module: the page (server) and the sections (client) share it.

export type MonsterSectionKey = 'outcomes' | 'comparison' | 'readiness' | 'abilities';

export interface MonsterSectionLayout {
  /** Anchor id, the target of the Anchor Tab. */
  id: string;
  title: string;
  /** Figma Card Header Subtitle. */
  subtitle: string;
  /** Section height in Figma with its example data (an error or loading box keeps it). */
  height: number;
  /** Figma Skeleton / Chart variant of the section's first chart. */
  skeleton: SkeletonChartKind;
}

export const MONSTER_SECTIONS: Record<MonsterSectionKey, MonsterSectionLayout> = {
  outcomes: {
    id: 'outcomes',
    title: '전투 결과와 최근 변화',
    subtitle: '이 몬스터와의 전투는 어떻게 끝나며, 언제 달라졌나?',
    // 1038 less the removed toggle row (1px line + 16 + 36, and the 20 gap above it).
    height: 965,
    skeleton: 'bar-line',
  },
  comparison: {
    id: 'comparison',
    title: '다른 몬스터와의 차이',
    subtitle: '선택한 비교 집단에서 이 몬스터는 어떤 전투 지표가 두드러지는가?',
    height: 783,
    skeleton: 'range-dot',
  },
  readiness: {
    id: 'readiness',
    title: '플레이어의 준비 상태와 전투 결과',
    subtitle: '어떤 플레이어가 상대할 때 부담이 컸나?',
    height: 965,
    skeleton: 'reference-column',
  },
  abilities: {
    id: 'abilities',
    title: '공격 패턴별 부담',
    subtitle: '어떤 기술을 많이 쓰고, 어떤 기술에 많이 다치나?',
    height: 463,
    skeleton: 'inline-table-bar',
  },
};

export const MONSTER_SECTION_KEYS = ['outcomes', 'comparison', 'readiness', 'abilities'] as const;

/** Figma Monster info (309:244) and KPI Card (309:260) heights. */
export const MONSTER_INFO_HEIGHT = 162;
export const MONSTER_KPI_HEIGHT = 120;

/** 집계 범위 Select value of every place (a place is "forest:5"). */
export const ALL_PLACES = 'all';

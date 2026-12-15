import type { SkeletonChartKind } from '@/components/feedback/skeleton-chart-layouts';

// Figma 몬스터 상세 (309:209) at 1920: the four sections in page order (MONSTER_SECTION_KEYS),
// their anchor ids, titles and heights, and what stands in for each while it loads
// (Loading / 몬스터 상세 1104:7756).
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
    // Figma 309:268 with A and B (12-15, 1451:* charts) = the section measured with B (the
    // default: B is the days right before). Without B it is 1047.
    height: 1051,
    skeleton: 'bar-line',
  },
  readiness: {
    id: 'readiness',
    title: '플레이어의 준비 상태와 전투 결과',
    subtitle: '어떤 플레이어가 상대할 때 부담이 컸나?',
    // Figma 309:294 with A and B (플레이어 조건 in the header, #109). Without B 943.
    height: 887,
    skeleton: 'reference-column',
  },
  abilities: {
    id: 'abilities',
    title: '공격 패턴별 부담',
    subtitle: '어떤 기술을 많이 쓰고, 어떤 기술에 많이 다치나?',
    // Figma 309:313 with A and B lines per ability (1451:12595) = measured with B. Without B 516.
    height: 494,
    skeleton: 'inline-table-bar',
  },
  comparison: {
    id: 'comparison',
    title: '다른 몬스터와의 차이',
    subtitle: '선택한 비교 집단에서 이 몬스터는 어떤 전투 지표가 두드러지는가?',
    // Measured with 비교 집단 in the header (#112; as a field row it was 783). Figma 309:284 is
    // 705: its RangeDot plot is 4 taller (column head 12 under the legend, rows 76; here 16, 72).
    height: 701,
    skeleton: 'range-dot',
  },
};

/**
 * Page order = Figma 몬스터 상세 (309:209): outcomes, readiness, abilities, then the comparison
 * with other monsters (user decision 12/15, #106; the plan's order put the comparison second).
 * The Anchor Tabs, the tab that lights up on scroll and the keyboard order all follow it.
 */
export const MONSTER_SECTION_KEYS = ['outcomes', 'readiness', 'abilities', 'comparison'] as const;

/** Figma Monster info (309:244) and KPI Card (309:260) heights. */
export const MONSTER_INFO_HEIGHT = 162;
export const MONSTER_KPI_HEIGHT = 120;

/** 집계 범위 Select value of every place (a place is "forest:5"). */
export const ALL_PLACES = 'all';

/**
 * The No-record notice under a section header when the compare period B has no record (Figma
 * 비교 기록 없음 1073:18033); the section then draws the view A only.
 */
export const NO_COMPARE_MESSAGE = '비교 기간(B)의 기록이 없어 조회 기간(A)만 보여 줍니다.';

import type { SkeletonChartKind } from '@/components/feedback/skeleton-chart-layouts';

// Figma 던전 상세 (309:101) at 1920: the five sections top to bottom, their anchors and heights,
// and what stands in for each while it loads (Loading / 던전 상세 1105:6345). Heights are the
// two-period sections (with a compare period B, the usual case); without B a section adds the
// No-record notice (36 + 20) and draws the view alone, so its height differs. Plain module: the
// page (server) and the sections (client) share it.

export type DungeonSectionKey = 'trend' | 'players' | 'flow' | 'deaths' | 'monsters';

export interface DungeonSectionLayout {
  /** Anchor id (Anchor Tab href "#…"). */
  id: string;
  title: string;
  subtitle: string;
  /** Section height in Figma: kept by the loading box and the error panel. */
  height: number;
  /** Figma Skeleton / Chart variant for the section. */
  skeleton: SkeletonChartKind;
}

export const DUNGEON_SECTIONS: Record<DungeonSectionKey, DungeonSectionLayout> = {
  trend: {
    id: 'recent',
    title: '던전의 최근 변화',
    subtitle: '입장부터 사망까지 이용량과 전투 부담이 달라졌나?',
    height: 495,
    skeleton: 'small-multiples',
  },
  players: {
    id: 'players',
    title: '입장한 플레이어',
    subtitle: '예상한 준비 수준의 플레이어가 들어왔나?',
    height: 605,
    skeleton: 'sequential-share-bar',
  },
  flow: {
    id: 'flow',
    title: '활동과 전투 흐름',
    subtitle: '어떤 활동 중 전투를 만나며, 전투가 얼마나 반복되나?',
    // With B, measured at 1920 (12-15): 1575, as Figma. Without B 1371 (no B bars, one notice).
    height: 1575,
    skeleton: 'sankey',
  },
  deaths: {
    id: 'deaths',
    title: '사망이 집중된 조건과 공간',
    subtitle: '어느 단계와 장소에서 생존 부담이 컸나?',
    height: 901,
    skeleton: 'radial-heatmap',
  },
  monsters: {
    id: 'monsters',
    title: '몬스터별 점검',
    subtitle: '어떤 몬스터의 전투 부담을 상세히 확인해야 하나?',
    height: 810,
    skeleton: 'table',
  },
};

/**
 * The No-record notice of a section without a compare period B (Figma 1073:18033 under the
 * section header): the section then draws the view alone.
 */
export const NO_COMPARE_MESSAGE = '비교 기간(B)의 기록이 없어 조회 기간(A)만 보여 줍니다.';

export const DUNGEON_SECTION_KEYS = ['trend', 'players', 'flow', 'deaths', 'monsters'] as const;

/**
 * Height outside the body of a section without a footnote: border 1 × 2, padding 20 × 2, Card
 * Header 60, header–body gap 20. An error panel fills the rest, so the section keeps its height.
 */
export const SECTION_CHROME = 122;

/** Page URL values of the dungeon page besides the two periods (조건 초기화 clears them all). */
export const DUNGEON_PAGE_PARAMS = [
  'stage',
  'monstersQ',
  'monstersRole',
  'monstersGrade',
  'monstersSort',
] as const;

/**
 * Values an old URL may still hold, for controls Figma 309:101 dropped: the sections' 조회 기간 |
 * 전체 날짜 toggles and the maps' own 지도 단계 (mapStage; the 던전 단계 now sets the maps' stage).
 * The page ignores them, they do not turn 조건 초기화 on, and 조건 초기화 clears them with the
 * page's own values.
 */
export const OLD_PAGE_PARAMS = [
  'playersScope',
  'flowScope',
  'deathsScope',
  'monstersScope',
  'mapStage',
] as const;

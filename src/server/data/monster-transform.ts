import 'server-only';

import type { AnnotatedBarRow } from '@/components/charts/distribution/annotated-bar';
import type {
  HistogramBin,
  HistogramRow,
  HistogramSeries,
} from '@/components/charts/distribution/grouped-histogram';
import type { InlineTableBarRow } from '@/components/charts/distribution/inline-table-bar';
import type { ReferenceColumnDatum } from '@/components/charts/distribution/reference-column';
import { formatFixed } from '@/components/charts/distribution/scale';
import { formatCount, LOW_SAMPLE_MIN } from '@/components/charts/parts/chart-config';
import type { ChartDateRange, ChartPatch } from '@/components/charts/trend/chart-patch';
import type { BarLineDatum } from '@/components/charts/trend/bar-line-chart';
import type { InfoColumnRow } from '@/components/display/info-column';
import { ALL_PLACES } from '@/components/monster/monster-layout';
import type {
  ComparisonMetricName,
  MonsterAbilitiesResponse,
  DungeonId,
  MonsterAbilityRow,
  MonsterComparisonResponse,
  MonsterInfoResponse,
  MonsterDaily,
  MonsterDuration,
  MonsterOutcomesResponse,
  MonsterPlace,
  MonsterReadinessResponse,
  PatchEvent,
  Period,
  ReadinessBand,
  ReadinessBy,
} from '@/types/screen-api';

import type { DungeonNames } from './overview-transform';
import { toAxisDate, toChartPatches } from './overview-transform';

// Backend monster responses → the props the monster cards need. Pure functions (unit tested on
// real responses). Value rules and words follow the analysis dashboard
// (dashboard_v3/frontend/monster.js): fixed decimals as its fmt(v, d), "–" for no value, samples
// under 30 encounters marked, place names as its PL().

const ROLE_LABEL: Record<string, string> = {
  mob: '일반',
  midboss: '중간 보스',
  boss: '보스',
  summon: '보스 소환물',
};
const GRADE_LABEL: Record<string, string> = {
  weak: '약함(낡은)',
  medium: '보통(각성한)',
  strong: '강함(고대의)',
};
/** Breadcrumb level of each role (Figma Breadcrumb Depth=4: 일반 몬스터 · 중간 보스 · 보스). */
const ROLE_GROUP: Record<string, string> = {
  mob: '일반 몬스터',
  midboss: '중간 보스',
  boss: '보스',
  summon: '보스 소환물',
};

const DUNGEONS: readonly string[] = ['forest', 'mountain', 'mine', 'nether'] satisfies DungeonId[];
const isDungeon = (area: string): area is DungeonId => DUNGEONS.includes(area);

/** A number with fixed decimals, or "–" when there is none (monster.js fmt). */
export const fixedOrDash = (value: number | null | undefined, digits: number) =>
  value == null ? '–' : formatFixed(value, digits);

/** "일반 · 강함(고대의)"; a boss or a monster without a grade has the role only. */
export function roleGradeLabel(role: string | null, grade: string | null): string {
  const roleText = role == null ? '–' : (ROLE_LABEL[role] ?? role);
  const gradeText = grade == null ? undefined : GRADE_LABEL[grade];
  return gradeText ? `${roleText} · ${gradeText}` : roleText;
}

/** Breadcrumb level for the role, e.g. "일반 몬스터". */
export const roleGroupLabel = (role: string | null) =>
  role == null ? '몬스터' : (ROLE_GROUP[role] ?? role);

/**
 * A place as the analysis dashboard names it (monster.js PL): every place "모든 장소 · 전체
 * 단계", the field "필드", the unknown kind "종류 모름 · 1단계", a dungeon "숲 · 5단계".
 */
export function placeLabel(place: MonsterPlace | null, names: DungeonNames): string {
  if (place == null) return '모든 장소 · 전체 단계';
  if (place.area === 'field') return '필드';
  if (place.area === 'unknown') return `종류 모름 · ${place.stage}단계`;
  return `${names[place.area]} · ${place.stage}단계`;
}

/** The short form inside a legend or a segment label, "숲 5단계" (Figma 314:733). */
export function placeShortLabel(place: MonsterPlace, names: DungeonNames): string {
  if (place.area === 'field') return '필드';
  if (place.area === 'unknown') return `종류 모름 ${place.stage}단계`;
  return `${names[place.area]} ${place.stage}단계`;
}

/** "조회 기간 7일": the days a card adds up (every card is over the view period). */
export const scopeNote = (period: Period) => `조회 기간 ${period.days}일`;

// ---------- 기본 정보 ----------

export interface MonsterPlaceOption {
  /** "forest:5"; "all" is every place. */
  value: string;
  label: string;
}

export interface MonsterInfoData {
  id: string;
  name: string;
  role: string | null;
  grade: string | null;
  /** Breadcrumb level, e.g. "일반 몬스터". */
  roleGroup: string;
  /** Info Column 역할 · 등급 value. */
  roleGrade: string;
  codexRows: InfoColumnRow[];
  /** Info Column 드롭 아이템 value: "살아 있는 수지 · 생명의 포자 외 6", or "기록 없음". */
  dropSummary: string;
  dropRows: InfoColumnRow[];
  /** "등장 던전" value: dungeons in the order of encounters, or "필드". */
  dungeonSummary: string;
  placeRows: InfoColumnRow[];
  /** Places with 20+ encounters over all days, most first (the page's 집계 범위 options). */
  places: MonsterInfoResponse['places'];
}

const CODEX_ROWS: readonly {
  key: keyof MonsterInfoResponse['codex'];
  name: string;
  digits: number;
  unit: string;
}[] = [
  // Decimals as monster.js (fmt(cx.attackRange, 1), fmt(cx.movementSpeed, 2)); units from the
  // API contract (seconds, blocks). Attack interval differs from the hub (0 digits): the values
  // are only 1.6–2 s, so whole seconds would print "2초" for every monster (user decision 12/10).
  { key: 'maxHp', name: '최대 HP', digits: 0, unit: '' },
  { key: 'attackDamage', name: '공격력', digits: 0, unit: '' },
  { key: 'attackInterval', name: '공격 간격', digits: 1, unit: '초' },
  { key: 'attackRange', name: '공격 거리', digits: 1, unit: '블록' },
  { key: 'detectionRange', name: '감지 거리', digits: 0, unit: '블록' },
  { key: 'pursuitRange', name: '추적 거리', digits: 0, unit: '블록' },
  { key: 'movementSpeed', name: '이동 속도', digits: 2, unit: '' },
];

export function toMonsterInfo(info: MonsterInfoResponse, names: DungeonNames): MonsterInfoData {
  const { drops } = info;
  const dungeons = [...new Set(info.places.map((place) => place.area).filter(isDungeon))];
  return {
    id: info.id,
    name: info.name,
    role: info.role,
    grade: info.grade,
    roleGroup: roleGroupLabel(info.role),
    roleGrade: roleGradeLabel(info.role, info.grade),
    codexRows: CODEX_ROWS.map(({ key, name, digits, unit }) => {
      const value = info.codex[key];
      return { name, value: value == null ? '–' : `${formatFixed(value, digits)}${unit}` };
    }),
    dropSummary:
      drops.length === 0
        ? '기록 없음'
        : `${drops
            .slice(0, 2)
            .map((drop) => drop.name)
            .join(' · ')}${drops.length > 2 ? ` 외 ${drops.length - 2}` : ''}`,
    // monster.js: per kill p × q items, "확률 p% × q개".
    dropRows: drops.map((drop) => ({
      name: drop.name,
      value: `${formatFixed(drop.p * drop.q, 2)}개 (확률 ${formatFixed(drop.p * 100, 1)}% × ${formatFixed(drop.q, 1)}개)`,
    })),
    dungeonSummary: dungeons.length > 0 ? dungeons.map((id) => names[id]).join(' · ') : '필드',
    placeRows: info.places.map((place) => ({
      name: placeLabel(place, names),
      value: `${formatCount(place.enc)}회`,
    })),
    places: info.places,
  };
}

/** Select value of a place: "forest:5", "all" for every place. */
export const placeValue = (place: MonsterPlace | null) =>
  place == null ? ALL_PLACES : `${place.area}:${place.stage}`;

/** 집계 범위 options: every place, then the monster's places (most encounters first). */
export function placeOptions(
  places: readonly MonsterPlace[],
  names: DungeonNames,
): MonsterPlaceOption[] {
  return [
    { value: ALL_PLACES, label: placeLabel(null, names) },
    ...places.map((place) => ({
      value: placeValue(place),
      label: placeLabel(place, names),
    })),
  ];
}

// ---------- 핵심 숫자 ----------

export interface MonsterKpi {
  label: string;
  value: string;
  unit: string;
  caption: string;
}

/** The three KPI cards (Figma 309:259) from `outcomes.summary` (always the view period). */
export function toMonsterKpis(outcomes: MonsterOutcomesResponse): MonsterKpi[] {
  const { summary, period } = outcomes;
  const enc = formatCount(summary.enc);
  return [
    {
      label: '교전 수',
      value: fixedOrDash(summary.encPerDay, 1),
      unit: '회/일',
      caption: `교전 ${enc}회 / ${period.days}일`,
    },
    {
      label: '100교전당 사망',
      value: fixedOrDash(summary.death100, 2),
      unit: '회',
      caption: `사망 ${formatCount(summary.deaths)}회 / 교전 ${enc}회`,
    },
    {
      label: '몬스터 처치율',
      value: fixedOrDash(summary.killRate, 1),
      unit: '%',
      caption: `처치 ${formatCount(summary.kills)}회 / 교전 ${enc}회`,
    },
  ];
}

// ---------- 전투 결과와 최근 변화 ----------

/** Duration bins of `duration.*.pct[9]` (API 배열 칸 순서). */
export const DURATION_BINS = [
  '1초 미만',
  '1–2초',
  '2–3초',
  '3–5초',
  '5–10초',
  '10–20초',
  '20–30초',
  '30–60초',
  '60초 초과',
] as const;

/** `unkilledEnd` slots (API order), with the definitions monster.js writes under each name. */
export const UNKILLED_END = [
  ['death', '사망', '교전 중 플레이어 사망'],
  ['left', '던전을 나감', '종료 후 10초 안에 던전 퇴장'],
  ['range', '거리 이탈', '10초 뒤 추적 거리 밖'],
  ['other', '다른 몬스터와 싸움', '10초 안에 다른 몬스터 교전'],
  ['near', '근처에 머묾', '추적 거리 안, 공격 없음'],
  ['none', '위치 기록 없음', '10초 뒤 위치 기록 없음'],
] as const;

export interface DurationGroupData {
  count: number;
  /** null without encounters ("–", not 0.0%). */
  share: number | null;
  /** null when the group has no encounters ("–", not 0.0초; monster.js fmt(null)). */
  median: number | null;
}

export interface MonsterOutcomesData {
  period: Period;
  /** The compare period B; null when B is empty. */
  comparePeriod: Period | null;
  /** "조회 기간 7일" of the two lower charts. */
  scopeNote: string;
  daily: BarLineDatum[];
  /** "7일 추이" (the padded axis). */
  dailyDays: number;
  patches: ChartPatch[];
  /** B's patches on the A date of their Day N, "비교 B · 11/17 패치" (Figma 1451:11475). */
  comparePatches: ChartPatch[];
  /** Queried days inside a padded 7-day axis; null when the axis is the view. */
  highlight: ChartDateRange | null;
  /**
   * "조회 기간 중 패치 없음 · 비교 기간 11/17 패치: 레벨 상한 500" (Figma 1451:11475); without B
   * the A part only.
   */
  patchStatus: string;
  /** No encounter on any day of the axis. */
  dailyEmpty: boolean;
  durationBins: HistogramBin[];
  killed: DurationGroupData;
  unkilled: DurationGroupData;
  /** No encounter in the card's days. */
  durationEmpty: boolean;
  /** 처치 · 미처치 rows of the two-row histogram (Figma 1451:11623), each with B when there is one. */
  durationRows: HistogramRow[];
  /** Bin names of durationRows. */
  durationBinLabels: readonly string[];
  /** Rows carry `compare` (B's share and count) when there is B. */
  unkilledEnd: AnnotatedBarRow[];
  /** Unkilled encounters (= 100%). */
  unkilledCount: number;
  /** B's unkilled encounters; null without B. */
  compareUnkilledCount: number | null;
}

/** "11/17 패치: 레벨 상한 500 · …", or "중 패치 없음" (the words after "조회 기간"/"비교 기간"). */
function patchList(events: readonly PatchEvent[]): string {
  if (events.length === 0) return '중 패치 없음';
  return events.map((event) => `${toAxisDate(event.date)} 패치: ${event.label}`).join(' · ');
}

/** Index on the A axis of the view's first day (the axis may be padded before it). */
const viewOffset = (daily: MonsterDaily) => Math.max(0, daily.days.indexOf(daily.viewFrom));

/**
 * The A axis with B's Day N alongside (SCREEN_API_GUIDE.md 5장: Day N of the view is the N-th day
 * from viewFrom, Day N of B is `compare.daily.days[N - 1]`). Padded days before the view and days
 * past B's end have no B.
 */
function dailyData(daily: MonsterDaily, compare: MonsterDaily | null): BarLineDatum[] {
  const offset = viewOffset(daily);
  return daily.days.map((day, i) => {
    const datum: BarLineDatum = {
      date: toAxisDate(day),
      count: daily.day[i].enc,
      rate: daily.day[i].death,
    };
    const n = i - offset;
    const compareDay = compare && n >= 0 ? compare.days[n] : undefined;
    if (!compare || compareDay === undefined) return datum;
    return {
      ...datum,
      compareDate: toAxisDate(compareDay),
      compareCount: compare.day[n].enc,
      compareRate: compare.day[n].death,
    };
  });
}

/** B's patches moved to the A date of their Day N; patches outside the aligned days are dropped. */
function comparePatchesOf(daily: MonsterDaily, compare: MonsterDaily): ChartPatch[] {
  const offset = viewOffset(daily);
  return compare.events.flatMap((event) => {
    const n = compare.days.indexOf(event.date);
    const day = n >= 0 ? daily.days[offset + n] : undefined;
    return day === undefined
      ? []
      : [{ date: toAxisDate(day), label: `비교 B · ${toAxisDate(event.date)} 패치` }];
  });
}

function durationSeries(group: MonsterDuration['killed']): HistogramSeries {
  return {
    count: group.n,
    median: group.median,
    pct: DURATION_BINS.map((_, i) => group.pct?.[i] ?? 0),
  };
}

function durationRowsOf(
  duration: MonsterDuration,
  compare: MonsterDuration | null,
): HistogramRow[] {
  return (['killed', 'unkilled'] as const).map((key) => ({
    key,
    label: key === 'killed' ? '처치' : '미처치',
    current: durationSeries(duration[key]),
    compare: compare ? durationSeries(compare[key]) : null,
  }));
}

export function toOutcomesCard(outcomes: MonsterOutcomesResponse): MonsterOutcomesData {
  const { daily, duration, unkilledEnd, period } = outcomes;
  // Fixtures saved before the compare period have no compare keys: treat as no B.
  const compare = outcomes.compare ?? null;
  const first = daily.days[0];
  const last = daily.days[daily.days.length - 1];
  const inView = daily.events.filter(
    (event) => event.date >= daily.viewFrom && event.date <= period.to,
  );
  const killedPct = duration.killed.pct ?? [];
  const unkilledPct = duration.unkilled.pct ?? [];
  const compareEnd = compare?.unkilledEnd ?? null;
  return {
    period,
    comparePeriod: outcomes.comparePeriod ?? null,
    scopeNote: scopeNote(period),
    daily: dailyData(daily, compare?.daily ?? null),
    dailyDays: daily.days.length,
    patches: toChartPatches(daily.events),
    comparePatches: compare ? comparePatchesOf(daily, compare.daily) : [],
    highlight:
      first !== undefined && daily.viewFrom > first
        ? { from: toAxisDate(daily.viewFrom), to: toAxisDate(last) }
        : null,
    patchStatus: [
      `조회 기간 ${patchList(inView)}`,
      ...(compare ? [`비교 기간 ${patchList(compare.daily.events)}`] : []),
    ].join(' · '),
    dailyEmpty:
      daily.day.every((day) => day.enc === 0) && !compare?.daily.day.some((d) => d.enc > 0),
    durationBins: DURATION_BINS.map((bin, i) => ({
      bin,
      killed: killedPct[i] ?? 0,
      unkilled: unkilledPct[i] ?? 0,
    })),
    killed: {
      count: duration.killed.n,
      share: duration.killed.share,
      median: duration.killed.median,
    },
    unkilled: {
      count: duration.unkilled.n,
      share: duration.unkilled.share,
      median: duration.unkilled.median,
    },
    durationEmpty:
      duration.killed.n + duration.unkilled.n === 0 &&
      (compare == null || compare.duration.killed.n + compare.duration.unkilled.n === 0),
    durationRows: durationRowsOf(duration, compare?.duration ?? null),
    durationBinLabels: DURATION_BINS,
    unkilledEnd:
      unkilledEnd.pct == null && compareEnd?.pct == null
        ? []
        : UNKILLED_END.map(([key, label, description], i) => ({
            key,
            label,
            description,
            share: unkilledEnd.pct?.[i] ?? 0,
            count: unkilledEnd.n[i] ?? 0,
            ...(compareEnd
              ? { compare: { share: compareEnd.pct?.[i] ?? 0, count: compareEnd.n[i] ?? 0 } }
              : {}),
          })),
    unkilledCount: unkilledEnd.n.reduce((sum, n) => sum + n, 0),
    compareUnkilledCount: compareEnd ? compareEnd.n.reduce((sum, n) => sum + n, 0) : null,
  };
}

// ---------- 다른 몬스터와의 차이 ----------

export interface ComparisonRowData {
  key: ComparisonMetricName;
  label: string;
  /** null when this monster has no value ("–", "비교할 값 없음"). */
  value: number | null;
  range: { min: number; mean: number; max: number } | null;
  lowSample: boolean;
}

export interface MonsterComparisonData {
  period: Period;
  peers: MonsterComparisonResponse['peers'];
  /** Where this monster's values come from; null when it has no dungeon stage. */
  mePlace: MonsterPlace | null;
  /** "이 몬스터 · 숲 5단계". */
  selfLabel: string;
  /** Hint on where the values come from (monster.js m2); null without a place. */
  selfHint: string | null;
  /** Segment label of the same-place group: "같은 장소(숲 · 5단계)의 모든 몬스터". */
  areaPeersLabel: string;
  /** "일반 · 강함(고대의) 몬스터의 장소별 기록 15건과 비교 · 교전 30회 미만 제외 · 조회 기간 7일". */
  caption: string;
  rows: ComparisonRowData[];
  /** Nothing to compare with (monster.js m2 empty). */
  empty: boolean;
}

/** Metric rows of the card in Figma order (314:738), names as Figma. */
const COMPARISON_METRICS: readonly { key: ComparisonMetricName; label: string }[] = [
  { key: 'encPerDay', label: '교전 수(일평균)' },
  { key: 'death100', label: '100교전당 사망' },
  { key: 'killRate', label: '처치율' },
  { key: 'ttk', label: '처치 시간(혼자 · 중앙값)' },
  { key: 'level', label: '교전 플레이어 레벨(중앙값)' },
];

export function toComparisonCard(
  comparison: MonsterComparisonResponse,
  monster: { role: string | null; grade: string | null },
  names: DungeonNames,
): MonsterComparisonData {
  const mePlace =
    comparison.meArea != null && comparison.meStage != null
      ? { area: comparison.meArea, stage: comparison.meStage }
      : null;
  const comparePlace =
    comparison.compareArea != null && comparison.compareStage != null
      ? { area: comparison.compareArea, stage: comparison.compareStage }
      : mePlace;
  const group =
    comparison.peers === 'grade'
      ? `${roleGradeLabel(monster.role, monster.grade)} 몬스터의 장소별 기록`
      : `${comparePlace ? placeLabel(comparePlace, names) : '같은 장소'}의 모든 몬스터 기록`;
  const lowSample = comparison.me.enc < LOW_SAMPLE_MIN;
  // All five metrics always (monster.js m2): a metric without this monster's value or a group
  // reads "비교할 값 없음".
  const rows = COMPARISON_METRICS.map(({ key, label }) => {
    const metric = comparison.metrics[key];
    const value = metric?.me ?? comparison.me[key];
    return {
      key,
      label,
      value,
      range:
        metric && value != null ? { min: metric.min, mean: metric.mean, max: metric.max } : null,
      lowSample,
    };
  });
  return {
    period: comparison.period,
    peers: comparison.peers,
    mePlace,
    selfLabel: mePlace ? `이 몬스터 · ${placeShortLabel(mePlace, names)}` : '이 몬스터',
    selfHint: mePlace
      ? `이 몬스터 값 = ${placeLabel(mePlace, names)} 기준(비교 대상과 같은 몬스터×장소 단위, 모든 장소면 교전이 가장 많은 장소)\n위 핵심 숫자는 집계 범위 전체 합입니다`
      : null,
    areaPeersLabel: mePlace
      ? `같은 장소(${placeLabel(mePlace, names)})의 모든 몬스터`
      : '같은 장소의 모든 몬스터',
    caption: `${group} ${formatCount(comparison.units)}건과 비교 · 교전 ${LOW_SAMPLE_MIN}회 미만 제외 · ${scopeNote(comparison.period)}`,
    rows,
    empty:
      comparison.units === 0 ||
      COMPARISON_METRICS.every(({ key }) => comparison.metrics[key] == null),
  };
}

// ---------- 플레이어의 준비 상태와 전투 결과 ----------

/** Band names per axis (API 배열 칸 순서), the label of the axis and its definition. */
export const READINESS_AXES: Record<
  ReadinessBy,
  { label: string; bands: readonly string[]; definition: string }
> = {
  level: {
    label: '레벨',
    bands: ['1–49', '50–79', '80–99', '100', '101 이상'],
    definition: '레벨 101 이상은 11/17 패치 뒤에만 나옴',
  },
  armor: {
    label: '방어구',
    bands: ['없음', '가죽', '철', '금', '다이아', '네더라이트'],
    definition: '방어구 = 6칸 중 가장 많이 낀 등급',
  },
  weapon: {
    label: '무기',
    bands: ['맨손', '나무', '돌', '철', '금', '다이아', '네더라이트'],
    definition: '무기 = 교전 때 든 무기 등급(11/16 아이템 정의)',
  },
};

export type ReadinessMetric = 'encPerDay' | 'death100' | 'killRate' | 'dur';

export interface MonsterReadinessData {
  period: Period;
  by: ReadinessBy;
  /** "무기". */
  axisLabel: string;
  /** Figma 980:13054 caption parts after the lead: " · 조회 기간 7일", " · 무기 = …". */
  scopeNote: string;
  definition: string;
  charts: Record<ReadinessMetric, ReferenceColumnDatum[]>;
  /** The same bands over B (null without B); the reference line stays A's `overall`. */
  compareCharts: Record<ReadinessMetric, ReferenceColumnDatum[]> | null;
  comparePeriod: Period | null;
  overall: MonsterReadinessResponse['overall'];
  /** No encounter in any band. */
  empty: boolean;
}

export function toReadinessCard(readiness: MonsterReadinessResponse): MonsterReadinessData {
  const axis = READINESS_AXES[readiness.by];
  const columnOf = (bands: readonly ReadinessBand[], metric: ReadinessMetric) =>
    bands.map((band) => ({
      group: axis.bands[band.band] ?? String(band.band),
      // A band without encounters has no value ("–"); its encounters per day is 0, as monster.js
      // draws it ("0.0회/일").
      value: band.enc === 0 && metric !== 'encPerDay' ? null : band[metric],
      // The API hides player counts under 5 (null); a band without encounters had none.
      players: band.enc === 0 ? 0 : band.players,
      encounters: band.enc,
    }));
  const chartsOf = (bands: readonly ReadinessBand[]) => ({
    encPerDay: columnOf(bands, 'encPerDay'),
    death100: columnOf(bands, 'death100'),
    killRate: columnOf(bands, 'killRate'),
    dur: columnOf(bands, 'dur'),
  });
  const compare = readiness.compare ?? null;
  return {
    period: readiness.period,
    by: readiness.by,
    axisLabel: axis.label,
    scopeNote: scopeNote(readiness.period),
    definition: axis.definition,
    charts: chartsOf(readiness.bands),
    compareCharts: compare ? chartsOf(compare.bands) : null,
    comparePeriod: readiness.comparePeriod ?? null,
    overall: readiness.overall,
    empty: readiness.bands.every((band) => band.enc === 0),
  };
}

// ---------- 공격 패턴별 부담 ----------

export interface MonsterAbilitiesData {
  period: Period;
  scopeNote: string;
  rows: InlineTableBarRow[];
  /** B's values for each row, same order, with B's own medians; null without B. */
  compareRows: InlineTableBarRow[] | null;
  comparePeriod: Period | null;
}

const toAbilityRow = (row: MonsterAbilityRow): InlineTableBarRow => ({
  key: row.ability,
  label: row.name,
  casts: row.use,
  hits: row.hit,
  useShare: row.useShare ?? 0,
  damageShare: row.dmgShare ?? 0,
  hitRate: row.hitRate ?? 0,
  hitRateNormal: row.bench.hitRate,
  damagePerHit: row.pct,
  damagePerHitNormal: row.bench.pct,
  normalFromAllKinds: !row.bench.same,
});

export function toAbilitiesCard(abilities: MonsterAbilitiesResponse): MonsterAbilitiesData {
  return {
    period: abilities.period,
    scopeNote: scopeNote(abilities.period),
    rows: abilities.rows.map(toAbilityRow),
    compareRows: abilities.compare ? abilities.compare.rows.map(toAbilityRow) : null,
    comparePeriod: abilities.comparePeriod ?? null,
  };
}

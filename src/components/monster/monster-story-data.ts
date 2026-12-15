import type {
  MonsterAbilitiesData,
  MonsterComparisonData,
  MonsterInfoData,
  MonsterKpi,
  MonsterOutcomesData,
  MonsterReadinessData,
} from '@/server/data/monster-transform';

// Story data: the transforms' output for the real backend answers in
// src/server/data/__fixtures__/monster-* (rift_stalker_strong, every place, 11/23–11/29), the
// same monster and days as the Figma frame 309:209. Stories cannot import the server transforms.

export const STORY_INFO: MonsterInfoData = {
  id: 'rift_stalker_strong',
  name: '고대의 균열 추적자',
  role: 'mob',
  grade: 'strong',
  roleGroup: '일반 몬스터',
  roleGrade: '일반 · 강함(고대의)',
  codexRows: [
    {
      name: '최대 HP',
      value: '156',
    },
    {
      name: '공격력',
      value: '52',
    },
    {
      name: '공격 간격',
      value: '2.0초',
    },
    {
      name: '공격 거리',
      value: '1.3블록',
    },
    {
      name: '감지 거리',
      value: '18블록',
    },
    {
      name: '추적 거리',
      value: '26블록',
    },
    {
      name: '이동 속도',
      value: '0.60',
    },
  ],
  dropSummary: '살아 있는 수지 · 생명의 포자 외 6',
  dropRows: [
    {
      name: '살아 있는 수지',
      value: '0.50개 (확률 49.9% × 1.0개)',
    },
    {
      name: '생명의 포자',
      value: '0.35개 (확률 35.1% × 1.0개)',
    },
    {
      name: '룬 뼈',
      value: '0.15개 (확률 15.4% × 1.0개)',
    },
    {
      name: '몬스터 정수',
      value: '0.15개 (확률 15.0% × 1.0개)',
    },
    {
      name: '철 조각',
      value: '0.13개 (확률 13.3% × 1.0개)',
    },
    {
      name: '고대 가루',
      value: '0.10개 (확률 10.5% × 1.0개)',
    },
    {
      name: '금 조각',
      value: '0.06개 (확률 6.1% × 1.0개)',
    },
    {
      name: '균열 필라멘트',
      value: '0.04개 (확률 4.4% × 1.0개)',
    },
  ],
  dungeonSummary: '숲 · 광산 · 네더',
  placeRows: [
    {
      name: '숲 · 5단계',
      value: '7,798회',
    },
    {
      name: '광산 · 5단계',
      value: '4,350회',
    },
    {
      name: '숲 · 4단계',
      value: '1,713회',
    },
    {
      name: '광산 · 4단계',
      value: '1,560회',
    },
    {
      name: '숲 · 3단계',
      value: '969회',
    },
    {
      name: '광산 · 3단계',
      value: '430회',
    },
    {
      name: '네더 · 5단계',
      value: '143회',
    },
    {
      name: '필드',
      value: '142회',
    },
  ],
  places: [
    {
      area: 'forest',
      stage: 5,
      enc: 7798,
    },
    {
      area: 'mine',
      stage: 5,
      enc: 4350,
    },
    {
      area: 'forest',
      stage: 4,
      enc: 1713,
    },
    {
      area: 'mine',
      stage: 4,
      enc: 1560,
    },
    {
      area: 'forest',
      stage: 3,
      enc: 969,
    },
    {
      area: 'mine',
      stage: 3,
      enc: 430,
    },
    {
      area: 'nether',
      stage: 5,
      enc: 143,
    },
    {
      area: 'field',
      stage: 0,
      enc: 142,
    },
  ],
};

export const STORY_KPIS: MonsterKpi[] = [
  {
    label: '교전 수',
    value: '180.3',
    unit: '회/일',
    caption: '교전 1,262회 / 7일',
  },
  {
    label: '100교전당 사망',
    value: '0.00',
    unit: '회',
    caption: '사망 0회 / 교전 1,262회',
  },
  {
    label: '몬스터 처치율',
    value: '95.9',
    unit: '%',
    caption: '처치 1,210회 / 교전 1,262회',
  },
];

export const STORY_OUTCOMES: MonsterOutcomesData = {
  period: {
    from: '2026-11-23',
    to: '2026-11-29',
    days: 7,
  },
  comparePeriod: null,
  scopeNote: '조회 기간 7일',
  daily: [
    {
      date: '11/23',
      count: 472,
      rate: 0,
    },
    {
      date: '11/24',
      count: 229,
      rate: 0,
    },
    {
      date: '11/25',
      count: 191,
      rate: 0,
    },
    {
      date: '11/26',
      count: 162,
      rate: 0,
    },
    {
      date: '11/27',
      count: 28,
      rate: 0,
    },
    {
      date: '11/28',
      count: 99,
      rate: 0,
    },
    {
      date: '11/29',
      count: 81,
      rate: 0,
    },
  ],
  dailyDays: 7,
  patches: [],
  comparePatches: [],
  highlight: null,
  patchStatus: '조회 기간 중 패치 없음',
  dailyEmpty: false,
  durationEmpty: false,
  durationRows: [
    {
      key: 'killed',
      label: '처치',
      current: {
        count: 1210,
        median: 1.4,
        pct: [19.9174, 46.4463, 14.0496, 9.4215, 7.1074, 2.314, 0.7438, 0, 0],
      },
      compare: null,
    },
    {
      key: 'unkilled',
      label: '미처치',
      current: {
        count: 52,
        median: 0.3,
        pct: [80.7692, 13.4615, 0, 1.9231, 1.9231, 0, 1.9231, 0, 0],
      },
      compare: null,
    },
  ],
  durationBinLabels: [
    '1초 미만',
    '1–2초',
    '2–3초',
    '3–5초',
    '5–10초',
    '10–20초',
    '20–30초',
    '30–60초',
    '60초 초과',
  ],
  unkilledEnd: [
    {
      key: 'death',
      label: '사망',
      description: '교전 중 플레이어 사망',
      share: 0,
      count: 0,
    },
    {
      key: 'left',
      label: '던전을 나감',
      description: '종료 후 10초 안에 던전 퇴장',
      share: 1.9231,
      count: 1,
    },
    {
      key: 'range',
      label: '거리 이탈',
      description: '10초 뒤 추적 거리 밖',
      share: 67.3077,
      count: 35,
    },
    {
      key: 'other',
      label: '다른 몬스터와 싸움',
      description: '10초 안에 다른 몬스터 교전',
      share: 21.1538,
      count: 11,
    },
    {
      key: 'near',
      label: '근처에 머묾',
      description: '추적 거리 안, 공격 없음',
      share: 9.6154,
      count: 5,
    },
    {
      key: 'none',
      label: '위치 기록 없음',
      description: '10초 뒤 위치 기록 없음',
      share: 0,
      count: 0,
    },
  ],
  unkilledCount: 52,
  compareUnkilledCount: null,
};

export const STORY_COMPARISON: MonsterComparisonData = {
  period: {
    from: '2026-11-23',
    to: '2026-11-29',
    days: 7,
  },
  peers: 'grade',
  mePlace: {
    area: 'forest',
    stage: 5,
  },
  selfLabel: '이 몬스터 · 숲 5단계',
  selfHint:
    '이 몬스터 값 = 숲 · 5단계 기준(비교 대상과 같은 몬스터×장소 단위, 모든 장소면 교전이 가장 많은 장소)\n위 핵심 숫자는 집계 범위 전체 합입니다',
  areaPeersLabel: '같은 장소(숲 · 5단계)의 모든 몬스터',
  caption:
    '일반 · 강함(고대의) 몬스터의 장소별 기록 15건과 비교 · 교전 30회 미만 제외 · 조회 기간 7일',
  rows: [
    {
      key: 'encPerDay',
      label: '교전 수(일평균)',
      value: 95.7143,
      range: {
        min: 4.7143,
        mean: 23.6762,
        max: 57,
      },
      lowSample: false,
    },
    {
      key: 'death100',
      label: '100교전당 사망',
      value: 0,
      range: {
        min: 0,
        mean: 0.0673,
        max: 1.0101,
      },
      lowSample: false,
    },
    {
      key: 'killRate',
      label: '처치율',
      value: 98.209,
      range: {
        min: 73.7374,
        mean: 90.2247,
        max: 100,
      },
      lowSample: false,
    },
    {
      key: 'ttk',
      label: '처치 시간(혼자 · 중앙값)',
      value: 1.4,
      range: {
        min: 0.2,
        mean: 1.8767,
        max: 4.6,
      },
      lowSample: false,
    },
    {
      key: 'level',
      label: '교전 플레이어 레벨(중앙값)',
      value: 246,
      range: {
        min: 134,
        mean: 197.2667,
        max: 252,
      },
      lowSample: false,
    },
  ],
  empty: false,
};

export const STORY_READINESS: MonsterReadinessData = {
  period: {
    from: '2026-11-23',
    to: '2026-11-29',
    days: 7,
  },
  by: 'weapon',
  axisLabel: '무기',
  scopeNote: '조회 기간 7일',
  definition: '무기 = 교전 때 든 무기 등급(11/16 아이템 정의)',
  charts: {
    encPerDay: [
      {
        group: '맨손',
        value: 0,
        players: 0,
        encounters: 0,
      },
      {
        group: '나무',
        value: 0,
        players: 0,
        encounters: 0,
      },
      {
        group: '돌',
        value: 0,
        players: 0,
        encounters: 0,
      },
      {
        group: '철',
        value: 63.5714,
        players: null,
        encounters: 445,
      },
      {
        group: '금',
        value: 27.4286,
        players: null,
        encounters: 192,
      },
      {
        group: '다이아',
        value: 68.1429,
        players: 6,
        encounters: 477,
      },
      {
        group: '네더라이트',
        value: 21.1429,
        players: null,
        encounters: 148,
      },
    ],
    death100: [
      {
        group: '맨손',
        value: null,
        players: 0,
        encounters: 0,
      },
      {
        group: '나무',
        value: null,
        players: 0,
        encounters: 0,
      },
      {
        group: '돌',
        value: null,
        players: 0,
        encounters: 0,
      },
      {
        group: '철',
        value: 0,
        players: null,
        encounters: 445,
      },
      {
        group: '금',
        value: 0,
        players: null,
        encounters: 192,
      },
      {
        group: '다이아',
        value: 0,
        players: 6,
        encounters: 477,
      },
      {
        group: '네더라이트',
        value: 0,
        players: null,
        encounters: 148,
      },
    ],
    killRate: [
      {
        group: '맨손',
        value: null,
        players: 0,
        encounters: 0,
      },
      {
        group: '나무',
        value: null,
        players: 0,
        encounters: 0,
      },
      {
        group: '돌',
        value: null,
        players: 0,
        encounters: 0,
      },
      {
        group: '철',
        value: 96.1798,
        players: null,
        encounters: 445,
      },
      {
        group: '금',
        value: 97.3958,
        players: null,
        encounters: 192,
      },
      {
        group: '다이아',
        value: 94.9686,
        players: 6,
        encounters: 477,
      },
      {
        group: '네더라이트',
        value: 95.9459,
        players: null,
        encounters: 148,
      },
    ],
    dur: [
      {
        group: '맨손',
        value: null,
        players: 0,
        encounters: 0,
      },
      {
        group: '나무',
        value: null,
        players: 0,
        encounters: 0,
      },
      {
        group: '돌',
        value: null,
        players: 0,
        encounters: 0,
      },
      {
        group: '철',
        value: 1.5,
        players: null,
        encounters: 445,
      },
      {
        group: '금',
        value: 2.1,
        players: null,
        encounters: 192,
      },
      {
        group: '다이아',
        value: 1.1,
        players: 6,
        encounters: 477,
      },
      {
        group: '네더라이트',
        value: 0.8,
        players: null,
        encounters: 148,
      },
    ],
  },
  overall: {
    encPerDay: 180.2857,
    death100: 0,
    killRate: 95.8796,
    dur: 1.4,
  },
  empty: false,
  compareCharts: null,
  comparePeriod: null,
};

export const STORY_ABILITIES: MonsterAbilitiesData = {
  period: {
    from: '2026-11-23',
    to: '2026-11-29',
    days: 7,
  },
  scopeNote: '조회 기간 7일',
  rows: [
    {
      key: 'rift_stalker_strong_melee',
      label: '근접 공격',
      casts: 1539,
      hits: 441,
      useShare: 49.3269,
      damageShare: 91.3206,
      hitRate: 28.655,
      hitRateNormal: 28.8798,
      damagePerHit: 6.5745,
      damagePerHitNormal: 7.3667,
      normalFromAllKinds: true,
    },
    {
      key: 'rift_stalker_strong_attack',
      label: '순간이동 공격',
      casts: 1581,
      hits: 53,
      useShare: 50.6731,
      damageShare: 8.6794,
      hitRate: 3.3523,
      hitRateNormal: 28.8798,
      damagePerHit: 4.8773,
      damagePerHitNormal: 7.3667,
      normalFromAllKinds: true,
    },
  ],
  compareRows: null,
  comparePeriod: null,
};

// ---------- 비교 기간 B (Figma 309:209, 12-15) ----------
// No backend answer with B for this monster and these days is saved, so B is the Figma example
// (A 11/23–11/29, B 11/16–11/22) laid over the A story data above. Not a transform output.

const COMPARE_PERIOD = { from: '2026-11-16', to: '2026-11-22', days: 7 };

/** Figma 1451:11475 B bars and points, 1451:11623 B histograms, 1451:11737 B ends. */
const B_DAILY: readonly [number, number][] = [
  [120, 0],
  [260, 0.38],
  [210, 0.48],
  [150, 0.67],
  [96, 0],
  [74, 0],
  [126, 0],
];
const B_ENDS: readonly [number, number][] = [
  [4.6, 3],
  [6.2, 4],
  [55.4, 36],
  [20, 13],
  [12.3, 8],
  [1.5, 1],
];

export const STORY_OUTCOMES_COMPARE: MonsterOutcomesData = {
  ...STORY_OUTCOMES,
  comparePeriod: COMPARE_PERIOD,
  daily: STORY_OUTCOMES.daily.map((datum, i) => ({
    ...datum,
    compareDate: `11/${16 + i}`,
    compareCount: B_DAILY[i][0],
    compareRate: B_DAILY[i][1],
  })),
  comparePatches: [{ date: '11/24', label: '비교 B · 11/17 패치' }],
  patchStatus: '조회 기간 중 패치 없음 · 비교 기간 11/17 패치: 레벨 상한 500',
  durationRows: [
    {
      ...STORY_OUTCOMES.durationRows[0],
      compare: { count: 971, median: 1.7, pct: [15, 41, 19, 12, 8.9, 3.2, 0.9, 0, 0] },
    },
    {
      ...STORY_OUTCOMES.durationRows[1],
      compare: { count: 65, median: 0.6, pct: [62, 20, 7.7, 4.6, 3.1, 1.5, 1.5, 0, 0] },
    },
  ],
  unkilledEnd: STORY_OUTCOMES.unkilledEnd.map((row, i) => ({
    ...row,
    compare: { share: B_ENDS[i][0], count: B_ENDS[i][1] },
  })),
  compareUnkilledCount: 65,
};

/** Figma 315:587–315:708 B values per weapon tier (B 돌 14 encounters: hatched). */
const B_ENCOUNTERS = [0, 0, 14, 392, 126, 434, 70];
const B_PLAYERS = [0, 0, 1, 3, 3, 5, 2];
const B_VALUES: Record<keyof MonsterReadinessData['charts'], (number | null)[]> = {
  encPerDay: [0, 0, 2, 56, 18, 62, 10],
  death100: [null, null, 0, 0.51, 0, 0.23, 0],
  killRate: [null, null, 71.4, 93.4, 93.7, 94.5, 95.7],
  dur: [null, null, 3.4, 1.9, 2.3, 1.4, 1.3],
};
const compareColumn = (metric: keyof MonsterReadinessData['charts']) =>
  STORY_READINESS.charts[metric].map((datum, i) => ({
    group: datum.group,
    value: B_VALUES[metric][i],
    players: B_PLAYERS[i],
    encounters: B_ENCOUNTERS[i],
  }));

export const STORY_READINESS_COMPARE: MonsterReadinessData = {
  ...STORY_READINESS,
  comparePeriod: COMPARE_PERIOD,
  compareCharts: {
    encPerDay: compareColumn('encPerDay'),
    death100: compareColumn('death100'),
    killRate: compareColumn('killRate'),
    dur: compareColumn('dur'),
  },
};

/** Figma 1451:12595 B lines (B's own same-grade medians 30.4% and 7.8%). */
export const STORY_ABILITIES_COMPARE: MonsterAbilitiesData = {
  ...STORY_ABILITIES,
  comparePeriod: COMPARE_PERIOD,
  compareRows: [
    {
      ...STORY_ABILITIES.rows[0],
      casts: 1204,
      hits: 376,
      useShare: 46.8,
      damageShare: 88.4,
      hitRate: 31.2,
      hitRateNormal: 30.4,
      damagePerHit: 7.1,
      damagePerHitNormal: 7.8,
    },
    {
      ...STORY_ABILITIES.rows[1],
      casts: 1368,
      hits: 56,
      useShare: 53.2,
      damageShare: 11.6,
      hitRate: 4.1,
      hitRateNormal: 30.4,
      damagePerHit: 5.3,
      damagePerHitNormal: 7.8,
    },
  ],
};

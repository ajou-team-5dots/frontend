// The two periods a screen opens on when its URL has no period value (발표용 결정 12/15, 11/17
// 패치 전후): A = 11/18 – 11/29 and B = 11/05 – 11/16, 12 days each, with the patch day 11/17
// between them (Notion 「데이터 분석 파트」 11/17 패치 전후). Plain module: the server reads the
// URL with it (period.ts) and the screens explain it (계산 방법).

export const DEFAULT_VIEW = { from: '2026-11-18', to: '2026-11-29', days: 12 } as const;
export const DEFAULT_COMPARE = { from: '2026-11-05', to: '2026-11-16', days: 12 } as const;

/** The patch the default pair is split around (MM/DD). */
export const DEFAULT_SPLIT_DAY = '11/17';

import { describe, expect, it } from 'vitest';

import { drawnMedianSources, type InlineTableBarRow } from './inline-table-bar';

// #106: where the medians of the attack table's drawn lines come from. The table's "*" and the
// section's footnote both read drawnMedianSources (#107 review).

const row = (over: Partial<InlineTableBarRow> = {}): InlineTableBarRow => ({
  key: 'melee',
  label: '근접 공격',
  casts: 1539,
  hits: 441,
  useShare: 49.3,
  damageShare: 91.3,
  hitRate: 28.7,
  hitRateNormal: 28.9,
  damagePerHit: 6.6,
  damagePerHitNormal: 7.4,
  normalFromAllKinds: false,
  ...over,
});

const SAME = [row(), row({ key: 'blink', label: '순간이동 공격' })];

describe('drawnMedianSources (공격 표 중앙값 출처)', () => {
  it('tells same kind, every kind and mixed apart over A and matched B lines', () => {
    expect(drawnMedianSources(SAME)).toBe('same');
    const all = SAME.map((r) => ({ ...r, normalFromAllKinds: true }));
    expect(drawnMedianSources(all, all)).toBe('all');
    // A same kind, the matched B line of the first ability every kind: mixed.
    expect(drawnMedianSources(SAME, [all[0], SAME[1]])).toBe('mixed');
  });

  it('skips a B row whose ability does not match its A row (the table does not draw it)', () => {
    // Before #107's review the footnote read every B row: this every-kind B row (another ability)
    // made a same-kind table "mixed" and the footnote explained a "*" no cell had.
    const stray = row({ key: 'other', label: '다른 기술', normalFromAllKinds: true });
    expect(drawnMedianSources(SAME, [stray, SAME[1]])).toBe('same');
  });

  it('is none without A rows (the empty state) or without a median shown', () => {
    expect(drawnMedianSources([], [row({ normalFromAllKinds: true })])).toBe('none');
    expect(drawnMedianSources([row({ hitRateNormal: null, damagePerHitNormal: null })])).toBe(
      'none',
    );
  });
});

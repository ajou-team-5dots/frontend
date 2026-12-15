import type { MonsterCheckChange } from '@/components/display/monster-check-row';

// Number and change text of the 몬스터별 점검 table. Plain module so the signs, the rounding and
// the missing values are unit tested (monster-change.test.ts).

/** A number in the column's digits ("110.4", "0.00"), null as is (the cell reads "–"). */
export const fixed = (digits: number) => (value: number | null) =>
  value == null
    ? null
    : value.toLocaleString('ko-KR', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });

/**
 * A − B in the column's own digits (Figma 1441:8533: "+24.6", "−0.22", "+31"): increase-3 above
 * 0, decrease-3 below, text/secondary for 0 as it rounds (−0 included) or when either side is
 * missing ("–"); faint when B has under 30 encounters.
 */
export const change =
  (digits: number) =>
  (a: number | null, b: number | null, lowSample = false): MonsterCheckChange => {
    if (a == null || b == null) return { text: '–', tone: 'none', lowSample };
    const diff = Number((a - b).toFixed(digits));
    const text = fixed(digits)(Math.abs(diff)) ?? '';
    if (diff > 0) return { text: `+${text}`, tone: 'increase', lowSample };
    if (diff < 0) return { text: `−${text}`, tone: 'decrease', lowSample };
    return { text, tone: 'none', lowSample };
  };

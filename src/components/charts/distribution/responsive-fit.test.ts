import { describe, expect, it } from 'vitest';

import { binLines } from './grouped-histogram';
import { periodTracks, wideTracks, type InlineTableBarRow } from './inline-table-bar';
import { scaleLabelShifts } from './range-dot';

// #89: the fits that make the charts give way on narrow screens keep Figma's numbers at 1920.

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
  ...over,
});

describe('periodTracks (기간 비교 표 속 미니 막대)', () => {
  it('keeps Figma at 1602: columns 547 · 353 · 349, every track 170', () => {
    const tracks = periodTracks(1602, [row(), row({ key: 'blink', hitRate: 3.4 })]);
    expect(tracks.columns?.map((width) => Math.round(width))).toEqual([547, 353, 349]);
    expect([tracks.shareTrack, tracks.hitTrack, tracks.damageTrack]).toEqual([170, 170, 170]);
  });

  it('keeps 170 at 1602 with medians of every kind and a note (#97: those wrap instead)', () => {
    const tracks = periodTracks(1602, [
      row({ normalFromAllKinds: true }),
      row({ key: 'blink', hits: 25, normalFromAllKinds: true }),
    ]);
    expect([tracks.shareTrack, tracks.hitTrack, tracks.damageTrack]).toEqual([170, 170, 170]);
  });

  it('gives way on the 1280 table (962): the columns share what is left, the tracks shrink', () => {
    const tracks = periodTracks(962, [row(), row({ key: 'blink', hits: 25 })]);
    const [share, hit, damage] = tracks.columns ?? [0, 0, 0];
    expect(share + hit + damage).toBeCloseTo(962 - 353, 6);
    [tracks.shareTrack, tracks.hitTrack, tracks.damageTrack].forEach((track) => {
      expect(track).toBeLessThan(170);
      expect(track).toBeGreaterThanOrEqual(40);
    });
    // Two share boxes side by side, each its track, 8 and the 60 value box.
    expect(tracks.shareTrack + 8 + 60).toBeLessThanOrEqual(share / 2);
  });

  it('draws Figma before the table is measured', () => {
    expect(periodTracks(0)).toEqual({ shareTrack: 170, hitTrack: 170, damageTrack: 170 });
  });
});

describe('wideTracks (B 없는 넓은 표)', () => {
  it('keeps Figma at 1602: pair 353, rate 192', () => {
    expect(wideTracks(1602, [row()])).toEqual({ pair: 353, rate: 192 });
    expect(wideTracks(0)).toEqual({ pair: 353, rate: 192 });
  });

  it('fits the rate track to the narrower rate column (damage, the rest) on 1280', () => {
    const { rate } = wideTracks(962, [row({ hits: 25 })]);
    const damageColumn = 962 * (1 - 2 / 9 - 17 / 50 - 2 / 9);
    expect(rate + 12).toBeLessThan(damageColumn);
  });
});

describe('scaleLabelShifts (범위 점 최소 · 최대)', () => {
  it('leaves labels that fit under the band (Figma)', () => {
    expect(scaleLabelShifts(600, 100, 500, '최소 10.3회/일', '최대 57.0회/일')).toEqual({
      min: 0,
      max: 0,
    });
  });

  it('moves the min label left of the max one on a short band (98.2–100.0)', () => {
    const { min, max } = scaleLabelShifts(600, 580, 600, '최소 98.2%', '최대 100.0%');
    expect(min).toBeLessThan(0);
    expect(max).toBe(0);
  });

  it('stops the min label at the left edge and moves the max label right, within the plot', () => {
    const { min, max } = scaleLabelShifts(600, 0, 0, '최소 0.00회', '최대 0.00회');
    expect(min).toBe(0);
    expect(max).toBeGreaterThan(0);
    // A 60 plot: the max label ends at most at the plot's right edge.
    const narrow = scaleLabelShifts(60, 0, 0, '최소 0.00회', '최대 0.00회');
    expect(narrow.max).toBe(60);
  });
});

describe('binLines (히스토그램 구간 이름 두 줄)', () => {
  it('breaks at the space or after the dash', () => {
    expect(binLines('60초 초과')).toEqual(['60초', '초과']);
    expect(binLines('1초 미만')).toEqual(['1초', '미만']);
    expect(binLines('20–30초')).toEqual(['20–', '30초']);
    expect(binLines('10초')).toEqual(['10초']);
  });
});

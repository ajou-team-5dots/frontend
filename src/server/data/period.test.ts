import { describe, expect, it } from 'vitest';

import type { CatalogResponse } from '@/types/screen-api';

import catalogFixture from './__fixtures__/catalog.json';
import {
  defaultCompare,
  difficultyQuerySchema,
  periodQuerySchema,
  resolveOverviewPeriod,
} from './period';

const catalog = catalogFixture as CatalogResponse;
const { dates } = catalog;

describe('resolveOverviewPeriod', () => {
  it('opens a URL without any period value on the demo pair (11/18–24 against 11/10–16)', () => {
    // 발표용 결정(12/15): B is a picked one, so every card asks the backend for it.
    expect(resolveOverviewPeriod({}, dates)).toEqual({
      view: { from: '2026-11-18', to: '2026-11-24', days: 7 },
      compare: { from: '2026-11-10', to: '2026-11-16', days: 7 },
      compareShown: { from: '2026-11-10', to: '2026-11-16', days: 7 },
    });
    // Empty values count as missing (the last 7 days would end on 11/29 instead).
    expect(resolveOverviewPeriod({ to: '', days: [] }, dates)).toEqual(
      resolveOverviewPeriod({}, dates),
    );
  });

  it('opens on the demo pair when the URL holds only other values (e.g. a stage)', () => {
    expect(resolveOverviewPeriod({ stage: '3' }, dates)).toEqual(resolveOverviewPeriod({}, dates));
    expect(resolveOverviewPeriod({ stage: '3' }, dates).compare).toEqual({
      from: '2026-11-10',
      to: '2026-11-16',
      days: 7,
    });
  });

  it('uses the usual rules when the URL holds a compare value alone', () => {
    // compareTo without compareDays: not the demo pair, A the last 7 days, no picked B.
    const state = resolveOverviewPeriod({ compareTo: '2026-11-16' }, dates);
    expect(state.view).toEqual({ from: '2026-11-23', to: '2026-11-29', days: 7 });
    expect(state.compare).toBeNull();
  });

  it('keeps the days right before A when the URL has A but no B', () => {
    // The demo A alone: B is 11/11–17 (the patch day included), not the demo B.
    expect(resolveOverviewPeriod({ to: '2026-11-24', days: '7' }, dates)).toEqual({
      view: { from: '2026-11-18', to: '2026-11-24', days: 7 },
      compare: null,
      compareShown: { from: '2026-11-11', to: '2026-11-17', days: 7 },
    });
    expect(resolveOverviewPeriod({ to: '2026-11-29' }, dates).view.days).toBe(7);
  });

  it('uses the usual rules once any period value is in the URL', () => {
    // A B with other days than A falls back to the days right before A.
    const broken = resolveOverviewPeriod(
      { to: '2026-11-24', days: '7', compareTo: '2026-11-16', compareDays: '5' },
      dates,
    );
    expect(broken.compare).toBeNull();
    expect(broken.compareShown).toEqual({ from: '2026-11-11', to: '2026-11-17', days: 7 });
  });

  it('moves the demo pair to the data edge when the data ends earlier', () => {
    // Data up to 11/20: A is 11/14–20; B 11/10–16 overlaps it, so B is the 7 days before A.
    const end = dates.list.indexOf('2026-11-20');
    const shorter = { ...dates, to: '2026-11-20', list: dates.list.slice(0, end + 1) };
    expect(resolveOverviewPeriod({}, shorter)).toEqual({
      view: { from: '2026-11-14', to: '2026-11-20', days: 7 },
      compare: null,
      compareShown: { from: '2026-11-07', to: '2026-11-13', days: 7 },
    });
    // Data from 11/12 only: B 11/10–16 and the 7 days before A (11/11–17) both start too early.
    const start = dates.list.indexOf('2026-11-12');
    const later = { ...dates, from: '2026-11-12', list: dates.list.slice(start) };
    expect(resolveOverviewPeriod({}, later)).toEqual({
      view: { from: '2026-11-18', to: '2026-11-24', days: 7 },
      compare: null,
      compareShown: null,
    });
  });

  it('keeps a valid period from the URL', () => {
    expect(resolveOverviewPeriod({ to: '2026-11-22', days: '14' }, dates).view).toEqual({
      from: '2026-11-09',
      to: '2026-11-22',
      days: 14,
    });
  });

  it('moves dates outside the data to its edge and cuts at the first day', () => {
    expect(resolveOverviewPeriod({ to: '2027-01-01', days: '3' }, dates).view.to).toBe(
      '2026-11-29',
    );
    expect(resolveOverviewPeriod({ to: '2026-10-13', days: '30' }, dates).view).toEqual({
      from: '2026-10-12',
      to: '2026-10-13',
      days: 2,
    });
    expect(resolveOverviewPeriod({ to: '2020-01-01', days: '7' }, dates).view.to).toBe(
      '2026-10-12',
    );
  });

  it('drops malformed values (backend rules: digits only, 1–400)', () => {
    ['0x10', '1e2', ' 7', '0', '401', '-3'].forEach((days) => {
      expect(resolveOverviewPeriod({ days }, dates).view.days).toBe(7);
    });
    expect(resolveOverviewPeriod({ to: '2026-11-00' }, dates).view.to).toBe('2026-11-29');
    expect(resolveOverviewPeriod({ to: ['2026-11-20', '2026-11-21'] }, dates).view.to).toBe(
      '2026-11-20',
    );
  });

  it('uses a compare period only when both values are valid', () => {
    expect(
      resolveOverviewPeriod({ compareTo: '2026-11-08', compareDays: '7' }, dates).compare,
    ).toEqual({ from: '2026-11-02', to: '2026-11-08', days: 7 });
    expect(resolveOverviewPeriod({ compareTo: '2026-11-08' }, dates).compare).toBeNull();
    expect(
      resolveOverviewPeriod({ compareTo: '2026-11-08', compareDays: 'x' }, dates).compare,
    ).toBeNull();
  });

  it('drops a malformed compareDays (backend rules: digits only, 1–400) or a lone one', () => {
    ['0x10', '1e2', '401', '0', ' 7', '-7'].forEach((compareDays) => {
      expect(
        resolveOverviewPeriod({ compareTo: '2026-11-08', compareDays }, dates).compare,
      ).toBeNull();
    });
    // compareDays without compareTo (and the other way round) is a 400: dropped.
    const lone = resolveOverviewPeriod({ compareDays: '7' }, dates);
    expect(lone.compare).toBeNull();
    expect(lone.compareShown).toEqual({ from: '2026-11-16', to: '2026-11-22', days: 7 });
  });

  it('gives no picked compare period when the view is cut at the first day', () => {
    // to=10-14 days=7 is cut to 10-12 – 10-14 (3 days): nothing with data comes before it.
    const view = { to: '2026-10-14', days: '7' };
    ['7', '3'].forEach((compareDays) => {
      const state = resolveOverviewPeriod({ ...view, compareTo: '2026-10-11', compareDays }, dates);
      expect(state.view).toEqual({ from: '2026-10-12', to: '2026-10-14', days: 3 });
      expect(state.compare).toBeNull();
      expect(state.compareShown).toBeNull();
    });
    // A picked compare period of the asked 7 days no longer has the cut view's 3 days.
    expect(
      resolveOverviewPeriod(
        { to: '2026-10-21', days: '3', compareTo: '2026-10-14', compareDays: '7' },
        dates,
      ).compare,
    ).toBeNull();
  });

  it('falls back to the default compare period instead of moving compareTo', () => {
    // Not a day (2026-11-00), in the future (past the data, 2026-12-15) or before the data: moving
    // it to the edge would compare other days than the ones asked for.
    ['2026-11-00', '2026-12-15', '2026-10-01'].forEach((compareTo) => {
      const state = resolveOverviewPeriod({ compareTo, compareDays: '7' }, dates);
      expect(state.compare).toBeNull();
      expect(state.compareShown).toEqual({ from: '2026-11-16', to: '2026-11-22', days: 7 });
    });
  });

  it('needs the same number of days as the view', () => {
    const view = { to: '2026-11-29', days: '7' };
    expect(
      resolveOverviewPeriod({ ...view, compareTo: '2026-11-15', compareDays: '3' }, dates).compare,
    ).toBeNull();
    expect(
      resolveOverviewPeriod({ ...view, compareTo: '2026-11-15', compareDays: '14' }, dates).compare,
    ).toBeNull();
    // Cut at the first day (2026-10-12): 4 days, not 7.
    expect(
      resolveOverviewPeriod({ ...view, compareTo: '2026-10-15', compareDays: '7' }, dates).compare,
    ).toBeNull();
    expect(
      resolveOverviewPeriod({ ...view, compareTo: '2026-10-18', compareDays: '7' }, dates).compare,
    ).toEqual({ from: '2026-10-12', to: '2026-10-18', days: 7 });
  });

  it('drops a compare period that overlaps the view or comes after it', () => {
    const view = { to: '2026-11-22', days: '7' };
    // Overlap at the end or at the start of the view.
    expect(
      resolveOverviewPeriod({ ...view, compareTo: '2026-11-18', compareDays: '7' }, dates).compare,
    ).toBeNull();
    expect(
      resolveOverviewPeriod({ ...view, compareTo: '2026-11-25', compareDays: '7' }, dates).compare,
    ).toBeNull();
    // After the view, inside the data: not before A, so the default (the backend rule).
    expect(
      resolveOverviewPeriod({ ...view, compareTo: '2026-11-29', compareDays: '7' }, dates).compare,
    ).toBeNull();
    // Ends on the view's first day.
    expect(
      resolveOverviewPeriod({ ...view, compareTo: '2026-11-16', compareDays: '7' }, dates).compare,
    ).toBeNull();
    // Ends the day before the view starts.
    expect(
      resolveOverviewPeriod({ ...view, compareTo: '2026-11-15', compareDays: '7' }, dates).compare,
    ).toEqual({ from: '2026-11-09', to: '2026-11-15', days: 7 });
  });

  it('goes back to the days right before the view when a new view breaks the compare period', () => {
    const compare = { compareTo: '2026-11-15', compareDays: '7' };
    // A moved back over B: overlap, so B becomes the 7 days before the new A.
    expect(resolveOverviewPeriod({ to: '2026-11-17', days: '7', ...compare }, dates)).toEqual({
      view: { from: '2026-11-11', to: '2026-11-17', days: 7 },
      compare: null,
      compareShown: { from: '2026-11-04', to: '2026-11-10', days: 7 },
    });
    // A made longer: B no longer has A's days.
    expect(
      resolveOverviewPeriod({ to: '2026-11-29', days: '14', ...compare }, dates).compareShown,
    ).toEqual({ from: '2026-11-02', to: '2026-11-15', days: 14 });
  });
});

describe('defaultCompare', () => {
  it('is the same number of days right before the view', () => {
    const view = { from: '2026-11-23', to: '2026-11-29', days: 7 };
    expect(defaultCompare(view, dates)).toEqual({ from: '2026-11-16', to: '2026-11-22', days: 7 });
    // Exactly 7 days of data before 10-19.
    expect(defaultCompare({ from: '2026-10-19', to: '2026-10-25', days: 7 }, dates)).toEqual({
      from: '2026-10-12',
      to: '2026-10-18',
      days: 7,
    });
  });

  it('is null (비교 기간 없음) when those days do not all have data, never cut shorter', () => {
    expect(defaultCompare({ from: '2026-10-15', to: '2026-10-21', days: 7 }, dates)).toBeNull();
    expect(defaultCompare({ from: '2026-10-12', to: '2026-10-18', days: 7 }, dates)).toBeNull();
    expect(resolveOverviewPeriod({ to: '2026-10-13', days: '30' }, dates).compareShown).toBeNull();
  });

  it('is what a broken URL compare period falls back to, or null when that is not possible', () => {
    const state = resolveOverviewPeriod(
      { to: '2026-10-21', days: '7', compareTo: '2026-11-01', compareDays: '7' },
      dates,
    );
    expect(state).toEqual({
      view: { from: '2026-10-15', to: '2026-10-21', days: 7 },
      compare: null,
      compareShown: null,
    });
  });
});

describe('query schemas', () => {
  it('accept what the backend accepts', () => {
    expect(
      periodQuerySchema.safeParse({ to: '2026-11-29', days: 7, v: '77487209d06a' }).success,
    ).toBe(true);
    expect(periodQuerySchema.safeParse({ to: '11/29', days: 7 }).success).toBe(false);
    expect(periodQuerySchema.safeParse({ to: '2026-11-29', days: 0 }).success).toBe(false);
    expect(periodQuerySchema.safeParse({ to: '2026-11-29', days: 7, v: 'XYZ' }).success).toBe(
      false,
    );
  });

  it('need compareTo and compareDays together', () => {
    const base = { to: '2026-11-29', days: 7 };
    expect(difficultyQuerySchema.safeParse(base).success).toBe(true);
    expect(
      difficultyQuerySchema.safeParse({ ...base, compareTo: '2026-11-08', compareDays: 7 }).success,
    ).toBe(true);
    expect(difficultyQuerySchema.safeParse({ ...base, compareTo: '2026-11-08' }).success).toBe(
      false,
    );
  });
});

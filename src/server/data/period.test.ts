import { describe, expect, it } from 'vitest';

import type { CatalogResponse } from '@/types/screen-api';

import catalogFixture from './__fixtures__/catalog.json';
import { difficultyQuerySchema, periodQuerySchema, resolveOverviewPeriod } from './period';

const catalog = catalogFixture as CatalogResponse;
const { dates } = catalog;

describe('resolveOverviewPeriod', () => {
  it('defaults to the last 7 days of data and the default compare period', () => {
    expect(resolveOverviewPeriod({}, dates)).toEqual({
      view: { from: '2026-11-23', to: '2026-11-29', days: 7 },
      compare: null,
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

  it('falls back to the default compare period instead of moving compareTo', () => {
    // Not a day (2026-11-00) or past the data (2026-12-15): moving it to the last day would
    // compare the view with itself (every cell 0.0%).
    ['2026-11-00', '2026-12-15', '2026-10-01'].forEach((compareTo) => {
      expect(resolveOverviewPeriod({ compareTo, compareDays: '7' }, dates).compare).toBeNull();
    });
  });

  it('drops a compare period that overlaps the view', () => {
    const view = { to: '2026-11-29', days: '7' };
    expect(
      resolveOverviewPeriod({ ...view, compareTo: '2026-11-25', compareDays: '3' }, dates).compare,
    ).toBeNull();
    expect(
      resolveOverviewPeriod({ ...view, compareTo: '2026-11-23', compareDays: '7' }, dates).compare,
    ).toBeNull();
    expect(
      resolveOverviewPeriod({ ...view, compareTo: '2026-11-22', compareDays: '7' }, dates).compare,
    ).toEqual({ from: '2026-11-16', to: '2026-11-22', days: 7 });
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

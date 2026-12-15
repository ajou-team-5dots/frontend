'use client';

import { ACTIVITY_SERIES, inkFor, vizTextClass } from '@/components/charts/parts/chart-config';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTrigger,
} from '@/components/display/dialog';
import { InfoTrigger } from '@/components/display/info-trigger';
import { cn } from '@/lib/utils';

// The run types as the database classifies runs (views/refresh/37_runs.sql; analysis H2_A.py
// rtype lo=1/3, hi=2/3, mn=60; user decision 12/15): r = 전투 ÷ (전투 + 채굴), 수집 위주 r < 1/3,
// 섞임 1/3 ≤ r ≤ 2/3, 전투 위주 r > 2/3, and a run with under 60 seconds of both is a short run.
// Figma 1061:7655 draws 40 / 60% and 「혼합」; the values and the name follow the analysis.
/** The run types, their labels and colors from ACTIVITY_SERIES (the charts' own), and rules. */
const TYPES = [
  { ...ACTIVITY_SERIES.gather, rule: '수집 위주 · 전투 비중 1/3 미만(채굴 비중 2/3 초과)' },
  { ...ACTIVITY_SERIES.mixed, rule: '섞임 · 전투 비중 1/3 이상 2/3 이하' },
  { ...ACTIVITY_SERIES.combat, rule: '전투 위주 · 전투 비중 2/3 초과' },
].map((type) => ({
  ...type,
  // The series color as text, drawn as the fill with bg-current; the label ink on top of it.
  fill: cn(vizTextClass(type.color), 'bg-current'),
  ink: inkFor(type.color) === 'light' ? 'text-ak-text-on-action' : 'text-ak-text-primary',
}));

/** Scale ticks: 0, 1/3, 2/3 and the end, labels centered on the inner ones. */
const TICKS = [
  { label: '0%', tick: 'left-0', text: 'left-0' },
  { label: '33%', tick: 'left-1/3 -translate-x-1/2', text: 'left-1/3 -translate-x-1/2' },
  { label: '67%', tick: 'left-2/3 -translate-x-1/2', text: 'left-2/3 -translate-x-1/2' },
  { label: '100%', tick: 'right-0', text: 'right-0' },
] as const;

/**
 * Info Trigger "런 분류 기준" and its dialog (Figma 1061:7655, 574 wide: w-143.5): what a run is
 * and the 전투 비중 formula, a 100% bar cut at 1/3 and 2/3 with its ticks, one rule per type with
 * its swatch, then the short-run footnote, 16 apart. Shared by 메인 던전별 플레이 양상 and 던전
 * 상세 런별 전투·수집 행동 비중.
 */
export function RunTypeInfo() {
  return (
    <Dialog>
      <DialogTrigger render={<InfoTrigger label="런 분류 기준" />} />
      <DialogContent title="런 분류 기준" className="w-143.5">
        <div className="flex flex-col gap-ak-16 pt-ak-4">
          {/* The dialog's description (AK/Body/L here, no bottom padding: the gap spaces it). */}
          <DialogDescription className="pb-ak-0 text-ak-body-l whitespace-pre-line">
            {`던전 방문 1회를 1런으로 집계하고, 런마다 시간으로 유형을 나눕니다.
전투 비중 = 전투 시간 ÷ (전투 + 채굴 시간)`}
          </DialogDescription>
          <figure aria-label="전투 비중에 따른 런 유형" className="flex flex-col gap-ak-6">
            <figcaption className="text-ak-label-s-strong text-ak-text-secondary">
              전투 비중
            </figcaption>
            {/* Figma Bar: 32 high (space/32), three equal parts at 1/3 and 2/3. */}
            <div aria-hidden data-part="bar" className="flex h-ak-32">
              {TYPES.map((type) => (
                <span
                  key={type.label}
                  className={cn('flex flex-1 items-center justify-center', type.fill)}
                >
                  <span className={cn('text-ak-label-m-strong', type.ink)}>{type.label}</span>
                </span>
              ))}
            </div>
            {/* Figma Ticks: 22 high (h-5.5), 1×4 ticks, labels 4 below their top. */}
            <div aria-hidden className="relative h-5.5">
              {TICKS.map((tick) => (
                <span key={tick.label}>
                  <span
                    className={cn(
                      'absolute top-0 h-ak-4 w-(--ak-border-width-thin) bg-ak-viz-axis-baseline',
                      tick.tick,
                    )}
                  />
                  <span
                    className={cn(
                      'absolute top-ak-4 text-ak-caption whitespace-nowrap text-ak-text-secondary',
                      tick.text,
                    )}
                  >
                    {tick.label}
                  </span>
                </span>
              ))}
            </div>
          </figure>
          <ul className="flex flex-col gap-ak-8">
            {TYPES.map((type) => (
              <li key={type.label} className="flex items-center gap-ak-8">
                <span aria-hidden className={cn('size-ak-8 shrink-0 rounded-xs', type.fill)} />
                <span className="text-ak-label-l text-ak-text-primary">{type.rule}</span>
              </li>
            ))}
          </ul>
          <hr className="border-t-(length:--ak-border-width-thin) border-ak-border-subtle" />
          <p className="text-ak-body-m whitespace-pre-line text-ak-text-secondary">
            {`전투 + 채굴 시간이 1분 미만인 짧은 런은 어느 유형에도 넣지 않고 분류에서 뺍니다.
비율은 기간마다 런 수 합으로 계산합니다.
런 수는 일평균(런/일)으로 표시합니다.`}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

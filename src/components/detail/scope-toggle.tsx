'use client';

import { SegmentedControl } from '@/components/controls/segmented-control';
import type { Scope } from '@/types/screen-api';

/** Figma Segmented Control (290:106) hint on "전체 날짜". */
const ALL_DAYS_HINT =
  '데이터가 있는 모든 날짜로 이 섹션만 다시 계산합니다. 헤더의 조회 기간은 그대로입니다.';

const ITEMS = [
  { value: 'period', label: '조회 기간' },
  { value: 'all', label: '전체 날짜', hint: ALL_DAYS_HINT },
] as const;

interface ScopeToggleProps {
  value: Scope;
  onValueChange: (scope: Scope) => void;
  /** Accessible name; the visible caption is the section's actionLabel ("집계 기간"). */
  label?: string;
}

/**
 * Section toggle "조회 기간 | 전체 날짜" (Figma Segmented Control Items=2 with the hint): which
 * days this section adds up. The page keeps it in the URL (playersScope, outcomesScope …) and
 * calls only this section again.
 */
export function ScopeToggle({ value, onValueChange, label = '집계 기간' }: ScopeToggleProps) {
  return (
    <SegmentedControl
      label={label}
      items={ITEMS}
      value={value}
      onValueChange={(next) => onValueChange(next === 'all' ? 'all' : 'period')}
    />
  );
}

'use client';

import { useOptimistic } from 'react';

import { useSearchParamUpdate } from '@/hooks/use-search-param-update';
import type { Scope } from '@/types/screen-api';

/**
 * A section's 조회 기간 | 전체 날짜 toggle kept in the URL under its own name (playersScope …;
 * the default `period` is left out). `scope` is the picked value right away (optimistic) and the
 * server's once the section answers; `pending` is true until then.
 */
export function useSectionScope(param: string, current: Scope) {
  const [pending, update] = useSearchParamUpdate();
  const [scope, setOptimistic] = useOptimistic(current);
  const setScope = (next: Scope) =>
    update({ [param]: next === 'all' ? 'all' : undefined }, () => setOptimistic(next));
  return { pending, scope, setScope };
}

/** "조회 기간 7일" | "전체 날짜 49일" for footnotes. */
export const scopeText = (scope: Scope, days: number) =>
  `${scope === 'all' ? '전체 날짜' : '조회 기간'} ${days}일`;

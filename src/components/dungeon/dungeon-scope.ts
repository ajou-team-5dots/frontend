'use client';

import { useSearchParamUpdate } from '@/hooks/use-search-param-update';
import type { Scope } from '@/types/screen-api';

/**
 * A section's 조회 기간 | 전체 날짜 toggle kept in the URL under its own name (playersScope …;
 * the default `period` is left out). `pending` is true until the section's new values are in.
 */
export function useSectionScope(param: string) {
  const [pending, update] = useSearchParamUpdate();
  const setScope = (scope: Scope) => update({ [param]: scope === 'all' ? 'all' : undefined });
  return { pending, setScope };
}

/** "조회 기간 7일" | "전체 날짜 49일" for footnotes. */
export const scopeText = (scope: Scope, days: number) =>
  `${scope === 'all' ? '전체 날짜' : '조회 기간'} ${days}일`;

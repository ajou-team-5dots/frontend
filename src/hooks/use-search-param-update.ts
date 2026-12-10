'use client';

import { useEffect, useRef, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import {
  baseSearch,
  finishRequest,
  nextSearch,
  type SearchParamChange,
  settleSearch,
} from '@/lib/url-requests';

export type { SearchParamChange, SearchParamUpdate } from '@/lib/url-requests';

/**
 * Changes values in the page URL (router.replace, no scroll). The page reads the URL again and
 * calls only the cards whose arguments changed; `pending` stays true until the new values are in,
 * for the section's Status / 업데이트 중. Changes made in quick succession, from this control or
 * another on the page, all reach the URL (each builds on the last one asked for). `optimistic`
 * runs in the same transition, so a useOptimistic value set there shows at once and falls back
 * to the server's.
 */
export function useSearchParamUpdate(): [
  pending: boolean,
  update: (change: SearchParamChange, optimistic?: () => void) => void,
] {
  const router = useRouter();
  const pathname = usePathname();
  const current = useSearchParams().toString();
  const [pending, startTransition] = useTransition();

  useEffect(() => settleSearch(pathname, current), [pathname, current]);

  // This control's transition ended with the page showing what it last asked for, but the URL may
  // not have changed (on then off), so no settle ran: that request is done (see finishRequest).
  const last = useRef<{ pathname: string; search: string } | null>(null);
  useEffect(() => {
    if (pending || !last.current) return;
    if (last.current.pathname === pathname && last.current.search === current) {
      finishRequest(pathname, current);
    }
    last.current = null;
  }, [pending, pathname, current]);

  const update = (change: SearchParamChange, optimistic?: () => void) => {
    const search = nextSearch(pathname, baseSearch(pathname, current), change);
    last.current = { pathname, search };
    startTransition(() => {
      // e.g. a useOptimistic setter: the control shows the picked value until the page answers.
      optimistic?.();
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    });
  };
  return [pending, update];
}

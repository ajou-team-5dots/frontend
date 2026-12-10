'use client';

import { useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export type SearchParamUpdate = Readonly<Record<string, string | number | undefined>>;

/**
 * Changes values in the page URL (router.replace, no scroll). The page reads the URL again and
 * calls only the cards whose arguments changed; `pending` stays true until the new values are in,
 * for the section's Status / 업데이트 중. undefined removes a value. `optimistic` runs in the same
 * transition, so a useOptimistic value set there shows at once and falls back to the server's.
 */
export function useSearchParamUpdate(): [
  pending: boolean,
  update: (next: SearchParamUpdate, optimistic?: () => void) => void,
] {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const update = (next: SearchParamUpdate, optimistic?: () => void) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(next).forEach(([name, value]) => {
      if (value === undefined || value === '') params.delete(name);
      else params.set(name, String(value));
    });
    const search = params.toString();
    startTransition(() => {
      // e.g. a useOptimistic setter: the control shows the picked value until the page answers.
      optimistic?.();
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    });
  };
  return [pending, update];
}

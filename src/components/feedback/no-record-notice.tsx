'use client';

import { useState } from 'react';

import { Icon } from '@/components/foundation/icon';

interface NoRecordNoticeProps {
  /** One sentence, e.g. "비교할 이전 기간의 기록이 없습니다." */
  message: string;
}

/**
 * Figma No-record notice (메인 · 카드 2 비교 기록 없음 1073:18045): a strip under the card header
 * that says why every cell is "–". bg/surface-subtle, radius/md, 12 left · 4 right · 4 top and
 * bottom, gap 8: info 16 in status/warning, the message (AK/Caption text/primary), and a 28 close
 * button (close 16, icon/secondary) that hides it until the page is opened again.
 */
export function NoRecordNotice({ message }: NoRecordNoticeProps) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div
      role="status"
      data-slot="no-record-notice"
      className="flex w-full items-center gap-ak-8 rounded-md bg-ak-bg-surface-subtle py-ak-4 pr-ak-4 pl-ak-12"
    >
      <Icon name="info" className="shrink-0 text-ak-status-warning" />
      <p className="min-w-0 flex-1 text-ak-caption text-ak-text-primary">{message}</p>
      {/* Close 28 (Tailwind size-7: no token), radius/sm. */}
      <button
        type="button"
        aria-label="안내 닫기"
        onClick={() => setOpen(false)}
        className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ak-icon-secondary outline-hidden transition-colors duration-150 ease-out hover:bg-ak-action-secondary-hover focus-visible:shadow-ak-focus-ring motion-reduce:transition-none"
      >
        <Icon name="close" />
      </button>
    </div>
  );
}

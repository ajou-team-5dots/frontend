import type { ReactNode } from 'react';

import { Button } from '@/components/controls/button';
import { cn } from '@/lib/utils';

interface StatePanelProps {
  title: string;
  description: string;
  tone: 'default' | 'danger';
  role?: 'alert';
  children?: ReactNode;
}

/**
 * Figma 04.2 카드 콘텐츠 상태 Content panel: fills the card content area (the card keeps its
 * height), bg/surface-subtle, radius/md 8, padding 16, gap 8, centred. Title AK/Label/M-Strong,
 * description AK/Body/S text/secondary. No icon or illustration.
 */
function StatePanel({ title, description, tone, role, children }: StatePanelProps) {
  return (
    <div
      role={role}
      data-slot="state-panel"
      className="flex size-full flex-col items-center justify-center gap-ak-8 rounded-md bg-ak-bg-surface-subtle p-ak-16 text-center"
    >
      <p
        className={cn(
          'text-ak-label-m-strong',
          tone === 'danger' ? 'text-ak-text-danger' : 'text-ak-text-primary',
        )}
      >
        {title}
      </p>
      <p className="text-ak-body-s text-ak-text-secondary">{description}</p>
      {children}
    </div>
  );
}

interface EmptyStateProps {
  /** The situation. */
  title?: string;
  /** What to do next. */
  description?: string;
}

/**
 * Figma 빈 데이터 (306:1015): the card has no records for the period. Not drawn as 0: "no
 * record" and "0 times" mean different things. Title text/primary.
 */
export function EmptyState({
  title = '조회 기간에 기록이 없습니다',
  description = '조회 기간을 넓히거나 다른 던전 단계를 선택해 보세요.',
}: EmptyStateProps) {
  return <StatePanel title={title} description={description} tone="default" />;
}

interface ErrorStateProps {
  title?: string;
  description?: string;
  /** Figma 다시 시도 (Button Secondary). Without it the button is left out. */
  onRetry?: () => void;
}

/**
 * Figma 오류 (306:1043): the card's data failed to load. Title text/danger, then a Secondary
 * 다시 시도 button. Announced as an alert; only this card shows it, the others still render.
 *
 * Focus on retry: the button goes away when the card turns to its loading state, so in
 * `onRetry` move focus to the card content area (an element with `tabIndex={-1}` that stays),
 * or keyboard focus falls to the page body. See the story 다시 시도 뒤 초점.
 */
export function ErrorState({
  title = '데이터를 불러오지 못했습니다',
  description = '잠시 후 다시 시도하세요. 문제가 계속되면 데이터 허브 상태를 확인하세요.',
  onRetry,
}: ErrorStateProps) {
  return (
    <StatePanel title={title} description={description} tone="danger" role="alert">
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          다시 시도
        </Button>
      ) : null}
    </StatePanel>
  );
}

import type { ScreenApiError } from '@/server/data/screen-api';

import { OverviewCard } from './overview-card';

/** Card-sized message area, so a loading or failed card keeps its place in the grid. */
function CardMessage({ children, alert }: { children: string; alert?: boolean }) {
  return (
    <div className="flex flex-1 items-center justify-center py-ak-48">
      <p role={alert ? 'alert' : 'status'} className="text-ak-body-s text-ak-text-secondary">
        {children}
      </p>
    </div>
  );
}

/** What the card says for each failure; the status code is shown so it can be reported. */
export function describeScreenApiError(error: ScreenApiError): string {
  const code = error.status == null ? '' : ` (${error.status})`;
  switch (error.kind) {
    case 'unauthorized':
      return `API 키가 맞지 않아 데이터를 불러오지 못했습니다.${code}`;
    case 'unavailable':
      return `백엔드가 데이터를 준비하고 있습니다. ${
        error.retryAfter == null ? '잠시' : `${error.retryAfter}초`
      } 뒤 다시 시도하세요.${code}`;
    case 'bad-request':
      return `조회 조건이 올바르지 않습니다.${code}`;
    case 'not-found':
      return `데이터를 찾을 수 없습니다.${code}`;
    case 'network':
      return '백엔드에 연결하지 못했습니다. 잠시 뒤 다시 시도하세요.';
    case 'config':
      return '백엔드 주소나 API 키가 설정되지 않았습니다.';
    default:
      return `백엔드 오류로 데이터를 불러오지 못했습니다.${code}`;
  }
}

interface CardStateProps {
  title: string;
  className?: string;
}

/** Suspense fallback of one card. */
export function CardLoading({ title, className }: CardStateProps) {
  return (
    <OverviewCard title={title} className={className}>
      <CardMessage>불러오는 중…</CardMessage>
    </OverviewCard>
  );
}

/** A card whose call failed: the error stays inside this card; the others still render. */
export function CardError({ title, className, error }: CardStateProps & { error: ScreenApiError }) {
  return (
    <OverviewCard title={title} className={className}>
      <CardMessage alert>{describeScreenApiError(error)}</CardMessage>
    </OverviewCard>
  );
}

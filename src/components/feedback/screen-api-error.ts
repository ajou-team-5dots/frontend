import type { ScreenApiError } from '@/server/data/screen-api';

// Words for a failed screen API call, shared by every card and section error (메인 · 던전 · 몬스터).
// Plain module: server and client components both use it.

/** ErrorState description for each failure; the status code is shown so it can be reported. */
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
      return '백엔드에 연결하지 못했습니다. 잠시 후 다시 시도하세요.';
    case 'config':
      return '백엔드 주소나 API 키가 설정되지 않았습니다.';
    default:
      return `백엔드 오류로 데이터를 불러오지 못했습니다.${code}`;
  }
}

/** Failures a second try can fix (the others need a new key, query or setting). */
export const isRetryable = (error: ScreenApiError) =>
  error.kind === 'network' || error.kind === 'unavailable' || error.kind === 'server';

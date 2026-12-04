/** Default empty-state text (no Figma rule yet; issue #12 "확인 필요"). */
export const EMPTY_MESSAGE = '표시할 데이터가 없습니다.';

interface ChartEmptyProps {
  /** Same height as the plot it replaces, px. */
  height: number;
  message?: string;
}

/**
 * Empty state in place of a plot: the same height, a centered AK/Body/S text/secondary message.
 * The height comes from an invisible svg spacer (numbers only; no inline style or arbitrary class).
 */
export function ChartEmpty({ height, message = EMPTY_MESSAGE }: ChartEmptyProps) {
  return (
    <div className="flex items-center justify-center">
      <svg width={1} height={height} aria-hidden focusable="false" />
      <p className="text-ak-body-s text-ak-text-secondary">{message}</p>
    </div>
  );
}

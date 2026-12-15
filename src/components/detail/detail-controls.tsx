import type { ReactNode } from 'react';

interface DetailControlsProps {
  /** The page's conditions, then the Calendar Button (always last, at the right end). */
  children: ReactNode;
}

/**
 * Figma Detail Controls (1433:9580): the conditions that apply to the whole detail page, at the
 * right end of the Anchor bar, 12 apart and centered. Dungeon: 조건 초기화 (Button Ghost), 던전
 * 단계, Calendar Button. Monster: 집계 범위, Calendar Button.
 */
export function DetailControls({ children }: DetailControlsProps) {
  return <div className="flex items-center gap-ak-12">{children}</div>;
}

interface DetailControlFieldProps {
  /** Caption left of the control (AK/Label/XS-Strong text/secondary), e.g. "던전 단계". */
  label: string;
  /** One control, 36 high. Give it the same accessible name as the caption. */
  children: ReactNode;
}

/** Figma Field · 던전 단계 / 집계 범위 (1433:9440): the caption, 8, the control, in one row. */
export function DetailControlField({ label, children }: DetailControlFieldProps) {
  return (
    <div className="flex items-center gap-ak-8">
      <span className="text-ak-label-xs-strong whitespace-nowrap text-ak-text-secondary">
        {label}
      </span>
      {children}
    </div>
  );
}

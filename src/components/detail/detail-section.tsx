import type { ReactNode, Ref } from 'react';

import { CardFootnote } from '@/components/display/card-footnote';
import { CardHeader } from '@/components/display/card-header';
import { cn } from '@/lib/utils';

/**
 * A caption + control pair (Figma Field / Toggle row): AK/Label/XS-Strong text/secondary, as in
 * 던전 Field · 지도 단계 (1043:15827) and 몬스터 Field · 비교 집단 (1043:13698).
 */
export interface DetailSectionControl {
  /** Caption, e.g. "비교 집단". */
  label: string;
  /** One control, 36 high (a Segmented Control). Give it the same accessible name. */
  control: ReactNode;
}

interface DetailSectionToggleRowProps extends DetailSectionControl {
  /** Status / 업데이트 중, 8 left of the caption, while the charts under the row reload. */
  status?: ReactNode;
}

/**
 * Figma Toggle row: a 1px solid border/subtle divider, 16, then the caption (with an optional
 * status 8 before it) on the left and the control on the right. DetailSection's `toggleRow` puts
 * it at the top of the body; put it among the children when it sits between charts (몬스터 상세
 * S1 309:268: chart → toggle row → two charts).
 */
export function DetailSectionToggleRow({ label, control, status }: DetailSectionToggleRowProps) {
  return (
    <div data-slot="detail-section-toggle-row" className="flex flex-col gap-ak-16">
      <hr className="border-t-(length:--ak-border-width-thin) border-ak-border-subtle" />
      <div className="flex items-center justify-between gap-ak-16">
        <div className="flex items-center gap-ak-8">
          {status}
          <span className="text-ak-label-xs-strong whitespace-nowrap text-ak-text-secondary">
            {label}
          </span>
        </div>
        {control}
      </div>
    </div>
  );
}

interface DetailSectionProps {
  /** Anchor id, the target of the page's Anchor Tab (e.g. "flow"). */
  id?: string;
  /** Figma Card Header Title (AK/Title/Card). */
  title: string;
  /** Figma Card Header Subtitle: the section's question. */
  subtitle?: ReactNode;
  /**
   * Header Action group, right of the title, centered on the 36 title line (Figma Card Header
   * Action=Segmented), e.g. 비교 집단 · 플레이어 조건. The sections' 조회 기간 | 전체 날짜 toggle is
   * gone (Figma 309:101 · 309:209): every section adds up the view period.
   */
  action?: ReactNode;
  /** Figma Show action label: caption 8 left of `action`, e.g. "비교 집단". */
  actionLabel?: string;
  /**
   * Left of the caption, 8 apart: Status / 업데이트 중 while this section reloads after one of its
   * own controls changed (Figma 1113:9761).
   */
  status?: ReactNode;
  /**
   * Plain text at the right end of the header instead of an action (Figma Action=None + text),
   * e.g. "조회 기간(11.23 – 11.29) 중 패치 없음" (AK/Body/S text/secondary).
   */
  aside?: ReactNode;
  /**
   * Figma Toggle row at the top of the body (no toggle in the header): a 1px solid divider, 16,
   * then the caption on the left and the control on the right.
   */
  toggleRow?: DetailSectionToggleRowProps;
  /** Figma Field as the body's first line: caption, 6, control (e.g. 비교 집단 Segmented). */
  field?: DetailSectionControl;
  /**
   * A strip right under the header, before the toggle row and field: the No-record notice when
   * the compare period B has no record (Figma 비교 기록 없음 1073:18033).
   */
  notice?: ReactNode;
  /** Figma Card Footnote text at the bottom. */
  footnote?: ReactNode;
  /** The body is loading again (a control of this section changed). */
  busy?: boolean;
  /** The body, focusable from script (ErrorState 다시 시도 moves focus here). */
  contentRef?: Ref<HTMLDivElement>;
  /** Placement in the page (grid span, min-height). */
  className?: string;
  children: ReactNode;
}

/**
 * Figma "Section · …" frame of the detail pages (던전 상세 309:101, 몬스터 상세 309:209): one
 * analysis section in a box (bg/surface, 1px border/subtle, radius/lg, 20 inside) with 20 between
 * the header, the body and the footnote, wider than Card's 16. The header is a Card Header with
 * an optional Action group (status · caption · control) or a text on the right. Nothing is
 * clipped, so a Segmented Control hint can draw outside the header (Figma clipsContent=false).
 */
export function DetailSection({
  id,
  title,
  subtitle,
  action,
  actionLabel,
  status,
  aside,
  toggleRow,
  field,
  notice,
  footnote,
  busy,
  contentRef,
  className,
  children,
}: DetailSectionProps) {
  const hasGroup = Boolean(action || status || aside);
  return (
    <section
      id={id}
      aria-label={title}
      data-slot="detail-section"
      className={cn(
        'flex min-w-0 flex-col gap-ak-20 rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface p-ak-20',
        className,
      )}
    >
      <div className="flex items-start gap-ak-16">
        <div className="min-w-0 flex-1">
          <CardHeader title={title} subtitle={subtitle} />
        </div>
        {hasGroup ? (
          <div
            data-slot="detail-section-action"
            className="flex h-(--ak-size-control-md) shrink-0 items-center gap-ak-8"
          >
            {status}
            {actionLabel && action ? (
              <span className="text-ak-label-xs-strong whitespace-nowrap text-ak-text-secondary">
                {actionLabel}
              </span>
            ) : null}
            {action}
            {aside ? (
              <span className="text-ak-body-s whitespace-nowrap text-ak-text-secondary">
                {aside}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
      <div
        ref={contentRef}
        tabIndex={contentRef ? -1 : undefined}
        aria-busy={busy || undefined}
        className="flex min-w-0 flex-1 flex-col gap-ak-20 outline-hidden"
      >
        {notice}
        {toggleRow ? <DetailSectionToggleRow {...toggleRow} /> : null}
        {field ? (
          <div data-slot="detail-section-field" className="flex flex-col items-start gap-ak-6">
            <span className="text-ak-label-xs-strong whitespace-nowrap text-ak-text-secondary">
              {field.label}
            </span>
            {field.control}
          </div>
        ) : null}
        {children}
      </div>
      {footnote ? <CardFootnote>{footnote}</CardFootnote> : null}
    </section>
  );
}

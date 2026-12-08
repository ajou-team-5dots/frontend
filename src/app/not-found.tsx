import { EmptyState } from '@/components/feedback/state-panel';
import { PageHeader } from '@/components/layout/page-header';
import { TextLink } from '@/components/layout/text-link';

// Our own 404, inside the root layout (sidebar and the app's background). Without it Next's
// default 404 adds a <style> that paints body #fff / #000 (OS dark mode) outside the CSS layers;
// that tag stays after a client-side move to another page and beats bg-ak-bg-canvas.
// Figma has no 404 frame: the page title, the empty-state panel (Figma 빈 데이터 306:1015) and
// a Text Link back to the overview, tokens only.

/** Figma 카드 내용 높이 (302) for the panel, so the page is not a thin strip. */
const PANEL_HEIGHT = 302;

export default function NotFound() {
  return (
    <main className="flex min-h-dvh min-w-0 flex-1 flex-col gap-ak-24 px-ak-16 pt-ak-24 pb-ak-40">
      <div className="pt-ak-4">
        <PageHeader title="페이지를 찾을 수 없습니다" />
      </div>
      <div className="flex flex-col items-start gap-ak-12">
        <EmptyState
          title="페이지를 찾을 수 없습니다"
          description="주소가 바뀌었거나 없는 화면입니다. 전체 대시보드에서 다시 찾아 보세요."
          height={PANEL_HEIGHT}
        />
        <TextLink label="전체 대시보드로" href="/" />
      </div>
    </main>
  );
}

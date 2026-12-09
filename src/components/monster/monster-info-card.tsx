import { InfoColumn } from '@/components/display/info-column';
import type { MonsterInfoData } from '@/server/data/monster-transform';

interface MonsterInfoCardProps {
  data: MonsterInfoData;
}

/**
 * Figma Monster info (309:244): an image slot and three Info Columns (역할 · 등급, 드롭 아이템, 등장
 * 던전), 32 apart, in a box like a Card (bg/surface, 1px border/subtle, radius/lg, 20 inside).
 * The image is a dashed placeholder (no monster images yet). A column's panel floats over the
 * KPI row below, so nothing here clips.
 */
export function MonsterInfoCard({ data }: MonsterInfoCardProps) {
  return (
    <section
      aria-label="몬스터 정보"
      className="flex items-center gap-ak-32 rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface p-ak-20"
    >
      {/* Figma 309:245: 120 square, bg/surface-subtle, dashed border/subtle, radius 8. */}
      <div className="flex size-30 shrink-0 items-center justify-center rounded-md border-(length:--ak-border-width-thin) border-dashed border-ak-border-subtle bg-ak-bg-surface-subtle">
        <span className="text-ak-caption text-ak-text-secondary">몬스터 이미지</span>
      </div>
      <div className="min-w-0 flex-1">
        <InfoColumn
          label="역할 · 등급"
          value={data.roleGrade}
          linkLabel="HP · 공격력 등 백과 보기"
          columns={['항목', '백과 값']}
          rows={data.codexRows}
        />
      </div>
      <div className="min-w-0 flex-1">
        <InfoColumn
          label="드롭 아이템"
          value={data.dropSummary}
          linkLabel={
            data.dropRows.length > 0
              ? `아이템 ${data.dropRows.length}종 · 처치당 평균 획득량 보기`
              : undefined
          }
          columns={['아이템', '처치당 평균 획득량']}
          rows={data.dropRows}
        />
      </div>
      <div className="min-w-0 flex-1">
        <InfoColumn
          label="등장 던전"
          value={data.dungeonSummary}
          linkLabel={data.placeRows.length > 0 ? '등장 장소 보기' : undefined}
          columns={['장소', '교전 수(전체 날짜)']}
          rows={data.placeRows}
        />
      </div>
    </section>
  );
}

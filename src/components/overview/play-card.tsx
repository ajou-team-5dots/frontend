'use client';

import { useRouter } from 'next/navigation';

import { CategoricalShareBarChart } from '@/components/charts/composition/categorical-share-bar-chart';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTrigger,
} from '@/components/display/dialog';
import { InfoTrigger } from '@/components/display/info-trigger';
import type { PlayCardData } from '@/server/data/overview-transform';

import { OverviewCard } from './overview-card';

const TITLE = '던전별 플레이 양상';

interface PlayCardProps {
  data: PlayCardData;
  className?: string;
}

/**
 * 던전별 플레이 양상 (Figma 980:12873): per dungeon, the share of gathering · mixed · combat runs
 * over the view period (classified runs = 100%), with the classified and excluded run counts.
 * A row's chevron opens that dungeon.
 */
export function PlayCard({ data, className }: PlayCardProps) {
  const router = useRouter();
  return (
    <OverviewCard
      title={TITLE}
      subtitle="던전마다 플레이 방식이 어떻게 다른가?"
      action={
        <Dialog>
          <DialogTrigger render={<InfoTrigger label="런 분류 기준" />} />
          <DialogContent title="런 분류 기준">
            <DialogDescription>
              던전 방문 1회를 1런으로 셉니다. 분류한 런이 막대의 분모(100%)입니다.
            </DialogDescription>
            <ul className="flex list-disc flex-col gap-ak-4 pl-ak-20 text-ak-body-m text-ak-text-primary">
              <li>수집 위주 · 채굴 시간이 전투 시간의 2배 이상</li>
              <li>혼합 · 그 사이</li>
              <li>전투 위주 · 전투 시간이 채굴 시간의 2배 이상</li>
            </ul>
            <p className="text-ak-caption text-ak-text-secondary">
              전투 시간 = 교전마다 첫 타격~마지막 타격 합, 채굴 시간 = 5초 안에 이어진 블록 캐기
              묶음의 합. 전투 + 채굴이 1분 미만인 런은 짧은 런으로 보고 제외 수에 따로 셉니다.
            </p>
          </DialogContent>
        </Dialog>
      }
      footnote={`조회 기간 ${data.days}일 합으로 비율 계산 · 분류 / 제외 = 기간 합 런 수 · 제외 런 = 분류에서 뺀 1분 미만 짧은 런`}
      className={className}
    >
      <CategoricalShareBarChart
        label={TITLE}
        rows={data.rows}
        formatShare={(value) => `${Math.round(value)}%`}
        onSelectRow={(key) => router.push(`/dungeons/${key}`)}
      />
    </OverviewCard>
  );
}

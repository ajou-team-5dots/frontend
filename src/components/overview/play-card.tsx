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
import { EmptyState } from '@/components/feedback/state-panel';
import { usePeriodParams } from '@/hooks/use-period-params';
import { dungeonHref, isDungeonId } from '@/lib/screen-links';
import type { PlayCardData } from '@/server/data/overview-transform';

import { OverviewCard } from './overview-card';
import { OVERVIEW_CARDS } from './overview-layout';

const { title: TITLE, contentHeight } = OVERVIEW_CARDS.play;

interface PlayCardProps {
  data: PlayCardData;
  className?: string;
}

/**
 * 던전별 플레이 양상 (Figma 980:12873): per dungeon, the share of gathering · mixed · combat runs
 * over the view period (classified runs = 100%), with classified and excluded runs per day.
 * Under 30 classified runs a row is hatched (home.js). The row name (Row Link ›) opens the
 * dungeon on the same view period.
 */
export function PlayCard({ data, className }: PlayCardProps) {
  const router = useRouter();
  const period = usePeriodParams();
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
              <li>섞임 · 그 사이</li>
              <li>전투 위주 · 전투 시간이 채굴 시간의 2배 이상</li>
            </ul>
            <p className="text-ak-caption text-ak-text-secondary">
              전투 시간 = 교전마다 첫 타격~마지막 타격 합, 채굴 시간 = 5초 안에 이어진 블록 캐기
              묶음의 합. 전투 + 채굴이 1분 미만인 런은 짧은 런으로 보고 제외 수에 따로 셉니다.
            </p>
          </DialogContent>
        </Dialog>
      }
      footnote={`조회 기간 ${data.days}일 합으로 비율 계산 · 제외 런 = 분류에서 뺀 1분 미만 짧은 런`}
      className={className}
    >
      {data.empty ? (
        <EmptyState height={contentHeight} />
      ) : (
        <CategoricalShareBarChart
          label={TITLE}
          rows={data.rows}
          formatShare={(value) => `${Math.round(value)}%`}
          onSelectRow={(key) => {
            if (isDungeonId(key)) router.push(dungeonHref(key, period));
          }}
        />
      )}
    </OverviewCard>
  );
}

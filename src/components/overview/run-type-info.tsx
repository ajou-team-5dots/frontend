'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTrigger,
} from '@/components/display/dialog';
import { InfoTrigger } from '@/components/display/info-trigger';

/**
 * Info Trigger "런 분류 기준" and its dialog: how a run is classified (수집 위주 · 섞임 · 전투 위주).
 * Shared by 메인 던전별 플레이 양상 and 던전 상세 런별 전투·수집 행동 비중 (analysis home.js ·
 * dungeon.js use the same rule).
 */
export function RunTypeInfo() {
  return (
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
          전투 시간 = 교전마다 첫 타격~마지막 타격 합, 채굴 시간 = 5초 안에 이어진 블록 캐기 묶음의
          합. 전투 + 채굴이 1분 미만인 런은 짧은 런으로 보고 제외 수에 따로 셉니다.
        </p>
      </DialogContent>
    </Dialog>
  );
}

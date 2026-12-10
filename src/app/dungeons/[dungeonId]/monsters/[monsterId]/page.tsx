import { Suspense } from 'react';

import { notFound } from 'next/navigation';

import { MonsterLoading, MonsterScreen } from '@/components/monster/monster-screen';
import { isDungeonId } from '@/lib/screen-links';

type Props = PageProps<'/dungeons/[dungeonId]/monsters/[monsterId]'>;

async function DungeonMonster({ params, searchParams }: Pick<Props, 'params' | 'searchParams'>) {
  const [{ dungeonId, monsterId }, query] = await Promise.all([params, searchParams]);
  if (!isDungeonId(dungeonId)) notFound();
  return (
    <MonsterScreen monsterId={monsterId} query={query} route={{ kind: 'dungeon', dungeonId }} />
  );
}

// Figma 몬스터 상세 (309:209) opened from a dungeon (`?stage=` = the dungeon page's stage): compared
// with the same place; the breadcrumb's dungeon goes back to that stage.
export default function DungeonMonsterPage({ params, searchParams }: Props) {
  return (
    <main className="flex min-h-dvh min-w-0 flex-1 flex-col gap-ak-24 px-ak-16 pt-ak-24 pb-ak-48">
      {/* Static: this route always starts at 메인 › 던전 (the fallback reads no URL value). */}
      <Suspense fallback={<MonsterLoading breadcrumb={[{ label: '메인' }, { label: '던전' }]} />}>
        <DungeonMonster params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

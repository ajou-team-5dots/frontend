import { Suspense } from 'react';

import { MonsterLoading, MonsterScreen } from '@/components/monster/monster-screen';

async function Monster({
  params,
  searchParams,
}: Pick<PageProps<'/monsters/[monsterId]'>, 'params' | 'searchParams'>) {
  const [{ monsterId }, query] = await Promise.all([params, searchParams]);
  return <MonsterScreen monsterId={monsterId} query={query} route={{ kind: 'monster' }} />;
}

// Figma 몬스터 상세 (309:209) from the sidebar, the main screen or search: compared with the same
// grade. The pinned top area from the top of the window, the blocks 20 under it, 48 bottom, 16
// sides.
export default function MonsterPage({ params, searchParams }: PageProps<'/monsters/[monsterId]'>) {
  return (
    <main className="flex min-h-dvh min-w-0 flex-1 flex-col gap-ak-20 px-ak-16 pb-ak-48">
      <Suspense fallback={<MonsterLoading />}>
        <Monster params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

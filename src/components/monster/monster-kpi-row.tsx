import { KpiCard } from '@/components/display/kpi-card';
import type { MonsterKpi } from '@/server/data/monster-transform';

/** Figma KPI row (309:259): the three KPI Cards, 12 apart, equal width. */
export function MonsterKpiRow({ kpis }: { kpis: readonly MonsterKpi[] }) {
  return (
    <div className="grid grid-cols-3 gap-ak-12">
      {kpis.map((kpi) => (
        <KpiCard
          key={kpi.label}
          label={kpi.label}
          value={kpi.value}
          unit={kpi.unit}
          caption={kpi.caption}
        />
      ))}
    </div>
  );
}

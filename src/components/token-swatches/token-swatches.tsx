import { cn } from '@/lib/utils';

type SwatchGroup = 'base' | 'chart' | 'status';

interface Swatch {
  /** Token name; its CSS variable is `--<name>` (src/styles/tokens.css). */
  name: string;
  /** Static Tailwind class, so @shadcn/lint and Tailwind can read it (no inline styles). */
  className: string;
}

interface TokenSwatchesProps {
  /** Token group to show. Omit to show every group. */
  group?: SwatchGroup;
  className?: string;
}

// A sample of the color tokens (not all of them), for checking the Storybook setup.
const SWATCHES: Record<SwatchGroup, Swatch[]> = {
  base: [
    { name: 'brand', className: 'bg-brand' },
    { name: 'ink', className: 'bg-ink' },
    { name: 'gray-1', className: 'bg-gray-1' },
    { name: 'gray-2', className: 'bg-gray-2' },
    { name: 'gray-3', className: 'bg-gray-3' },
    { name: 'panel', className: 'bg-panel' },
  ],
  chart: [
    { name: 'chart-actual', className: 'bg-chart-actual' },
    { name: 'chart-comparison', className: 'bg-chart-comparison' },
    { name: 'chart-death', className: 'bg-chart-death' },
    { name: 'chart-survival', className: 'bg-chart-survival' },
    { name: 'chart-track', className: 'bg-chart-track' },
    { name: 'chart-track-bar', className: 'bg-chart-track-bar' },
    { name: 'chart-guide', className: 'bg-chart-guide' },
    { name: 'chart-dumbbell-line', className: 'bg-chart-dumbbell-line' },
  ],
  status: [
    { name: 'status-warning', className: 'bg-status-warning' },
    { name: 'status-danger', className: 'bg-status-danger' },
    { name: 'status-supported', className: 'bg-status-supported' },
    { name: 'status-warning-soft', className: 'bg-status-warning-soft' },
    { name: 'status-danger-soft', className: 'bg-status-danger-soft' },
    { name: 'status-supported-soft', className: 'bg-status-supported-soft' },
  ],
};

/** Color tokens from design-tokens/tokens.json, painted through their Tailwind classes. */
export function TokenSwatches({ group, className }: TokenSwatchesProps) {
  const swatches = group ? SWATCHES[group] : Object.values(SWATCHES).flat();

  return (
    <ul className={cn('grid grid-cols-4 gap-3', className)}>
      {swatches.map((swatch) => (
        <li
          key={swatch.name}
          className="overflow-hidden rounded-panel border border-border bg-card text-card-foreground"
        >
          <div className={cn('h-16', swatch.className)} />
          <div className="flex flex-col gap-0.5 p-2 text-xs">
            <span className="font-semibold">{swatch.name}</span>
            <code className="text-muted-foreground">--{swatch.name}</code>
          </div>
        </li>
      ))}
    </ul>
  );
}

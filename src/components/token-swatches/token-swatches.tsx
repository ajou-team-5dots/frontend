import { cn } from '@/lib/utils';

type SwatchGroup =
  'bg' | 'text' | 'action' | 'status' | 'viz-dungeon' | 'viz-outcome' | 'viz-diverging';

interface Swatch {
  /** Token name; its CSS variable is `--ak-<name>` (src/styles/tokens.css). */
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
  bg: [
    { name: 'bg-canvas', className: 'bg-ak-bg-canvas' },
    { name: 'bg-surface', className: 'bg-ak-bg-surface' },
    { name: 'bg-surface-subtle', className: 'bg-ak-bg-surface-subtle' },
    { name: 'bg-surface-muted', className: 'bg-ak-bg-surface-muted' },
    { name: 'bg-selected', className: 'bg-ak-bg-selected' },
    { name: 'bg-inverse', className: 'bg-ak-bg-inverse' },
    { name: 'bg-skeleton', className: 'bg-ak-bg-skeleton' },
    { name: 'bg-skeleton-shape', className: 'bg-ak-bg-skeleton-shape' },
  ],
  text: [
    { name: 'text-primary', className: 'bg-ak-text-primary' },
    { name: 'text-secondary', className: 'bg-ak-text-secondary' },
    { name: 'text-tertiary', className: 'bg-ak-text-tertiary' },
    { name: 'text-action', className: 'bg-ak-text-action' },
    { name: 'text-danger', className: 'bg-ak-text-danger' },
    { name: 'text-success', className: 'bg-ak-text-success' },
  ],
  action: [
    { name: 'action-primary', className: 'bg-ak-action-primary' },
    { name: 'action-primary-hover', className: 'bg-ak-action-primary-hover' },
    { name: 'action-primary-pressed', className: 'bg-ak-action-primary-pressed' },
    { name: 'action-secondary-hover', className: 'bg-ak-action-secondary-hover' },
    { name: 'action-secondary-pressed', className: 'bg-ak-action-secondary-pressed' },
    { name: 'action-disabled', className: 'bg-ak-action-disabled' },
  ],
  status: [
    { name: 'status-positive', className: 'bg-ak-status-positive' },
    { name: 'status-negative', className: 'bg-ak-status-negative' },
    { name: 'status-warning', className: 'bg-ak-status-warning' },
    { name: 'status-info', className: 'bg-ak-status-info' },
  ],
  'viz-dungeon': [
    { name: 'viz-dungeon-forest', className: 'bg-ak-viz-dungeon-forest' },
    { name: 'viz-dungeon-rock', className: 'bg-ak-viz-dungeon-rock' },
    { name: 'viz-dungeon-mine', className: 'bg-ak-viz-dungeon-mine' },
    { name: 'viz-dungeon-nether', className: 'bg-ak-viz-dungeon-nether' },
  ],
  'viz-outcome': [
    { name: 'viz-outcome-kill', className: 'bg-ak-viz-outcome-kill' },
    { name: 'viz-outcome-death', className: 'bg-ak-viz-outcome-death' },
    { name: 'viz-outcome-unresolved', className: 'bg-ak-viz-outcome-unresolved' },
  ],
  'viz-diverging': [
    { name: 'viz-diverging-increase-fill', className: 'bg-ak-viz-diverging-increase-fill' },
    { name: 'viz-diverging-increase-ink', className: 'bg-ak-viz-diverging-increase-ink' },
    { name: 'viz-diverging-decrease-fill', className: 'bg-ak-viz-diverging-decrease-fill' },
    { name: 'viz-diverging-decrease-ink', className: 'bg-ak-viz-diverging-decrease-ink' },
    { name: 'viz-diverging-neutral-ink', className: 'bg-ak-viz-diverging-neutral-ink' },
  ],
};

/** Color tokens from design-tokens/tokens.json, painted through their Tailwind classes. */
export function TokenSwatches({ group, className }: TokenSwatchesProps) {
  const swatches = group ? SWATCHES[group] : Object.values(SWATCHES).flat();

  return (
    <ul className={cn('grid grid-cols-4 gap-ak-12', className)}>
      {swatches.map((swatch) => (
        <li
          key={swatch.name}
          className="overflow-hidden rounded-lg border border-border bg-card text-card-foreground"
        >
          <div className={cn('h-ak-64', swatch.className)} />
          <div className="flex flex-col gap-ak-2 p-ak-8">
            <span className="text-ak-label-s-strong">{swatch.name}</span>
            <code className="text-ak-caption text-muted-foreground">--ak-{swatch.name}</code>
          </div>
        </li>
      ))}
    </ul>
  );
}

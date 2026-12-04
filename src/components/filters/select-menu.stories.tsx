import { Select as SelectPrimitive } from '@base-ui/react/select';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen } from 'storybook/test';

import { MenuItem } from './menu-item';
import { SelectMenu } from './select-menu';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const STAGES = [
  { value: 'all', label: '전체 단계' },
  { value: '1', label: '1단계' },
  { value: '2', label: '2단계' },
  { value: '3', label: '3단계' },
  { value: '4', label: '4단계' },
  { value: '5', label: '5단계' },
];

// Single Figma component (no variants), so one story. The menu is positioned and sized by its
// Select trigger, so the story keeps a 200×36 trigger in place but transparent: only the menu
// shows, as in the Figma component. "전체 단계" is selected, as in Figma.
const meta = {
  title: 'Filters/Select Menu',
  component: SelectMenu,
  args: { children: null },
  parameters: {
    design: { type: 'figma', url: `${FIGMA_FILE}?node-id=392-1786` },
  },
  // The open popup is portaled to <body>; keep it off the docs page so it does not cover it.
  tags: ['!autodocs'],
  render: () => (
    <SelectPrimitive.Root defaultOpen defaultValue="all" items={STAGES}>
      <SelectPrimitive.Trigger
        aria-label="단계"
        className="block h-(--ak-size-control-md) w-50 opacity-0"
      />
      <SelectMenu>
        {STAGES.map((stage) => (
          <MenuItem key={stage.value} value={stage.value} label={stage.label} />
        ))}
      </SelectMenu>
    </SelectPrimitive.Root>
  ),
} satisfies Meta<typeof SelectMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SelectMenuStory: Story = {
  name: 'Select Menu',
  play: async () => {
    const options = await screen.findAllByRole('option');
    await expect(options).toHaveLength(STAGES.length);
    await expect(options[0]).toHaveAttribute('aria-selected', 'true');
    // Figma 392:1787 (Selected): bg/selected #e7effc, 700, text/action #2457a6.
    const selected = getComputedStyle(options[0]);
    await expect({
      background: selected.backgroundColor,
      weight: selected.fontWeight,
      color: selected.color,
    }).toEqual({ background: 'rgb(231, 239, 252)', weight: '700', color: 'rgb(36, 87, 166)' });
    // Figma: items 190×36 inside a 200-wide menu (200 − padding 4 × 2 − border 1 × 2).
    const { width, height } = options[0].getBoundingClientRect();
    await expect({ width, height }).toEqual({ width: 190, height: 36 });
  },
};

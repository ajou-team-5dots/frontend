import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { SearchField } from './search-field';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Context=Sidebar|Default × State=Default|Hover|Focus|Filled|Disabled.
// Hover is forced with storybook-addon-pseudo-states, Focus with focus-within (the field draws the
// focus border, not the input). Filled = text typed in, which shows the clear button.
const meta = {
  title: 'Filters/Search Field',
  component: SearchField,
  args: { label: '몬스터 검색', placeholder: '몬스터 검색…' },
  parameters: figma('291-143'),
} satisfies Meta<typeof SearchField>;

export default meta;

type Story = StoryObj<typeof meta>;

// Figma sizes: Sidebar 220×40, Default 220×36.
const expectFieldSize = async (canvasElement: HTMLElement, height: number) => {
  const field = within(canvasElement).getByRole('searchbox').parentElement;
  const rect = field?.getBoundingClientRect();
  await expect({ width: rect?.width, height: rect?.height }).toEqual({ width: 220, height });
};

export const SidebarDefault: Story = {
  name: 'Sidebar / Default',
  args: { context: 'sidebar' },
  parameters: figma('291-118'),
  play: ({ canvasElement }) => expectFieldSize(canvasElement, 40),
};

export const SidebarHover: Story = {
  name: 'Sidebar / Hover',
  args: { context: 'sidebar' },
  parameters: { ...figma('291-123'), pseudo: { hover: true } },
};

export const SidebarFocus: Story = {
  name: 'Sidebar / Focus',
  args: { context: 'sidebar' },
  parameters: { ...figma('291-128'), pseudo: { focusWithin: true } },
};

export const SidebarFilled: Story = {
  name: 'Sidebar / Filled',
  args: { context: 'sidebar', defaultValue: '좀비' },
  parameters: figma('291-133'),
};

export const SidebarDisabled: Story = {
  name: 'Sidebar / Disabled',
  args: { context: 'sidebar', disabled: true },
  parameters: figma('291-138'),
};

export const DefaultDefault: Story = {
  name: 'Default / Default',
  args: { context: 'default' },
  parameters: figma('391-2310'),
  play: ({ canvasElement }) => expectFieldSize(canvasElement, 36),
};

export const DefaultHover: Story = {
  name: 'Default / Hover',
  args: { context: 'default' },
  parameters: { ...figma('391-2317'), pseudo: { hover: true } },
};

export const DefaultFocus: Story = {
  name: 'Default / Focus',
  args: { context: 'default' },
  parameters: { ...figma('391-2324'), pseudo: { focusWithin: true } },
};

export const DefaultFilled: Story = {
  name: 'Default / Filled',
  args: { context: 'default', defaultValue: '좀비' },
  parameters: figma('391-2331'),
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('button', { name: '검색어 지우기' }),
    ).toBeVisible();
  },
};

export const DefaultDisabled: Story = {
  name: 'Default / Disabled',
  args: { context: 'default', disabled: true },
  parameters: figma('391-2341'),
};

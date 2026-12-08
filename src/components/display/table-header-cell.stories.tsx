import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Table, TableHeader } from './table';
import { TableHeaderCell } from './table-header-cell';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// One story per Figma variant (Table Header Cell, Align=Start|End|Center × Sort=None|Desc|Asc ×
// State=Default|Hover). Hover exists only on sortable (onSort) number columns; it is forced with
// pseudo-states.
const meta = {
  title: 'Display/Table Header Cell',
  component: TableHeaderCell,
  args: { label: '교전 수', align: 'start', sort: 'none', className: 'w-35' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-352` },
  },
  decorators: [
    (Story) => (
      // A header cell lives in a header row; Figma cell width is 140 (w-35).
      <div className="inline-block">
        <Table>
          <TableHeader>
            <tr>
              <Story />
            </tr>
          </TableHeader>
        </Table>
      </div>
    ),
  ],
} satisfies Meta<typeof TableHeaderCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const StartNone: Story = {
  name: 'Start / None',
  args: { align: 'start', sort: 'none' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-331` } },
};

export const StartDesc: Story = {
  name: 'Start / Desc',
  args: { align: 'start', sort: 'desc' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-333` } },
};

export const EndNone: Story = {
  name: 'End / None',
  args: { align: 'end', sort: 'none' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-338` } },
};

export const EndDesc: Story = {
  name: 'End / Desc',
  args: { align: 'end', sort: 'desc' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-340` } },
};

export const CenterNone: Story = {
  name: 'Center / None',
  args: { align: 'center', sort: 'none' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-345` } },
};

export const CenterDesc: Story = {
  name: 'Center / Desc',
  args: { align: 'center', sort: 'desc' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-347` } },
};

export const StartAsc: Story = {
  name: 'Start / Asc',
  args: { align: 'start', sort: 'asc' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1018-4392` } },
};

export const EndAsc: Story = {
  name: 'End / Asc',
  args: { align: 'end', sort: 'asc' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1018-4421` } },
};

export const CenterAsc: Story = {
  name: 'Center / Asc',
  args: { align: 'center', sort: 'asc' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1018-4450` } },
};

const hover = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA}${nodeId}` },
  pseudo: { hover: true },
});

export const StartNoneHover: Story = {
  name: 'Start / None / Hover',
  args: { align: 'start', sort: 'none', onSort: fn() },
  parameters: hover('1018-4401'),
  play: async ({ canvasElement }) => {
    // Figma 1018:4401: a 16px arrow-down sort cue after the label (shown on hover; headless
    // Chromium has no (hover: hover), so only its presence and size are checked here).
    const cell = within(canvasElement).getByRole('columnheader');
    const cue = cell.querySelector('svg');
    await expect(cue?.getAttribute('width')).toBe('16');
    await expect(getComputedStyle(cell).height).toBe('40px');
  },
};

export const StartAscHover: Story = {
  name: 'Start / Asc / Hover',
  args: { align: 'start', sort: 'asc', onSort: fn() },
  parameters: hover('1018-4409'),
};

export const StartDescHover: Story = {
  name: 'Start / Desc / Hover',
  args: { align: 'start', sort: 'desc', onSort: fn() },
  parameters: hover('1018-4415'),
};

export const EndNoneHover: Story = {
  name: 'End / None / Hover',
  args: { align: 'end', sort: 'none', onSort: fn() },
  parameters: hover('1018-4430'),
};

export const EndAscHover: Story = {
  name: 'End / Asc / Hover',
  args: { align: 'end', sort: 'asc', onSort: fn() },
  parameters: hover('1018-4438'),
};

export const EndDescHover: Story = {
  name: 'End / Desc / Hover',
  args: { align: 'end', sort: 'desc', onSort: fn() },
  parameters: hover('1018-4444'),
};

export const CenterNoneHover: Story = {
  name: 'Center / None / Hover',
  args: { align: 'center', sort: 'none', onSort: fn() },
  parameters: hover('1018-4459'),
};

export const CenterAscHover: Story = {
  name: 'Center / Asc / Hover',
  args: { align: 'center', sort: 'asc', onSort: fn() },
  parameters: hover('1018-4467'),
};

export const CenterDescHover: Story = {
  name: 'Center / Desc / Hover',
  args: { align: 'center', sort: 'desc', onSort: fn() },
  parameters: hover('1018-4473'),
};

// Figma Sub label on (every variant): "교전 수 / 일평균", Caption 2 below the label.
export const SubLabel: Story = {
  name: 'End / Desc + Sub label',
  args: { align: 'end', sort: 'desc', sub: '일평균', onSort: fn() },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-340` } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const label = canvas.getByText('교전 수').getBoundingClientRect();
    const sub = canvas.getByText('일평균').getBoundingClientRect();
    // Not from text: gap 2, end-aligned lines (right edges equal).
    await expect({ gap: sub.top - label.bottom, right: sub.right - label.right }).toEqual({
      gap: 2,
      right: 0,
    });
    await expect(canvas.getByRole('columnheader')).toHaveAttribute('aria-sort', 'descending');
    await userEvent.click(canvas.getByRole('button'));
    await expect(args.onSort).toHaveBeenCalled();
  },
};

// Not a Figma variant: the action (chevron) column has no visible head, but the header cell
// still names it for screen readers.
export const HiddenLabel: Story = {
  args: { label: '상세 보기', hideLabel: true, className: 'w-ak-40' },
};

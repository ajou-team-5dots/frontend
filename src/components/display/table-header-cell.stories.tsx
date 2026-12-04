import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Table, TableHeader } from './table';
import { TableHeaderCell } from './table-header-cell';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// One story per Figma variant (Table Header Cell, Align=Start|End|Center × Sort=None|Desc).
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

// Not a Figma variant: the action (chevron) column has no visible head, but the header cell
// still names it for screen readers.
export const HiddenLabel: Story = {
  args: { label: '상세 보기', hideLabel: true, className: 'w-ak-40' },
};

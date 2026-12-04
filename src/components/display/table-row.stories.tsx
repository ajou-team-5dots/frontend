import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { userEvent } from 'storybook/test';

import { Table, TableBody } from './table';
import { TableCell } from './table-cell';
import { TableRow } from './table-row';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// One story per Figma variant (Table Row, State=Default|Hover|Selected). Hover is forced with
// storybook-addon-pseudo-states. The row is the Figma example: Text (fills) · Number 140 ·
// Number 140 · Action 40.
const meta = {
  title: 'Display/Table Row',
  component: TableRow,
  args: {
    children: (
      <>
        <TableCell type="text">고대의 균열 추적자</TableCell>
        <TableCell type="number" className="w-35">
          2,984회
        </TableCell>
        <TableCell type="number" className="w-35">
          2,984회
        </TableCell>
        <TableCell type="action" href="#" actionLabel="고대의 균열 추적자 상세" />
      </>
    ),
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-401` },
  },
  decorators: [
    (Story) => (
      // Figma width 600. The padding leaves room for the focus ring.
      <div className="p-ak-8">
        <div className="w-150">
          <Table>
            <TableBody>
              <Story />
            </TableBody>
          </Table>
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof TableRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: { design: { type: 'figma', url: `${FIGMA}292-371` } },
};

export const Hover: Story = {
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-381` },
    pseudo: { hover: true },
  },
};

export const Selected: Story = {
  args: { selected: true },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-391` } },
};

// Not a Figma variant (Figma has no focus state for rows): keyboard focus on the row link draws
// AK/Focus/Ring around the row, as the design doc asks for every interactive element.
export const KeyboardFocus: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Marker } from '@/components/foundation/marker';

import { ChangeBadge } from './change-badge';
import { Table, TableBody } from './table';
import { TableCell } from './table-cell';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// One story per Figma variant (Table Cell, Type=Text|Number|Marker|Badge|Action).
// 12-15 colors: the ↑/↓ badge text on its fill is Figma's increase 4.48:1 and decrease 4.03:1
// (under 4.5:1). Kept as in Figma and recorded as a hold in tokens.json; the up/down badges skip
// the color-contrast rule, except low-sample ones (data-sample="low"), which pass and stay checked.
const meta = {
  title: 'Display/Table Cell',
  component: TableCell,
  args: { type: 'text', className: 'w-35' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-370` },
    a11y: {
      config: {
        rules: [
          {
            id: 'color-contrast',
            selector:
              '*:not([data-direction="up"]:not([data-sample="low"])):not([data-direction="down"]:not([data-sample="low"]))',
          },
        ],
      },
    },
  },
  decorators: [
    (Story) => (
      // A body cell lives in a row. The cell sets its width: 140 (w-35), action 40.
      <div className="inline-block">
        <Table>
          <TableBody>
            <tr className="relative">
              <Story />
            </tr>
          </TableBody>
        </Table>
      </div>
    ),
  ],
} satisfies Meta<typeof TableCell>;

export default meta;

// StoryObj<typeof TableCell>: the props are a union (href needs actionLabel), which
// StoryObj<typeof meta> cannot subtract the meta args from.
type Story = StoryObj<typeof TableCell>;

export const Text: Story = {
  args: { type: 'text', children: '고대의 균열 추적자' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-353` } },
};

export const NumberCell: Story = {
  name: 'Number',
  args: { type: 'number', children: '2,984회' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-355` } },
};

export const MarkerCell: Story = {
  name: 'Marker',
  args: {
    type: 'marker',
    children: (
      <>
        <Marker shape="circle" className="text-ak-viz-dungeon-forest" />숲
      </>
    ),
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-357` } },
};

export const Badge: Story = {
  args: {
    type: 'badge',
    children: <ChangeBadge direction="up" value="0.3%" />,
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-361` } },
};

export const Action: Story = {
  args: { type: 'action', className: undefined, href: '#', actionLabel: '상세 보기' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-367` } },
};

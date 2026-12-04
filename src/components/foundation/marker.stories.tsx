import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Marker } from './marker';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// One story per Figma variant (Marker, Shape=Circle|Square|Diamond|Triangle|Bar|Line|Dash).
const meta = {
  title: 'Foundation/Marker',
  component: Marker,
  args: { shape: 'circle' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}291-113` },
  },
} satisfies Meta<typeof Marker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Circle: Story = {
  args: { shape: 'circle' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-97` } },
};

export const Square: Story = {
  args: { shape: 'square' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-99` } },
};

export const Diamond: Story = {
  args: { shape: 'diamond' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-101` } },
};

export const Triangle: Story = {
  args: { shape: 'triangle' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-104` } },
};

export const Bar: Story = {
  args: { shape: 'bar' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-107` } },
};

export const Line: Story = {
  args: { shape: 'line' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-109` } },
};

export const Dash: Story = {
  args: { shape: 'dash' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-111` } },
};

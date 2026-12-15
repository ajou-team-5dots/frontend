import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { Icon } from './icon';

// One story per Figma variant: Icon/<name> sets × Size=16|20 (03 · 컴포넌트 > 01 아이콘·마커).
// Figma draws every glyph in icon/primary, so the stories use the same color.
const meta = {
  title: 'Foundation/Icon',
  component: Icon,
  args: { name: 'chevron-right', size: 16, className: 'text-ak-icon-primary' },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=325-596',
    },
  },
} satisfies Meta<typeof Icon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ChevronRight16: Story = {
  name: 'chevron-right / 16',
  args: { name: 'chevron-right', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-11',
    },
  },
};

export const ChevronRight20: Story = {
  name: 'chevron-right / 20',
  args: { name: 'chevron-right', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-14',
    },
  },
};

export const ChevronLeft16: Story = {
  name: 'chevron-left / 16',
  args: { name: 'chevron-left', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-18',
    },
  },
};

export const ChevronLeft20: Story = {
  name: 'chevron-left / 20',
  args: { name: 'chevron-left', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-21',
    },
  },
};

export const ChevronDown16: Story = {
  name: 'chevron-down / 16',
  args: { name: 'chevron-down', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-25',
    },
  },
};

export const ChevronDown20: Story = {
  name: 'chevron-down / 20',
  args: { name: 'chevron-down', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-28',
    },
  },
};

export const ChevronUp16: Story = {
  name: 'chevron-up / 16',
  args: { name: 'chevron-up', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-32',
    },
  },
};

export const ChevronUp20: Story = {
  name: 'chevron-up / 20',
  args: { name: 'chevron-up', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-35',
    },
  },
};

export const ArrowUp16: Story = {
  name: 'arrow-up / 16',
  args: { name: 'arrow-up', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-40',
    },
  },
};

// Not a Figma Size: the Legend Item arrows draw the 16 glyph 12 wide with the same 1.5 stroke
// (Figma 1043:13731 in the difficulty card legend).
export const ArrowUp12: Story = {
  name: 'arrow-up / 12 (legend)',
  args: { name: 'arrow-up', size: 12 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=1043-13731',
    },
  },
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector('svg');
    const box = svg?.getBoundingClientRect();
    const path = svg?.querySelector('path');
    await expect({ width: box?.width, height: box?.height }).toEqual({ width: 12, height: 12 });
    await expect(path?.getAttribute('vector-effect')).toBe('non-scaling-stroke');
    await expect(svg?.getAttribute('stroke-width')).toBe('1.5');
  },
};

export const ArrowUp20: Story = {
  name: 'arrow-up / 20',
  args: { name: 'arrow-up', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-44',
    },
  },
};

export const ArrowDown16: Story = {
  name: 'arrow-down / 16',
  args: { name: 'arrow-down', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-49',
    },
  },
};

export const ArrowDown20: Story = {
  name: 'arrow-down / 20',
  args: { name: 'arrow-down', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-53',
    },
  },
};

export const ArrowUpRight16: Story = {
  name: 'arrow-up-right / 16',
  args: { name: 'arrow-up-right', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-58',
    },
  },
};

export const ArrowUpRight20: Story = {
  name: 'arrow-up-right / 20',
  args: { name: 'arrow-up-right', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-62',
    },
  },
};

export const Close16: Story = {
  name: 'close / 16',
  args: { name: 'close', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-67',
    },
  },
};

export const Close20: Story = {
  name: 'close / 20',
  args: { name: 'close', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-71',
    },
  },
};

export const Check16: Story = {
  name: 'check / 16',
  args: { name: 'check', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-75',
    },
  },
};

export const Check20: Story = {
  name: 'check / 20',
  args: { name: 'check', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-78',
    },
  },
};

export const Search16: Story = {
  name: 'search / 16',
  args: { name: 'search', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-83',
    },
  },
};

export const Search20: Story = {
  name: 'search / 20',
  args: { name: 'search', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-87',
    },
  },
};

export const Calendar16: Story = {
  name: 'calendar / 16',
  args: { name: 'calendar', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-94',
    },
  },
};

export const Calendar20: Story = {
  name: 'calendar / 20',
  args: { name: 'calendar', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-100',
    },
  },
};

export const Info16: Story = {
  name: 'info / 16',
  args: { name: 'info', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-106',
    },
  },
};

export const Info20: Story = {
  name: 'info / 20',
  args: { name: 'info', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-111',
    },
  },
};

export const Home16: Story = {
  name: 'home / 16',
  args: { name: 'home', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-116',
    },
  },
};

export const Home20: Story = {
  name: 'home / 20',
  args: { name: 'home', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-120',
    },
  },
};

export const Minus16: Story = {
  name: 'minus / 16',
  args: { name: 'minus', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-124',
    },
  },
};

export const Minus20: Story = {
  name: 'minus / 20',
  args: { name: 'minus', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-127',
    },
  },
};

export const Plus16: Story = {
  name: 'plus / 16',
  args: { name: 'plus', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-132',
    },
  },
};

export const Plus20: Story = {
  name: 'plus / 20',
  args: { name: 'plus', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=276-136',
    },
  },
};

export const TriangleRight16: Story = {
  name: 'triangle-right / 16',
  args: { name: 'triangle-right', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=965-6330',
    },
  },
  play: async ({ canvasElement }) => {
    const path = canvasElement.querySelector('svg path');
    if (!(path instanceof SVGPathElement)) throw new Error('Icon path not found');
    const box = path.getBBox();
    // Figma 965:6330 draws the triangle as fill only, 6×8 at (5.5, 4) on the 16 grid.
    await expect({
      stroke: getComputedStyle(path).stroke,
      box: [box.x, box.y, box.width, box.height],
    }).toEqual({ stroke: 'none', box: [5.5, 4, 6, 8] });
  },
};

export const TriangleRight20: Story = {
  name: 'triangle-right / 20',
  args: { name: 'triangle-right', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=965-6332',
    },
  },
};

export const TriangleDown16: Story = {
  name: 'triangle-down / 16',
  args: { name: 'triangle-down', size: 16 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=965-6337',
    },
  },
};

export const TriangleDown20: Story = {
  name: 'triangle-down / 20',
  args: { name: 'triangle-down', size: 20 },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=965-6339',
    },
  },
};

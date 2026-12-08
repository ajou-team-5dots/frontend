import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { EmptyState } from './state-panel';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma 04.2 카드 콘텐츠 상태 (306:1009): the content area of a card, 574×180 in the sample.
const meta = {
  title: 'Feedback/Card Content State',
  parameters: { design: { type: 'figma', url: `${FIGMA}306-1009` } },
  decorators: [
    (Story) => (
      <div className="bg-ak-bg-surface p-ak-20">
        <div className="h-45 w-143.5">
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// Panel values from Figma: bg/surface-subtle, radius 8, padding 16, gap 8, title AK/Label/M-Strong
// (15/20 bold), description AK/Body/S (14/20 regular) text/secondary.
async function expectPanel(canvasElement: HTMLElement, titleColor: string, contentH: number) {
  await document.fonts.ready;
  const panel = canvasElement.querySelector<HTMLElement>('[data-slot="state-panel"]');
  const [title, description] = Array.from(panel?.querySelectorAll('p') ?? []);
  if (!panel || !title || !description) throw new Error('State panel not found');
  const box = panel.getBoundingClientRect();
  const style = getComputedStyle(panel);
  await expect({
    size: [box.width, box.height],
    radius: style.borderTopLeftRadius,
    padding: style.paddingTop,
    gap: style.rowGap,
    bg: style.backgroundColor,
  }).toEqual({
    size: [574, 180],
    radius: '8px',
    padding: '16px',
    gap: '8px',
    bg: 'rgb(240, 244, 249)',
  });
  const t = getComputedStyle(title);
  const d = getComputedStyle(description);
  await expect({
    title: [t.fontSize, t.lineHeight, t.fontWeight, t.color],
    description: [d.fontSize, d.lineHeight, d.fontWeight, d.color],
  }).toEqual({
    title: ['15px', '20px', '700', titleColor],
    description: ['14px', '20px', '400', 'rgb(76, 98, 113)'],
  });
  // Centred column: the content block sits in the middle of the 180 high panel.
  await expect(title.getBoundingClientRect().top - box.top).toBe((180 - contentH) / 2);
}

export const EmptyData: Story = {
  name: '빈 데이터',
  parameters: { design: { type: 'figma', url: `${FIGMA}306-1015` } },
  render: () => <EmptyState />,
  play: async ({ canvasElement }) => {
    // Title 20 + 8 + description 20.
    await expectPanel(canvasElement, 'rgb(25, 45, 58)', 48);
  },
};

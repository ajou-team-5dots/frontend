import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useRef, useState } from 'react';

import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { SkeletonChart } from './skeleton-chart';
import { EmptyState, ErrorState } from './state-panel';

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
    bg: 'rgb(238, 245, 245)',
  });
  const t = getComputedStyle(title);
  const d = getComputedStyle(description);
  await expect({
    title: [t.fontSize, t.lineHeight, t.fontWeight, t.color],
    description: [d.fontSize, d.lineHeight, d.fontWeight, d.color],
  }).toEqual({
    title: ['15px', '20px', '700', titleColor],
    description: ['14px', '20px', '400', 'rgb(69, 101, 101)'],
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
    await expectPanel(canvasElement, 'rgb(19, 47, 47)', 48);
  },
};

const retry = fn();

export const LoadError: Story = {
  name: '오류',
  parameters: { design: { type: 'figma', url: `${FIGMA}306-1043` } },
  render: () => <ErrorState onRetry={retry} />,
  play: async ({ canvasElement }) => {
    // Title (text/danger) 20 + 8 + description 20 + 8 + button 36.
    await expectPanel(canvasElement, 'rgb(163, 55, 41)', 92);
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('alert')).toBeInTheDocument();
    const button = canvas.getByRole('button', { name: '다시 시도' });
    await expect(button.getBoundingClientRect().height).toBe(36);
    await userEvent.click(button);
    await expect(retry).toHaveBeenCalled();
  },
};

/** A card content area that fails, then reloads on 다시 시도 with focus kept on the area. */
function RetryFlow() {
  const area = useRef<HTMLElement>(null);
  const [loading, setLoading] = useState(false);
  return (
    <section
      ref={area}
      tabIndex={-1}
      aria-label="던전별 전투 추이"
      aria-busy={loading}
      className="size-full outline-hidden"
    >
      {loading ? (
        <SkeletonChart chart="multi-line" showHeader={false} height={180} />
      ) : (
        <ErrorState
          onRetry={() => {
            setLoading(true);
            area.current?.focus();
          }}
        />
      )}
    </section>
  );
}

// Not a Figma variant: the keyboard flow the ErrorState doc asks for. Pressing 다시 시도 swaps the
// panel for the loading skeleton and focus moves to the card area instead of the page body.
export const RetryFocus: Story = {
  name: '다시 시도 뒤 초점',
  parameters: { design: { type: 'figma', url: `${FIGMA}306-1041` } },
  render: () => <RetryFlow />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const area = canvas.getByRole('region', { name: '던전별 전투 추이' });
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: '다시 시도' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(area).toHaveAttribute('aria-busy', 'true'));
    await expect(area).toHaveFocus();
    await expect(canvas.queryByRole('button', { name: '다시 시도' })).toBeNull();
  },
};

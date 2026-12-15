import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components/controls/button';
import { HintTooltip } from '@/components/display/tooltip';
import { PeriodCalendarButton } from '@/components/filters/calendar-button';
import { Select } from '@/components/filters/select';

import { DetailControlField, DetailControls } from './detail-controls';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const RESET_HINT =
  '던전 단계·몬스터 표 필터를 처음 상태로 되돌립니다.\n조회 기간과 비교 기간은 그대로입니다.';

const CALENDAR = (
  <PeriodCalendarButton
    value={{
      view: { start: new Date(2026, 10, 23), end: new Date(2026, 10, 29) },
      compare: { start: new Date(2026, 10, 16), end: new Date(2026, 10, 22) },
    }}
    minDate={new Date(2026, 9, 12)}
    maxDate={new Date(2026, 10, 29)}
    today={new Date(2026, 10, 29)}
  />
);

const dungeonControls = (
  <DetailControls>
    <HintTooltip text={RESET_HINT} align="start">
      <Button variant="ghost" aria-disabled>
        조건 초기화
      </Button>
    </HintTooltip>
    <DetailControlField label="던전 단계">
      <Select
        label="던전 단계"
        options={[
          { value: 'all', label: '전체 단계' },
          { value: '3', label: '3단계' },
        ]}
        defaultValue="all"
      />
    </DetailControlField>
    {CALENDAR}
  </DetailControls>
);

/** The Detail Controls row (the Calendar Button's parent). */
function offsets(canvasElement: HTMLElement) {
  const calendar = within(canvasElement).getByRole('button', {
    name: '조회 기간과 비교 기간 바꾸기',
  });
  return { row: calendar.parentElement?.getBoundingClientRect() };
}

// One story per Figma variant: Page=Dungeon|Monster, Hint=Off|Reset (Detail Controls 1433:9580).
const meta = {
  title: 'Detail/Detail Controls',
  component: DetailControls,
  args: { children: dungeonControls },
  parameters: { design: { type: 'figma', url: `${FIGMA}1433-9580` } },
  render: () => dungeonControls,
  decorators: [
    (Story) => (
      <div className="flex justify-end p-ak-16 pb-ak-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DetailControls>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Dungeon: Story = {
  name: 'Page=Dungeon',
  parameters: { design: { type: 'figma', url: `${FIGMA}1433-9435` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { row } = offsets(canvasElement);
    const reset = canvas.getByRole('button', { name: '조건 초기화' }).getBoundingClientRect();
    const caption = canvas.getByText('던전 단계').getBoundingClientRect();
    const select = canvas.getByRole('combobox', { name: '던전 단계' }).getBoundingClientRect();
    const calendar = canvas
      .getByRole('button', { name: '조회 기간과 비교 기간 바꾸기' })
      .getBoundingClientRect();
    // Figma 1433:9435: 36 high; 조건 초기화, 12, Field (caption, 8, Select 200), 12, Calendar
    // Button at the right end.
    await expect({
      height: row?.height,
      resetToField: caption.left - reset.right,
      captionToSelect: select.left - caption.right,
      select: select.width,
      fieldToCalendar: calendar.left - select.right,
      end: calendar.right === row?.right,
    }).toEqual({
      height: 36,
      resetToField: 12,
      captionToSelect: 8,
      select: 200,
      fieldToCalendar: 12,
      end: true,
    });
  },
};

export const DungeonHintReset: Story = {
  name: 'Page=Dungeon · Hint=Reset',
  parameters: { design: { type: 'figma', url: `${FIGMA}1433-9478` } },
  play: async ({ canvasElement }) => {
    const reset = within(canvasElement).getByRole('button', { name: '조건 초기화' });
    await userEvent.hover(reset);
    const hint = await screen.findByText(/처음 상태로 되돌립니다/, {
      ignore: 'script, style, [hidden]',
    });
    // Figma 1433:9560: Reset hint 8 under the button, left edges aligned.
    await waitFor(async () => {
      const box = hint.getBoundingClientRect();
      const button = reset.getBoundingClientRect();
      await expect({
        gap: Math.abs(box.top - button.bottom - 8) <= 0.5,
        left: Math.abs(box.left - button.left) <= 0.5,
      }).toEqual({ gap: true, left: true });
    });
  },
};

export const Monster: Story = {
  name: 'Page=Monster',
  parameters: { design: { type: 'figma', url: `${FIGMA}1433-9521` } },
  render: () => (
    <DetailControls>
      <DetailControlField label="집계 범위">
        <Select
          label="집계 범위"
          options={[{ value: 'all', label: '모든 장소 · 전체 단계' }]}
          defaultValue="all"
        />
      </DetailControlField>
      {CALENDAR}
    </DetailControls>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { row } = offsets(canvasElement);
    const select = canvas.getByRole('combobox', { name: '집계 범위' }).getBoundingClientRect();
    const calendar = canvas
      .getByRole('button', { name: '조회 기간과 비교 기간 바꾸기' })
      .getBoundingClientRect();
    await expect({ height: row?.height, gap: calendar.left - select.right }).toEqual({
      height: 36,
      gap: 12,
    });
  },
};

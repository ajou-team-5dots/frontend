import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { InfoSkeleton, KpiSkeleton, SectionError, SectionSkeleton } from './section-states';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Loading and error stand-ins of the monster screen at the Figma heights (오류 306:1043,
// Loading / 몬스터 상세 1104:7756).
const meta = {
  title: 'Monster/Section States',
  component: SectionError,
  args: {
    section: 'outcomes',
    error: { kind: 'network', status: null, retryAfter: null },
  },
  parameters: {
    nextjs: { appDirectory: true },
    design: { type: 'figma', url: `${FIGMA}306-1043` },
  },
  decorators: [
    (Story) => (
      <div className="w-411 pb-ak-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SectionError>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NetworkError: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText(/백엔드에 연결하지 못했습니다/)).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: '다시 시도' })).toBeInTheDocument();
    // The section keeps its Figma height (309:268 without the toggle row: 965).
    const section = canvasElement.querySelector('section');
    await expect(section?.getBoundingClientRect().height).toBe(965);
  },
};

export const Unauthorized: Story = {
  args: { section: 'abilities', error: { kind: 'unauthorized', status: 401, retryAfter: null } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/API 키가 맞지 않아/)).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: '다시 시도' })).toBeNull();
  },
};

// Figma Loading / 몬스터 상세 (1104:7756): info, KPI and the first section's skeleton.
export const PageLoading: Story = {
  parameters: { design: { type: 'figma', url: `${FIGMA}1104-7756` } },
  render: () => (
    <div className="flex flex-col gap-ak-24">
      <InfoSkeleton />
      <KpiSkeleton />
      <SectionSkeleton section="outcomes" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const boxes = [...canvasElement.querySelectorAll('[data-slot="skeleton-chart"]')].map((box) =>
      Math.round(box.getBoundingClientRect().height),
    );
    await expect(boxes).toEqual([162, 120, 120, 120, 965]);
  },
};

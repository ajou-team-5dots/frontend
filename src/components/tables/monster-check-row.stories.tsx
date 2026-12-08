import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { Table, TableBody } from '@/components/display/table';

import { MonsterCheckRow } from './monster-check-row';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma Sample=Low text is text/tertiary (about 4.1:1, under 4.5:1). Kept as in Figma and
// recorded as a hold; only the low-sample row skips the color-contrast rule.
const LOW_A11Y = {
  config: { rules: [{ id: 'color-contrast', selector: '*:not([data-sample="low"] *)' }] },
};

// One story per Figma variant: State=Default|Hover × Sample=Default|Low. Hover is forced with
// storybook-addon-pseudo-states (bg/surface-subtle and › icon/action; the test browser does not
// apply it, so those two have no play). Values are the Figma sample row.
const meta = {
  title: 'Tables/Table Row · 몬스터 점검',
  component: MonsterCheckRow,
  args: {
    name: '고대의 균열 추적자',
    roleGrade: '일반 · 강',
    engagements: '110.4',
    deathsPer100: '0.00',
    killTime: '1.3',
    hpUsed: '2.40',
    level: '245',
    href: '#',
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-15169` } },
  decorators: [
    (Story) => (
      // Figma row width 1602. The padding leaves room for the focus ring.
      <div className="p-ak-8">
        <div className="w-400.5">
          <Table>
            <TableBody>
              <Story />
            </TableBody>
          </Table>
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof MonsterCheckRow>;

export default meta;

type Story = StoryObj<typeof meta>;

// Figma 1043:15097: cells 502 · 180 · 170 · 190 · 180 · 170 · 170 · 40, height 48 + 1 line,
// AK/Body/M 15/20, numbers end-aligned, 12 sides.
const check =
  (ink: string, bg: string, icon: string) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const row = canvasElement.querySelector('tr');
    const cells = Array.from(row?.querySelectorAll('td') ?? []);
    const link = row?.querySelector('a');
    if (!row || cells.length !== 8 || !link) throw new Error('Row not found');
    const style = getComputedStyle(row);
    // Cells are 48 high; the 1px line under them makes Figma's 49.
    await expect({
      widths: cells.map((c) => c.getBoundingClientRect().width),
      heights: cells.map((c) => c.getBoundingClientRect().height),
      line: [style.borderBottomWidth, style.borderBottomColor],
      bg: style.backgroundColor,
    }).toEqual({
      widths: [502, 180, 170, 190, 180, 170, 170, 40],
      heights: Array(8).fill(48),
      line: ['1px', 'rgb(220, 228, 237)'],
      bg,
    });
    const first = getComputedStyle(cells[0]);
    const number = getComputedStyle(cells[2]);
    await expect({
      font: [first.fontSize, first.lineHeight, first.fontWeight],
      padding: [first.paddingLeft, first.paddingRight],
      inks: cells.slice(0, 7).map((c) => getComputedStyle(c).color),
      align: number.textAlign,
      icon: getComputedStyle(link).color,
    }).toEqual({
      font: ['15px', '20px', '400'],
      padding: ['12px', '12px'],
      inks: Array(7).fill(ink),
      align: 'right',
      icon,
    });
  };

const PRIMARY = 'rgb(25, 45, 58)';
const TERTIARY = 'rgb(106, 128, 143)';
const NONE = 'rgba(0, 0, 0, 0)';
const SECONDARY = 'rgb(76, 98, 113)';

export const DefaultDefault: Story = {
  name: 'State=Default, Sample=Default',
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-15097` } },
  play: check(PRIMARY, NONE, SECONDARY),
};

export const HoverDefault: Story = {
  name: 'State=Hover, Sample=Default',
  parameters: {
    design: { type: 'figma', url: `${FIGMA}1043-15115` },
    pseudo: { hover: true },
  },
};

export const DefaultLow: Story = {
  name: 'State=Default, Sample=Low',
  args: { lowSample: true },
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-15133` }, a11y: LOW_A11Y },
  play: check(TERTIARY, NONE, SECONDARY),
};

export const HoverLow: Story = {
  name: 'State=Hover, Sample=Low',
  args: { lowSample: true },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}1043-15151` },
    pseudo: { hover: true },
    a11y: LOW_A11Y,
  },
};

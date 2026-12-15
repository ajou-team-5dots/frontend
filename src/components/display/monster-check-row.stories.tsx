import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { MonsterCheckRow } from './monster-check-row';
import { Table, TableBody } from './table';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma Sample=Low text and › are text/low-sample (12-15 colors, about 2.2:1, under 4.5:1). Kept as
// in Figma and recorded as a hold; only the low-sample row skips the color-contrast rule.
const LOW_A11Y = {
  config: { rules: [{ id: 'color-contrast', selector: '*:not([data-low-sample] *)' }] },
};

// One story per Figma variant: State=Default|Hover × Sample=Default|Low. Hover is forced with
// storybook-addon-pseudo-states (bg/surface-subtle and › icon/action; the test browser does not
// apply it, so those two have no play). Values are the Figma sample row.
const meta = {
  title: 'Display/Table Row · 몬스터 점검',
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

// Figma 1043:15097: cells 372 · 190 · 200 × 5 · 40, height 48 + 1 line,
// AK/Body/M 15/20, numbers end-aligned, 12 sides.
const check =
  (ink: string, bg: string, icon: string) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const row = canvasElement.querySelector('tr');
    const cells = Array.from(row?.querySelectorAll('td') ?? []);
    const link = row?.querySelector('a');
    if (!row || cells.length !== 8 || !link) throw new Error('Row not found');
    const style = getComputedStyle(row);
    const cellStyle = getComputedStyle(cells[0]);
    // Cells are 48 high with the 1px line under them on the cell: Figma's 49.
    await expect({
      widths: cells.map((c) => c.getBoundingClientRect().width),
      heights: cells.map((c) => c.getBoundingClientRect().height),
      line: [cellStyle.borderBottomWidth, cellStyle.borderBottomColor],
      bg: style.backgroundColor,
    }).toEqual({
      widths: [372, 190, 200, 200, 200, 200, 200, 40],
      heights: Array(8).fill(49),
      line: ['1px', 'rgb(216, 230, 230)'],
      bg,
    });
    // Table Cell puts the text style and color on the cell's inner box.
    const inner = cells.map((c) => c.firstElementChild as HTMLElement);
    const first = getComputedStyle(inner[0]);
    await expect({
      font: [first.fontSize, first.lineHeight, first.fontWeight],
      padding: [getComputedStyle(cells[0]).paddingLeft, getComputedStyle(cells[2]).paddingRight],
      inks: inner.slice(0, 7).map((c) => getComputedStyle(c).color),
      align: getComputedStyle(inner[2]).justifyContent,
      icon: getComputedStyle(link).color,
    }).toEqual({
      font: ['15px', '20px', '400'],
      padding: ['12px', '12px'],
      inks: Array(7).fill(ink),
      align: 'flow-end',
      icon,
    });
  };

const PRIMARY = 'rgb(19, 47, 47)';
const LOW_SAMPLE = 'rgb(157, 179, 179)';
const NONE = 'rgba(0, 0, 0, 0)';
const SECONDARY = 'rgb(69, 101, 101)';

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
  play: check(LOW_SAMPLE, NONE, LOW_SAMPLE),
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

// Figma Table Cell Type=Number change (1441:8533) in the row: each number with its A − B
// (Figma 1043:15097 sample: +24.6 · −0.22 · −0.2 · −0.35 · +31).
export const WithChanges: Story = {
  name: 'Number change',
  args: {
    changes: {
      engagements: { text: '+24.6', tone: 'increase' },
      deathsPer100: { text: '\u22120.22', tone: 'decrease' },
      killTime: { text: '\u22120.2', tone: 'decrease' },
      hpUsed: { text: '\u22120.35', tone: 'decrease' },
      level: { text: '+31', tone: 'increase' },
    },
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}1441-8533` } },
  play: async ({ canvas, canvasElement }) => {
    const [up, down] = [...canvasElement.querySelectorAll('[data-slot="table-cell-change"]')];
    await expect(up.firstChild?.textContent).toBe('+24.6');
    await expect(down.firstChild?.textContent).toBe('\u22120.22');
    // Screen readers hear what the change is against.
    await expect(up).toHaveTextContent('+24.6 비교 B 대비');
    // AK/Caption in a 46 box, 8 after the value; increase-3 #af2b25, decrease-3 #2457a6.
    await expect(up.getBoundingClientRect().width).toBe(46);
    await expect(getComputedStyle(up).fontSize).toBe('13px');
    await expect(getComputedStyle(up).color).toBe('rgb(175, 43, 37)');
    await expect(getComputedStyle(down).color).toBe('rgb(36, 87, 166)');
    const value = canvas.getByText('110.4');
    await expect(up.getBoundingClientRect().left - value.getBoundingClientRect().right).toBe(8);
    await expect(canvasElement.querySelectorAll('[data-slot="table-cell-change"]')).toHaveLength(5);
  },
};

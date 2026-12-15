import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { Marker } from './marker';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// One story per Figma variant of Marker (291:113): Shape × Fill. Expected numbers are the Figma
// node values (bounding box in the 12×12 frame, colors as rgb of the bound variables).
const meta = {
  title: 'Foundation/Marker',
  component: Marker,
  args: { shape: 'circle', fill: 'solid' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}291-113` },
  },
} satisfies Meta<typeof Marker>;

export default meta;

type Story = StoryObj<typeof meta>;

const round = (box: DOMRect) =>
  [box.x, box.y, box.width, box.height].map((v) => Math.round(v * 100) / 100);

/** Bounding box of a drawn part as [x, y, width, height] (first part = the series shape). */
const partBox = (root: HTMLElement, selector = 'svg > :first-child'): number[] => {
  const part = root.querySelector(selector);
  if (!(part instanceof SVGGraphicsElement)) throw new Error(`${selector} not found`);
  return round(part.getBBox());
};

const fillOf = (el: Element | null) => (el ? getComputedStyle(el).fill : '');

// viz/period/current #03797a, viz/emphasis/reference #39363a, bg/surface #ffffff,
// viz/low-sample ash/300 #d2cdc7.
const VALUE = 'rgb(3, 121, 122)';
const REFERENCE = 'rgb(57, 54, 58)';
const SURFACE = 'rgb(255, 255, 255)';
const LOW_SAMPLE = 'rgb(210, 205, 199)';

export const Circle: Story = {
  args: { shape: 'circle' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-97` } },
  play: async ({ canvasElement }) => {
    await expect(partBox(canvasElement)).toEqual([2, 2, 8, 8]);
    await expect(fillOf(canvasElement.querySelector('svg > :first-child'))).toBe(VALUE);
  },
};

export const Square: Story = {
  args: { shape: 'square' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-99` } },
  play: async ({ canvasElement }) => {
    await expect(partBox(canvasElement)).toEqual([2, 2, 8, 8]);
  },
};

export const Diamond: Story = {
  args: { shape: 'diamond' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-101` } },
  play: async ({ canvasElement }) => {
    await expect(partBox(canvasElement)).toEqual([1, 1, 10, 10]);
  },
};

export const Triangle: Story = {
  args: { shape: 'triangle' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-104` } },
  play: async ({ canvasElement }) => {
    await expect(partBox(canvasElement)).toEqual([1, 1.5, 10, 9]);
  },
};

export const Bar: Story = {
  args: { shape: 'bar' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-107` } },
  play: async ({ canvasElement }) => {
    await expect(partBox(canvasElement)).toEqual([1, 1, 10, 10]);
    await expect(canvasElement.querySelector('rect')?.getAttribute('rx')).toBe('2');
  },
};

export const Line: Story = {
  args: { shape: 'line' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-109` } },
  play: async ({ canvasElement }) => {
    await expect(partBox(canvasElement)).toEqual([0, 4.75, 12, 2.5]);
  },
};

export const Dash: Story = {
  args: { shape: 'dash' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-111` } },
  play: async ({ canvasElement }) => {
    const line = canvasElement.querySelector('line');
    await expect(line?.getAttribute('stroke-dasharray')).toBe('3 2');
    await expect(line?.getAttribute('stroke-width')).toBe('1.5');
    await expect(line ? getComputedStyle(line).stroke : '').toBe(REFERENCE);
  },
};

export const Tick: Story = {
  args: { shape: 'tick' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1015-4393` } },
  play: async ({ canvasElement }) => {
    await expect(partBox(canvasElement)).toEqual([5, 0, 2, 12]);
    await expect(fillOf(canvasElement.querySelector('svg > :first-child'))).toBe(REFERENCE);
  },
};

// Fill=Hollow: a bg/surface hole on the shape leaves a 1.5 ring.
const hollowPlay =
  (hole: number[]): Story['play'] =>
  async ({ canvasElement }) => {
    await expect(partBox(canvasElement, 'svg > :nth-child(2)')).toEqual(hole);
    await expect(fillOf(canvasElement.querySelector('svg > :nth-child(2)'))).toBe(SURFACE);
  };

export const CircleHollow: Story = {
  args: { shape: 'circle', fill: 'hollow' },
  parameters: { design: { type: 'figma', url: `${FIGMA}960-4174` } },
  play: hollowPlay([3.5, 3.5, 5, 5]),
};

export const SquareHollow: Story = {
  args: { shape: 'square', fill: 'hollow' },
  parameters: { design: { type: 'figma', url: `${FIGMA}960-4177` } },
  play: hollowPlay([3.5, 3.5, 5, 5]),
};

export const DiamondHollow: Story = {
  args: { shape: 'diamond', fill: 'hollow' },
  parameters: { design: { type: 'figma', url: `${FIGMA}960-4180` } },
  play: hollowPlay([3.12, 3.12, 5.76, 5.76]),
};

export const TriangleHollow: Story = {
  args: { shape: 'triangle', fill: 'hollow' },
  parameters: { design: { type: 'figma', url: `${FIGMA}960-4183` } },
  play: hollowPlay([3.55, 4.59, 4.9, 4.41]),
};

// Fill=Hatch: a bg/surface 60% veil with 45° stripe holes, clipped to the shape.
const hatchPlay: Story['play'] = async ({ canvasElement }) => {
  const veil = canvasElement.querySelector('[data-part="veil"]');
  await expect(fillOf(veil)).toBe(SURFACE);
  await expect(veil ? getComputedStyle(veil).opacity : '').toBe('0.6');
  await expect(veil?.getAttribute('clip-path')).toMatch(/^url\(#marker-hatch-/);
};

export const BarHatch: Story = {
  args: { shape: 'bar', fill: 'hatch' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1015-4370` } },
  play: hatchPlay,
};

export const SquareHatch: Story = {
  args: { shape: 'square', fill: 'hatch' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1015-4376` } },
  play: hatchPlay,
};

// Fill=Faded (Figma 1015:4382–4388): the shape at full strength with a bg/surface hole at 60%
// (circle r 2.5, square 5, as the Hollow hole).
const fadedPlay: Story['play'] = async ({ canvasElement }) => {
  const shape = canvasElement.querySelector('svg > :first-child');
  await expect(shape ? getComputedStyle(shape).opacity : '').toBe('1');
  await expect(fillOf(shape)).toBe(VALUE);
  const hole = canvasElement.querySelector('svg > :nth-child(2)');
  await expect(hole ? getComputedStyle(hole).opacity : '').toBe('0.6');
  await expect(hole ? getComputedStyle(hole).fill : '').toBe('rgb(255, 255, 255)');
};

export const CircleFaded: Story = {
  args: { shape: 'circle', fill: 'faded' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1015-4382` } },
  play: fadedPlay,
};

export const SquareFaded: Story = {
  args: { shape: 'square', fill: 'faded' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1015-4384` } },
  play: fadedPlay,
};

export const DiamondFaded: Story = {
  args: { shape: 'diamond', fill: 'faded' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1015-4386` } },
  play: fadedPlay,
};

export const TriangleFaded: Story = {
  args: { shape: 'triangle', fill: 'faded' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1015-4388` } },
  play: fadedPlay,
};

// Bar adds a 1px inside dashed border (2 on, 2 off) in viz/low-sample.
export const BarFaded: Story = {
  args: { shape: 'bar', fill: 'faded' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1015-4390` } },
  play: async ({ canvasElement }) => {
    const shape = canvasElement.querySelector('svg > :first-child');
    await expect(shape ? getComputedStyle(shape).opacity : '').toBe('0.4');
    const border = canvasElement.querySelector('[data-part="border"]');
    await expect(border ? getComputedStyle(border).stroke : '').toBe(LOW_SAMPLE);
    await expect(border?.getAttribute('stroke-width')).toBe('1');
    await expect(border?.getAttribute('stroke-dasharray')).toBe('2 2');
    await expect(partBox(canvasElement, '[data-part="border"]')).toEqual([1.5, 1.5, 9, 9]);
  },
};

// Not a Figma variant: the swatch of the Change Badge Sample=Low (difficulty card legend) takes the
// badge's dash, 3 2, in the same viz/low-sample.
export const BarFadedBadgeDash: Story = {
  name: 'Bar · Faded · badge dash',
  args: { shape: 'bar', fill: 'faded', dash: '3 2' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-279` } },
  play: async ({ canvasElement }) => {
    const border = canvasElement.querySelector('[data-part="border"]');
    await expect(border ? getComputedStyle(border).stroke : '').toBe(LOW_SAMPLE);
    await expect(border?.getAttribute('stroke-dasharray')).toBe('3 2');
  },
};

// A Fill that Figma does not draw for the shape (line has no hollow) falls back to solid.
export const UnsupportedFillFallsBack: Story = {
  args: { shape: 'line', fill: 'hollow' },
  parameters: { design: { type: 'figma', url: `${FIGMA}291-109` } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')?.dataset.fill).toBe('solid');
    await expect(canvasElement.querySelectorAll('svg > *')).toHaveLength(1);
  },
};

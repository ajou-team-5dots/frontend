import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { DATAVIZ } from '@/styles/tokens';

import { ChartHatch } from './hatch';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// One story per Figma variant (Style=Subtle|Default), each 480×48 over a viz/activity/gather
// swatch as on the Figma entry (Backdrop 962:4188).
const meta = {
  title: 'ChartParts/Hatch',
  component: ChartHatch,
  args: { width: 480, height: 48 },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}1016-4323` },
  },
  render: (args) => (
    <svg width={480} height={48} role="img" aria-label="표본 부족 빗금">
      <rect width={480} height={48} fill={DATAVIZ.activity.gather} />
      <ChartHatch {...args} />
    </svg>
  ),
} satisfies Meta<typeof ChartHatch>;

export default meta;

type Story = StoryObj<typeof meta>;

// Figma 1016:4320: bg/surface veil at 60% with holes 1.41 wide every 8.5 along x.
export const Subtle: Story = {
  args: { variant: 'subtle' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1016-4320` } },
  play: async ({ canvasElement }) => {
    const pattern = canvasElement.querySelector('pattern');
    if (!pattern) throw new Error('pattern not found');
    await expect(pattern.getAttribute('width')).toBe('8.5');
    const veil = pattern.querySelector('path');
    if (!veil) throw new Error('veil not found');
    await expect(getComputedStyle(veil).fill).toBe('rgb(255, 255, 255)');
    await expect(veil.getAttribute('fill-opacity')).toBe('0.6');
    await expect(veil.getAttribute('fill-rule')).toBe('evenodd');
  },
};

// Figma 962:4174: bg/surface lines 1.5 thick every 6 along x (older screens only).
export const Default: Story = {
  args: { variant: 'default' },
  parameters: { design: { type: 'figma', url: `${FIGMA}962-4174` } },
  play: async ({ canvasElement }) => {
    const pattern = canvasElement.querySelector('pattern');
    if (!pattern) throw new Error('pattern not found');
    await expect(pattern.getAttribute('width')).toBe('6');
    const lines = pattern.querySelector('path');
    if (!lines) throw new Error('lines not found');
    await expect(getComputedStyle(lines).stroke).toBe('rgb(255, 255, 255)');
    await expect(lines.getAttribute('stroke-width')).toBe('1.5');
  },
};

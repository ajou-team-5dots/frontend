import { describe, expect, it } from 'vitest';

import { changePoints, formatPoints, layoutFlow, type FlowLayoutLink } from './sankey-layout';

// Figma 1451:11350's example as runs: A 200 and B 100 entries, so every share is the Figma
// percent (A 65 · 29 · 6, B 51 · 43 · 6; after the first fight A 52 · 35 · 4 · 3, B 47 · 40 · 3 · 4).
const NODES = [
  { key: 'entry', label: '입장' },
  { key: 'noMining', label: '채굴 없이 교전' },
  { key: 'mined', label: '채굴 후 교전' },
  { key: 'leftEarly', label: '무교전 퇴장' },
  { key: 'first', label: '첫 교전' },
  { key: 'mining', label: '채굴' },
  { key: 'next', label: '다음 전투' },
  { key: 'death', label: '사망' },
  { key: 'left', label: '퇴장' },
];
const LINKS: FlowLayoutLink[] = [
  { source: 'entry', target: 'noMining', value: 130, compareValue: 51 },
  { source: 'entry', target: 'mined', value: 58, compareValue: 43 },
  { source: 'entry', target: 'leftEarly', value: 12, compareValue: 6 },
  { source: 'noMining', target: 'first', value: 130, compareValue: 51 },
  { source: 'mined', target: 'first', value: 58, compareValue: 43 },
  { source: 'first', target: 'mining', value: 104, compareValue: 47 },
  { source: 'first', target: 'next', value: 70, compareValue: 40 },
  { source: 'first', target: 'death', value: 8, compareValue: 3 },
  { source: 'first', target: 'left', value: 6, compareValue: 4 },
];

describe('layoutFlow (Figma 1451:11350 at 1602)', () => {
  const layout = layoutFlow(NODES, LINKS, 1602);
  const node = (key: string) => layout.nodes.find((n) => n.key === key);
  const link = (source: string, target: string) =>
    layout.links.find((l) => l.source === source && l.target === target);

  it('puts the node columns where Figma does', () => {
    expect(['entry', 'noMining', 'first', 'mining'].map((key) => node(key)?.x)).toEqual([
      163, 491, 966, 1351,
    ]);
  });

  it('draws the overlap in teal and the A−B part under it, 2.5 per percent', () => {
    expect(link('entry', 'noMining')).toMatchObject({
      base: 127.5,
      extra: { kind: 'rise', thickness: 35 },
    });
    expect(link('entry', 'mined')).toMatchObject({
      base: 72.5,
      extra: { kind: 'fall', thickness: 35 },
    });
    expect(link('entry', 'leftEarly')?.extra).toBeUndefined();
    expect(link('first', 'mining')).toMatchObject({
      base: 117.5,
      extra: { kind: 'rise', thickness: 12.5 },
    });
    expect(link('first', 'left')).toMatchObject({
      base: 7.5,
      extra: { kind: 'fall', thickness: 2.5 },
    });
  });

  it('makes nodes as tall as their bands with 2 between them', () => {
    expect(
      ['entry', 'noMining', 'mined', 'leftEarly', 'first', 'mining', 'next', 'death', 'left'].map(
        (key) => node(key)?.height,
      ),
    ).toEqual([289, 162.5, 107.5, 15, 272, 130, 100, 10, 10]);
  });

  it('gives each state its share of the entry and %p of A − B', () => {
    expect(node('first')?.aShare).toBe(94);
    expect(
      ['noMining', 'mined', 'leftEarly', 'mining', 'next', 'death', 'left'].map((key) =>
        changePoints(node(key)?.aShare ?? 0, node(key)?.bShare),
      ),
    ).toEqual([14, -14, null, 5, -5, 1, -1]);
    expect([formatPoints(14), formatPoints(-14)]).toEqual(['+14%p', '−14%p']);
  });

  it('keeps every node inside the plot span', () => {
    layout.nodes.forEach((n) => {
      expect(n.y).toBeGreaterThanOrEqual(16);
      expect(n.y + n.height).toBeLessThanOrEqual(327);
    });
  });

  it('draws only A without a compare value', () => {
    const only = layoutFlow(
      NODES,
      LINKS.map(({ compareValue: _b, ...rest }) => rest),
      1602,
    );
    expect(only.compare).toBe(false);
    expect(only.links.every((l) => l.extra === undefined && l.b === undefined)).toBe(true);
    expect(only.links.find((l) => l.target === 'noMining')?.base).toBe(162.5);
  });
});

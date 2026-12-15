import { describe, expect, it } from 'vitest';

import {
  changePoints,
  formatPoints,
  layoutFlow,
  roundPoints,
  spreadLabels,
  type FlowLayoutLink,
} from './sankey-layout';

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

describe('last column labels', () => {
  // Review case: A 채굴 60 · 다음 전투 30 · 사망 1 · 퇴장 1, B 40 · 50 · 0.5 · 0.5 (of 100 each).
  // 사망 and 퇴장 are 2.5 tall and sat 14.4 apart, so their labels overlapped.
  const TIGHT: FlowLayoutLink[] = [
    { source: 'entry', target: 'noMining', value: 50, compareValue: 45 },
    { source: 'entry', target: 'mined', value: 42, compareValue: 46 },
    { source: 'entry', target: 'leftEarly', value: 8, compareValue: 9 },
    { source: 'noMining', target: 'first', value: 50, compareValue: 45 },
    { source: 'mined', target: 'first', value: 42, compareValue: 46 },
    { source: 'first', target: 'mining', value: 60, compareValue: 40 },
    { source: 'first', target: 'next', value: 30, compareValue: 50 },
    { source: 'first', target: 'death', value: 1, compareValue: 0.5 },
    { source: 'first', target: 'left', value: 1, compareValue: 0.5 },
  ];

  it('keeps 20 between the label centers of small nodes side by side', () => {
    const layout = layoutFlow(NODES, TIGHT, 1602);
    const last = ['mining', 'next', 'death', 'left'].map((key) =>
      layout.nodes.find((n) => n.key === key),
    );
    const middles = last.map((n) => (n?.y ?? 0) + (n?.height ?? 0) / 2);
    // The nodes themselves stay where they were: 사망 and 퇴장 about 14.4 apart (under a line).
    expect(middles[3] - middles[2]).toBeCloseTo(14.5, 0);
    expect(middles[3] - middles[2]).toBeLessThan(20);
    const labels = last.map((n) => n?.labelY ?? 0);
    labels.slice(1).forEach((y, i) => expect(y - labels[i]).toBeGreaterThanOrEqual(20 - 1e-9));
    // Labels stay on the plot (352, half a line from its foot).
    expect(labels[3]).toBeLessThanOrEqual(342);
  });

  it('pushes labels down from the top and back up from the foot', () => {
    expect(spreadLabels([10, 15, 50], 20, 342)).toEqual([10, 30, 50]);
    expect(spreadLabels([300, 330, 335], 20, 342)).toEqual([300, 322, 342]);
    expect(spreadLabels([320, 330, 335], 20, 342)).toEqual([302, 322, 342]);
  });
});

describe('a compare period without entered runs', () => {
  it('draws A alone when every B value is 0 (entryB 0)', () => {
    const layout = layoutFlow(
      NODES,
      LINKS.map((link) => ({ ...link, compareValue: 0 })),
      1602,
    );
    expect(layout.compare).toBe(false);
    expect(layout.entryB).toBeUndefined();
    expect(layout.links.every((l) => l.extra === undefined && l.b === undefined)).toBe(true);
    expect(layout.nodes.every((n) => n.bShare === undefined)).toBe(true);
  });
});

describe('roundPoints', () => {
  it('rounds halves away from 0 on both sides', () => {
    expect(roundPoints(10.5, 10)).toBe(1);
    expect(roundPoints(10, 10.5)).toBe(-1);
    expect(roundPoints(10.4, 10)).toBe(0);
    expect(Object.is(roundPoints(10, 10.4), 0)).toBe(true);
    expect(roundPoints(10, undefined)).toBeNull();
    expect(formatPoints(roundPoints(10, 10.4) ?? 1)).toBe('0%p');
  });
});

describe('band order', () => {
  it('stacks bands in the order of the nodes at their other end, whatever the link order', () => {
    const ordered = layoutFlow(NODES, LINKS, 1602);
    const shuffled = layoutFlow(NODES, [...LINKS].reverse(), 1602);
    const ends = (layout: typeof ordered) =>
      Object.fromEntries(
        layout.links.map((l) => [`${l.source}-${l.target}`, [l.y0, l.y1]] as const),
      );
    expect(ends(shuffled)).toEqual(ends(ordered));
    // Out of 첫 교전: 채굴 over 다음 전투 over 사망 over 퇴장.
    const y0 = ['mining', 'next', 'death', 'left'].map(
      (target) => ordered.links.find((l) => l.source === 'first' && l.target === target)?.y0 ?? 0,
    );
    expect([...y0].sort((p, q) => p - q)).toEqual(y0);
  });
});

describe('flows in one period only', () => {
  // A 100 and B 100 entries: 무교전 퇴장 only in A (10), 사망 only in B (5).
  const ONE_SIDED: FlowLayoutLink[] = [
    { source: 'entry', target: 'noMining', value: 50, compareValue: 50 },
    { source: 'entry', target: 'mined', value: 40, compareValue: 50 },
    { source: 'entry', target: 'leftEarly', value: 10, compareValue: 0 },
    { source: 'noMining', target: 'first', value: 50, compareValue: 50 },
    { source: 'mined', target: 'first', value: 40, compareValue: 50 },
    { source: 'first', target: 'mining', value: 60, compareValue: 55 },
    { source: 'first', target: 'next', value: 30, compareValue: 40 },
    { source: 'first', target: 'death', value: 0, compareValue: 5 },
  ];
  const layout = layoutFlow(NODES, ONE_SIDED, 1602);
  const link = (source: string, target: string) =>
    layout.links.find((l) => l.source === source && l.target === target);
  const node = (key: string) => layout.nodes.find((n) => n.key === key);

  it('draws a flow only A has as all rise, no teal', () => {
    const onlyA = link('entry', 'leftEarly');
    expect(onlyA?.base).toBe(0);
    expect(onlyA?.extra).toEqual({ kind: 'rise', thickness: 25 });
    expect(changePoints(onlyA?.aShare ?? 0, onlyA?.bShare)).toBe(10);
    expect(node('leftEarly')).toMatchObject({ aShare: 10, bShare: 0, height: 25 });
  });

  it('draws a flow only B has as all fall, its node A 0%', () => {
    const onlyB = link('first', 'death');
    expect(onlyB?.a).toBe(0);
    expect(onlyB?.base).toBe(0);
    expect(onlyB?.extra).toEqual({ kind: 'fall', thickness: 12.5 });
    expect(node('death')).toMatchObject({ aShare: 0, bShare: 5, height: 12.5 });
    // 퇴장 has no runs in either: not drawn.
    expect(node('left')).toBeUndefined();
  });
});

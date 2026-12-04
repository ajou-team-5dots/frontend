// Builds src/styles/tokens.css and src/styles/tokens.ts from design-tokens/tokens.json (DTCG).
// Run with `pnpm tokens`; `pnpm tokens --check` fails when the generated files are stale.
//
// CSS variable names follow the Figma rule --ak-{group}-{role}-{variant} (docs/DESIGN_TOKENS.md):
//   primitive.<family>.<step>  -> --ak-<family>-<step>  (e.g. --ak-neutral-25. Hidden in Figma:
//                                 components use color.* and dataviz.* instead)
//   color.<group>.<name>       -> --ak-<group>-<name>   (e.g. --ak-text-action)
//   dataviz.<group>.<name>     -> --ak-viz-<group>-<name> (e.g. --ak-viz-dungeon-forest)
//   anything else              -> --ak-<path>           (e.g. --ak-space-16, --ak-font-size-15)
//   legacy.*                   -> the old front-demo names (--ink, --chart-death, --corner-panel …)
//                                 until globals.css stops using them
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = join(ROOT, 'design-tokens/tokens.json');
const CSS_OUT = join(ROOT, 'src/styles/tokens.css');
const TS_OUT = join(ROOT, 'src/styles/tokens.ts');
const MIX = 'org.5dots.mix';
const HEADER = 'Generated from design-tokens/tokens.json by `pnpm tokens`. Do not edit by hand.';

const tree = JSON.parse(readFileSync(SOURCE, 'utf8'));

/** Every token (an object with $value) with its path and inherited $type. */
const collect = (node, path, type, out) => {
  const groupType = node.$type ?? type;
  if ('$value' in node) {
    out.push({ path, type: groupType, node });
    return out;
  }
  Object.entries(node)
    .filter(([k, v]) => !k.startsWith('$') && typeof v === 'object')
    .forEach(([k, v]) => collect(v, [...path, k], groupType, out));
  return out;
};
const tokens = collect(tree, [], undefined, []);
const byPath = new Map(tokens.map((t) => [t.path.join('.'), t]));

/** What stands for the Figma collection in CSS names: nothing for primitive and color, `viz` for
 * Data Viz (Figma code syntax --ak-viz-dungeon-forest). Other groups keep their full path. */
const PREFIX = { primitive: [], color: [], dataviz: ['viz'] };

const legacyName = (path) => {
  const [head, ...rest] = path;
  if (head === 'color') return `--${(rest[0] === 'base' ? rest.slice(1) : rest).join('-')}`;
  if (head === 'motion') return `--${rest.join('-')}`;
  if (head === 'radius') return `--corner-${rest.join('-')}`;
  return `--${path.join('-')}`;
};

const cssName = (path) => {
  const [head, ...rest] = path;
  if (head === 'legacy') return legacyName(rest);
  return `--ak-${(Object.hasOwn(PREFIX, head) ? [...PREFIX[head], ...rest] : path).join('-')}`;
};

// Two tokens must never write the same CSS variable (e.g. a primitive and a semantic color).
const owners = new Map();
tokens.forEach((t) => {
  const name = cssName(t.path);
  if (owners.has(name)) {
    throw new Error(`${name} comes from both ${owners.get(name)} and ${t.path.join('.')}`);
  }
  owners.set(name, t.path.join('.'));
});

const ALIAS = /^\{([^}]+)\}$/;
const target = (ref) => {
  const t = byPath.get(ref);
  if (!t) throw new Error(`Unknown token reference {${ref}}`);
  return t;
};

/** CSS font-family list; names that are not a single word get quotes ('Roboto Mono'). */
const family = (v) =>
  [v]
    .flat()
    .map((n) => (/^[a-z-]+$/i.test(n) ? n : `'${n}'`))
    .join(', ');

/** CSS box-shadow from one DTCG shadow layer or a list of them (first layer on top). */
const shadow = (v) =>
  [v]
    .flat()
    .map((l) => {
      const color = typeof l.color === 'string' && l.color.match(ALIAS);
      const paint = color ? `var(${cssName(target(color[1]).path)})` : l.color;
      const parts = [l.offsetX, l.offsetY, l.blur, l.spread, paint];
      return (l.inset ? ['inset', ...parts] : parts).join(' ');
    })
    .join(', ');

/** A plain value: number, "12px", "120ms", [x1, y1, x2, y2], a font family, a shadow or a color. */
const plain = (type, v) => {
  if (type === 'cubicBezier') return `cubic-bezier(${v.join(', ')})`;
  if (type === 'fontFamily') return family(v);
  if (type === 'shadow') return shadow(v);
  if (typeof v === 'object' && v !== null && 'value' in v) return `${v.value}${v.unit}`;
  return String(v);
};

/** CSS value: aliases become var(), mixes become color-mix(). */
const cssValue = (t) => {
  const raw = t.node.$value;
  const alias = typeof raw === 'string' && raw.match(ALIAS);
  const base = alias ? `var(${cssName(target(alias[1]).path)})` : plain(t.type, raw);
  const mix = t.node.$extensions?.[MIX];
  if (!mix) return base;
  const other = mix.with.match(ALIAS);
  const withValue = other ? `var(${cssName(target(other[1]).path)})` : mix.with;
  const pct = Math.round(mix.amount * 10000) / 100;
  return `color-mix(in oklab, ${base} ${pct}%, ${withValue})`;
};

/** Resolved raw value for TS: numbers for number/fontWeight/dimension/duration, [x1, y1, x2, y2] for
 * cubicBezier, the family name for fontFamily, strings otherwise. */
const resolved = (t) => {
  const raw = t.node.$value;
  if (t.type === 'cubicBezier') return raw;
  const alias = typeof raw === 'string' && raw.match(ALIAS);
  if (alias) return resolved(target(alias[1]));
  if (t.type === 'number' || t.type === 'fontWeight' || t.type === 'fontFamily') return raw;
  if (t.type === 'dimension' || t.type === 'duration') {
    return typeof raw === 'object' ? raw.value : Number.parseFloat(raw);
  }
  return plain(t.type, raw);
};

const camel = (s) => s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

/** Nested object for TS below a group prefix; groups keyed 1..n become arrays (seq-blue steps). */
const nest = (list, depth, leaf) => {
  const root = {};
  list.forEach((t) => {
    let cur = root;
    t.path.slice(depth, -1).forEach((k) => {
      cur[k] ??= {};
      cur = cur[k];
    });
    cur[t.path.at(-1)] = leaf(t);
  });
  const arrays = (o) => {
    if (typeof o !== 'object' || Array.isArray(o)) return o;
    const keys = Object.keys(o);
    if (keys.length && keys.every((k, i) => k === String(i + 1))) return keys.map((k) => o[k]);
    return Object.fromEntries(keys.map((k) => [camel(k), arrays(o[k])]));
  };
  return arrays(root);
};

/** Tokens under a group prefix such as ['color'] or ['font', 'size']. */
const group = (prefix) => tokens.filter((t) => prefix.every((k, i) => t.path[i] === k));
const desc = (t) => t.node.$description ?? '';

const css = [
  `/* ${HEADER} */`,
  ':root {',
  // The description goes on its own line above the variable, so long notes never make Prettier
  // split the value across lines.
  ...tokens.flatMap((t) => [
    ...(desc(t) ? [`  /* ${desc(t).replaceAll('*/', '')} */`] : []),
    `  ${cssName(t.path)}: ${cssValue(t)};`,
  ]),
  '}',
  '',
].join('\n');

// [export name, group prefix, leaf, doc]. Primitive colors are left out on purpose: components use
// the semantic and data viz colors, as in Figma (TOKEN_LIST still lists them).
const cssVar = (t) => `var(${cssName(t.path)})`;
const exported = [
  ['COLOR', ['color'], cssVar, 'CSS var() for each semantic color (Figma AK · 02 Color).'],
  ['DATAVIZ', ['dataviz'], cssVar, 'CSS var() for each chart color (Figma AK · 03 Data Viz).'],
  ['SPACE', ['space'], resolved, 'Spacing, px (Figma AK · 04 Dimension).'],
  ['RADIUS', ['radius'], resolved, 'Corner radius, px.'],
  ['BORDER_WIDTH', ['border-width'], resolved, 'Border width, px.'],
  ['SIZE', ['size'], resolved, 'Icon, control and target sizes, px.'],
  ['STROKE', ['stroke'], resolved, 'Stroke width for icons, chart lines and the focus ring, px.'],
  ['LAYOUT', ['layout'], resolved, 'Page layout, px (columns is a count).'],
  ['OPACITY', ['opacity'], resolved, 'Opacity, 0–1 (Figma stores 0–100).'],
  [
    'FONT',
    ['font'],
    resolved,
    'Font family names, weights (100–900), sizes and line heights (px).',
  ],
  [
    'TYPOGRAPHY',
    ['typography'],
    resolved,
    'Text styles AK/* (Figma): font size and line height in px, weight 100–900.',
  ],
  ['SHADOW', ['shadow'], cssVar, 'CSS var() for each effect style (box-shadow).'],
];

const list = tokens.map((t) => ({
  path: t.path.join('.'),
  type: t.type,
  cssVar: cssName(t.path),
  css: cssValue(t),
  value: resolved(t),
  description: desc(t),
}));

const ts = [
  `// ${HEADER}`,
  '',
  ...exported.flatMap(([name, prefix, leaf, doc]) => [
    `/** ${doc} */`,
    `export const ${name} = ${JSON.stringify(nest(group(prefix), prefix.length, leaf), null, 2)} as const;`,
    '',
  ]),
  'export interface TokenEntry {',
  '  path: string;',
  '  type: string;',
  '  cssVar: string;',
  '  css: string;',
  '  value: string | number | readonly number[];',
  '  description: string;',
  '}',
  '',
  '/** Every token, in file order. */',
  `export const TOKEN_LIST: TokenEntry[] = ${JSON.stringify(list, null, 2)};`,
  '',
].join('\n');

const prettier = (file, text) =>
  execFileSync(join(ROOT, 'node_modules/.bin/prettier'), ['--stdin-filepath', file], {
    input: text,
    encoding: 'utf8',
  });

const outputs = [
  [CSS_OUT, prettier(CSS_OUT, css)],
  [TS_OUT, prettier(TS_OUT, ts)],
];

if (process.argv.includes('--check')) {
  const stale = outputs.filter(([file, text]) => {
    try {
      return readFileSync(file, 'utf8') !== text;
    } catch {
      return true;
    }
  });
  stale.forEach(([file]) => process.stderr.write(`stale: ${file} (run pnpm tokens)\n`));
  process.exitCode = stale.length ? 1 : 0;
} else {
  outputs.forEach(([file, text]) => writeFileSync(file, text));
  process.stdout.write(`tokens: ${tokens.length} -> src/styles/tokens.css, src/styles/tokens.ts\n`);
}

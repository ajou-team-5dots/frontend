// Builds src/styles/tokens.css, src/styles/theme.css and src/styles/tokens.ts from
// design-tokens/tokens.json (DTCG). Run with `pnpm tokens`; `pnpm tokens --check` fails when the
// generated files are stale.
//
// CSS variable names follow the Figma rule --ak-{group}-{role}-{variant} (docs/DESIGN_TOKENS.md):
//   primitive.<family>.<step>  -> --ak-<family>-<step>  (e.g. --ak-neutral-25. Hidden in Figma:
//                                 components use color.* and dataviz.* instead)
//   color.<group>.<name>       -> --ak-<group>-<name>   (e.g. --ak-text-action)
//   dataviz.<group>.<name>     -> --ak-viz-<group>-<name> (e.g. --ak-viz-dungeon-forest)
//   anything else              -> --ak-<path>           (e.g. --ak-space-16, --ak-font-size-15)
//
// Tailwind utilities (theme.css, an `@theme inline` block imported by src/app/globals.css). The
// utility repeats the CSS variable name after an `ak-` prefix, so a class always names its token:
//   color.* and dataviz.*  -> --color-ak-<name>       bg-ak-bg-canvas, text-ak-text-secondary,
//                                                     border-ak-border-subtle, fill-ak-viz-dungeon-forest
//   typography.<style>     -> --text-ak-<style>       text-ak-body-m (size + line height + weight)
//   font.size.<n>          -> --text-ak-<n>           text-ak-15
//   font.line-height.<n>   -> --leading-ak-<n>        leading-ak-20
//   font.weight.<name>     -> --font-weight-ak-<name> font-ak-bold
//   space.<n>              -> --spacing-ak-<n>        p-ak-16, gap-ak-12, mt-ak-4 (n = px)
//   radius.<xs…xl>         -> --radius-<name>         rounded-lg (replaces Tailwind's scale, so
//                                                     rounded-* means the Figma radii)
//   border-width.<name>    -> --border-width-ak-<name> border-(length:--ak-border-width-thin)
//                                                     (border-ak-thin exists, but @shadcn/lint
//                                                     reads it as a color)
//   stroke.<name>          -> --stroke-width-ak-<name> stroke-ak-chart-line
//   shadow.<name>          -> --shadow-ak-<name>      shadow-ak-elevation-1, shadow-ak-focus-ring
// Primitive colors, size.*, layout.* and opacity.* get no utility; use var(--ak-…) or the
// shorthand h-(--ak-size-control-md), opacity-(--ak-opacity-disabled). Opacity stays out of the
// theme because Tailwind would also accept it as a color modifier (bg-x/ak-hover) and write
// color-mix(… 0.08 …), which is invalid CSS; for a see-through color write bg-x/8 (Figma's %).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = join(ROOT, 'design-tokens/tokens.json');
const CSS_OUT = join(ROOT, 'src/styles/tokens.css');
const TS_OUT = join(ROOT, 'src/styles/tokens.ts');
const THEME_OUT = join(ROOT, 'src/styles/theme.css');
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

const cssName = (path) => {
  const [head, ...rest] = path;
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

/** Nested object for TS below a group prefix. Only dataviz sequential scales (seq-teal, seq-gray,
 * seq-gold) keyed 1..n become arrays; other numbered groups (shadow.elevation 1, 2) stay objects, so
 * SHADOW.elevation[1] is Elevation/1 rather than the second entry. */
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
  const arrays = (o, key = '') => {
    if (typeof o !== 'object' || Array.isArray(o)) return o;
    const keys = Object.keys(o);
    const steps = keys.length && keys.every((k, i) => k === String(i + 1));
    if (steps && key.startsWith('seq-')) return keys.map((k) => o[k]);
    return Object.fromEntries(keys.map((k) => [camel(k), arrays(o[k], k)]));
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

/** Tailwind theme variables (see the table at the top), each pointing at its token's variable. */
const themeVars = [
  ...[...group(['color']), ...group(['dataviz'])].map((t) => [
    `--color-${cssName(t.path).slice(2)}`,
    t,
  ]),
  ...group(['typography']).map((t) => {
    const style = t.path.slice(1, -1).join('-');
    const part = t.path.at(-1);
    return [`--text-ak-${style}${part === 'font-size' ? '' : `--${part}`}`, t];
  }),
  ...group(['font', 'size']).map((t) => [`--text-ak-${t.path.at(-1)}`, t]),
  ...group(['font', 'line-height']).map((t) => [`--leading-ak-${t.path.at(-1)}`, t]),
  ...group(['font', 'weight']).map((t) => [`--font-weight-ak-${t.path.at(-1)}`, t]),
  ...group(['space']).map((t) => [`--spacing-ak-${t.path.at(-1)}`, t]),
  // none and full stay Tailwind's own rounded-none / rounded-full (0 and a pill, as in Figma).
  ...group(['radius'])
    .filter((t) => !['none', 'full'].includes(t.path.at(-1)))
    .map((t) => [`--radius-${t.path.at(-1)}`, t]),
  ...group(['border-width']).map((t) => [`--border-width-ak-${t.path.at(-1)}`, t]),
  ...group(['stroke']).map((t) => [`--stroke-width-ak-${t.path.at(-1)}`, t]),
  ...group(['shadow']).map((t) => [`--shadow-ak-${t.path.slice(1).join('-')}`, t]),
];

const theme = [
  `/* ${HEADER} */`,
  '/* Tailwind utilities for the tokens in tokens.css. Naming: scripts/build-tokens.mjs. */',
  '@theme inline {',
  ...themeVars.map(([name, t]) => `  ${name}: var(${cssName(t.path)});`),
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

// Utility names per Tailwind theme namespace (text-ak-body-m -> text: ['ak-body-m']), so cn() in
// src/lib/utils.ts knows that text-ak-body-m is a font size and text-ak-text-primary a color and
// keeps both. Without it cn() treats every text-ak-* as one group and drops all but the last.
const NAMESPACES = [
  'color',
  'text',
  'leading',
  'font-weight',
  'spacing',
  'border-width',
  'stroke-width',
  'shadow',
];
const tailwindTheme = Object.fromEntries(
  NAMESPACES.map((ns) => [
    ns,
    themeVars
      .map(([name]) => name)
      .filter((name) => name.startsWith(`--${ns}-ak-`) && !name.slice(2).includes('--'))
      .map((name) => name.slice(ns.length + 3)),
  ]),
);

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
  '/** Utility names per Tailwind theme namespace, for cn() (src/lib/utils.ts). */',
  `export const TAILWIND_THEME = ${JSON.stringify(tailwindTheme, null, 2)} as const;`,
  '',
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

// Prettier's Tailwind plugin loads src/app/globals.css, which imports theme.css. Give it a first
// (unformatted) copy when the file does not exist yet, or every format below fails.
if (!existsSync(THEME_OUT)) writeFileSync(THEME_OUT, theme);

const prettier = (file, text) =>
  execFileSync(join(ROOT, 'node_modules/.bin/prettier'), ['--stdin-filepath', file], {
    input: text,
    encoding: 'utf8',
  });

const outputs = [
  [CSS_OUT, prettier(CSS_OUT, css)],
  [THEME_OUT, prettier(THEME_OUT, theme)],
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
  process.stdout.write(
    `tokens: ${tokens.length} -> src/styles/tokens.css, theme.css (${themeVars.length}), tokens.ts\n`,
  );
}

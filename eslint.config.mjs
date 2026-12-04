import { plugin as shadcn } from '@shadcn/lint';
import { defineConfig, globalIgnores } from 'eslint/config';
import { configs, plugins } from 'eslint-config-airbnb-extended';
import prettierConfig from 'eslint-config-prettier';

export default defineConfig([
  globalIgnores(['.next/**', 'out/**', 'build/**', 'storybook-static/**', 'next-env.d.ts']),

  // Airbnb style guide (JS + React + Next.js + TypeScript).
  // airbnb-extended bundles the Next.js plugin, so eslint-config-next is not used.
  plugins.stylistic,
  plugins.importX,
  plugins.node,
  plugins.react,
  plugins.reactA11y,
  plugins.reactHooks,
  plugins.next,
  plugins.typescriptEslint,
  ...configs.base.all,
  ...configs.react.all,
  ...configs.next.all,

  // Team overrides. Keep this list short and explain every entry in docs/CONVENTION.md.
  {
    rules: {
      // Next.js App Router requires default exports for page/layout files.
      'import-x/prefer-default-export': 'off',
      // React 17+ JSX transform: no need to import React.
      'react/react-in-jsx-scope': 'off',
      // Props spreading is the shadcn/ui component pattern.
      'react/jsx-props-no-spreading': 'off',
      // TypeScript types replace runtime prop-types.
      'react/require-default-props': 'off',
      // any disables type checking from that point on. Use unknown and narrow instead.
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    // @shadcn/lint: keep Tailwind classes inside the design system. Theme and components
    // are discovered from components.json. See docs/CONVENTION.md.
    files: ['src/**/*.{js,jsx,ts,tsx}'],
    plugins: { shadcn },
    rules: {
      // Pages must not restyle shadcn components via className; use variants and sizes.
      'shadcn/no-restyle': 'error',
      // Colors come from theme tokens only, never the raw Tailwind palette (bg-red-500).
      'shadcn/no-raw-colors': 'error',
      // Stay on the theme scale; no arbitrary values such as p-[13px] or bg-[#hex].
      'shadcn/no-arbitrary-values': 'error',
      // Styling goes through classes and tokens, not style={{}} or <style>.
      'shadcn/no-inline-styles': 'error',
      // Catch typos and classes Tailwind cannot generate.
      'shadcn/no-unknown-classes': 'error',
      // Classes must be static strings so the linter (and Tailwind) can read them.
      'shadcn/require-static-classes': 'error',
    },
  },
  {
    // shadcn/ui generated components are vendored code; keep them close to upstream.
    files: ['src/components/ui/**'],
    rules: {
      'import-x/no-extraneous-dependencies': 'off',
      'react/function-component-definition': 'off',
      'no-restricted-exports': 'off',
      // These files define the components' own styles, so restyling is their job.
      'shadcn/no-restyle': 'off',
    },
  },
  {
    // select.tsx defines its scroll buttons below SelectContent, as upstream does.
    files: ['src/components/ui/select.tsx'],
    rules: {
      '@typescript-eslint/no-use-before-define': 'off',
    },
  },

  {
    // Storybook config and stories run only in Storybook/Vitest, never in the Next.js app,
    // so they may import devDependencies (storybook, @tailwindcss/vite, storybook/test, ...).
    files: ['.storybook/**', '**/*.stories.tsx'],
    rules: {
      'import-x/no-extraneous-dependencies': [
        'error',
        // Same as airbnb except devDependencies: true.
        {
          devDependencies: true,
          optionalDependencies: false,
          peerDependencies: true,
          bundledDependencies: true,
        },
      ],
    },
  },

  {
    // Env vars (DB credentials etc.) may only be read in the server data layer. See docs/CONVENTION.md 7.
    files: ['src/**'],
    ignores: ['src/server/**'],
    rules: {
      'n/no-process-env': 'error',
    },
  },

  // Must stay last: turns off formatting rules that Prettier owns.
  prettierConfig,
]);

import type { StorybookConfig } from '@storybook/nextjs-vite';
import tailwindcss from '@tailwindcss/vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  addons: [
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
    // Shows the Figma node in parameters.design next to each story.
    '@storybook/addon-designs',
    // Hover/Pressed/Focus stories (one per Figma state variant) without real pointer input.
    'storybook-addon-pseudo-states',
  ],
  framework: '@storybook/nextjs-vite',
  // public/ (monster pictures) served at the same paths as in the app.
  staticDirs: ['../public'],
  // next.config.ts runs Tailwind through the Turbopack loader, which Vite does not read.
  // Storybook builds with Vite, so it needs the Vite plugin to compile src/app/globals.css.
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    plugins: [...(viteConfig.plugins ?? []), tailwindcss()],
  }),
};

export default config;

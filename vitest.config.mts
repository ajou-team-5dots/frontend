import path from 'node:path';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// Runs every story as a test in a real browser (Chromium via Playwright).
// See https://storybook.js.org/docs/writing-tests/integrations/vitest-addon
export default defineConfig({
  test: {
    projects: [
      // Unit tests of plain functions (src/**/*.test.ts) in Node. 'server-only' throws outside a
      // React Server bundle, so it is swapped for an empty module here.
      {
        resolve: {
          alias: {
            '@': path.join(import.meta.dirname, 'src'),
            'server-only': path.join(import.meta.dirname, 'src/test/server-only-stub.ts'),
          },
        },
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        extends: true,
        plugins: [storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') })],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});

import type { Preview } from '@storybook/nextjs-vite';
import { appFont } from '../src/lib/fonts';

import '../src/app/globals.css';

// Same as src/app/layout.tsx: put the next/font class on <html> so --font-app (Pretendard)
// reaches everything, including portals rendered outside the story root.
document.documentElement.classList.add(appFont.variable, 'antialiased');
// Same lang as the app, so screen readers and the a11y checks read Korean text correctly.
document.documentElement.lang = 'ko';

const preview: Preview = {
  // Every component gets an auto-generated docs page next to its stories.
  tags: ['autodocs'],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      // Any accessibility violation fails pnpm test:stories (the bar is zero violations).
      test: 'error',
    },
  },
};

export default preview;

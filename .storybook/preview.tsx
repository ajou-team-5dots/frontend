import type { Preview } from '@storybook/nextjs-vite';
import { appFont } from '../src/lib/fonts';

import '../src/app/globals.css';

// Same as src/app/layout.tsx: put the next/font class on <html> so --font-app (Pretendard)
// reaches everything, including portals rendered outside the story root.
document.documentElement.classList.add(appFont.variable, 'antialiased');

const preview: Preview = {
  decorators: [
    (Story) => (
      <div className={`${appFont.variable} font-sans text-foreground`}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      // 'todo' shows violations in the test UI without failing the run; 'error' fails it.
      test: 'todo',
    },
  },
};

export default preview;

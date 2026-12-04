import { createCn } from 'cn/config';

import { TAILWIND_THEME } from '@/styles/tokens';

// cn() merges Tailwind classes (last one wins within a group). It is taught the --ak-* utilities
// from theme.css, so text-ak-body-m (font size) and text-ak-text-primary (color) are different
// groups and both survive, as do border-ak-thin (width) and border-ak-border-subtle (color).
export const cn = createCn({
  extend: {
    theme: {
      color: [...TAILWIND_THEME.color],
      text: [...TAILWIND_THEME.text],
      leading: [...TAILWIND_THEME.leading],
      'font-weight': [...TAILWIND_THEME['font-weight']],
      spacing: [...TAILWIND_THEME.spacing],
      shadow: [...TAILWIND_THEME.shadow],
    },
    classGroups: {
      'border-w': [{ border: [...TAILWIND_THEME['border-width']] }],
      'stroke-w': [{ stroke: [...TAILWIND_THEME['stroke-width']] }],
    },
  },
});

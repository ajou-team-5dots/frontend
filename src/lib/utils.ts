import { createCn } from 'cn/config';

import { TAILWIND_THEME } from '@/styles/tokens';

// cn() merges Tailwind classes (last one wins within a group). It is taught the --ak-* utilities
// from theme.css, so text-ak-body-m (font size) and text-ak-text-primary (color) are different
// groups and both survive, as do border widths (border-(length:--ak-border-width-thin)) and
// border colors (border-ak-border-subtle). The border-ak-<width> groups below keep the short
// width names merging correctly too, but code writes the length form: @shadcn/lint reads
// border-ak-thin as a color.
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
      // One-side widths (border-b-(length:--ak-border-width-thick) for a tab underline) and divide widths, so they are
      // not taken for colors and dropped next to border-ak-border-selected.
      'border-w-x': [{ 'border-x': [...TAILWIND_THEME['border-width']] }],
      'border-w-y': [{ 'border-y': [...TAILWIND_THEME['border-width']] }],
      'border-w-s': [{ 'border-s': [...TAILWIND_THEME['border-width']] }],
      'border-w-e': [{ 'border-e': [...TAILWIND_THEME['border-width']] }],
      'border-w-bs': [{ 'border-bs': [...TAILWIND_THEME['border-width']] }],
      'border-w-be': [{ 'border-be': [...TAILWIND_THEME['border-width']] }],
      'border-w-t': [{ 'border-t': [...TAILWIND_THEME['border-width']] }],
      'border-w-r': [{ 'border-r': [...TAILWIND_THEME['border-width']] }],
      'border-w-b': [{ 'border-b': [...TAILWIND_THEME['border-width']] }],
      'border-w-l': [{ 'border-l': [...TAILWIND_THEME['border-width']] }],
      'divide-x': [{ 'divide-x': [...TAILWIND_THEME['border-width']] }],
      'divide-y': [{ 'divide-y': [...TAILWIND_THEME['border-width']] }],
      'stroke-w': [{ stroke: [...TAILWIND_THEME['stroke-width']] }],
    },
  },
});

'use client';

import { useCallback, useState } from 'react';

/**
 * Width of an element, kept up to date as it resizes (0 before the first measure, so the server
 * render and the first client render draw the Figma layout). A callback ref: every element it is
 * attached to is measured and observed, also one that appears later in the same instance (a
 * chart that switches between its one-period and two-period markup when B comes or goes), and the
 * observer goes with the element (React 19 ref cleanup).
 */
export function useElementWidth<T extends Element>() {
  const [width, setWidth] = useState(0);
  const ref = useCallback((element: T | null) => {
    if (!element) return undefined;
    const measure = () => setWidth(element.getBoundingClientRect().width);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

'use client';

import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Width of an element, kept up to date as it resizes (0 before the first measure, so the server
 * render and the first client render draw the Figma layout).
 */
export function useElementWidth<T extends Element>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => setWidth(element.getBoundingClientRect().width);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

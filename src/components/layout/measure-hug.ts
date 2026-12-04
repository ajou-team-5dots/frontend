// Play-test helper for "hug" boxes (no story or app code depends on the result's styling).
// Text widths differ by 1–2px between macOS and Linux Chromium, so stories do not compare
// text-driven widths with Figma numbers. They check the hug structure instead: the box is as
// wide as its children plus padding and gaps (or its own text), and narrower than its parent.

export interface HugMeasure {
  /** Rendered width of the box. */
  width: number;
  /** Children widths + gaps + horizontal padding, or the text width for a text-only box. */
  expected: number;
  /** Rendered width of the parent; a stretched box would match it. */
  parentWidth: number;
}

interface HugOptions {
  /** Left + right padding in px (Figma numbers). */
  paddingX?: number;
  /** Gap between children in px (Figma numbers). */
  gap?: number;
}

const widthOf = (element: Element) => element.getBoundingClientRect().width;

const textWidth = (element: Element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect().width;
};

export async function measureHug(
  element: Element | null | undefined,
  { paddingX = 0, gap = 0 }: HugOptions = {},
): Promise<HugMeasure> {
  if (!element?.parentElement) throw new Error('measureHug: element not found');
  await document.fonts.ready;
  const children = [...element.children];
  const content =
    children.length > 0
      ? children.reduce((sum, child) => sum + widthOf(child), 0) + gap * (children.length - 1)
      : textWidth(element);
  return {
    width: widthOf(element),
    expected: content + paddingX,
    parentWidth: widthOf(element.parentElement),
  };
}

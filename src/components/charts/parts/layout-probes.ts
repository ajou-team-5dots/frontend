// Layout reads for responsive play tests (stories only): the same checks as the screen audit of
// #89 (넘침 · 잘림 · 겹침 · 가로 스크롤) inside one box. Plain functions without storybook/test,
// so the stories make the assertions; every box is in viewport pixels (getBoundingClientRect).

/** One problem: its kind, a short text to find it, and by how many px. */
export interface LayoutIssue {
  kind: 'overflow' | 'clip' | 'overlap' | 'scroll';
  what: string;
  px: number;
}

interface TextUnit {
  node: Node;
  element: Element;
  text: string;
  box: DOMRect;
}

const short = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

/** Hidden from sight: sr-only, display none, visibility hidden or opacity 0 up to `root`. */
function hidden(element: Element, root: Element): boolean {
  for (let e: Element | null = element; e && e !== root.parentElement; e = e.parentElement) {
    if (e.classList.contains('sr-only')) return true;
    const style = getComputedStyle(e);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return true;
    }
  }
  return false;
}

/** Visible text: HTML text nodes by line box, and each SVG <text> as one box. */
function textUnits(root: Element): TextUnit[] {
  const units: TextUnit[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Node[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);
  nodes.forEach((node) => {
    const element = node.parentElement;
    if (!node.textContent?.trim() || !element) return;
    const inSvg = element.closest('svg') && !element.closest('foreignObject');
    if (inSvg || hidden(element, root)) return;
    const range = document.createRange();
    range.selectNodeContents(node);
    [...range.getClientRects()]
      .filter((box) => box.width > 0.5 && box.height > 0.5)
      .forEach((box) => units.push({ node, element, text: node.textContent ?? '', box }));
  });
  root.querySelectorAll('svg text').forEach((text) => {
    if (hidden(text, root) || text.getAttribute('aria-hidden') === 'true') return;
    const box = text.getBoundingClientRect();
    if (box.width <= 0.5 || box.height <= 0.5 || !text.textContent?.trim()) return;
    units.push({ node: text, element: text, text: text.textContent, box });
  });
  return units;
}

/** How far `box` reaches past `frame` on its farthest side (≤ 0 inside). */
const outside = (box: DOMRect, frame: DOMRect) =>
  Math.max(
    frame.left - box.left,
    box.right - frame.right,
    frame.top - box.top,
    box.bottom - frame.bottom,
  );

/** The nearest box between `element` and `root` that cuts what runs past it. */
function clipper(element: Element, root: Element): Element | null {
  for (let e = element.parentElement; e && e !== root; e = e.parentElement) {
    const style = getComputedStyle(e);
    const cuts = (value: string) => value === 'hidden' || value === 'clip';
    const svg = e.tagName.toLowerCase() === 'svg' && style.overflow !== 'visible';
    if (cuts(style.overflowX) || cuts(style.overflowY) || svg) return e;
  }
  return null;
}

/**
 * Everything the #89 audit counts inside `root`: text, svgs and tables past the root (overflow)
 * or cut by a box inside it (clip), text boxes overlapping by more than 1 px both ways (overlap),
 * and horizontal scroll of the root or a box inside it (scroll).
 */
export function probeLayout(root: Element): LayoutIssue[] {
  const issues: LayoutIssue[] = [];
  const frame = root.getBoundingClientRect();
  if (root.scrollWidth > root.clientWidth + 1) {
    issues.push({ kind: 'scroll', what: 'root', px: root.scrollWidth - root.clientWidth });
  }
  root.querySelectorAll('*').forEach((element) => {
    const style = getComputedStyle(element);
    const scrolls = style.overflowX === 'auto' || style.overflowX === 'scroll';
    if (scrolls && element.scrollWidth > element.clientWidth + 1 && !hidden(element, root)) {
      issues.push({
        kind: 'scroll',
        what: element.tagName.toLowerCase(),
        px: element.scrollWidth - element.clientWidth,
      });
    }
  });
  const units = textUnits(root);
  const boxes: { element: Element; what: string; box: DOMRect }[] = [
    ...units.map((unit) => ({ element: unit.element, what: short(unit.text), box: unit.box })),
    ...[...root.querySelectorAll('svg, table')]
      .filter((element) => !element.parentElement?.closest('svg') && !hidden(element, root))
      .map((element) => ({
        element,
        what: element.tagName.toLowerCase(),
        box: element.getBoundingClientRect(),
      })),
  ];
  boxes.forEach(({ element, what, box }) => {
    if (box.width < 1 || box.height < 1) return;
    const cut = clipper(element, root);
    const past = cut ? outside(box, cut.getBoundingClientRect()) : outside(box, frame);
    if (past > 1) issues.push({ kind: cut ? 'clip' : 'overflow', what, px: past });
  });
  units.forEach((a, i) => {
    units.slice(i + 1).forEach((b) => {
      if (a.node === b.node) return;
      const w = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
      const h = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
      if (w > 1 && h > 1) {
        issues.push({
          kind: 'overlap',
          what: `${short(a.text)} ↔ ${short(b.text)}`,
          px: Math.min(w, h),
        });
      }
    });
  });
  return issues;
}

/**
 * Section widths on the 1280, 1512, 1536 and 1920 screens (the page less the 260 sidebar and 16
 * on the right: 1004 · 1236 · 1260 · 1644), as Tailwind widths for the stories' frames.
 */
export const SECTION_WIDTHS = [
  { screen: 1280, className: 'w-251' },
  { screen: 1512, className: 'w-309' },
  { screen: 1536, className: 'w-315' },
  { screen: 1920, className: 'w-411' },
] as const;

/**
 * a11y for a story that draws the same section once per width: the copies share their landmark
 * name and ids, which a page never does.
 */
export const WIDTHS_A11Y = {
  config: {
    rules: [
      { id: 'landmark-unique', enabled: false },
      { id: 'duplicate-id', enabled: false },
      { id: 'duplicate-id-aria', enabled: false },
    ],
  },
};

/** Each `[data-screen]` frame's section (or the frame) and what probeLayout finds in it. */
export function probeFrames(root: Element): { screen: string | null; issues: LayoutIssue[] }[] {
  return [...root.querySelectorAll('[data-screen]')].map((frame) => ({
    screen: frame.getAttribute('data-screen'),
    issues: probeLayout(frame.querySelector('section') ?? frame),
  }));
}

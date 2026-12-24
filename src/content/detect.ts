import { resolveColor, unpack } from "../color/rgb";

// Tells whether a page is dark already. Many apps have a dark theme of their own, and
// frames have to match the page around them.

/**
 * Whether the page looks dark right now, or null while there is too little to
 * judge by. Text comes first, because a transparent frame can be light or dark
 * without any background to show for it. The ordinary recoloring keeps
 * lightness, so it does not interfere.
 */
export function looksDark(): boolean | null {
  const text = medianAtText((element) => lightness(getComputedStyle(element).color));
  if (text !== null) return text > 0.5;
  for (const element of [document.body, document.documentElement]) {
    const background = lightness(getComputedStyle(element).backgroundColor);
    if (background !== null) return background < 0.5;
  }
  return null;
}

/**
 * Whether text sits on light surfaces. In a forced dark theme that means the page has
 * turned dark by itself since, as the account menu does, and is now dark twice over.
 */
export function hasLightSurfaces(): boolean {
  const surface = medianAtText((element) => {
    for (let at: Element | null = element; at; at = at.parentElement) {
      const value = lightness(getComputedStyle(at).backgroundColor);
      if (value !== null) return value;
    }
    return null;
  });
  return surface !== null && surface > 0.5;
}

/** The median of what the elements that hold the first texts measure. */
function medianAtText(measure: (element: Element) => number | null): number | null {
  const samples: number[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (samples.length < 60 && walker.nextNode()) {
    const parent = walker.currentNode.parentElement!;
    if (!walker.currentNode.nodeValue!.trim() || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName)) continue;
    const value = measure(parent);
    if (value !== null) samples.push(value);
  }
  if (samples.length < 3) return null;
  return samples.sort((x, y) => x - y)[samples.length >> 1];
}

/** Null when the color is mostly transparent. */
function lightness(color: string): number | null {
  const rgb = resolveColor(color);
  if (rgb === null) return null;
  const [r, g, b] = unpack(rgb);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

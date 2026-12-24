// The ripple of material-web, for both Google's apps and our own pages.

const STANDARD = "cubic-bezier(.2, 0, 0, 1)";
const PRESS_MS = 450;
const MINIMUM_PRESS_MS = 225;
const FADE_MS = 375;

/** The styles that ripples need. They take the color of the text, or else the given one. */
export const rippleStyles = (color?: string) => `
palette-ripple {
  display: block; position: absolute; inset: 0; overflow: hidden;
  border-radius: inherit; pointer-events: none; opacity: .12;
  ${color ? `color: ${color};` : ""}
}
palette-ripple::after {
  content: ""; position: absolute; top: 0; left: 0;
  width: var(--size); height: var(--size); border-radius: 50%;
  background: radial-gradient(closest-side, currentColor max(calc(100% - 70px), 65%), transparent);
}`;

/** The color of an element's text, which can differ from its own when only parts set one. */
function textColor(element: HTMLElement): string {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    if (walker.currentNode.nodeValue!.trim()) return getComputedStyle(walker.currentNode.parentElement!).color;
  }
  return "";
}

function press(target: HTMLElement, { clientX, clientY }: PointerEvent) {
  const { left, top, width, height } = target.getBoundingClientRect();
  const longest = Math.max(width, height);
  const size = Math.max(1, Math.floor(longest * 0.2));
  const scale = (Math.hypot(width, height) + 10 + Math.max(0.35 * longest, 75)) / size;
  const ripple = document.createElement("palette-ripple");
  ripple.setAttribute("aria-hidden", "true");
  ripple.style.setProperty("--size", `${size}px`);
  ripple.style.color = textColor(target);
  target.append(ripple);
  const from = `${clientX - left - size / 2}px, ${clientY - top - size / 2}px`;
  const to = `${(width - size) / 2}px, ${(height - size) / 2}px`;
  ripple.animate(
    { transform: [`translate(${from}) scale(1)`, `translate(${to}) scale(${scale})`] },
    { pseudoElement: "::after", duration: PRESS_MS, easing: STANDARD, fill: "forwards" },
  );

  const started = performance.now();
  const ends = ["pointerup", "pointercancel", "dragend"];
  const release = () => {
    for (const type of ends) removeEventListener(type, release, true);
    const delay = Math.max(0, MINIMUM_PRESS_MS - (performance.now() - started));
    // Not the animation's finish event, which a menu that closes would hold back.
    ripple.animate({ opacity: 0 }, { duration: FADE_MS, delay, fill: "forwards" });
    setTimeout(() => ripple.remove(), delay + FADE_MS);
  };
  for (const type of ends) addEventListener(type, release, true);
}

const reduced = matchMedia("(prefers-reduced-motion: reduce)");

/** Starts a ripple in the closest matching element to a pointerdown event, if it can have one. */
export function ripple(event: PointerEvent, selector: string) {
  if (reduced.matches || event.button !== 0 || !(event.target instanceof Element)) return;
  const target = event.target.closest<HTMLElement>(selector);
  if (!target || target.ariaDisabled === "true" || getComputedStyle(target).position === "static") return;
  press(target, event);
}

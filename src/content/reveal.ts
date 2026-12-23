// Reveals a changed theme in a growing circle, from the top center.

const DURATION = 800;
const EASING = "cubic-bezier(.4, 0, .2, 1)";
const MARK = "data-palette-reveal";

const STYLES = `
  /* The page's own transition names would tear parts of it out of the circle. */
  [${MARK}] * { view-transition-name: none !important; }
  [${MARK}] { view-transition-name: root !important; }
  [${MARK}]::view-transition { pointer-events: none; }
  [${MARK}]::view-transition-old(root) { animation: none; mix-blend-mode: normal; }
  [${MARK}]::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
`;

// Firefox can do this too, but it does not look right there.
const IN_FIREFOX = chrome.runtime.getURL("").startsWith("moz-extension:");

let current: ViewTransition | undefined;

/** Resolves once the page has changed, which is when the circle starts to grow. */
export async function reveal(change: () => void): Promise<void> {
  const root = document.documentElement;
  if (
    IN_FIREFOX ||
    !document.startViewTransition ||
    document.visibilityState !== "visible" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return change();
  }
  const style = document.createElement("style");
  style.dataset.paletteCopy = "";
  style.textContent = STYLES;
  root.append(style);
  root.setAttribute(MARK, "");

  // A second change skips the first one's animation but still applies it.
  const transition = (current = document.startViewTransition(change));
  transition.ready
    .then(() => {
      const [x, y] = [innerWidth / 2, 0];
      const radius = Math.hypot(innerWidth / 2, innerHeight);
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: DURATION, easing: EASING, fill: "both", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => {}); // Skipped, for example because the tab was hidden.
  transition.finished
    .catch(() => {})
    .then(() => {
      style.remove();
      if (current === transition) root.removeAttribute(MARK);
    });
  await transition.updateCallbackDone;
}

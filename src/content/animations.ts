import type { Animations } from "../sites/site";

// Material motion for interfaces that predate it. Menus move like Google Drive's.
// Ripples and dialogs follow material-web, tooltips its predecessor.

const EMPHASIZED = "cubic-bezier(.3, 0, 0, 1)";
const STANDARD = "cubic-bezier(.2, 0, 0, 1)";
const PRESS_MS = 450;
const MINIMUM_PRESS_MS = 225;
const FADE_MS = 375;

const ZOOM = "palette-zoom 120ms cubic-bezier(0, 0, .2, 1), palette-fade 30ms linear";

const styles = ({ menus, panels, tooltips, unpositioned, dialogs, rippleColor }: Animations) => `
@media (prefers-reduced-motion: no-preference) {
  ${menus ? `
  :is(${menus.all}) { transform-origin: var(--palette-origin, var(--palette-side, left) top); animation: ${ZOOM}; }
  :is(${menus.all}):is(${menus.opensUp}) { transform-origin: var(--palette-origin, var(--palette-side, left) bottom); }
  :is(${menus.all})[style*="display: none"] {
    opacity: 0;
    pointer-events: none;
    transition: opacity 75ms linear, display 75ms allow-discrete;
  }` : ""}
  ${panels ? `
  /* The launcher grows in height by itself, which this replaces. */
  ${panels}:not([aria-hidden="true"]) { transform-origin: right top; transition: none !important; }
  /* A panel that is still loading stays invisible, so start once its frame shows. */
  ${panels}:not([aria-hidden="true"]):has(> iframe:not([style*="visibility: hidden"])) {
    animation: ${ZOOM};
  }
  /* Closing takes away the height and the frame at once, so hold both until it has faded. */
  ${panels}[aria-hidden="true"] {
    opacity: 0;
    pointer-events: none;
    transition: opacity 75ms linear, height 0s 75ms, visibility 0s 75ms !important;
  }
  ${panels}[aria-hidden="true"] > iframe { transition: visibility 0s 75ms; }` : ""}
  ${tooltips ? `
  ${tooltips.shown}:not(${tooltips.hidden}) {
    animation: palette-zoom 150ms cubic-bezier(0, 0, .2, 1), palette-fade 150ms cubic-bezier(0, 0, .2, 1);
  }
  /* A hidden tooltip moves away at once, so hold it in place until it has faded. */
  ${tooltips.hidden} {
    transition: opacity 75ms cubic-bezier(.4, 0, 1, 1), visibility 0s 75ms, left 0s 75ms, top 0s 75ms;
  }` : ""}
  ${dialogs ? `
  ${dialogs.all} { animation: palette-dialog 500ms ${EMPHASIZED}; }
  ${dialogs.scrims} { animation: palette-fade 500ms linear; }` : ""}
}
${unpositioned ? `:where(${unpositioned}) { position: relative; }` : ""}
@keyframes palette-zoom { from { scale: .8; } }
@keyframes palette-fade { from { opacity: 0; } }
@keyframes palette-dialog { from { opacity: 0; translate: 0 -50px; } }
palette-ripple {
  display: block; position: absolute; inset: 0; overflow: hidden;
  border-radius: inherit; pointer-events: none; opacity: .12;
  ${rippleColor ? `color: ${rippleColor};` : ""}
}
palette-ripple::after {
  content: ""; position: absolute; top: 0; left: 0;
  width: var(--size); height: var(--size); border-radius: 50%;
  background: radial-gradient(closest-side, currentColor max(calc(100% - 70px), 65%), transparent);
}`;

/** Makes a context menu grow from the pointer, which is at one of its corners or, near a
 *  window's edge, along a side. */
function growFrom(menu: HTMLElement, { x, y }: { x: number; y: number }) {
  // Not getBoundingClientRect(), as the menu has already started out smaller.
  const { offsetWidth: width, offsetHeight: height } = menu;
  const box = menu.offsetParent?.getBoundingClientRect() ?? { left: 0, top: 0 };
  const inside = (value: number, size: number) => Math.min(Math.max(value, 0), size);
  const left = inside(x - box.left - menu.offsetLeft, width);
  const top = inside(y - box.top - menu.offsetTop, height);
  menu.style.setProperty("--palette-origin", `${left}px ${top}px`);
}

/** Makes a menu grow from the side on which it lines up with its button. */
function findSide(menu: HTMLElement, openButtons: string) {
  const { left, right } = menu.getBoundingClientRect();
  const button = [...document.querySelectorAll(openButtons)].at(-1)?.getBoundingClientRect();
  const fromRight = button && Math.abs(button.right - right) < Math.abs(button.left - left);
  menu.style.setProperty("--palette-side", fromRight ? "right" : "left");
}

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

/** Starts the animations and returns a function that stops them. */
export function animate(animations: Animations): () => void {
  const style = document.createElement("style");
  style.dataset.paletteCopy = "";
  style.textContent = styles(animations);
  document.documentElement.append(style);

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const onPress = (event: PointerEvent) => {
    asked = null;
    moves.disconnect();
    if (reduced.matches || event.button !== 0 || !(event.target instanceof Element)) return;
    const target = event.target.closest<HTMLElement>(animations.ripples);
    if (!target || target.ariaDisabled === "true" || getComputedStyle(target).position === "static") return;
    press(target, event);
  };
  /** Where a context menu was asked for, until it opens. */
  let asked: { x: number; y: number } | null = null;
  // A right click while the context menu is open moves it without ever hiding it on
  // screen, which starts no animation. It does write to the menu's style.
  const moves = new MutationObserver((records) => {
    const menu = records.map((r) => r.target as HTMLElement).find((m) => m.style.display !== "none" && m.offsetWidth);
    if (!menu) return;
    moves.disconnect();
    if (!asked) return;
    menu.style.animation = "none";
    void menu.offsetWidth; // Applies it, so that taking it away starts the animation over.
    menu.style.animation = "";
  });
  const onAsk = ({ clientX: x, clientY: y }: MouseEvent) => {
    asked = { x, y };
    moves.disconnect();
    if (!animations.menus) return;
    for (const menu of document.querySelectorAll<HTMLElement>(animations.menus.all)) {
      if (menu.offsetWidth) moves.observe(menu, { attributeFilter: ["style"] });
    }
  };
  const onAnimation = ({ animationName, target }: AnimationEvent) => {
    const { menus } = animations;
    if (menus && animationName === "palette-zoom" && target instanceof HTMLElement && target.matches(menus.all)) {
      if (asked) growFrom(target, asked);
      else {
        target.style.removeProperty("--palette-origin");
        findSide(target, menus.openButtons);
      }
      asked = null;
      moves.disconnect();
    }
  };
  addEventListener("pointerdown", onPress, true);
  addEventListener("contextmenu", onAsk, true);
  addEventListener("animationstart", onAnimation, true);
  return () => {
    style.remove();
    moves.disconnect();
    removeEventListener("pointerdown", onPress, true);
    removeEventListener("contextmenu", onAsk, true);
    removeEventListener("animationstart", onAnimation, true);
  };
}

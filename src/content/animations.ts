import { ripple, rippleStyles } from "../ripple";
import type { Animations } from "../sites/site";

// Material motion for interfaces that predate it. Menus move like Google Drive's.
// Dialogs follow material-web, as do the ripples in ../ripple.ts, and tooltips its predecessor.

const EMPHASIZED = "cubic-bezier(.3, 0, 0, 1)";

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
@keyframes palette-dialog { from { opacity: 0; translate: 0 -50px; } }${rippleStyles(rippleColor)}`;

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

/** Starts the animations and returns a function that stops them. */
export function animate(animations: Animations): () => void {
  const style = document.createElement("style");
  style.dataset.paletteCopy = "";
  style.textContent = styles(animations);
  document.documentElement.append(style);

  const onPress = (event: PointerEvent) => {
    asked = null;
    moves.disconnect();
    ripple(event, animations.ripples);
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

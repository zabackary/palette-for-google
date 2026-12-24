import { ripple, rippleStyles } from "../ripple";

/** Adds ripples to matching elements of our own pages, except for links and disabled controls. */
export function addRipples(selector: string) {
  const style = document.createElement("style");
  style.textContent = rippleStyles();
  document.head.append(style);
  const enabled = `:is(${selector}):not(:disabled, .link, :has(:disabled))`;
  document.addEventListener("pointerdown", (event) => ripple(event, enabled));
}

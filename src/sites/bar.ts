import type { Animations } from "./site";

// The Google bar, which most apps show at the top right. Its apps launcher and account
// menu are frames, in boxes that the app's own page opens and closes.

// By name, because the account menu's frame has no address of its own.
const PANELS = 'div[aria-hidden]:has(> iframe[role=presentation]:is([name=app], [name=account]))';
const BUTTONS =
  'a[href*="//www.google."][href*="/about/products"], a[href*="//accounts.google.com/SignOutOptions"]';

export const barAnimations: Animations = {
  ripples: BUTTONS,
  unpositioned: BUTTONS,
  panels: PANELS,
};

export const isBarFrame = (url: URL) => url.hostname === "ogs.google.com";

const ITEMS = "a[href], button, [role=button]";

/** Inside the launcher and the account menu. */
export const barFrameAnimations: Animations = {
  ripples: ITEMS,
  // The avatar is a link in the browser's default blue.
  rippleColor: "var(--gm3-sys-color-on-surface, currentColor)",
  unpositioned: ITEMS,
};

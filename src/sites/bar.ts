import type { Animations, Site } from "./site";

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

const ITEMS = "a[href], button, [role=button]";

/** The launcher and the account menu. Being frames, they have a switch on the options page only. */
export const bar: Site = {
  name: "Accounts and Apps Bar",
  at: [{ host: "ogs.google.com" }],
  animations: {
    ripples: ITEMS,
    // The avatar is a link in the browser's default blue.
    rippleColor: "var(--gm3-sys-color-on-surface, currentColor)",
    unpositioned: ITEMS,
  },
};

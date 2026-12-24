import { updateBrowserColor } from "../browser-theme";
import { DEFAULTS, type Settings, loadBrowserColor, loadSettings } from "../settings";
import { addRipples } from "./ripple";
import { type Swatches, addSwatches, addVariants, dark, markChosen, paint, showBrowserColor } from "./theme";

// The settings as our own pages show them, and the controls that those pages share.

export const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export const state = {
  settings: DEFAULTS,
  browserColor: null as string | null,
};

/** Settings for picking a color, or with null, for following the browser's. */
export const pickColor = (seed: string | null): Partial<Settings> =>
  seed ? { seed, followBrowser: false } : { followBrowser: true };

/** Fills in the color that following results in, which is not saved with the settings. */
const withColor = (settings: Settings): Settings =>
  settings.followBrowser ? { ...settings, seed: state.browserColor ?? DEFAULTS.seed } : settings;

/** Changes the settings on this page. Saving them is up to the caller. */
export function change(changes: Partial<Settings>) {
  state.settings = withColor({ ...state.settings, ...changes });
}

/** Reads everything from storage. */
export async function load() {
  state.browserColor = await loadBrowserColor();
  state.settings = await loadSettings();
}

/** The same for when a page opens, which is a chance to look at the browser's theme. */
export async function loadFirst() {
  await updateBrowserColor();
  await load();
}

/** Picks up a new color of the browser's theme and leaves the settings as they are here. */
export async function reloadBrowserColor() {
  state.browserColor = await loadBrowserColor();
  change({});
}

/** Has an input change the settings. */
export function bind(
  id: string,
  update: (changes: Partial<Settings>) => void,
  changes: (input: HTMLInputElement) => Partial<Settings>,
) {
  const input = $<HTMLInputElement>(id);
  // For colors, this fires once the picker closes, which stays inside sync write quotas.
  input.onchange = () => update(changes(input));
}

/** Sets up the controls that every page has. */
export function setUpControls(
  swatches: Swatches,
  update: (changes: Partial<Settings>) => void,
  render: () => void,
) {
  addSwatches($("swatches"), swatches, (seed) => update(pickColor(seed)));
  $("browser-color").onclick = () => update(pickColor(null));
  addVariants($("variants"), (variant) => update({ variant }));
  bind("seed", update, ({ value }) => pickColor(value));
  bind("animations", update, ({ checked }) => ({ animations: checked }));
  addRipples("button, .row");
  dark.onchange = render;
}

/** Shows the settings in those controls, and the page in their colors. */
export function renderControls() {
  const { settings, browserColor } = state;
  paint(settings);
  $<HTMLInputElement>("seed").value = settings.seed;
  $<HTMLInputElement>("animations").checked = settings.animations;
  markChosen(settings);
  showBrowserColor(settings, browserColor);
}

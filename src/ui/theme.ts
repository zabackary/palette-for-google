import { type Palettes, buildPalettes } from "../color/palette";
import { toneHex } from "../color/rgb";
import { HAS_THEME } from "../browser-theme";
import { DEFAULTS, type Settings, VARIANTS, type Variant } from "../settings";

/** Preset colors by name, in hue order. */
type Swatches = Record<string, string>;
export const SWATCHES: Swatches = {
  Red: "#b3261e", Orange: "#a35200", Green: "#386a20", Teal: "#006a6a",
  Blue: "#0061a4", Purple: "#6750a4", Pink: "#b3406a",
};
/** The same and the ones between them, for pages with more room. */
export const MORE_SWATCHES: Swatches = {
  Red: "#b3261e", Orange: "#a35200", Amber: "#815600", Yellow: "#6d5e00", Lime: "#506600",
  Green: "#386a20", Emerald: "#006d42", Teal: "#006a6a", Cyan: "#00658a", Blue: "#0061a4",
  Indigo: "#4355b9", Purple: "#6750a4", Magenta: "#8b418f", Pink: "#b3406a",
};

export const dark = matchMedia("(prefers-color-scheme: dark)");

const ROLES: Record<string, [palette: keyof Palettes, light: number, dark: number]> = {
  "surface": ["neutral", 98, 6],
  "surface-container": ["neutral", 94, 17],
  "on-surface": ["neutral", 12, 90],
  "on-surface-variant": ["neutralVariant", 29, 80],
  "primary": ["primary", 40, 80],
  "on-primary": ["primary", 100, 20],
  "primary-container": ["primary", 90, 30],
  "outline": ["neutralVariant", 49, 60],
  "outline-variant": ["neutralVariant", 80, 30],
  "secondary-container": ["secondary", 90, 29],
  "on-secondary-container": ["secondary", 10, 90],
};

/** Each role's variable, and the same for pictures of a light and a dark page, whatever the system uses. */
const VARIABLES = Object.keys(ROLES).flatMap((role) => [`--${role}`, `--light-${role}`, `--dark-${role}`]);
// Only variables that are known to be colors can fade.
for (const name of VARIABLES) {
  CSS.registerProperty({ name, syntax: "<color>", inherits: true, initialValue: "transparent" });
}

let painted = false;

/**
 * Colors an extension page with the chosen palette, through a CSS variable for each
 * role. Later changes fade, all at once because it is the variables that do.
 */
export function paint(settings: Settings) {
  const palettes = buildPalettes(settings);
  const { style } = document.documentElement;
  if (painted && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    style.transition = VARIABLES.map((name) => `${name} 400ms ease`).join(", ");
  }
  for (const [role, [name, light, darkTone]] of Object.entries(ROLES)) {
    style.setProperty(`--${role}`, toneHex(palettes[name], dark.matches ? darkTone : light));
    style.setProperty(`--light-${role}`, toneHex(palettes[name], light));
    style.setProperty(`--dark-${role}`, toneHex(palettes[name], darkTone));
  }
  if (painted) return;
  // Settles the first colors, which would otherwise count as a change too.
  getComputedStyle(document.documentElement).getPropertyValue("--surface");
  painted = true;
}

/** Fills a container with a button for each color. A button's value is its color. */
export function addSwatches(container: HTMLElement, swatches: Swatches, pick: (color: string) => void) {
  for (const [name, color] of Object.entries(swatches)) {
    const button = document.createElement("button");
    button.type = "button";
    button.value = color;
    button.title = button.ariaLabel = name;
    button.style.setProperty("--swatch", color);
    button.onclick = () => pick(color);
    container.append(button);
  }
}

/** Fills a container with a button for each palette style. */
export function addVariants(container: HTMLElement, pick: (variant: Variant) => void) {
  for (const [value, name] of Object.entries(VARIANTS)) {
    const button = document.createElement("button");
    button.type = "button";
    button.value = value;
    button.textContent = name;
    button.onclick = () => pick(value as Variant);
    container.append(button);
  }
}

/** Marks the chosen color and style among those buttons. */
export function markChosen({ seed, variant, followBrowser }: Settings) {
  for (const button of document.querySelectorAll<HTMLButtonElement>("#swatches button, #variants button")) {
    button.ariaPressed = String((button.value === seed && !followBrowser) || button.value === variant);
  }
}

/** Shows the choice of the browser theme's color, where there is such a thing. */
export function showBrowserColor({ followBrowser }: Settings, color: string | null) {
  if (!HAS_THEME) return;
  const button = document.querySelector<HTMLButtonElement>("#browser-color")!;
  const hint = document.querySelector<HTMLElement>("#no-browser-color")!;
  button.hidden = false;
  button.disabled = !color;
  button.dataset.unused = String(!color);
  button.ariaPressed = String(followBrowser);
  button.style.setProperty("--swatch", color ?? "transparent");
  hint.hidden = !!color;
  hint.textContent = followBrowser
    ? "Your Firefox theme doesn't have a color, so this uses the default one."
    : "Your Firefox theme doesn't have a color.";
}

/** Settings for picking a color, or with null, for following the browser's. */
export const pickColor = (seed: string | null): Partial<Settings> =>
  seed ? { seed, followBrowser: false } : { followBrowser: true };
/** The same with the color that following results in, which is not saved with them. */
export const withColor = (settings: Settings, browserColor: string | null): Settings =>
  settings.followBrowser ? { ...settings, seed: browserColor ?? DEFAULTS.seed } : settings;

/** Changes a button's text and leaves a ripple in it alone. */
export function setLabel(button: HTMLElement, text: string) {
  button.firstChild!.nodeValue = text;
}

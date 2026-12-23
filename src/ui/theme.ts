import { type Palettes, buildPalettes, toneHex } from "../content/palette";
import type { Settings } from "../settings";

/** The colors offered in the popup and in onboarding, in hue order. */
export const SWATCHES: Record<string, string> = {
  Red: "#b3261e", Orange: "#a35200", Green: "#386a20", Teal: "#006a6a",
  Blue: "#0061a4", Purple: "#6750a4", Pink: "#b3406a",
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

/** Colors an extension page with the chosen palette, through a CSS variable for each role. */
export function paint(settings: Settings) {
  const palettes = buildPalettes(settings);
  const { style } = document.documentElement;
  for (const [role, [name, light, darkTone]] of Object.entries(ROLES)) {
    style.setProperty(`--${role}`, toneHex(palettes[name], dark.matches ? darkTone : light));
    // For pictures of a light and a dark page, whatever the system uses.
    style.setProperty(`--light-${role}`, toneHex(palettes[name], light));
    style.setProperty(`--dark-${role}`, toneHex(palettes[name], darkTone));
  }
}

/** Fills a container with a button for each color. A button's value is its color. */
export function addSwatches(container: HTMLElement, pick: (color: string) => void) {
  for (const [name, color] of Object.entries(SWATCHES)) {
    const button = document.createElement("button");
    button.type = "button";
    button.value = color;
    button.title = button.ariaLabel = name;
    button.style.setProperty("--swatch", color);
    button.onclick = () => pick(color);
    container.append(button);
  }
}

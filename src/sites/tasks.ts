import { toneHex } from "../content/palette";
import { always, type Site, onHost } from "./site";

/**
 * Tasks paints menus and the date chip with variables of its own, whose values
 * can come from its light or its dark theme, whatever the rest of the page uses.
 * Forced dark sets them outright, so that it does not matter which.
 */
const DARK_TONES: Record<string, number> = {
  "elevation-1dp-color": 10,
  "elevation-2dp-color": 12,
  "elevation-3dp-color": 17,
  "elevation-4dp-color": 17,
  "elevation-5dp-color": 22,
  "hub-chip-hover-background": 17,
  "hub-chip-focus-background": 22,
  "hub-chip-active-background": 24,
  "hub-chip-hover-focus-background": 24,
};

export const tasks: Site = {
  name: "Tasks",
  owns: onHost("tasks.google.com"),
  isPanel: always,
  // The same surfaces and chips, in Tasks' own light and dark themes.
  colors: {
    neutral: `
      2a2b2e 303134 36373a 38393c 3c3d40 212225 232628
      f7f7f7 e8e8e9 d7d8d8 e1e2e3`,
  },
  styles: ({ palettes, forcedDark }) =>
    forcedDark
      ? `body { ${Object.entries(DARK_TONES)
          .map(([name, tone]) => `--${name}: ${toneHex(palettes.neutral, tone)} !important;`)
          .join(" ")} }`
      : "",
};

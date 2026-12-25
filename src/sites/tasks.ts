import { toneHex } from "../color/rgb";
import { type Site, type VariableNames, always } from "./site";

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

// Its own variables for parts that predate the system ones, all grays and blues. Shadows go by value.
const PART =
  /^--(?:gm2-(?:primary-variant|secondary-grey)|on-hover-(?:background|color-primary)|border-color|elevation-\ddp-color|(?:quantum|hub-chip|(?:list-)?picker|task-list-switcher|task-item|collapsible-section|drag-card-title|assignee-chip|action-menu)-[a-z-]*(?:color|background|disabled)|tasks-today-chip)$/;
const names: VariableNames = (name) => (PART.test(name) ? "hue" : undefined);

export const tasks: Site = {
  name: "Tasks",
  at: [{ host: "tasks.google.com" }],
  // variablesOnly: true, // mostly yes but there are a few old components like menus
  isPanel: always,
  names,
  // The same surfaces and chips, in Tasks' own light and dark themes.
  colors: {
    neutral: [
      0x2a2b2e, 0x303134, 0x36373a, 0x38393c, 0x3c3d40, 0x212225, 0x232628,
      0xf7f7f7, 0xe8e8e9, 0xd7d8d8, 0xe1e2e3,
    ],
  },
  styles: ({ palettes, forcedDark }) =>
    forcedDark
      ? `body { ${Object.entries(DARK_TONES)
          .map(([name, tone]) => `--${name}: ${toneHex(palettes.neutral, tone)} !important;`)
          .join(" ")} }`
      : "",
};

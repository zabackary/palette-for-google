import { Hct, argbFromHex, hexFromArgb } from "@material/material-color-utilities";
import {
  type Filter,
  type Rgb,
  applyFilter,
  contentFilter,
  dot,
  rgbFromHex,
  subtract,
  tone,
} from "../content/filters";
import { toneHex } from "../content/palette";
import { editorAnimations, editorColors, editorStyles, isEditor } from "./editors";
import type { Site, Theme } from "./site";

const HEADER_FILTER = "palette-header-filter";

/** The colors that Sheets gives the ranges in a formula, in turn. They are made for white. */
const RANGES = [
  "#b55908", "#7e3794", "#11a9cc", "#a61d4c", "#4285f4", "#f4b400",
  "#65b045", "#795548", "#999999", "#f1ca3a", "#3f5ca9", "#c3d03f",
];

/** The same hue, light enough for a dark background. */
function legible(hex: string): string {
  const { hue, chroma, tone } = Hct.fromInt(argbFromHex(hex));
  return hexFromArgb(Hct.from(hue, chroma, Math.max(tone, 75)).toInt());
}

const FORMULA_BAR = `
  /* Has no color of its own, so it would get the browser's grey for dark inputs. */
  .waffle-name-box { background-color: transparent !important; color: inherit !important; }
  /* While in use, the formula bar is set to white. */
  #t-formula-bar-input, #t-formula-bar-input .cell-input {
    background-color: var(--gm3-sys-color-surface) !important;
    color: var(--gm3-sys-color-on-surface) !important;
  }
  ${RANGES.map(
    (hex) => `#t-formula-bar-input .formula-content [style*="${hex}" i] { color: ${legible(hex)} !important; }`,
  ).join("\n  ")}
  #t-formula-bar-input .formula-content .string { color: ${legible("#128937")} !important; }`;

/** The editor in a cell stays white like the cells, so its formulas need their light colors back. */
const cellEditor = ({ palettes }: Theme) => `
  .input-box .default-formula-text-color { color: #000 !important; }
  .input-box .formula-content :is(.number, .boolean, .error-code) { color: ${toneHex(palettes.primary, 40)} !important; }`;

export const sheets: Site = {
  name: "Sheets",
  owns: isEditor("spreadsheets"),
  lightOnly: true,
  animations: editorAnimations,
  colors: editorColors,
  // The handles of frozen dividers are images over the headers, in the canvas's grey.
  content: ".grid-container canvas, .input-box, .freezebar-handle",
  styles: (theme) => `
  ${editorStyles(theme)}
  ${theme.forcedDark ? FORMULA_BAR + cellEditor(theme) : ""}
  /* These sit under the canvas. Lifted above it, they can filter its headers. */
  .grid-container > .row-headers-background, .grid-container > .column-headers-background {
    z-index: 3 !important;
    pointer-events: none;
    background: none !important;
    backdrop-filter: url(#${HEADER_FILTER});
  }`,
  filters: (theme) => ({ [HEADER_FILTER]: headerFilter(theme) }),
};

/** What headers are drawn in when a cell in them is active, and when all of them is selected. */
const [ACTIVE, SELECTED] = ["d3e3fd", "0b57d0"].map(rgbFromHex);
const STEPS = 64;

/**
 * Takes Google's blues in the headers to the theme's. It measures how far a color
 * lies from the line between black and white, along the way to the pale blue, and
 * shifts it accordingly. Plain headers and their text stay put.
 */
function headerFilter({ palettes, forcedDark, tinted }: Theme): Filter {
  const content = contentFilter(palettes, forcedDark);
  const shown = (color: Rgb) => (tinted ? applyFilter(content, color) : color);
  const white = shown([1, 1, 1]);
  const grays = subtract(shown([0, 0, 0]), white);
  const [active, selected] = [shown(ACTIVE), shown(SELECTED)];
  const dark = forcedDark && tinted;
  const toActive = subtract(tone(palettes.primary, dark ? 30 : 90), active);
  const toSelected = subtract(tone(palettes.primary, dark ? 80 : 40), selected);

  const blue = subtract(active, white);
  const along = dot(blue, grays) / dot(grays, grays);
  const across = blue.map((c, i) => c - along * grays[i]) as Rgb;
  // Now 0 for grays, 1 for the pale blue and more for the strong one.
  const measure = across.map((c) => c / dot(across, blue)) as Rgb;
  const most = dot(measure, subtract(selected, white));
  const shifts = Array.from({ length: STEPS + 1 }, (_, i) => {
    const amount = (i / STEPS) * most;
    if (amount <= 1) return toActive.map((c) => c * amount) as Rgb;
    const part = (amount - 1) / (most - 1);
    return toActive.map((c, j) => c + (toSelected[j] - c) * part) as Rgb;
  });
  return {
    amount: measure.map((c) => c / most) as Rgb,
    offset: -dot(measure, white) / most,
    shifts,
  };
}

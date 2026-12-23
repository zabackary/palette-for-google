import { Hct, argbFromHex } from "@material/material-color-utilities";

// Firefox tells extensions which theme it wears, without asking for a permission.
// Other browsers have no such thing. Its own light and dark themes say nothing.

type ThemeColor = string | number[] | null | undefined;
type ThemeColors = Record<string, ThemeColor>;
declare const browser: { theme?: { getCurrent?(): Promise<{ colors?: ThemeColors | null }> } } | undefined;

/** Where a theme shows its color, largest first, then where it accents one that is gray. */
const PLACES = ["frame", "toolbar", "tab_selected", "ntp_background", "tab_line", "popup_highlight"];
/** Anything less looks gray, and has a hue only by accident. */
const MIN_CHROMA = 12;

/** The color of the browser's theme as #rrggbb, or null when it has none to speak of. */
export async function browserThemeColor(): Promise<string | null> {
  if (typeof browser === "undefined" || !browser.theme?.getCurrent) return null;
  try {
    const { colors } = await browser.theme.getCurrent();
    for (const place of PLACES) {
      const hex = toHex(colors?.[place]);
      if (hex && Hct.fromInt(argbFromHex(hex)).chroma >= MIN_CHROMA) return hex;
    }
  } catch (error) {
    console.warn("[palette] Could not read the browser's theme", error);
  }
  return null;
}

/** Themes use any CSS color or a list of channels, so this lets the browser work it out. */
function toHex(color: ThemeColor): string | null {
  if (!color) return null;
  const css = typeof color === "string" ? color : `rgb(${color.join(", ")})`;
  if (!CSS.supports("color", css)) return null;
  const canvas = new OffscreenCanvas(1, 1).getContext("2d")!;
  canvas.fillStyle = css;
  canvas.fillRect(0, 0, 1, 1);
  const [r, g, b, alpha] = canvas.getImageData(0, 0, 1, 1).data;
  // What shows through a faint color is anyone's guess.
  if (alpha < 128) return null;
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

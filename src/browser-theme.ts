import { Hct, argbFromHex } from "@material/material-color-utilities";
import { loadBrowserColor, saveBrowserColor } from "./settings";

// Firefox tells extensions which theme it wears, without asking for a permission.
// Other browsers have no such thing. Its own light and dark themes say nothing.

type ThemeColor = string | number[] | null | undefined;
type Theme = { colors?: Record<string, ThemeColor> | null };
interface ThemeApi {
  getCurrent(): Promise<Theme>;
  onUpdated: { addListener(listener: (update: { theme: Theme; windowId?: number }) => void): void };
}
declare const browser: { theme?: ThemeApi } | undefined;

const api = typeof browser === "undefined" ? undefined : browser.theme;
/** Whether the browser says what its theme is, which it does not tell content scripts. */
export const HAS_THEME = !!api;

/** Where a theme shows its color, largest first, then where it accents one that is gray. */
const PLACES = ["frame", "toolbar", "tab_selected", "ntp_background", "tab_line", "popup_highlight"];
/** Anything less looks gray, and has a hue only by accident. */
const MIN_CHROMA = 12;

/** The color of a theme as #rrggbb, or null when it has none to speak of. */
function mainColor({ colors }: Theme): string | null {
  for (const place of PLACES) {
    const hex = toHex(colors?.[place]);
    if (hex && Hct.fromInt(argbFromHex(hex)).chroma >= MIN_CHROMA) return hex;
  }
  return null;
}

/** Stores the color of the browser's theme for loadSettings(), and returns it. */
export async function updateBrowserColor(): Promise<string | null> {
  if (!api) return null;
  try {
    const color = mainColor(await api.getCurrent());
    if (color !== (await loadBrowserColor())) await saveBrowserColor(color);
    return color;
  } catch (error) {
    console.warn("[palette] Could not read the browser's theme", error);
    return null;
  }
}

/** Keeps that color up to date. For the background script, which a new theme wakes up. */
export function followBrowserTheme() {
  if (!api) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const update = () => {
    // Changing themes takes the old one off first, which is an update too.
    clearTimeout(timer);
    timer = setTimeout(updateBrowserColor, 300);
  };
  api.onUpdated.addListener(({ windowId }) => {
    // Some extensions give single windows a theme, which is not the browser's.
    if (windowId === undefined) update();
  });
  chrome.runtime.onStartup.addListener(update);
  chrome.runtime.onInstalled.addListener(update);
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

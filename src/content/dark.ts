import type { ColorTable, PaletteName } from "../color/baseline";
import { type Palettes, ERROR_PALETTE } from "../color/palette";
import { fromHex, replaceColors, replaceTriplets, toHct, toneHex, toneOf, unpack } from "../color/rgb";

// Forces a dark theme on apps that only ship a light one, by moving each color
// to the tone that plays the same role in Material 3's dark scheme.

type Curve = [light: number, dark: number][];

// Surfaces: white cards at 6 on a page at 10, as Google's own dark themes do.
const NEUTRAL: Curve = [
  [0, 90], [12, 90], [20, 87], [30, 80], [50, 60], [60, 50], [80, 30],
  [90, 22], [94, 17], [96, 12], [98, 10], [100, 6],
];
const CHROMATIC: Curve = [
  [0, 95], [10, 90], [30, 84], [40, 80], [50, 70], [60, 60], [80, 40], [90, 30], [95, 22], [100, 12],
];

function follow(curve: Curve, tone: number): number {
  const i = Math.max(1, curve.findIndex(([light]) => light >= tone));
  const [x0, y0] = curve[i - 1];
  const [x1, y1] = curve[i];
  return y0 + ((y1 - y0) * (tone - x0)) / (x1 - x0);
}

const ERROR = new Set(
  "410e0b 601410 8c1d18 b3261e dc362e e46962 ec928e f2b8b5 f9dedc fceeee c5221f d93025 ea4335 fce8e6"
    .split(" ")
    .map(fromHex),
);

const DECLARATION = /([\w-]+)(\s*:\s*)([^;{}]+)/g;
const FOREGROUND = /^(color|fill|stroke|caret-color|-webkit-text-fill-color)$|^--.*(^|-)(on|text|label|icon|ink)(-|$)/;
// Not "--elevation-3dp-color", which Tasks paints its raised surfaces with.
const SHADOW = /shadow|elevation(?!.*color)|filter/;

export function darkRecolor(palettes: Palettes, table: ColorTable): (css: string) => string {
  const cache = new Map<number, number | null>();

  const convert = (rgb: number, foreground: boolean): number | null => {
    const key = foreground ? rgb | 0x1000000 : rgb;
    let result = cache.get(key);
    if (result !== undefined) return result;
    const channels = unpack(rgb);
    let name: PaletteName | "error" | undefined = table.get(rgb);
    if (!name && ERROR.has(rgb)) name = "error";
    if (!name && Math.max(...channels) - Math.min(...channels) <= 6) name = "neutral";
    if (!name) result = null;
    else {
      const curve = name.startsWith("neutral") ? NEUTRAL : CHROMATIC;
      const light = toHct(rgb).tone;
      let tone = follow(curve, light);
      // Keep disabled text legible. Paler text than this sits on inverse surfaces.
      if (foreground && light < 88) tone = Math.max(tone, 45);
      const palette = name === "error" ? ERROR_PALETTE : palettes[name];
      result = toneOf(palette, tone);
    }
    cache.set(key, result);
    return result;
  };
  const onPrimary = toneOf(palettes.primary, 20);

  return (css) =>
    replaceTriplets(css, (rgb, token) =>
      SHADOW.test(token) ? null : convert(rgb, FOREGROUND.test(token)),
    ).replace(DECLARATION, (declaration, property: string, colon: string, value: string) => {
      if (SHADOW.test(property)) return declaration;
      const foreground = FOREGROUND.test(property);
      const themed = replaceColors(value, ({ rgb, alpha }) => {
        if (/background|scrim/.test(property) && isScrim(rgb, alpha)) return null;
        // White text sits on filled buttons, which turn pale in dark theme.
        const to = rgb === 0xffffff && foreground ? onPrimary : convert(rgb, foreground);
        if (to === null) return null;
        const channels = unpack(to).join(", ");
        return alpha ? `rgba(${channels}, ${alpha})` : `rgb(${channels})`;
      });
      return themed === value ? declaration : property + colon + themed;
    });
}

/** Black behind something, or a see-through near-black that is no faint hover state. */
function isScrim(rgb: number, alpha: string): boolean {
  if (rgb === 0) return !(parseFloat(alpha) < 0.2);
  const brightest = Math.max(...unpack(rgb));
  return brightest < 0x30 && parseFloat(alpha) >= 0.2 && parseFloat(alpha) < 1;
}

/** Dark styles that every site needs. */
export const darkStyles = (palettes: Palettes, ownBackground: boolean) => `
  ${ownBackground ? `:where(html) { background-color: ${toneHex(palettes.neutral, 6)}; }` : ""}
  /* Black lettering in app logos. */
  img[src*="lockup"][src*="_light_"] { filter: invert(1) hue-rotate(180deg); }
  /* A frame whose scheme differs from its element's gets an opaque backdrop. */
  iframe { color-scheme: light !important; }
`;

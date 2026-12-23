import { Hct } from "@material/material-color-utilities";
import type { ColorTable, PaletteName } from "./baseline";
import { type Palettes, ERROR_PALETTE, replaceTriplets, toneHex } from "./palette";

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
    .map((hex) => parseInt(hex, 16)),
);

const DECLARATION = /([\w-]+)(\s*:\s*)([^;{}]+)/g;
const COLOR =
  /#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z_-])|rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[,/]\s*([\d.]+%?|var\([^()]*\))\s*)?\)|(?<![\w#-])(white|black)(?![\w-])/gi;
const FOREGROUND = /^(color|fill|stroke|caret-color|-webkit-text-fill-color)$|^--.*(^|-)(on|text|label|icon|ink)(-|$)/;
// Not "--elevation-3dp-color", which Tasks paints its raised surfaces with.
const SHADOW = /shadow|elevation(?!.*color)|filter/;

export function darkRecolor(palettes: Palettes, table: ColorTable): (css: string) => string {
  const cache = new Map<number, number | null>();

  const convert = (rgb: number, foreground: boolean): number | null => {
    const key = foreground ? rgb | 0x1000000 : rgb;
    let result = cache.get(key);
    if (result !== undefined) return result;
    const [r, g, b] = [rgb >> 16, (rgb >> 8) & 255, rgb & 255];
    let name: PaletteName | "error" | undefined = table.get(rgb);
    if (!name && ERROR.has(rgb)) name = "error";
    if (!name && Math.max(r, g, b) - Math.min(r, g, b) <= 6) name = "neutral";
    if (!name) result = null;
    else {
      const curve = name.startsWith("neutral") ? NEUTRAL : CHROMATIC;
      const light = Hct.fromInt((0xff000000 | rgb) >>> 0).tone;
      let tone = follow(curve, light);
      // Keep disabled text legible. Paler text than this sits on inverse surfaces.
      if (foreground && light < 88) tone = Math.max(tone, 45);
      const palette = name === "error" ? ERROR_PALETTE : palettes[name];
      result = palette.getHct(tone).toInt() & 0xffffff;
    }
    cache.set(key, result);
    return result;
  };
  const onPrimary = palettes.primary.getHct(20).toInt() & 0xffffff;

  return (css) =>
    replaceTriplets(css, (rgb, token) =>
      SHADOW.test(token) ? null : convert(rgb, FOREGROUND.test(token)),
    ).replace(DECLARATION, (declaration, property: string, colon: string, value: string) => {
      if (SHADOW.test(property)) return declaration;
      const foreground = FOREGROUND.test(property);
      const themed = value.replace(COLOR, (match, hex, r, g, b, alpha, keyword) => {
        let rgb: number;
        let suffix = alpha ?? "";
        if (hex) {
          const full = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
          rgb = parseInt(full.slice(0, 6), 16);
          if (full.length === 8) suffix = String(+(parseInt(full.slice(6), 16) / 255).toFixed(3));
        } else if (keyword) rgb = keyword.toLowerCase() === "white" ? 0xffffff : 0;
        else rgb = (+r << 16) | (+g << 8) | +b;

        if (/background|scrim/.test(property) && isScrim(rgb, suffix)) return match;
        // White text sits on filled buttons, which turn pale in dark theme.
        const to = rgb === 0xffffff && foreground ? onPrimary : convert(rgb, foreground);
        if (to === null) return match;
        const channels = `${to >> 16}, ${(to >> 8) & 255}, ${to & 255}`;
        return suffix ? `rgba(${channels}, ${suffix})` : `rgb(${channels})`;
      });
      return themed === value ? declaration : property + colon + themed;
    });
}

/** Black behind something, or a see-through near-black that is no faint hover state. */
function isScrim(rgb: number, alpha: string): boolean {
  if (rgb === 0) return !(parseFloat(alpha) < 0.2);
  const brightest = Math.max(rgb >> 16, (rgb >> 8) & 255, rgb & 255);
  return brightest < 0x30 && parseFloat(alpha) >= 0.2 && parseFloat(alpha) < 1;
}

/**
 * Whether the page looks dark right now, or null while there is too little to
 * judge by. Text comes first, because a transparent frame can be light or dark
 * without any background to show for it. The ordinary recoloring keeps
 * lightness, so it does not interfere.
 */
export function looksDark(): boolean | null {
  const text = medianAtText((element) => lightness(getComputedStyle(element).color));
  if (text !== null) return text > 0.5;
  for (const element of [document.body, document.documentElement]) {
    const background = lightness(getComputedStyle(element).backgroundColor);
    if (background !== null) return background < 0.5;
  }
  return null;
}

/**
 * Whether text sits on light surfaces. In a forced dark theme that means the page has
 * turned dark by itself since, as the account menu does, and is now dark twice over.
 */
export function hasLightSurfaces(): boolean {
  const surface = medianAtText((element) => {
    for (let at: Element | null = element; at; at = at.parentElement) {
      const value = lightness(getComputedStyle(at).backgroundColor);
      if (value !== null) return value;
    }
    return null;
  });
  return surface !== null && surface > 0.5;
}

/** The median of what the elements that hold the first texts measure. */
function medianAtText(measure: (element: Element) => number | null): number | null {
  const samples: number[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (samples.length < 60 && walker.nextNode()) {
    const parent = walker.currentNode.parentElement!;
    if (!walker.currentNode.nodeValue!.trim() || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName)) continue;
    const value = measure(parent);
    if (value !== null) samples.push(value);
  }
  if (samples.length < 3) return null;
  return samples.sort((x, y) => x - y)[samples.length >> 1];
}

/** Null when the color is mostly transparent. */
function lightness(color: string): number | null {
  const [r, g, b, alpha = 1] = color.match(/[\d.]+/g)!.map(Number);
  return alpha < 0.5 ? null : (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** Dark styles that every site needs. */
export const darkStyles = (palettes: Palettes, ownBackground: boolean) => `
  ${ownBackground ? `:where(html) { background-color: ${toneHex(palettes.neutral, 6)}; }` : ""}
  /* Black lettering in app logos. */
  img[src*="lockup"][src*="_light_"] { filter: invert(1) hue-rotate(180deg); }
  /* A frame whose scheme differs from its element's gets an opaque backdrop. */
  iframe { color-scheme: light !important; }
`;

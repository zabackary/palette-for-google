import {
  DynamicScheme,
  Hct,
  SchemeExpressive,
  SchemeNeutral,
  SchemeTonalSpot,
  SchemeVibrant,
  TonalPalette,
  argbFromHex,
} from "@material/material-color-utilities";
import type { Settings, Variant } from "../settings";
import { type ColorTable, type PaletteName, colorTable } from "./baseline";

const schemes: Record<Variant, new (hct: Hct, dark: boolean, contrast: number) => DynamicScheme> = {
  tonal: SchemeTonalSpot,
  vibrant: SchemeVibrant,
  expressive: SchemeExpressive,
  neutral: SchemeNeutral,
};

export type ColorMap = Map<number, number>;
export type Palettes = Record<PaletteName, TonalPalette>;

export function buildPalettes({ seed, variant }: Pick<Settings, "seed" | "variant">): Palettes {
  const scheme = new schemes[variant](Hct.fromInt(argbFromHex(seed)), false, 0);
  return {
    primary: scheme.primaryPalette,
    secondary: scheme.secondaryPalette,
    tertiary: scheme.tertiaryPalette,
    neutral: scheme.neutralPalette,
    neutralVariant: scheme.neutralVariantPalette,
  };
}

/** Errors stay red, whatever the seed color. */
export const ERROR_PALETTE = TonalPalette.fromInt(0xffb3261e);

export const toneHex = (palette: TonalPalette, tone: number) =>
  `#${(palette.getHct(tone).toInt() & 0xffffff).toString(16).padStart(6, "0")}`;

/** Maps every baseline literal to the same tone of the chosen palette. */
export function buildColorMap(
  palettes: Palettes,
  table: ColorTable = colorTable(),
  like: Record<string, string> = {},
): ColorMap {
  const map: ColorMap = new Map();
  for (const [rgb, name] of table) {
    const tone = Hct.fromInt((0xff000000 | rgb) >>> 0).tone;
    map.set(rgb, palettes[name].getHct(tone).toInt() & 0xffffff);
  }
  for (const [hex, other] of Object.entries(like)) {
    map.set(parseInt(hex, 16), map.get(parseInt(other, 16))!);
  }
  return map;
}

const COLOR =
  /#([0-9a-f]{8}|[0-9a-f]{6})(?![0-9a-z_-])|(rgba?\(\s*)(\d+)(\s*,\s*|\s+)(\d+)(\s*,\s*|\s+)(\d+)(?=\s*[,/)])/gi;

// Channels on their own: "--x-rgb: 31,31,31" and "rgba(var(--x-rgb,31,31,31),.38)".
const TRIPLET = /(--[\w-]+-rgb)(\s*[:,]\s*)(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g;

export function replaceTriplets(
  css: string,
  convert: (rgb: number, token: string) => number | null | undefined,
): string {
  return css.replace(TRIPLET, (match, token, separator, r, g, b) => {
    const to = convert((+r << 16) | (+g << 8) | +b, token);
    return to == null ? match : `${token}${separator}${to >> 16},${(to >> 8) & 255},${to & 255}`;
  });
}

/** Replaces baseline colors in CSS text. Alpha channels are kept. */
export function recolor(css: string, map: ColorMap): string {
  return replaceTriplets(css, (rgb) => map.get(rgb)).replace(COLOR, (match, hex, open, r, sep1, g, sep2, b) => {
    if (hex) {
      const to = map.get(parseInt(hex.slice(0, 6), 16));
      return to === undefined ? match : `#${to.toString(16).padStart(6, "0")}${hex.slice(6)}`;
    }
    const to = map.get((+r << 16) | (+g << 8) | +b);
    if (to === undefined) return match;
    return `${open}${to >> 16}${sep1}${(to >> 8) & 255}${sep2}${to & 255}`;
  });
}

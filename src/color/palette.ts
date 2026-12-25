import {
  DynamicScheme,
  Hct,
  SchemeExpressive,
  SchemeNeutral,
  SchemeTonalSpot,
  SchemeVibrant,
  type TonalPalette,
  argbFromHex,
} from "@material/material-color-utilities";
import type { Settings, Variant } from "../settings";
import { type ColorTable, type PaletteName, colorTable } from "./baseline";
import { replaceColors, replaceTriplets, toHct, toneOf } from "./rgb";

const schemes: Record<Variant, new (hct: Hct, dark: boolean, contrast: number) => DynamicScheme> = {
  tonal: SchemeTonalSpot,
  vibrant: SchemeVibrant,
  expressive: SchemeExpressive,
  neutral: SchemeNeutral,
};

export type ColorMap = Map<number, number>;
export type Palettes = Record<PaletteName | "error", TonalPalette>;
/** Pairs of a color and the known one whose place it takes. */
export type Like = readonly (readonly [color: number, other: number])[];

type Choice = Pick<Settings, "seed" | "variant">;

export function buildScheme({ seed, variant }: Choice, dark: boolean): DynamicScheme {
  return new schemes[variant](Hct.fromInt(argbFromHex(seed)), dark, 0);
}

/** The color of a role as CSS names it, such as "on-surface". */
export function roleColor(scheme: DynamicScheme, role: string): number {
  const getter = role.replace(/-(.)/g, (_, letter: string) => letter.toUpperCase());
  const argb = scheme[getter as keyof DynamicScheme];
  if (typeof argb !== "number") throw new Error(`No such role: ${role}`);
  return argb & 0xffffff;
}

export function buildPalettes(choice: Choice): Palettes {
  const scheme = buildScheme(choice, false);
  return {
    primary: scheme.primaryPalette,
    secondary: scheme.secondaryPalette,
    tertiary: scheme.tertiaryPalette,
    neutral: scheme.neutralPalette,
    neutralVariant: scheme.neutralVariantPalette,
    error: scheme.errorPalette,
  };
}

/** Maps every baseline literal to the same tone of the chosen palette. */
export function buildColorMap(
  palettes: Palettes,
  table: ColorTable = colorTable(),
  like: Like = [],
): ColorMap {
  const map: ColorMap = new Map();
  for (const [rgb, name] of table) {
    const { tone } = toHct(rgb);
    map.set(rgb, toneOf(palettes[name], tone));
  }
  for (const [rgb, other] of like) map.set(rgb, map.get(other)!);
  return map;
}

/** Replaces baseline colors in CSS text. Alpha channels are kept. */
export function recolor(css: string, map: ColorMap): string {
  return replaceColors(
    replaceTriplets(css, (rgb) => map.get(rgb)),
    ({ rgb, rewrite }) => {
      const to = map.get(rgb);
      return to === undefined ? null : rewrite(to);
    },
  );
}

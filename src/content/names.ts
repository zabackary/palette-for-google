import type { PaletteName } from "../color/baseline";
import type { Palettes } from "../color/palette";
import { replaceColors, toHct, toneOf } from "../color/rgb";
import type { VariableNames } from "../sites/site";
import { hiding } from "./hiding";

// A definition starts a declaration. Values can hold parentheses, but no semicolons.
const DEFINITION = /(?<=^|[;{]\s*)(--[\w-]+)(\s*:\s*)([^;{}]+)/g;

/** A variable with a plain color to fall back on. */
const FALLBACK = /var\(\s*(--[\w-]+)\s*,\s*(?:#[0-9a-f]+|white|black|rgba?\([^()]*\))\s*\)/gi;

/** Grays, and the blues that stand for the primary color. Others have a meaning. */
function byHue(rgb: number): PaletteName | null {
  const { hue, chroma } = toHct(rgb);
  if (chroma < 10) return "neutral";
  return hue > 240 && hue < 290 ? "primary" : null;
}

/**
 * Themes variables by what their names say, keeping the tone of each color, and
 * leaves the rest of a rule to byValue. Tones come from the page rather than from the
 * library's roles, as such a site has surfaces that Material lacks.
 */
export function nameLayer(
  palettes: Palettes,
  names: VariableNames,
  byValue: (css: string) => string,
): (css: string) => string {
  return (css) => {
    if (!css.includes("--")) return byValue(css);
    return hiding(css, byValue, (hide) =>
      css.replace(DEFINITION, (definition, name: string, colon: string, value: string) => {
        const verdict = names(name);
        if (!verdict) return definition;
        if (verdict === "own") return hide(definition);
        const themed = replaceColors(value, ({ rgb, rewrite }) => {
          const palette = verdict === "hue" ? byHue(rgb) : verdict;
          return palette && rewrite(toneOf(palettes[palette], toHct(rgb).tone));
        });
        return hide(name + colon + themed);
      }).replace(FALLBACK, (use, name: string) => (names(name) === "own" ? hide(use) : use)),
    );
  };
}

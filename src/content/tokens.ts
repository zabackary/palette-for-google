import { Hct, type TonalPalette, argbFromHex } from "@material/material-color-utilities";
import type { PaletteName } from "./baseline";
import type { Palettes } from "./palette";

// Google's system color variables, --gm3-sys-color-*. Most rules read them with a
// fallback, "var(--gm3-sys-color-surface, #fff)", and that fallback is always the
// light baseline, even in apps that are dark. A dark app, or a dark part of a light
// one, redefines the variables instead. So it is enough to define the light scheme
// at the root and to put themed values into the page's own definitions.

type Source = PaletteName | "error";
type Role = [palette: Source, light: string, dark: string];

const ROLES: Record<string, Role> = {};
const list = `
  primary: primary 0b57d0 a8c7fa | on-primary: primary ffffff 062e6f
  primary-container: primary d3e3fd 0842a0 | on-primary-container: primary 0842a0 d3e3fd
  inverse-primary: primary a8c7fa 0b57d0 | surface-tint: primary 6991d6 d1e1ff
  secondary: secondary 00639b 7fcfff | on-secondary: secondary ffffff 003355
  secondary-container: secondary c2e7ff 004a77 | on-secondary-container: secondary 004a77 c2e7ff
  tertiary: tertiary 146c2e 6dd58c | on-tertiary: tertiary ffffff 0a3818
  tertiary-container: tertiary c4eed0 0f5223 | on-tertiary-container: tertiary 0f5223 c4eed0
  error: error b3261e f2b8b5 | on-error: error ffffff 601410
  error-container: error f9dedc 8c1d18 | on-error-container: error 8c1d18 f9dedc
  background: neutral ffffff 131314 | on-background: neutral 1f1f1f e3e3e3
  surface: neutral ffffff 131314 | on-surface: neutral 1f1f1f e3e3e3
  surface-bright: neutral ffffff 37393b | surface-dim: neutral d3dbe5 131314
  surface-container-lowest: neutral ffffff 0e0e0e | surface-container-low: neutral f8fafd 1b1b1b
  surface-container: neutral f0f4f9 1e1f20 | surface-container-high: neutral e9eef6 282a2c
  surface-container-highest: neutral dde3ea 333537
  surface-variant: neutralVariant e1e3e1 444746 | on-surface-variant: neutralVariant 444746 c4c7c5
  outline: neutralVariant 747775 8e918f | outline-variant: neutralVariant c4c7c5 444746
  inverse-surface: neutral 303030 e3e3e3 | inverse-on-surface: neutral f2f2f2 303030
  primary-fixed: primary d3e3fd d3e3fd | primary-fixed-dim: primary a8c7fa a8c7fa
  on-primary-fixed: primary 041e49 041e49 | on-primary-fixed-variant: primary 0842a0 0842a0
  secondary-fixed: secondary c2e7ff c2e7ff | secondary-fixed-dim: secondary 7fcfff 7fcfff
  on-secondary-fixed: secondary 001d35 001d35 | on-secondary-fixed-variant: secondary 004a77 004a77
  tertiary-fixed: tertiary c4eed0 c4eed0 | tertiary-fixed-dim: tertiary 6dd58c 6dd58c
  on-tertiary-fixed: tertiary 072711 072711 | on-tertiary-fixed-variant: tertiary 0f5223 0f5223`;
for (const entry of list.trim().split(/[|\n]/)) {
  const [name, palette, light, dark] = entry.trim().split(/:?\s+/);
  ROLES[name] = [palette as Source, light, dark];
}

const hct = (hex: string) => Hct.fromInt(argbFromHex(`#${hex}`));

// Forced dark has no dark text to put on a color that stays light, as its rules
// were written for a light page, so there the fixed colors turn dark as well.
const FORCED_FIXED: [RegExp, number][] = [
  [/^on-.*-fixed$/, 90], [/^on-.*-fixed-variant$/, 80], [/-fixed$/, 30], [/-fixed-dim$/, 40],
];

const LITERAL = /#[0-9a-f]{6}(?![0-9a-f])|#[0-9a-f]{3}(?![0-9a-f])|rgb\(\s*\d+[\s,]+\d+[\s,]+\d+\s*\)|\bwhite\b/i;
const DEFINITION =
  /(--(?:gm3-sys-color|dt)-([a-z-]+?)(-rgb)?)(\s*:\s*)([^;{}]+)/g;

/** Whether a literal still is the baseline's color for a role, give or take. */
function resembles(literal: Hct, role: Hct): boolean {
  if (Math.abs(literal.tone - role.tone) > 6) return false;
  if (literal.chroma < 12 && role.chroma < 12) return true;
  const turn = Math.abs(literal.hue - role.hue);
  return Math.min(turn, 360 - turn) < 25;
}

function parse(value: string, triplet: boolean): Hct | null {
  const text = triplet ? value.match(/\d+\s*,\s*\d+\s*,\s*\d+/)?.[0] : value.match(LITERAL)?.[0];
  if (!text) return null;
  if (/^white$/i.test(text)) return Hct.fromInt(0xffffffff);
  if (text[0] === "#") return hct(text.length === 4 ? text.slice(1).replace(/./g, "$&$&") : text.slice(1));
  const [r, g, b] = text.match(/\d+/g)!.map(Number);
  return Hct.fromInt(((255 << 24) | (r << 16) | (g << 8) | b) >>> 0);
}

type Scheme = "light" | "dark";

/** A rule that defines at least this many of the roles is a theme for a whole page. */
const FULL_SCHEME = 30;

/**
 * Tells which scheme a rule's declarations make up, or null if they are only a few
 * changes. Google Chat lets people pick a color and writes the result to ":root" as
 * a full scheme. Its hues say nothing about ours, but its surface tells light from dark.
 */
function fullScheme(declarations: string): Scheme | null {
  const names = new Set<string>();
  let surface: Hct | null = null;
  for (const [, , name, rgb, , value] of declarations.matchAll(DEFINITION)) {
    if (!(name in ROLES) || rgb) continue;
    names.add(name);
    if (name === "surface") surface = parse(value, false);
  }
  if (names.size < FULL_SCHEME || !surface) return null;
  return surface.tone > 50 ? "light" : "dark";
}

export interface Tokens {
  /** Declares the variables for the whole page. */
  css: string;
  /**
   * Themes the variables that a rule defines, and leaves the rest of it alone.
   * With a scheme, takes every color from it, whatever the rule had. Without one,
   * only replaces baseline colors.
   */
  define(css: string, scheme?: Scheme | null): string;
}

export function buildTokens(palettes: Palettes, error: TonalPalette, forcedDark: boolean): Tokens {
  const roles = new Map(
    Object.entries(ROLES).map(([name, [source, light, dark]]) => {
      const palette = source === "error" ? error : palettes[source];
      const [lightHct, darkHct] = [hct(light), hct(dark)];
      const at = (tone: number) => palette.getHct(tone).toInt() & 0xffffff;
      const forced = FORCED_FIXED.find(([pattern]) => pattern.test(name))?.[1] ?? darkHct.tone;
      const themedDark = at(forcedDark ? forced : darkHct.tone);
      return [name, { lightHct, darkHct, light: forcedDark ? themedDark : at(lightHct.tone), dark: themedDark }];
    }),
  );
  const channels = (rgb: number) => `${rgb >> 16},${(rgb >> 8) & 255},${rgb & 255}`;
  const write = (rgb: number, triplet: boolean) => (triplet ? channels(rgb) : `rgb(${channels(rgb)})`);

  const declarations = [...roles].flatMap(([name, { light }]) => [
    `--gm3-sys-color-${name}:${write(light, false)}`,
    `--gm3-sys-color-${name}-rgb:${write(light, true)}`,
  ]);
  return {
    // Without specificity, so that any definition of the page's own wins.
    css: `:where(html) { ${declarations.join(";")} }`,
    define: (css, scheme) =>
      css.replace(DEFINITION, (match, property, name, rgb, colon, value) => {
        const role = roles.get(name);
        const literal = role && parse(value, !!rgb);
        if (!literal) return match;
        const isLight = scheme ? scheme === "light" : resembles(literal, role.lightHct);
        const isDark = scheme ? scheme === "dark" : resembles(literal, role.darkHct);
        if (!isLight && !isDark) return match;
        const priority = /!important\s*$/.test(value) ? " !important" : "";
        return `${property}${colon}${write(isLight ? role.light : role.dark, !!rgb)}${priority}`;
      }),
  };
}

/** Finds a system variable with its fallback, which the root definition makes unused. */
export const KNOWN_FALLBACK = new RegExp(
  `var\\(\\s*--gm3-sys-color-(?:${Object.keys(ROLES).join("|")})(?:-rgb)?\\s*,` +
    `\\s*(?:#[0-9a-f]+|white|rgb\\([^()]*\\)|\\d+\\s*,\\s*\\d+\\s*,\\s*\\d+)\\s*\\)`,
  "gi",
);
const OWN_DEFINITION = /--(?:gm3-sys-color|dt)-[a-z-]+\s*:\s*[^;{}]+/g;

/**
 * Themes a rule through its variables first, then lets byValue replace the plain
 * colors that remain. What the variables cover is hidden from byValue.
 */
export function layer(tokens: Tokens, byValue: (css: string) => string): (css: string) => string {
  return (css) => {
    if (!css.includes("--gm3-sys-color-") && !css.includes("--dt-")) return byValue(css);
    const hidden: string[] = [];
    const hide = (text: string) => `--palette-hidden-${hidden.push(text) - 1}-`;
    const defineAll = (declarations: string) => {
      const scheme = fullScheme(declarations);
      return declarations.replace(OWN_DEFINITION, (definition) => {
        const themed = tokens.define(definition, scheme);
        // Values that match no role, such as custom colors of a small part, are byValue's.
        return themed === definition ? definition : hide(themed);
      });
    };
    // Either the declarations of one rule or the text of a whole stylesheet.
    const defined = css.includes("{") ? css.replace(/[^{}]+(?=\})/g, defineAll) : defineAll(css);
    return byValue(defined.replace(KNOWN_FALLBACK, hide)).replace(
      /--palette-hidden-(\d+)-/g,
      (_, i) => hidden[+i],
    );
  };
}

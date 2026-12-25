import type { DynamicScheme, Hct } from "@material/material-color-utilities";
import { type Palettes, roleColor } from "../color/palette";
import { findColor, pack, toHct, toneOf, unpack } from "../color/rgb";

// Google's system color variables, --gm3-sys-color-*. Most rules read them with a
// fallback, "var(--gm3-sys-color-surface, #fff)", and that fallback is always the
// light baseline, even in apps that are dark. A dark app, or a dark part of a light
// one, redefines the variables instead. So it is enough to define the light scheme
// at the root and to put themed values into the page's own definitions.
//
// The baseline below tells Google's colors from an app's own. Its light surfaces are up
// to two tones paler than those of the library's roles. Most apps get the library's, and
// those that mix variables with plain colors keep the baseline's, so that the two match.

interface Role {
  palette: keyof Palettes;
  light: number;
  dark: number;
}

const ROLES = {
  "primary": { palette: "primary", light: 0x0b57d0, dark: 0xa8c7fa },
  "on-primary": { palette: "primary", light: 0xffffff, dark: 0x062e6f },
  "primary-container": { palette: "primary", light: 0xd3e3fd, dark: 0x0842a0 },
  "on-primary-container": { palette: "primary", light: 0x0842a0, dark: 0xd3e3fd },
  "inverse-primary": { palette: "primary", light: 0xa8c7fa, dark: 0x0b57d0 },
  "surface-tint": { palette: "primary", light: 0x6991d6, dark: 0xd1e1ff },
  "secondary": { palette: "secondary", light: 0x00639b, dark: 0x7fcfff },
  "on-secondary": { palette: "secondary", light: 0xffffff, dark: 0x003355 },
  "secondary-container": { palette: "secondary", light: 0xc2e7ff, dark: 0x004a77 },
  "on-secondary-container": { palette: "secondary", light: 0x004a77, dark: 0xc2e7ff },
  "tertiary": { palette: "tertiary", light: 0x146c2e, dark: 0x6dd58c },
  "on-tertiary": { palette: "tertiary", light: 0xffffff, dark: 0x0a3818 },
  "tertiary-container": { palette: "tertiary", light: 0xc4eed0, dark: 0x0f5223 },
  "on-tertiary-container": { palette: "tertiary", light: 0x0f5223, dark: 0xc4eed0 },
  "error": { palette: "error", light: 0xb3261e, dark: 0xf2b8b5 },
  "on-error": { palette: "error", light: 0xffffff, dark: 0x601410 },
  "error-container": { palette: "error", light: 0xf9dedc, dark: 0x8c1d18 },
  "on-error-container": { palette: "error", light: 0x8c1d18, dark: 0xf9dedc },
  "background": { palette: "neutral", light: 0xffffff, dark: 0x131314 },
  "on-background": { palette: "neutral", light: 0x1f1f1f, dark: 0xe3e3e3 },
  "surface": { palette: "neutral", light: 0xffffff, dark: 0x131314 },
  "on-surface": { palette: "neutral", light: 0x1f1f1f, dark: 0xe3e3e3 },
  "surface-bright": { palette: "neutral", light: 0xffffff, dark: 0x37393b },
  "surface-dim": { palette: "neutral", light: 0xd3dbe5, dark: 0x131314 },
  "surface-container-lowest": { palette: "neutral", light: 0xffffff, dark: 0x0e0e0e },
  "surface-container-low": { palette: "neutral", light: 0xf8fafd, dark: 0x1b1b1b },
  "surface-container": { palette: "neutral", light: 0xf0f4f9, dark: 0x1e1f20 },
  "surface-container-high": { palette: "neutral", light: 0xe9eef6, dark: 0x282a2c },
  "surface-container-highest": { palette: "neutral", light: 0xdde3ea, dark: 0x333537 },
  "surface-variant": { palette: "neutralVariant", light: 0xe1e3e1, dark: 0x444746 },
  "on-surface-variant": { palette: "neutralVariant", light: 0x444746, dark: 0xc4c7c5 },
  "outline": { palette: "neutralVariant", light: 0x747775, dark: 0x8e918f },
  "outline-variant": { palette: "neutralVariant", light: 0xc4c7c5, dark: 0x444746 },
  "inverse-surface": { palette: "neutral", light: 0x303030, dark: 0xe3e3e3 },
  "inverse-on-surface": { palette: "neutral", light: 0xf2f2f2, dark: 0x303030 },
  "primary-fixed": { palette: "primary", light: 0xd3e3fd, dark: 0xd3e3fd },
  "primary-fixed-dim": { palette: "primary", light: 0xa8c7fa, dark: 0xa8c7fa },
  "on-primary-fixed": { palette: "primary", light: 0x041e49, dark: 0x041e49 },
  "on-primary-fixed-variant": { palette: "primary", light: 0x0842a0, dark: 0x0842a0 },
  "secondary-fixed": { palette: "secondary", light: 0xc2e7ff, dark: 0xc2e7ff },
  "secondary-fixed-dim": { palette: "secondary", light: 0x7fcfff, dark: 0x7fcfff },
  "on-secondary-fixed": { palette: "secondary", light: 0x001d35, dark: 0x001d35 },
  "on-secondary-fixed-variant": { palette: "secondary", light: 0x004a77, dark: 0x004a77 },
  "tertiary-fixed": { palette: "tertiary", light: 0xc4eed0, dark: 0xc4eed0 },
  "tertiary-fixed-dim": { palette: "tertiary", light: 0x6dd58c, dark: 0x6dd58c },
  "on-tertiary-fixed": { palette: "tertiary", light: 0x072711, dark: 0x072711 },
  "on-tertiary-fixed-variant": { palette: "tertiary", light: 0x0f5223, dark: 0x0f5223 },
} satisfies Record<string, Role>;

// Forced dark has no dark text to put on a color that stays light, as its rules
// were written for a light page, so there the fixed colors turn dark as well.
const FORCED_FIXED: [RegExp, number][] = [
  [/^on-.*-fixed$/, 90], [/^on-.*-fixed-variant$/, 80], [/-fixed$/, 30], [/-fixed-dim$/, 40],
];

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
  if (!triplet) {
    const rgb = findColor(value);
    return rgb === null ? null : toHct(rgb);
  }
  const channels = value.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  return channels && toHct(pack([+channels[1], +channels[2], +channels[3]]));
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

/** Takes colors from the schemes' roles, or without schemes, from the baseline's tones. */
export function buildTokens(
  palettes: Palettes,
  forcedDark: boolean,
  schemes?: Record<Scheme, DynamicScheme>,
): Tokens {
  const roles = new Map(
    Object.entries(ROLES).map(([name, role]) => {
      const palette = palettes[role.palette];
      const [lightHct, darkHct] = [toHct(role.light), toHct(role.dark)];
      const themed = (scheme: Scheme) =>
        schemes ? roleColor(schemes[scheme], name) : toneOf(palette, (scheme === "light" ? lightHct : darkHct).tone);
      const forced = forcedDark && FORCED_FIXED.find(([pattern]) => pattern.test(name))?.[1];
      const themedDark = forced ? toneOf(palette, forced) : themed("dark");
      return [name, { lightHct, darkHct, light: forcedDark ? themedDark : themed("light"), dark: themedDark }];
    }),
  );
  const write = (rgb: number, triplet: boolean) => (triplet ? `${unpack(rgb)}` : `rgb(${unpack(rgb)})`);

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
    const scheme = fullScheme(css);
    const defined = css.replace(OWN_DEFINITION, (definition) => {
      const themed = tokens.define(definition, scheme);
      // Values that match no role, such as custom colors of a small part, are byValue's.
      return themed === definition ? definition : hide(themed);
    });
    return byValue(defined.replace(KNOWN_FALLBACK, hide)).replace(
      /--palette-hidden-(\d+)-/g,
      (_, i) => hidden[+i],
    );
  };
}

import { Hct, type TonalPalette } from "@material/material-color-utilities";

// Colors are numbers like 0xrrggbb here, without alpha.

export type Channels = [r: number, g: number, b: number];

export const pack = ([r, g, b]: Channels) => (r << 16) | (g << 8) | b;
export const unpack = (rgb: number): Channels => [rgb >> 16, (rgb >> 8) & 255, rgb & 255];

/** Reads three or six hex digits, with or without a "#". */
export function fromHex(hex: string): number {
  const digits = hex.replace("#", "");
  return parseInt(digits.length === 3 ? digits.replace(/./g, "$&$&") : digits, 16);
}
export const toHex = (rgb: number) => `#${rgb.toString(16).padStart(6, "0")}`;

export const toHct = (rgb: number) => Hct.fromInt((0xff000000 | rgb) >>> 0);
export const toneOf = (palette: TonalPalette, tone: number) => palette.getHct(tone).toInt() & 0xffffff;
export const toneHex = (palette: TonalPalette, tone: number) => toHex(toneOf(palette, tone));

/** A color written out in CSS. */
export interface Literal {
  rgb: number;
  /** As written, or as a number for hex colors. Empty when there is none. */
  alpha: string;
  /** Writes another color in the same way, with the same alpha. */
  rewrite(rgb: number): string;
}

// The alpha channel can be a variable or a calculation, with parentheses inside.
const LITERAL =
  /#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z_-])|(rgba?\(\s*)(\d+)(\s*,\s*|\s+)(\d+)(\s*,\s*|\s+)(\d+)(?:(\s*[,/]\s*)((?:[^()]|\((?:[^()]|\([^()]*\))*\))+?))?(\s*\))|(?<![\w#-])(white|black)(?![\w-])/gi;

function read(match: RegExpMatchArray): Literal {
  const [, hex, open, r, sep1, g, sep2, b, slash = "", alpha = "", close, keyword] = match;
  if (hex) {
    const digits = hex.length === 8 ? hex.slice(6) : "";
    return {
      rgb: fromHex(digits ? hex.slice(0, 6) : hex),
      alpha: digits && String(+(parseInt(digits, 16) / 255).toFixed(3)),
      rewrite: (rgb) => toHex(rgb) + digits,
    };
  }
  if (keyword) return { rgb: keyword.toLowerCase() === "white" ? 0xffffff : 0, alpha: "", rewrite: toHex };
  return {
    rgb: pack([+r, +g, +b]),
    alpha,
    rewrite(rgb) {
      const [r, g, b] = unpack(rgb);
      return `${open}${r}${sep1}${g}${sep2}${b}${slash}${alpha}${close}`;
    },
  };
}

/** Replaces colors in CSS text, except those that convert has nothing for. */
export function replaceColors(css: string, convert: (color: Literal) => string | null | undefined): string {
  return css.replace(LITERAL, (...match) => convert(read(match as unknown as RegExpMatchArray)) ?? match[0]);
}

/** The first opaque color in CSS text, other than the word "black", which no scheme uses. */
export function findColor(css: string): number | null {
  for (const match of css.matchAll(LITERAL)) {
    const { rgb, alpha } = read(match);
    if (!alpha && match[0].toLowerCase() !== "black") return rgb;
  }
  return null;
}

// Channels on their own: "--x-rgb: 31,31,31" and "rgba(var(--x-rgb,31,31,31),.38)".
const TRIPLET = /(--[\w-]+-rgb)(\s*[:,]\s*)(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g;

export function replaceTriplets(
  css: string,
  convert: (rgb: number, token: string) => number | null | undefined,
): string {
  return css.replace(TRIPLET, (match, token, separator, r, g, b) => {
    const to = convert(pack([+r, +g, +b]), token);
    return to == null ? match : `${token}${separator}${unpack(to)}`;
  });
}

const painted = new Map<string, number | null>();

/**
 * Works out any CSS color by letting the browser paint it. Null when it is mostly
 * see-through, as what shows through is anyone's guess, or no color at all.
 */
export function resolveColor(css: string): number | null {
  // The form of nearly all computed colors, which needs no canvas.
  const plain = css.match(/^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/);
  if (plain) return +(plain[4] ?? 1) < 0.5 ? null : pack([+plain[1], +plain[2], +plain[3]]);
  let rgb = painted.get(css);
  if (rgb === undefined) painted.set(css, (rgb = paint(css)));
  return rgb;
}

function paint(css: string): number | null {
  if (!CSS.supports("color", css)) return null;
  const canvas = new OffscreenCanvas(1, 1).getContext("2d")!;
  canvas.fillStyle = css;
  canvas.fillRect(0, 0, 1, 1);
  const [r, g, b, alpha] = canvas.getImageData(0, 0, 1, 1).data;
  return alpha < 128 ? null : pack([r, g, b]);
}

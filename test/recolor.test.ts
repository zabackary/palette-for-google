import { Hct } from "@material/material-color-utilities";
import { describe, expect, test } from "vitest";
import { colorTable } from "../src/color/baseline";
import { darkRecolor } from "../src/content/dark";
import { buildColorMap, buildPalettes, buildScheme, recolor, roleColor } from "../src/color/palette";
import { toHex, toneHex } from "../src/color/rgb";
import { buildTokens, layer } from "../src/content/tokens";

const choice = { seed: "#6750a4", variant: "tonal" } as const;
const palettes = buildPalettes(choice);
const table = colorTable();
/** That of 0b57d0, the primary color of the light baseline. */
const BLUE_TONE = Hct.fromInt(0xff0b57d0).tone;

/** A color as "r, g, b", the way browsers write it. */
const channels = (hex: string, separator = ", ") =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(separator);

describe("recolor", () => {
  const map = buildColorMap(palettes, table);
  const light = (css: string) => recolor(css, map);
  const blue = "#" + map.get(0x0b57d0)!.toString(16).padStart(6, "0");

  test("keeps the tone of a baseline color", () => {
    expect(blue).not.toBe("#0b57d0");
    expect(blue).toBe(toneHex(palettes.primary, BLUE_TONE));
  });
  test("replaces hex colors and keeps their alpha", () => {
    expect(light("color:#0b57d0")).toBe(`color:${blue}`);
    expect(light("color:#0B57D080")).toBe(`color:${blue}80`);
  });
  test("replaces channels and keeps how they are written", () => {
    expect(light("color: rgb(11, 87, 208)")).toBe(`color: rgb(${channels(blue)})`);
    expect(light("color: rgba(11,87,208,.5)")).toBe(`color: rgba(${channels(blue, ",")},.5)`);
    expect(light("color: rgb(11 87 208 / 50%)")).toBe(`color: rgb(${channels(blue, " ")} / 50%)`);
  });
  test("replaces bare channels in variables", () => {
    expect(light("--x-rgb: 11,87,208")).toBe(`--x-rgb: ${channels(blue, ",")}`);
    expect(light("rgba(var(--x-rgb,11,87,208),.38)")).toBe(`rgba(var(--x-rgb,${channels(blue, ",")}),.38)`);
  });
  test("leaves everything else alone", () => {
    for (const css of ["color: #ff0000", "color: #fff", "color: white", "a: url(#0b57d0x)", "--x: 11,87,208"]) {
      expect(light(css)).toBe(css);
    }
  });
  test("takes the place of another color where a site says so", () => {
    const like = buildColorMap(palettes, table, { "1a0dab": "0b57d0" });
    expect(recolor("color:#1a0dab", like)).toBe(`color:${blue}`);
  });
});

describe("darkRecolor", () => {
  const dark = darkRecolor(palettes, table);
  const neutral = (tone: number) => channels(toneHex(palettes.neutral, tone));

  test("turns white surfaces dark, however they are written", () => {
    for (const white of ["#fff", "#ffffff", "white", "rgb(255, 255, 255)", "rgb(255 255 255)"]) {
      expect(dark(`background-color: ${white}`)).toBe(`background-color: rgb(${neutral(6)})`);
    }
  });
  test("keeps alpha", () => {
    expect(dark("background: #ffffff80")).toBe(`background: rgba(${neutral(6)}, 0.502)`);
    expect(dark("background: rgba(255, 255, 255, .5)")).toBe(`background: rgba(${neutral(6)}, .5)`);
    expect(dark("background: rgb(255 255 255 / 50%)")).toBe(`background: rgba(${neutral(6)}, 50%)`);
    expect(dark("background: rgba(255, 255, 255, var(--a))")).toBe(`background: rgba(${neutral(6)}, var(--a))`);
  });
  test("makes text light, and white text fit pale buttons", () => {
    expect(dark("color: #000")).toBe(`color: rgb(${neutral(90)})`);
    expect(dark("color: #fff")).toBe(`color: rgb(${channels(toneHex(palettes.primary, 20))})`);
  });
  test("leaves shadows and scrims alone", () => {
    for (const css of [
      "box-shadow: 0 1px 2px rgba(0, 0, 0, .3)",
      "background-color: rgba(0, 0, 0, .5)",
      "background: rgba(32, 33, 36, .6)",
      "filter: drop-shadow(0 0 1px #000)",
    ]) {
      expect(dark(css)).toBe(css);
    }
  });
  test("still turns faint black hover states light", () => {
    expect(dark("background: rgba(0, 0, 0, .1)")).toBe(`background: rgba(${neutral(90)}, .1)`);
  });
  test("keeps errors red and leaves unknown colors", () => {
    expect(dark("color: #b3261e")).toMatch(/^color: rgb\(/);
    expect(dark("color: #ff00ff")).toBe("color: #ff00ff");
  });
  test("reads channels in variables", () => {
    expect(dark("--bg-rgb: 255,255,255")).toBe(`--bg-rgb: ${neutral(6).replaceAll(" ", "")}`);
    expect(dark("--box-shadow-rgb: 0,0,0")).toBe("--box-shadow-rgb: 0,0,0");
  });
});

describe("layer", () => {
  const tokens = buildTokens(palettes, false);
  const map = buildColorMap(palettes, table);
  const themed = layer(tokens, (css) => recolor(css, map));
  const compact = (palette: "primary" | "neutral", tone: number) =>
    `rgb(${channels(toneHex(palettes[palette], tone), ",")})`;

  test("declares the light scheme, or a dark one when forced", () => {
    const forced = buildTokens(palettes, true);
    expect(tokens.css).toContain(`--gm3-sys-color-surface:${compact("neutral", 100)}`);
    expect(forced.css).not.toBe(tokens.css);
    expect(tokens.css).toMatch(/^:where\(html\) \{ .* \}$/);
  });
  test("themes a page's own definitions, by the scheme they come from", () => {
    expect(themed("--gm3-sys-color-primary: #0b57d0")).toBe(`--gm3-sys-color-primary: ${compact("primary", BLUE_TONE)}`);
    expect(themed("--gm3-sys-color-primary: #a8c7fa !important")).toMatch(/rgb\([\d,]+\) !important$/);
    expect(themed("--gm3-sys-color-primary-rgb: 11,87,208")).toBe(
      `--gm3-sys-color-primary-rgb: ${channels(toneHex(palettes.primary, BLUE_TONE), ",")}`,
    );
  });
  test("leaves definitions that match no role, and fallbacks that are never used", () => {
    expect(themed("--gm3-sys-color-primary: #ff0000")).toBe("--gm3-sys-color-primary: #ff0000");
    const fallback = "color: var(--gm3-sys-color-primary, #0b57d0)";
    expect(themed(fallback)).toBe(fallback);
  });
  test("still replaces plain colors next to variables", () => {
    expect(themed("color: var(--gm3-sys-color-primary, #0b57d0); fill: #0b57d0")).toBe(
      `color: var(--gm3-sys-color-primary, #0b57d0); fill: ${toneHex(palettes.primary, BLUE_TONE)}`,
    );
  });
});

describe("tokens from the library's roles", () => {
  const schemes = { light: buildScheme(choice, false), dark: buildScheme(choice, true) };
  const tokens = buildTokens(palettes, false, schemes);
  const forced = buildTokens(palettes, true, schemes);
  const written = (hex: string) => `rgb(${channels(hex, ",")})`;
  const role = (scheme: "light" | "dark", name: string) => written(toHex(roleColor(schemes[scheme], name)));
  const declared = (css: string) =>
    [...css.matchAll(/--gm3-sys-color-([a-z-]+?):(rgb\([^)]*\))/g)].map(([, name, color]) => [name, color]);

  test("declares every role as the library has it", () => {
    expect(declared(tokens.css).length).toBeGreaterThan(40);
    for (const [name, color] of declared(tokens.css)) expect([name, color]).toEqual([name, role("light", name)]);
    expect(tokens.css).toContain(`--gm3-sys-color-surface:${written(toneHex(palettes.neutral, 98))}`);
  });
  test("uses the dark scheme when forced, except that fixed colors turn dark", () => {
    for (const [name, color] of declared(forced.css)) {
      if (!name.includes("fixed")) expect([name, color]).toEqual([name, role("dark", name)]);
    }
    expect(forced.css).toContain(`--gm3-sys-color-primary-fixed:${written(toneHex(palettes.primary, 30))}`);
  });
  test("themes a page's own definitions by their scheme", () => {
    const define = (value: string) => tokens.define(`--gm3-sys-color-surface: ${value}`);
    expect(define("#fff")).toBe(`--gm3-sys-color-surface: ${role("light", "surface")}`);
    expect(define("#131314")).toBe(`--gm3-sys-color-surface: ${role("dark", "surface")}`);
    expect(define("#ff0000")).toBe("--gm3-sys-color-surface: #ff0000");
  });
  test("takes errors in variables and forced dark from the library's red", () => {
    expect(role("light", "error")).toBe(written(toneHex(palettes.error, 40)));
    // Where the curve for dark theme takes its tone, between 30 to 84 and 40 to 80.
    const tone = 84 - 0.4 * (Hct.fromInt(0xffb3261e).tone - 30);
    const plain = darkRecolor(palettes, table)("color: #b3261e");
    expect(plain).toBe(`color: rgb(${channels(toneHex(palettes.error, tone))})`);
  });
  test("rejects roles that the library lacks", () => {
    expect(() => roleColor(schemes.light, "surface-tinted")).toThrow("surface-tinted");
  });
});

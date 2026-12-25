import { describe, expect, test } from "vitest";
import { type Palettes, buildPalettes } from "../src/color/palette";
import { fromHex, toHct, toneHex } from "../src/color/rgb";
import { buildLook } from "../src/content/resolve";
import { DEFAULTS } from "../src/settings";
import { SITES } from "../src/sites";

const palettes = buildPalettes(DEFAULTS);
const look = (forcedDark = false) => buildLook(DEFAULTS, { on: true, forcedDark, tinted: false, variablesOnly: false }, SITES.gemini, true);
const recolor = look().recolor!;
/** A color with its tone in another palette. */
const as = (palette: keyof Palettes, hex: string) => toneHex(palettes[palette], toHct(fromHex(hex)).tone);

describe("Gemini's variables", () => {
  test("take their palette from their name, whatever the color", () => {
    for (const [name, palette, hex] of [
      ["--gem-sys-color--primary", "primary", "#0b57d0"],
      ["--gem-sys-color--primary-container", "primary", "#1f3760"],
      ["--gem-sys-color--on-secondary-container", "secondary", "#004a77"],
      ["--gem-sys-color--on-surface-low", "neutral", "#727676"],
      ["--gem-sys-color--on-surface-variant", "neutralVariant", "#444746"],
      ["--gem-sys-color--outline-low", "neutralVariant", "#e1e3e1"],
      ["--lumi-sys-color--surface-dim", "neutral", "#141414"],
      ["--lumi-sys-color-acc-color--accent", "primary", "#9dd2ff"],
    ] as const) {
      expect(recolor(`${name}: ${hex};`)).toBe(`${name}: ${as(palette, hex)};`);
    }
  });
  test("keep the colors of the brand, and those with a meaning", () => {
    const css = [
      "--gem-sys-color--brand-transition-blue-1: #346bf1", "--gem-sys-color--soft-glow-blue-1: #4c8df6",
      "--gem-sys-color--primary-emphasis-1: #5848e6", "--gem-sys-color--gems-blue-high: #00629e",
      "--gem-sys-color--error: #b3261e", "--gem-sys-color--blue-primary: #1157ce",
      "--lumi-sys-color--code-background: #171717", "--bard-color-lm-glow-chat: #9dd2ff",
      "--bard-color-brand-text-gradient-stop-1: #4285f4", "--bard-color-code-quotes-and-meta: #1967d2",
    ].join("; ");
    expect(recolor(css)).toBe(css);
  });
  test("of single parts go by hue", () => {
    expect(recolor("--bard-color-zero-state-card-selected: #3b4456")).toBe(
      `--bard-color-zero-state-card-selected: ${as("primary", "#3b4456")}`,
    );
    expect(recolor("--bard-color-sidenav-tile-background-aurora: #202424")).toContain(as("neutral", "#202424"));
    expect(recolor("--bard-color-remix-tarot-gold: #f2d653")).toContain("#f2d653");
  });
  test("keep alpha and references", () => {
    const css = "--lumi-sys-color--on-surface-low: rgba(255, 255, 255, 0.12); --bard-color-x: var(--gem-sys-color--surface)";
    expect(recolor(css)).toBe(css);
  });
  test("leave the rest to the baseline", () => {
    const css = "color: #0b57d0; --mat-a: color-mix(in srgb,#0b57d0 12%,transparent); --gem-sys-color--brand-blue: #346bf1";
    const blue = as("primary", "#0b57d0");
    expect(recolor(css)).toBe(css.replaceAll("#0b57d0", blue));
  });
});

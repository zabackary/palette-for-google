import { describe, expect, test } from "vitest";
import { type Palettes, buildPalettes } from "../src/color/palette";
import { fromHex, toHct, toneHex } from "../src/color/rgb";
import { buildLook } from "../src/content/resolve";
import { DEFAULTS } from "../src/settings";
import { type App, SITES } from "../src/sites";

const palettes = buildPalettes(DEFAULTS);
const recolorOf = (app: App, variablesOnly = true) =>
  buildLook({ ...DEFAULTS, variablesOnly }, { on: true, forcedDark: false, tinted: false }, SITES[app], true).recolor!;
const as = (palette: keyof Palettes, hex: string) => toneHex(palettes[palette], toHct(fromHex(hex)).tone);

describe("variables of a site's own", () => {
  test.each([
    ["chat", "--secondary-text-color", "neutralVariant", "#5e5e5e"],
    ["chat", "--conversation-header-secondary-text-color", "neutralVariant", "#5e5e5e"],
    ["chat", "--chip-subtitle-color", "neutralVariant", "#757575"],
    ["chat", "--app-hovercard-on-secondary-container", "secondary", "#001d35"],
    ["translate", "--gm-grey-700-dm-compat", "neutralVariant", "#5f6368"],
    ["translate", "--gm-blue-600-dm-compat", "primary", "#1a73e8"],
    ["tasks", "--quantum-item-highlighted-bg-color", "neutral", "#eeeeee"],
    ["tasks", "--picker-disabled", "neutral", "#9aa0a6"],
    ["tasks", "--on-hover-color-primary", "primary", "#174ea6"],
  ] as const)("%s themes %s", (app, name, palette, hex) => {
    expect(recolorOf(app)(`${name}: ${hex};`)).toBe(`${name}: ${as(palette, hex)};`);
  });

  test.each([true, false])("sit next to system variables, with variables only %s", (only) => {
    const themed = recolorOf("chat", only)(
      "--gm3-sys-color-primary: #0b57d0; --secondary-text-color: #5e5e5e; background: var(--gm3-sys-color-surface, #fff);",
    );
    expect(themed).toMatch(/^--gm3-sys-color-primary: rgb\([^)]+\); --secondary-text-color: #/);
    expect(themed).toContain("background: var(--gm3-sys-color-surface, #fff);");
    expect(themed).not.toMatch(/undefined|palette-hidden/);
  });

  test("keep the colors that mean something, also as a fallback", () => {
    const css =
      "--ws-sys-color-extended-blue-tonal: #d0e4ff; background: linear-gradient(var(--ws-sys-color-genai-bold-gradient01,#346bf1), var(--ws-sys-color-genai-bold-gradient02, #3186ff));";
    expect(recolorOf("chat", false)(css)).toBe(css);
    expect(recolorOf("translate", false)("--gm-red-600-dm-compat: #d93025;")).toBe("--gm-red-600-dm-compat: #d93025;");
  });
});

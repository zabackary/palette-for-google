import { describe, expect, test } from "vitest";
import { type PageState, buildLook, looksDifferent, resolveMode } from "../src/content/resolve";
import { DEFAULTS, type Settings } from "../src/settings";
import { SITES } from "../src/sites";
import type { Site } from "../src/sites/site";

const page = (state: Partial<PageState>): PageState => ({
  app: "docs", site: SITES.docs, isTop: true, nativelyLight: true, hostDark: false, ...state,
});
const settings = (changes: Partial<Settings>): Settings => ({ ...DEFAULTS, ...changes });

describe("resolveMode", () => {
  const forced = settings({ forceDark: { docs: true, drive: true }, tintContent: { docs: true, drive: true } });

  test("does nothing for an app that is off", () => {
    const off = { ...forced, apps: { ...DEFAULTS.apps, docs: false } };
    expect(resolveMode(off, page({}))).toEqual({ on: false, forcedDark: false, tinted: false });
  });
  test("only forces and tints what offers it", () => {
    expect(resolveMode(forced, page({}))).toEqual({ on: true, forcedDark: true, tinted: true });
    expect(resolveMode(forced, page({ app: "drive", site: SITES.drive }))).toEqual({
      on: true, forcedDark: false, tinted: false,
    });
  });
  test("never darkens what is dark already", () => {
    expect(resolveMode(forced, page({ nativelyLight: false })).forcedDark).toBe(false);
  });
  test("has frames follow the page around them", () => {
    const frame = page({ isTop: false, site: SITES.tasks });
    expect(resolveMode(forced, frame)).toEqual({ on: true, forcedDark: false, tinted: false });
    expect(resolveMode(settings({}), { ...frame, hostDark: true }).forcedDark).toBe(true);
  });
});

test("buildLook adds only what the mode needs", () => {
  const plain = buildLook(DEFAULTS, { on: true, forcedDark: false, tinted: false }, SITES.docs, true);
  expect(plain.css).toContain("--gm3-sys-color-primary:");
  expect(plain.css).not.toContain("url(#palette-content-filter)");
  expect(plain.filters).toEqual({});
  const full = buildLook(DEFAULTS, { on: true, forcedDark: true, tinted: true }, SITES.docs, true);
  expect(full.css).toContain("url(#palette-content-filter)");
  expect(Object.keys(full.filters)).toEqual(["palette-content-filter"]);
  const byValue = buildLook(DEFAULTS, { on: true, forcedDark: false, tinted: false }, SITES.keep, true);
  expect(byValue.css).not.toContain("--gm3-sys-color-primary:");
});

test("buildLook takes tones from the library, or from Google's baseline where a site says so", () => {
  const surface = (site: Site) =>
    buildLook(DEFAULTS, { on: true, forcedDark: false, tinted: false }, site, true).css.match(
      /--gm3-sys-color-surface:([^;]+)/,
    )![1];
  expect(surface(SITES.search)).toBe("rgb(255,255,255)");
  expect(surface(SITES.drive)).not.toBe("rgb(255,255,255)");
});

test("keeps the interface as white as a Docs document without pages", () => {
  const css = (forcedDark: boolean, tinted: boolean) =>
    buildLook(DEFAULTS, { on: true, forcedDark, tinted }, SITES.docs, true).css;
  const white = "--gm3-sys-color-surface: #fff";
  expect(css(false, false)).toContain(white);
  for (const other of [css(false, true), css(true, false), css(true, true)]) expect(other).not.toContain(white);
});

describe("with variables only", () => {
  const recolorOf = (site: Site, forcedDark = false) =>
    buildLook(settings({ variablesOnly: true }), { on: true, forcedDark, tinted: false }, site, true).recolor;

  test.each([false, true])("leaves plain colors alone, with forced dark %s", (forcedDark) => {
    const plain = "color: #0b57d0; background: #fff;";
    const recolor = recolorOf(SITES.docs, forcedDark)!;
    expect(recolor(plain)).toBe(plain);
    const themed = recolor(`--gm3-sys-color-primary: #0b57d0; ${plain}`);
    expect(themed).not.toContain("--gm3-sys-color-primary: #0b57d0");
    expect(themed).toContain(plain);
  });
  test("still themes variables by name", () => {
    const themed = recolorOf(SITES.gemini)!("--gem-sys-color--primary: #0b57d0; color: #0b57d0;");
    expect(themed).not.toContain("--gem-sys-color--primary: #0b57d0");
    expect(themed).toContain(" color: #0b57d0;");
  });
  test("does not touch the styles of a site without variables", () => {
    expect(recolorOf(SITES.keep)).toBeNull();
  });
});

test("looksDifferent ignores what does not show at rest", () => {
  expect(looksDifferent("docs", DEFAULTS, settings({ animations: true }))).toBe(false);
  expect(looksDifferent("docs", DEFAULTS, settings({ forceDark: { sheets: true } }))).toBe(false);
  expect(looksDifferent("docs", DEFAULTS, settings({ seed: "#0061a4" }))).toBe(true);
  expect(looksDifferent("docs", DEFAULTS, settings({ variablesOnly: true }))).toBe(true);
});

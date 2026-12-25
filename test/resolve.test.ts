import { describe, expect, test } from "vitest";
import { type PageState, buildLook, looksDifferent, resolveMode } from "../src/content/resolve";
import { DEFAULTS, type Settings, usesVariablesOnly } from "../src/settings";
import { APPS, SITES } from "../src/sites";
import { bar } from "../src/sites/bar";
import { editorHome } from "../src/sites/editor-home";
import type { Site } from "../src/sites/site";

const page = (state: Partial<PageState>): PageState => ({
  app: "docs", site: SITES.docs, isTop: true, nativelyLight: true, hostDark: false, ...state,
});
const settings = (changes: Partial<Settings>): Settings => ({ ...DEFAULTS, ...changes });

describe("resolveMode", () => {
  const forced = settings({ forceDark: { docs: true, drive: true }, tintContent: { docs: true, drive: true } });

  test("does nothing for an app that is off", () => {
    const off = { ...forced, apps: { ...DEFAULTS.apps, docs: false } };
    expect(resolveMode(off, page({}))).toEqual({ on: false, forcedDark: false, tinted: false, variablesOnly: true });
  });
  test("only forces and tints what offers it", () => {
    expect(resolveMode(forced, page({}))).toEqual({ on: true, forcedDark: true, tinted: true, variablesOnly: true });
    expect(resolveMode(forced, page({ app: "drive", site: SITES.drive }))).toEqual({
      on: true, forcedDark: false, tinted: false, variablesOnly: true,
    });
  });
  test("never darkens what is dark already", () => {
    expect(resolveMode(forced, page({ nativelyLight: false })).forcedDark).toBe(false);
  });
  test("themes the Google bar in a page that is no app, to match it", () => {
    const menu = page({ app: null, isTop: false, site: bar });
    expect(resolveMode(DEFAULTS, menu)).toEqual({ on: true, forcedDark: false, tinted: false, variablesOnly: false });
    expect(resolveMode(DEFAULTS, { ...menu, hostDark: true }).forcedDark).toBe(true);
  });
  test("has an editor's homepage follow the editor, except for what is about documents", () => {
    const home = page({ site: editorHome });
    expect(resolveMode(forced, home)).toEqual({ on: true, forcedDark: true, tinted: false, variablesOnly: true });
    const off = { ...forced, apps: { ...DEFAULTS.apps, docs: false } };
    expect(resolveMode(off, home)).toMatchObject({ on: false, forcedDark: false });
  });
  test("has frames follow the page around them", () => {
    const frame = page({ isTop: false, site: SITES.tasks });
    expect(resolveMode(forced, frame)).toEqual({ on: true, forcedDark: false, tinted: false, variablesOnly: false });
    expect(resolveMode(settings({}), { ...frame, hostDark: true }).forcedDark).toBe(true);
  });
});

test("buildLook adds only what the mode needs", () => {
  const plain = buildLook(DEFAULTS, { on: true, forcedDark: false, tinted: false, variablesOnly: false }, SITES.docs, true);
  expect(plain.css).toContain("--gm3-sys-color-primary:");
  expect(plain.css).not.toContain("url(#palette-content-filter)");
  expect(plain.filters).toEqual({});
  const full = buildLook(DEFAULTS, { on: true, forcedDark: true, tinted: true, variablesOnly: false }, SITES.docs, true);
  expect(full.css).toContain("url(#palette-content-filter)");
  expect(Object.keys(full.filters)).toEqual(["palette-content-filter"]);
  const byValue = buildLook(DEFAULTS, { on: true, forcedDark: false, tinted: false, variablesOnly: false }, SITES.keep, true);
  expect(byValue.css).not.toContain("--gm3-sys-color-primary:");
});

test("buildLook takes tones from the library, or from Google's baseline where a site says so", () => {
  const surface = (site: Site) =>
    buildLook(DEFAULTS, { on: true, forcedDark: false, tinted: false, variablesOnly: false }, site, true).css.match(
      /--gm3-sys-color-surface:([^;]+)/,
    )![1];
  expect(surface(SITES.search)).toBe("rgb(255,255,255)");
  expect(surface(SITES.drive)).not.toBe("rgb(255,255,255)");
});

test("keeps the interface as white as a Docs document without pages", () => {
  const css = (forcedDark: boolean, tinted: boolean) =>
    buildLook(DEFAULTS, { on: true, forcedDark, tinted, variablesOnly: false }, SITES.docs, true).css;
  const white = "--gm3-sys-color-surface: #fff";
  expect(css(false, false)).toContain(white);
  for (const other of [css(false, true), css(true, false), css(true, true)]) expect(other).not.toContain(white);
});

describe("with variables only", () => {
  const recolorOf = (site: Site, forcedDark = false) =>
    buildLook(DEFAULTS, { on: true, forcedDark, tinted: false, variablesOnly: true }, site, true).recolor;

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
  test("is the default for some apps, which settings can change", () => {
    const on = (changes: Partial<Settings>) => APPS.filter((app) => usesVariablesOnly(settings(changes), app));
    const defaults = ["drive", "calendar", "docs", "slides", "drawings", "vids"];
    expect(on({})).toEqual(defaults);
    expect(on({ variablesOnly: { drive: false, search: true } })).toEqual([...defaults.slice(1), "search"]);
  });
  test("falls back to the defaults for the boolean that this once was", () => {
    for (const old of [true, false]) {
      const stored = settings({ variablesOnly: old as any });
      expect(usesVariablesOnly(stored, "docs")).toBe(true);
      expect(usesVariablesOnly(stored, "sheets")).toBe(false);
    }
  });
  test("goes by the app that a frame belongs to, or else by the one around it", () => {
    const inDocs = (site: Site | null) => resolveMode(DEFAULTS, page({ isTop: false, site })).variablesOnly;
    expect(inDocs(SITES.keep)).toBe(false);
    expect(inDocs(null)).toBe(true);
    expect(resolveMode(DEFAULTS, page({ app: "sheets", isTop: false, site: SITES.drive })).variablesOnly).toBe(true);
  });
  test("has a setting of its own for sites that are no app", () => {
    const pseudo = settings({ pseudoVariablesOnly: true, variablesOnly: { docs: false } });
    const only = (state: Partial<PageState>) => resolveMode(pseudo, page(state)).variablesOnly;
    expect(only({ site: editorHome })).toBe(true);
    expect(only({ isTop: false, site: bar })).toBe(true);
    expect(only({ app: null, isTop: false, site: bar })).toBe(true);
    expect(only({})).toBe(false);
    expect(only({ isTop: false, site: null })).toBe(false);
  });
  test("is the default for the editors' homepages, whatever the editor is set to", () => {
    const only = (changes: Partial<Settings>) =>
      resolveMode(settings(changes), page({ site: editorHome })).variablesOnly;
    expect(only({})).toBe(true);
    expect(only({ variablesOnly: { docs: false } })).toBe(true);
    expect(only({ pseudoVariablesOnly: false, variablesOnly: { docs: true } })).toBe(false);
  });
  test("ignores the app around the apps launcher and the account menu", () => {
    const menu = page({ isTop: false, site: bar });
    expect(resolveMode(DEFAULTS, menu).variablesOnly).toBe(false);
    expect(resolveMode(settings({ variablesOnly: { docs: true } }), menu).variablesOnly).toBe(false);
  });
  test("does not touch the styles of a site without variables", () => {
    expect(recolorOf(SITES.keep)).toBeNull();
  });
});

test("looksDifferent ignores what does not show at rest", () => {
  expect(looksDifferent("docs", SITES.docs, DEFAULTS, settings({ animations: true }))).toBe(false);
  expect(looksDifferent("docs", SITES.docs, DEFAULTS, settings({ forceDark: { sheets: true } }))).toBe(false);
  expect(looksDifferent("docs", SITES.docs, DEFAULTS, settings({ seed: "#0061a4" }))).toBe(true);
  expect(looksDifferent("docs", SITES.docs, DEFAULTS, settings({ variablesOnly: { docs: false } }))).toBe(true);
  expect(looksDifferent("docs", SITES.docs, DEFAULTS, settings({ variablesOnly: { docs: true, sheets: true } }))).toBe(false);
  const pseudo = settings({ pseudoVariablesOnly: false });
  expect(looksDifferent("docs", SITES.docs, DEFAULTS, pseudo)).toBe(false);
  expect(looksDifferent("docs", editorHome, DEFAULTS, pseudo)).toBe(true);
});

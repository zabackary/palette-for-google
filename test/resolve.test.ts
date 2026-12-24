import { describe, expect, test } from "vitest";
import { type PageState, buildLook, looksDifferent, resolveMode } from "../src/content/resolve";
import { DEFAULTS, type Settings } from "../src/settings";
import { SITES } from "../src/sites";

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

test("looksDifferent ignores what does not show at rest", () => {
  expect(looksDifferent("docs", DEFAULTS, settings({ animations: true }))).toBe(false);
  expect(looksDifferent("docs", DEFAULTS, settings({ forceDark: { sheets: true } }))).toBe(false);
  expect(looksDifferent("docs", DEFAULTS, settings({ seed: "#0061a4" }))).toBe(true);
});

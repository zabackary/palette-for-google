// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ownStyle } from "../src/content/own-style";
import { Themer } from "../src/content/themer";

const COPIED = "https://www.gstatic.com/app.css";
const redTo = (color: string) => (css: string) => css.replace("red", color);

beforeEach(() => {
  // jsdom lacks this one.
  Object.defineProperty(document, "adoptedStyleSheets", { value: [], configurable: true });
});
afterEach(() => {
  vi.restoreAllMocks();
  document.head.replaceChildren();
});

function addStyle(css: string): HTMLStyleElement {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  return style;
}
const colorOf = (sheet: CSSStyleSheet, rule = 0) => (sheet.cssRules[rule] as CSSStyleRule).style.color;
const originalsOf = (themer: Themer, sheet: CSSStyleSheet) => themer["attached"].get(sheet)?.originals;
const create = (keeps?: RegExp, cached = "") => new Themer(() => cached || undefined, () => {}, keeps);

test("recolors from the original each time, and restores it", () => {
  const sheet = addStyle("a { color: red }").sheet!;
  const themer = create();
  themer.setRecolor(redTo("blue"));
  expect(colorOf(sheet)).toBe("blue");
  themer.setRecolor(redTo("green"));
  expect(colorOf(sheet)).toBe("green");
  themer.setRecolor(null);
  expect(colorOf(sheet)).toBe("red");
});

test("leaves our own styles and kept rules alone", () => {
  const own = ownStyle("a { color: red }");
  document.head.append(own);
  const sheet = addStyle(".kept { color: red } .other { color: red }").sheet!;
  create(/^\.kept/).setRecolor(redTo("blue"));
  expect(colorOf(own.sheet!)).toBe("red");
  expect([colorOf(sheet, 0), colorOf(sheet, 1)]).toEqual(["red", "blue"]);
});

test("lets go of sheets that are gone", () => {
  const style = addStyle("a { color: red }");
  const themer = create();
  themer.setRecolor(redTo("blue"));
  expect(themer["attached"].size).toBe(1);
  style.remove();
  themer["scan"]();
  expect(themer["attached"].size).toBe(0);
});

test("lets go of rules that are gone", () => {
  const sheet = addStyle("a { color: red } b { color: red }").sheet!;
  const themer = create();
  themer.setRecolor(redTo("blue"));
  expect(originalsOf(themer, sheet)!.size).toBe(2);
  sheet.deleteRule(0);
  themer["scan"]();
  expect(originalsOf(themer, sheet)!.size).toBe(1);
});

test("brings a sheet that returns up to date", () => {
  const sheet = addStyle("a { color: red }").sheet!;
  const listed = vi.spyOn(document, "styleSheets", "get");
  const list = (...sheets: CSSStyleSheet[]) => listed.mockReturnValue(sheets as unknown as StyleSheetList);
  const themer = create();
  list(sheet);
  themer.setRecolor(redTo("blue"));
  list();
  themer.setRecolor(redTo("green"));
  expect(colorOf(sheet)).toBe("blue");
  list(sheet);
  themer["scan"]();
  expect(colorOf(sheet)).toBe("green");

  list();
  themer.setRecolor(null);
  list(sheet);
  themer["scan"]();
  expect(colorOf(sheet)).toBe("red");
});

test("copies sheets it may not read, and keeps the same rules in them", () => {
  const link = document.createElement("link");
  link.href = COPIED;
  document.head.append(link);
  const unreadable = {
    ownerNode: link,
    get cssRules(): CSSRuleList {
      throw new Error("SecurityError");
    },
  } as unknown as CSSStyleSheet;
  vi.spyOn(document, "styleSheets", "get").mockImplementation(
    () => [unreadable, ...[...document.querySelectorAll("style")].map((s) => s.sheet!)] as unknown as StyleSheetList,
  );
  const themer = create(/^\.kept/, ".kept { color: red } .other { color: red }");
  themer.setRecolor(redTo("blue"));
  const copy = link.nextElementSibling as HTMLStyleElement;
  expect([colorOf(copy.sheet!, 0), colorOf(copy.sheet!, 1)]).toEqual(["red", "blue"]);
  themer.setRecolor(null);
  expect(copy.textContent).toBe("");
  themer.setRecolor(redTo("green"));
  expect([colorOf(copy.sheet!, 0), colorOf(copy.sheet!, 1)]).toEqual(["red", "green"]);
});

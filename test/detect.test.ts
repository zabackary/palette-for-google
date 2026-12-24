// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { looksDark } from "../src/content/detect";

afterEach(() => vi.unstubAllGlobals());

/** Has every text on the page compute to a color, and a canvas paint it as the given channels. */
function showText(color: string, painted: number[] = []) {
  document.body.innerHTML = "<p>a</p><p>b</p><p>c</p>";
  vi.stubGlobal("getComputedStyle", () => ({ color, backgroundColor: "rgba(0, 0, 0, 0)" }));
  vi.stubGlobal("CSS", { supports: () => true });
  vi.stubGlobal("OffscreenCanvas", class {
    getContext = () => ({ fillRect() {}, getImageData: () => ({ data: painted }) });
  });
}

test("tells by the lightness of text", () => {
  showText("rgb(31, 31, 31)");
  expect(looksDark()).toBe(false);
  showText("rgba(255, 255, 255, 0.87)");
  expect(looksDark()).toBe(true);
});

test("understands colors other than rgb()", () => {
  showText("color(srgb 1 1 1)", [255, 255, 255, 255]);
  expect(looksDark()).toBe(true);
  showText("oklab(0.2 0 0)", [22, 22, 22, 255]);
  expect(looksDark()).toBe(false);
});

test("does not judge by see-through text or too little of it", () => {
  showText("rgba(255, 255, 255, 0.2)");
  expect(looksDark()).toBe(null);
  showText("rgb(255, 255, 255)");
  document.body.innerHTML = "<p>a</p>";
  expect(looksDark()).toBe(null);
});

import { expect, test } from "vitest";
import { addSheet, pagesToDrop } from "../src/content/cache";

test("a sheet that is added again becomes the newest", () => {
  expect(Object.keys(addSheet({ a: "1", b: "2" }, "a", "3"))).toEqual(["b", "a"]);
});

test("the oldest sheets go first", () => {
  let sheets = {};
  for (const name of "abcdefgh") sheets = addSheet(sheets, name, name);
  expect(Object.keys(sheets)).toEqual([..."cdefgh"]);
  expect(Object.keys(addSheet({ a: "x".repeat(2_000_000) }, "b", "y".repeat(2_000_000)))).toEqual(["b"]);
});

test("a sheet too large to fit is not kept", () => {
  expect(addSheet({ a: "1" }, "b", "x".repeat(4_000_001))).toEqual({ a: "1" });
});

test("pages saved longest ago make room, and nothing else does", () => {
  const page = (size: number, saved?: number) => ({ sheets: { a: "x".repeat(size) }, saved });
  const stored = {
    "cache.new": page(1_000_000, 3),
    "cache.old": page(1_000_000, 1),
    "cache.undated": page(1_000_000),
    "cache.empty": { sheets: {}, light: true },
    "cache.self": page(3_000_000, 0),
    "hostDark.docs": true,
    browserColor: "#ffffff",
  };
  expect(pagesToDrop(stored, "cache.self", 1_000_000)).toEqual([]);
  expect(pagesToDrop(stored, "cache.self", 2_000_000)).toEqual(["cache.undated"]);
  expect(pagesToDrop(stored, "cache.self", 3_000_000)).toEqual(["cache.old", "cache.undated"]);
});

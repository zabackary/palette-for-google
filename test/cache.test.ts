import { expect, test } from "vitest";
import { addSheet } from "../src/content/cache";

test("a sheet that is added again becomes the newest", () => {
  expect(Object.keys(addSheet({ a: "1", b: "2" }, "a", "3"))).toEqual(["b", "a"]);
});

test("the oldest sheets go first", () => {
  let sheets = {};
  for (const name of "abcdefgh") sheets = addSheet(sheets, name, name);
  expect(Object.keys(sheets)).toEqual([..."cdefgh"]);
  expect(Object.keys(addSheet({ a: "x".repeat(2_000_000) }, "b", "y".repeat(2_000_000)))).toEqual(["b"]);
});

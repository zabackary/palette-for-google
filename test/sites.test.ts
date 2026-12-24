import { describe, expect, test } from "vitest";
import { type PaletteName, colorTable } from "../src/color/baseline";
import { APPS, type App, SITES, appForUrl, embedderForUrl, isShared } from "../src/sites";

test.each<[string, App | null]>([
  ["https://drive.google.com/drive/my-drive", "drive"],
  ["https://calendar.google.com/calendar/u/0/r", "calendar"],
  ["https://classroom.google.com/", "classroom"],
  ["https://tasks.google.com/embed/", "tasks"],
  ["https://meet.google.com/abc", "meet"],
  ["https://contacts.google.com/", "contacts"],
  ["https://myaccount.google.com/", "account"],
  ["https://translate.google.com/?sl=en", "translate"],
  ["https://gemini.google.com/app", "gemini"],
  ["https://keep.google.com/", "keep"],
  ["https://docs.google.com/document/d/1/edit", "docs"],
  ["https://docs.google.com/document", "docs"],
  ["https://docs.google.com/documents/d/1", null],
  ["https://docs.google.com/spreadsheets/d/1/edit#gid=0", "sheets"],
  ["https://docs.google.com/presentation/d/1", "slides"],
  ["https://docs.google.com/videos/d/1", "vids"],
  ["https://docs.google.com/forms/d/1", null],
  ["https://docs.google.com/", null],
  ["https://chat.google.com/", "chat"],
  ["https://mail.google.com/chat/u/0/", "chat"],
  ["https://mail.google.com/mail/u/0/", null],
  ["https://www.google.com/", "search"],
  ["https://www.google.com/search?q=a", "search"],
  ["https://www.google.com/maps", null],
  ["https://www.google.com/searching", null],
  ["https://example.com/", null],
  ["about:blank", null],
])("%s belongs to %s", (url, app) => expect(appForUrl(url)).toBe(app));

describe.each(APPS)("colors of %s", (app) => {
  const { colors = {}, like = {} } = SITES[app];
  const listed = Object.entries(colors).flatMap(([palette, hexes]) =>
    hexes.trim().split(/\s+/).map((hex): [string, PaletteName] => [hex, palette as PaletteName]),
  );

  test("are valid", () => {
    for (const hex of [...listed.map(([hex]) => hex), ...Object.entries(like).flat()]) {
      expect(hex).toMatch(/^[0-9a-f]{6}$/);
    }
  });
  test("are listed once", () => {
    const hexes = listed.map(([hex]) => hex);
    expect(hexes.filter((hex, i) => hexes.indexOf(hex) !== i)).toEqual([]);
  });
  test("only follow colors that are known", () => {
    const table = colorTable(colors);
    for (const other of Object.values(like)) expect(table.has(parseInt(other, 16))).toBe(true);
  });
});

test("Gmail embeds apps, and hosts with several apps are shared", () => {
  expect(embedderForUrl("https://mail.google.com")).toBe("gmail");
  expect(embedderForUrl("https://docs.google.com")).toBe(null);
  expect(isShared("https://docs.google.com")).toBe(true);
  expect(isShared("https://www.google.com")).toBe(true);
  expect(isShared("https://drive.google.com")).toBe(false);
});

test("Chat only skips Gmail's list of chats", () => {
  const { skipsFrame } = SITES.chat;
  expect(skipsFrame!({ host: "gmail", name: "gtn-roster-iframe-id" })).toBe(true);
  expect(skipsFrame!({ host: "chat", name: "gtn-roster-iframe-id" })).toBe(false);
  expect(skipsFrame!({ host: "gmail", name: "other" })).toBe(false);
});

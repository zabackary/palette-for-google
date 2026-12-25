import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

/** Where a frame thinks it is, in a top page that gives this answer when asked. */
async function locateIn(top: string, href: string, answer: string) {
  const postMessage = (_question: string, _origin: string, [port]: MessagePort[]) => {
    port.postMessage(answer);
    port.close();
  };
  vi.stubGlobal("window", { top: { postMessage }, name: "" });
  vi.stubGlobal("location", { href, ancestorOrigins: [top] });
  return (await import("../src/content/frames")).locate();
}
const GMAIL = "https://mail.google.com";
const MENU = "https://ogs.google.com/u/0/widget/app";

test("the Google bar's menus go by the page around them", async () => {
  expect(await locateIn("https://drive.google.com", MENU, "")).toEqual({ app: "drive", host: "drive" });
  expect(await locateIn("https://docs.google.com", MENU, "docs")).toEqual({ app: "docs", host: "docs" });
});
test("they are themed in Gmail, and in the Chat on its origin", async () => {
  expect(await locateIn(GMAIL, MENU, "gmail")).toEqual({ app: "bar", host: "gmail" });
  expect(await locateIn(GMAIL, MENU, "chat")).toEqual({ app: "chat", host: "chat" });
});
test("other frames in Gmail are only themed if they are apps", async () => {
  expect(await locateIn(GMAIL, "https://tasks.google.com/embed/", "gmail")).toEqual({ app: "tasks", host: "gmail" });
  expect(await locateIn(GMAIL, "https://contacts.google.com.example/", "gmail")).toBeNull();
});

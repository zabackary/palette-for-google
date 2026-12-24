// What separate scripts of the extension have to agree on. One of them runs inside the
// page, so this must not import anything.

/** Sent between the content script, the popup and the background script. */
export type Message =
  /** Asks the background script for the text of a stylesheet, or null. */
  | { type: "fetch-css"; url: string }
  /** Asks a tab to show the settings as they are stored now. It answers once it does. */
  | { type: "apply" };

/** Where Google hosts stylesheets, which the manifest lets us read. */
export const isGstatic = (url: string) => url.startsWith("https://www.gstatic.com/");

/** Notes on the page's root element what the theme does to it. */
export function markPage(root: HTMLElement, palette: "on" | "dark" | "off", tinted: boolean) {
  root.dataset.palette = palette;
  root.dataset.paletteContent = tinted ? "tinted" : "";
}

/** Whether light content is shown dark, going by those notes. */
export function contentIsInverted(root: HTMLElement): boolean {
  return root.dataset.palette === "dark" && root.dataset.paletteContent === "tinted";
}

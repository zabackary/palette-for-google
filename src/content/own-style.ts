const MARK = "paletteOwn";

/** A style element of ours, which the theme leaves alone. */
export function ownStyle(css = ""): HTMLStyleElement {
  const style = document.createElement("style");
  style.dataset[MARK] = "";
  style.textContent = css;
  return style;
}

export const isOwnSheet = ({ ownerNode }: CSSStyleSheet) =>
  ownerNode instanceof HTMLElement && MARK in ownerNode.dataset;

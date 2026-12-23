export type Recolor = (css: string) => string;

/**
 * Recolors a document's stylesheets in place. Editing the page's own rules,
 * instead of adding overrides, leaves its cascade untouched and needs no
 * knowledge of its class names.
 */
export class Themer {
  private originals = new Map<CSSStyleDeclaration, string>();
  /** Rules already visited per sheet, to notice later insertRule() calls. */
  private seen = new WeakMap<CSSStyleSheet, { first: CSSRule | undefined; count: number }>();
  /** Copies of cross-origin sheets, whose rules a script may not read. */
  private copies = new Map<HTMLLinkElement, { style: HTMLStyleElement; css: string } | null>();
  private recolor: Recolor | null = null;
  private queued = false;

  /** Fetched sheets go through these, as they would otherwise be themed late. */
  constructor(
    private cached: (url: string) => string | undefined,
    private onFetched: (url: string, css: string) => void,
    /** Matches selectors of rules to leave alone. */
    private keeps?: RegExp,
  ) {}

  start() {
    new MutationObserver((records) => {
      if (records.some((r) => r.removedNodes.length)) this.dropCopies();
      const relevant = records.some((r) =>
        [...r.addedNodes].some(
          (n) =>
            n.nodeName === "STYLE" ||
            n.nodeName === "LINK" ||
            r.target.nodeName === "STYLE" ||
            (n instanceof Element && n.querySelector("style, link[rel~=stylesheet]")),
        ),
      );
      if (relevant) this.scan();
    }).observe(document, { childList: true, subtree: true });
    // Stylesheet links become readable once loaded; load does not bubble.
    document.addEventListener(
      "load",
      (e) => e.target instanceof HTMLLinkElement && this.scan(),
      true,
    );
    // insertRule() and adoptedStyleSheets fire no events.
    // Apps add most of their rules early on, so look more often then.
    const early = setInterval(() => document.hidden || this.queue(), 200);
    setTimeout(() => {
      clearInterval(early);
      setInterval(() => document.hidden || this.queue(), 2000);
    }, 10000);
  }

  setRecolor(recolor: Recolor | null) {
    this.recolor = recolor;
    for (const [style, css] of this.originals) {
      style.cssText = recolor ? recolor(css) : css;
    }
    // Rules one theme left alone can matter to the next, so visit all again.
    this.seen = new WeakMap();
    if (!recolor) this.originals.clear();
    for (const copy of this.copies.values()) {
      if (copy) copy.style.textContent = recolor ? recolor(copy.css) : "";
    }
    this.scan();
  }

  private queue() {
    if (this.queued) return;
    this.queued = true;
    requestIdleCallback(() => {
      this.queued = false;
      this.scan();
    });
  }

  private scan() {
    if (!this.recolor) return;
    for (const sheet of [...document.styleSheets, ...document.adoptedStyleSheets]) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        if (sheet.ownerNode instanceof HTMLLinkElement) this.copy(sheet.ownerNode);
        continue;
      }
      if (this.isCopy(sheet)) continue;
      const seen = this.seen.get(sheet);
      if (seen && seen.first === rules[0] && seen.count === rules.length) continue;
      this.seen.set(sheet, { first: rules[0], count: rules.length });
      this.visit(rules);
    }
  }

  private isCopy(sheet: CSSStyleSheet) {
    return sheet.ownerNode instanceof HTMLElement && "paletteCopy" in sheet.ownerNode.dataset;
  }

  private visit(rules: CSSRuleList) {
    for (const rule of rules) {
      const style = (rule as CSSStyleRule).style as CSSStyleDeclaration | undefined;
      if (style && !this.originals.has(style) && !this.keeps?.test((rule as CSSStyleRule).selectorText)) {
        const css = style.cssText;
        const themed = this.recolor!(css);
        if (themed !== css) {
          this.originals.set(style, css);
          style.cssText = themed;
        }
      }
      const nested = (rule as CSSGroupingRule).cssRules;
      if (nested?.length) this.visit(nested);
    }
  }

  private async copy(link: HTMLLinkElement) {
    if (this.copies.has(link) || !link.href.startsWith("https://www.gstatic.com/")) return;
    this.copies.set(link, null);
    const cached = this.cached(link.href);
    if (cached !== undefined) return this.insertCopy(link, cached);
    try {
      const css = await fetchCss(link.href);
      this.insertCopy(link, css);
      this.onFetched(link.href, css);
    } catch (error) {
      console.warn("[palette] Could not theme", link.href, error);
    }
  }

  /** Keep switches theme by swapping sheets, so a copy must leave with its original. */
  private dropCopies() {
    for (const [link, copy] of this.copies) {
      if (link.isConnected) continue;
      copy?.style.remove();
      this.copies.delete(link);
    }
  }

  private insertCopy(link: HTMLLinkElement, css: string) {
    // The link may have left, or left and come back, while its sheet was fetched.
    if (!link.isConnected || this.copies.get(link)) return;
    const style = document.createElement("style");
    style.dataset.paletteCopy = "";
    style.media = link.media;
    style.textContent = this.recolor?.(css) ?? "";
    link.after(style);
    this.copies.set(link, { style, css });
  }
}

async function fetchCss(url: string): Promise<string> {
  const response = await fetch(url, { credentials: "omit" }).catch(() => null);
  if (response?.ok) return response.text();
  // Not every sheet allows other origins, but the background script may read it.
  const css = await chrome.runtime.sendMessage({ type: "fetch-css", url });
  if (typeof css !== "string") throw new Error("Unreadable stylesheet");
  return css;
}

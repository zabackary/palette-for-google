import { type Message, isGstatic } from "../contracts";
import { isOwnSheet } from "./own-style";

export type Recolor = (css: string) => string;

/** What has been done to a stylesheet. */
interface Themed {
  /** The declarations that were changed, as they were before. */
  originals: Map<CSSStyleDeclaration, string>;
  /** What changed them. A sheet that was gone for a while can be behind. */
  recolor: Recolor;
  /** The rules already visited, to notice later insertRule() calls. */
  first?: CSSRule;
  count: number;
}

/**
 * Recolors a document's stylesheets in place. Editing the page's own rules,
 * instead of adding overrides, leaves its cascade untouched and needs no
 * knowledge of its class names.
 */
export class Themer {
  private attached = new Map<CSSStyleSheet, Themed>();
  /** Sheets the page took out, which are forgotten along with it unless they come back. */
  private detached = new WeakMap<CSSStyleSheet, Themed>();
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
    for (const copy of this.copies.values()) {
      // Its original shows by itself without a theme.
      const css = recolor && copy ? copy.css : "";
      if (copy && copy.style.textContent !== css) copy.style.textContent = css;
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
    const sheets = new Set([...document.styleSheets, ...document.adoptedStyleSheets]);
    for (const [sheet, themed] of this.attached) {
      if (sheets.has(sheet)) continue;
      this.attached.delete(sheet);
      this.detached.set(sheet, themed);
    }
    for (const sheet of sheets) {
      const themed = this.attached.get(sheet) ?? this.detached.get(sheet);
      if (this.recolor) this.theme(sheet, themed, this.recolor);
      else if (themed) this.restore(sheet, themed);
    }
  }

  private restore(sheet: CSSStyleSheet, { originals }: Themed) {
    for (const [style, css] of originals) style.cssText = css;
    this.attached.delete(sheet);
    this.detached.delete(sheet);
  }

  private theme(sheet: CSSStyleSheet, known: Themed | undefined, recolor: Recolor) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      if (sheet.ownerNode instanceof HTMLLinkElement) this.copy(sheet.ownerNode);
      return;
    }
    if (isOwnSheet(sheet)) return;
    const themed: Themed = known ?? { originals: new Map(), recolor, count: -1 };
    this.attached.set(sheet, themed);
    if (themed.recolor !== recolor) {
      for (const [style, css] of themed.originals) style.cssText = recolor(css);
      themed.recolor = recolor;
      // Rules one theme left alone can matter to the next, so visit all again.
      themed.count = -1;
    }
    if (themed.count === rules.length && themed.first === rules[0]) return;
    themed.first = rules[0];
    themed.count = rules.length;
    for (const style of themed.originals.keys()) {
      if (style.parentRule && !style.parentRule.parentStyleSheet) themed.originals.delete(style);
    }
    this.visit(rules, themed);
  }

  private visit(rules: CSSRuleList, themed: Themed) {
    for (const rule of rules) {
      const style = (rule as CSSStyleRule).style as CSSStyleDeclaration | undefined;
      if (style && !themed.originals.has(style) && !this.keeps?.test((rule as CSSStyleRule).selectorText)) {
        const css = style.cssText;
        const recolored = themed.recolor(css);
        if (recolored !== css) {
          themed.originals.set(style, css);
          style.cssText = recolored;
        }
      }
      const nested = (rule as CSSGroupingRule).cssRules;
      if (nested?.length) this.visit(nested, themed);
    }
  }

  private async copy(link: HTMLLinkElement) {
    if (this.copies.has(link) || !isGstatic(link.href)) return;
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
    style.media = link.media;
    style.textContent = this.recolor ? css : "";
    link.after(style);
    this.copies.set(link, { style, css });
    // Its rules can be read, so from here on it is like any other sheet. Not waiting for
    // the next scan keeps the original colors from being painted.
    this.scan();
  }
}

async function fetchCss(url: string): Promise<string> {
  const response = await fetch(url, { credentials: "omit" }).catch(() => null);
  if (response?.ok) return response.text();
  // Not every sheet allows other origins, but the background script may read it.
  const css = await chrome.runtime.sendMessage<Message>({ type: "fetch-css", url });
  if (typeof css !== "string") throw new Error("Unreadable stylesheet");
  return css;
}

// What the last visit learned about this page, so that the next one can be themed
// before it is first painted instead of shortly after.

export interface PageCache {
  /** Stylesheets that had to be fetched, by address. Google never reuses one. */
  sheets: Record<string, string>;
  /** Whether the page was light by itself. Unset until it has been looked at. */
  light?: boolean;
  /** When this was stored. Older versions did not say. */
  saved?: number;
}

const PREFIX = "cache.";
/** In characters, for one page and for all of them. Settings share the storage, so leave room. */
const PAGE_LIMIT = 3_000_000;
const TOTAL_LIMIT = 4_000_000;

const sizeOf = ({ sheets }: PageCache) => Object.values(sheets).reduce((sum, css) => sum + css.length, 0);

export async function loadCache(key: string): Promise<PageCache> {
  key = PREFIX + key;
  // The theme must not depend on this, so a failed read counts as an empty cache.
  const all: Record<string, unknown> = await chrome.storage.local.get(key).catch(() => ({}));
  const stored = all[key] as PageCache | undefined;
  return stored ?? { sheets: {} };
}

/** Stores a page's cache. When its sheets have grown, this drops old pages to make room. */
export async function saveCache(key: string, cache: PageCache, grown: boolean) {
  key = PREFIX + key;
  try {
    if (grown) {
      const old = pagesToDrop(await chrome.storage.local.get(null), key, sizeOf(cache));
      if (old.length) await chrome.storage.local.remove(old);
    }
    await chrome.storage.local.set({ [key]: { ...cache, saved: Date.now() } });
  } catch {
    // Only a speedup, so failing is fine to ignore.
  }
}

/** The keys of the pages saved longest ago, as many as have to go for one of this size to fit. */
export function pagesToDrop(stored: Record<string, unknown>, key: string, size: number): string[] {
  const others = Object.entries(stored)
    .filter(([other]) => other.startsWith(PREFIX) && other !== key)
    .map(([other, cache]) => ({ key: other, size: sizeOf(cache as PageCache), saved: (cache as PageCache).saved ?? 0 }))
    // Pages without sheets take no space, and still say whether they are light.
    .filter((page) => page.size)
    .sort((a, b) => b.saved - a.saved);
  let total = size;
  return others.filter((page) => (total += page.size) > TOTAL_LIMIT).map((page) => page.key);
}

/** Adds a sheet and drops the oldest ones, which Google has likely replaced. */
export function addSheet(sheets: PageCache["sheets"], url: string, css: string): PageCache["sheets"] {
  if (css.length > TOTAL_LIMIT) return sheets;
  const entries = [...Object.entries(sheets).filter(([known]) => known !== url), [url, css]];
  let size = entries.reduce((sum, [, text]) => sum + text.length, 0);
  while (entries.length > 1 && (entries.length > 6 || size > PAGE_LIMIT)) size -= entries.shift()![1].length;
  return Object.fromEntries(entries);
}

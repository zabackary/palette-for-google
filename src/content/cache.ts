// What the last visit learned about this page, so that the next one can be themed
// before it is first painted instead of shortly after.

export interface PageCache {
  /** Stylesheets that had to be fetched, by address. Google never reuses one. */
  sheets: Record<string, string>;
  /** Whether the page was light by itself. Unset until it has been looked at. */
  light?: boolean;
}

export async function loadCache(key: string): Promise<PageCache> {
  key = `cache.${key}`;
  // The theme must not depend on this, so a failed read counts as an empty cache.
  const all: Record<string, unknown> = await chrome.storage.local.get(key).catch(() => ({}));
  const stored = all[key] as PageCache | undefined;
  return stored ?? { sheets: {} };
}

export function saveCache(key: string, cache: PageCache) {
  // Only a speedup, so a full disk quota is fine to ignore.
  chrome.storage.local.set({ [`cache.${key}`]: cache }).catch(() => {});
}

/** Adds a sheet and drops the oldest ones, which Google has likely replaced. */
export function addSheet(sheets: PageCache["sheets"], url: string, css: string): PageCache["sheets"] {
  const entries = [...Object.entries(sheets).filter(([known]) => known !== url), [url, css]];
  let size = entries.reduce((sum, [, text]) => sum + text.length, 0);
  while (entries.length > 1 && (entries.length > 6 || size > 3_000_000)) size -= entries.shift()![1].length;
  return Object.fromEntries(entries);
}

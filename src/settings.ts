import { APPS, type App } from "./sites";

export const VARIANTS = {
  tonal: "Tonal",
  vibrant: "Vibrant",
  expressive: "Expressive",
  neutral: "Neutral",
} as const;
export type Variant = keyof typeof VARIANTS;

export interface Settings {
  /** The chosen color, or the browser theme's while following it. */
  seed: string;
  /** Takes the color from the browser's theme, which only Firefox offers. */
  followBrowser: boolean;
  variant: Variant;
  /** Only read for sites with animations. */
  animations: boolean;
  apps: Record<App, boolean>;
  /** Only read for sites marked lightOnly. */
  forceDark: Partial<Record<App, boolean>>;
  /** Only read for sites with canvas content. */
  tintContent: Partial<Record<App, boolean>>;
}

export const DEFAULTS: Settings = {
  seed: "#6750a4",
  followBrowser: false,
  variant: "tonal",
  animations: false,
  apps: Object.fromEntries(APPS.map((app) => [app, true])) as Record<App, boolean>,
  forceDark: {},
  tintContent: {},
};

export async function loadSettings(): Promise<Settings> {
  const stored = (await chrome.storage.sync.get(DEFAULTS as any)) as unknown as Settings;
  const seed = stored.followBrowser ? ((await loadBrowserColor()) ?? DEFAULTS.seed) : stored.seed;
  return { ...stored, seed, apps: { ...DEFAULTS.apps, ...stored.apps } };
}

/** Kept on this device, as synced browsers can wear different themes. */
export const BROWSER_COLOR = "browserColor";
export async function loadBrowserColor(): Promise<string | null> {
  return ((await chrome.storage.local.get(BROWSER_COLOR))[BROWSER_COLOR] as string | undefined) ?? null;
}
export const saveBrowserColor = (color: string | null) => chrome.storage.local.set({ [BROWSER_COLOR]: color });

/** Whether each host app was last seen dark, which its pop-up frames copy. */
export type Host = App | "gmail";
export async function loadHostDark(host: Host): Promise<boolean> {
  const key = `hostDark.${host}`;
  return !!(await chrome.storage.local.get(key))[key];
}
export const saveHostDark = (host: Host, dark: boolean) =>
  chrome.storage.local.set({ [`hostDark.${host}`]: dark });

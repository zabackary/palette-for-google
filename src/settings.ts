import { APPS, type App } from "./sites";

export const VARIANTS = {
  tonal: "Tonal",
  vibrant: "Vibrant",
  expressive: "Expressive",
  neutral: "Neutral",
} as const;
export type Variant = keyof typeof VARIANTS;

export interface Settings {
  enabled: boolean;
  seed: string;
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
  enabled: true,
  seed: "#6750a4",
  variant: "tonal",
  animations: false,
  apps: Object.fromEntries(APPS.map((app) => [app, true])) as Record<App, boolean>,
  forceDark: {},
  tintContent: {},
};

export async function loadSettings(): Promise<Settings> {
  const stored = (await chrome.storage.sync.get(DEFAULTS as any)) as unknown as Settings;
  return { ...stored, apps: { ...DEFAULTS.apps, ...stored.apps } };
}

/** Whether each host app was last seen dark, which its pop-up frames copy. */
export type Host = App | "gmail";
export async function loadHostDark(host: Host): Promise<boolean> {
  const key = `hostDark.${host}`;
  return !!(await chrome.storage.local.get(key))[key];
}
export const saveHostDark = (host: Host, dark: boolean) =>
  chrome.storage.local.set({ [`hostDark.${host}`]: dark });

import { type Message, markPage } from "../contracts";
import {
  type Settings, changesHostDark, changesSettings, loadHostDark, loadSettings, saveHostDark,
} from "../settings";
import { type Host, SITES, appForUrl } from "../sites";
import { barAnimations, barFrameAnimations, isBarFrame } from "../sites/bar";
import type { Animations, Site } from "../sites/site";
import { animate } from "./animations";
import { type PageCache, addSheet, loadCache, saveCache } from "./cache";
import { hasLightSurfaces, looksDark } from "./detect";
import { createFilters } from "./filters";
import { type Place, isTop } from "./frames";
import { ownStyle } from "./own-style";
import { type Mode, buildLook, looksDifferent, resolveMode } from "./resolve";
import { reveal } from "./reveal";
import { Themer } from "./themer";

/**
 * Runs once styles are likely in place, as many arrive from scripts after load,
 * then keeps watching, because apps can switch theme without reloading.
 */
function onSettled(check: () => void) {
  const watch = () => {
    for (const ms of [0, 500, 1500]) setTimeout(check, ms);
    setInterval(() => document.hidden || check(), 3000);
  };
  document.addEventListener("DOMContentLoaded", check);
  if (document.readyState === "complete") watch();
  else addEventListener("load", watch);
}

let reported: boolean | undefined;
/** Tells embedded frames, through storage, which theme to match. */
function report(host: Host, dark: boolean) {
  if (dark === reported) return;
  reported = dark;
  saveHostDark(host, dark);
}

/** For pages that are not themed themselves. */
export function reportOnly(host: Host) {
  onSettled(() => {
    const dark = looksDark();
    if (dark !== null) report(host, dark);
  });
}

/** Frames wait this long, until the page around them has been captured for its transition. */
const FRAME_DELAY_MS = 60;

/** Keeps a page or frame in line with the settings. */
export class Page {
  /** In a frame, the place is the app around it, and the frame may belong to another. */
  private site: Site | null;
  private isBar = !isTop && isBarFrame(new URL(location.href));
  private cacheKey: string;
  private cache: PageCache = { sheets: {} };
  private themer: Themer;
  private animations: Animations[] = [];
  private stopAnimations?: () => void;
  private extras = ownStyle();
  private filters?: SVGSVGElement;

  private settings?: Settings;
  private hostDark = false;
  /**
   * Light-only apps can go dark before first paint. Anything else has to be
   * looked at once it has styles, because it may be dark already.
   */
  private nativelyLight: boolean;
  private mode: Mode = { on: false, forcedDark: false, tinted: false, variablesOnly: false };
  private applying = Promise.resolve();

  constructor(private place: Place) {
    const own = appForUrl(location.href);
    this.site = own && SITES[own];
    this.nativelyLight = this.lightOnly;
    // A frame can look different depending on the app around it.
    this.cacheKey = isTop ? place.app : `${place.host}/${location.hostname}`;
    this.themer = new Themer(
      (url) => this.cache.sheets[url],
      (url, css) => this.remember({ sheets: addSheet(this.cache.sheets, url, css) }),
      this.site?.keeps,
    );
    if (this.site?.animations) this.animations.push(this.site.animations);
    if (isTop) this.animations.push(barAnimations);
    else if (this.isBar) this.animations.push(barFrameAnimations);
  }

  private get lightOnly() {
    return isTop && !!this.site?.lightOnly;
  }

  start() {
    const { host } = this.place;
    this.themer.start();
    this.apply();
    chrome.storage.onChanged.addListener((changes, area) => {
      if (changesSettings(changes, area)) {
        if (isTop) this.apply();
        else setTimeout(() => this.apply(), FRAME_DELAY_MS);
      } else if (!isTop && changesHostDark(changes, host)) this.apply();
    });
    if (isTop) {
      // The popup asks this after a change, to know when it shows.
      chrome.runtime.onMessage.addListener((message: Message, _sender, respond) => {
        if (message?.type !== "apply") return;
        this.apply().finally(() => respond(true));
        return true;
      });
    }
    onSettled(() => this.check());
  }

  private remember(change: Partial<PageCache>) {
    this.cache = { ...this.cache, ...change };
    saveCache(this.cacheKey, this.cache, !!change.sheets);
  }

  /** One at a time, so that each compares itself with the one before. */
  private apply() {
    return (this.applying = this.applying.catch(() => {}).then(() => this.applyNow()));
  }

  /** Brings the page in line with what is stored, and resolves once it is. */
  private async applyNow() {
    const { app, host } = this.place;
    const [previous, previousDark] = [this.settings, this.hostDark];
    const [settings, hostDark, stored] = await Promise.all([
      loadSettings(),
      loadHostDark(host),
      previous ? null : loadCache(this.cacheKey),
    ]);
    // Set before rendering, so that one that fails is not tried again and again.
    [this.settings, this.hostDark] = [settings, hostDark];
    if (stored) {
      this.cache = stored;
      // A guess, which check() corrects if the page has changed since.
      if (!this.lightOnly) this.nativelyLight = !!stored.light;
    } else if (hostDark === previousDark && JSON.stringify(settings) === JSON.stringify(previous)) return;
    const show = () => {
      this.render();
      if (document.readyState !== "loading") this.check();
    };
    if (isTop && previous && looksDifferent(app, previous, settings)) await reveal(show);
    else show();
  }

  private render() {
    const { settings, site, isBar, nativelyLight, hostDark } = this;
    if (!settings) return;
    this.mode = resolveMode(settings, { app: this.place.app, site, isTop, isBar, nativelyLight, hostDark });
    const { on, forcedDark, tinted } = this.mode;
    const root = document.documentElement;
    markPage(root, forcedDark ? "dark" : on ? "on" : "off", tinted);
    if (isTop) root.style.colorScheme = forcedDark ? "dark" : "";
    this.extras.remove();
    this.filters?.remove();
    this.setAnimated(on && settings.animations);
    if (!on) return this.themer.setRecolor(null);

    const ownBackground = isTop || !!site?.isPanel?.(new URL(location.href));
    const look = buildLook(settings, this.mode, site, ownBackground);
    this.extras.textContent = look.css;
    root.append(this.extras);
    if (Object.keys(look.filters).length) root.append((this.filters = createFilters(look.filters)));
    this.themer.setRecolor(look.recolor);
  }

  private setAnimated(animated: boolean) {
    if (animated && !this.stopAnimations) {
      const stops = this.animations.map(animate);
      this.stopAnimations = () => stops.forEach((stop) => stop());
    } else if (!animated) {
      this.stopAnimations?.();
      this.stopAnimations = undefined;
    }
  }

  /** Looks at whether the page is light by itself, and renders again if that was wrong. */
  private check() {
    if (!this.settings || !document.body) return;
    const dark = looksDark();
    if (dark === null) return;
    if (isTop) report(this.place.host, dark);
    // A page forced dark that looks light was dark to begin with.
    const light = this.mode.forcedDark ? dark && (isTop || !hasLightSurfaces()) : !dark;
    if (light !== this.cache.light) this.remember({ light });
    if (light === this.nativelyLight) return;
    this.nativelyLight = light;
    this.render();
  }
}

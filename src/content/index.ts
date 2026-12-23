import { BROWSER_COLOR, type Host, type Settings, loadHostDark, loadSettings, saveHostDark } from "../settings";
import { APPS, type App, SITES, appForUrl } from "../sites";
import { barAnimations, barFrameAnimations, isBarFrame } from "../sites/bar";
import type { Animations, Theme } from "../sites/site";
import { animate } from "./animations";
import { colorTable } from "./baseline";
import { type PageCache, addSheet, loadCache, saveCache } from "./cache";
import { darkRecolor, darkStyles, hasLightSurfaces, looksDark } from "./dark";
import { contentFilter, createFilters } from "./filters";
import { ERROR_PALETTE, buildColorMap, buildPalettes, recolor } from "./palette";
import { reveal } from "./reveal";
import { type Recolor, Themer } from "./themer";
import { buildTokens, layer } from "./tokens";

const isTop = window === window.top;

/** Hosts with several apps, or with pages that are none. */
const SHARED = ["https://docs.google.com", "https://www.google.com"];
const GMAIL_CHAT_LIST = "gtn-roster-iframe-id";

/** Which app's settings apply here, and which page the theme should match. */
async function locate(): Promise<{ app: App; host: Host } | null> {
  const own = appForUrl(location.href);
  if (isTop) return own && { app: own, host: own };
  const top = location.ancestorOrigins[location.ancestorOrigins.length - 1];
  if (!top?.startsWith("https://")) return null;
  // Gmail itself is not themed, so only the apps it embeds are.
  if (top === "https://mail.google.com") {
    // The list of chats is see-through and picks its colors to suit Gmail's background.
    if (own === "chat" && window.name === GMAIL_CHAT_LIST) return null;
    return own && { app: own, host: "gmail" };
  }
  const app = SHARED.includes(top) ? await askTop(top) : appForUrl(top);
  return app && { app, host: app };
}

// A frame can only see the origin of its top page. The copy of this script there knows
// the full address, and says nothing if that is not themed.
const QUESTION = "palette-for-google:which-app";

function askTop(origin: string): Promise<App | null> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }) => resolve(APPS.includes(data) ? data : null);
    window.top!.postMessage(QUESTION, origin, [port2]);
  });
}

function answerFrames(app: App) {
  addEventListener("message", (event) => {
    if (event.data !== QUESTION || !event.origin.endsWith(".google.com")) return;
    event.stopImmediatePropagation();
    event.ports[0]?.postMessage(app);
  });
}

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

const CONTENT_FILTER = "palette-content-filter";

/** In a frame, app is the one around it, and the frame may belong to another. */
function start(app: App, host: Host) {
  const own = appForUrl(location.href);
  const site = own && SITES[own];
  const lightOnly = isTop && !!site?.lightOnly;
  const table = colorTable(site?.colors);
  // A frame can look different depending on the app around it.
  const cacheKey = isTop ? app : `${host}/${location.hostname}`;
  let cache: PageCache = { sheets: {} };
  const remember = (change: Partial<PageCache>) => {
    cache = { ...cache, ...change };
    saveCache(cacheKey, cache);
  };
  const themer = new Themer(
    (url) => cache.sheets[url],
    (url, css) => remember({ sheets: addSheet(cache.sheets, url, css) }),
    site?.keeps,
  );
  const extras = document.createElement("style");
  extras.dataset.paletteCopy = "";
  let filters: SVGSVGElement | undefined;
  let stopAnimations: (() => void) | undefined;
  const animated: Animations[] = [];
  if (site?.animations) animated.push(site.animations);
  if (isTop) animated.push(barAnimations);
  else if (isBarFrame(new URL(location.href))) animated.push(barFrameAnimations);
  let settings: Settings | undefined;
  let hostDark = false;
  // Light-only apps can go dark before first paint. Anything else has to be
  // looked at once it has styles, because it may be dark already.
  let nativelyLight = lightOnly;
  let inverted = false;

  const render = () => {
    if (!settings) return;
    const on = settings.apps[app];
    const wantsDark = isTop ? lightOnly && !!settings.forceDark[app] : hostDark;
    inverted = on && nativelyLight && wantsDark;
    const root = document.documentElement;
    root.dataset.palette = inverted ? "dark" : on ? "on" : "off";
    const tinted = on && isTop && !!site?.content && !!settings.tintContent[app];
    // For src/page/sheets.ts.
    root.dataset.paletteContent = tinted ? "tinted" : "";
    if (isTop) root.style.colorScheme = inverted ? "dark" : "";
    extras.remove();
    filters?.remove();
    if (on && settings.animations) {
      if (!stopAnimations) {
        const stops = animated.map(animate);
        stopAnimations = () => stops.forEach((stop) => stop());
      }
    } else {
      stopAnimations?.();
      stopAnimations = undefined;
    }
    if (!on) return themer.setRecolor(null);
    const palettes = buildPalettes(settings);
    const theme: Theme = {
      palettes,
      forcedDark: inverted,
      tinted,
    };
    // Other frames may rely on being see-through.
    const ownBackground = isTop || !!site?.isPanel?.(new URL(location.href));
    const tokens = site?.variables === false ? null : buildTokens(palettes, ERROR_PALETTE, inverted);
    extras.textContent = [
      tokens?.css,
      inverted && darkStyles(palettes, ownBackground),
      theme.tinted && `${site!.content} { filter: url(#${CONTENT_FILTER}); }`,
      site?.styles?.(theme),
    ].filter(Boolean).join("\n");
    root.append(extras);
    const used = {
      ...(theme.tinted && { [CONTENT_FILTER]: contentFilter(palettes, inverted) }),
      ...site?.filters?.(theme),
    };
    if (Object.keys(used).length) root.append((filters = createFilters(used)));
    let byValue: Recolor;
    if (inverted) byValue = darkRecolor(palettes, table);
    else {
      const map = buildColorMap(palettes, table, site?.like);
      byValue = (css) => recolor(css, map);
    }
    themer.setRecolor(tokens ? layer(tokens, byValue) : byValue);
  };

  const check = () => {
    if (!settings || !document.body) return;
    const dark = looksDark();
    if (dark === null) return;
    if (isTop) report(host, dark);
    // An inverted page that looks light was dark to begin with.
    const light = inverted ? dark && (isTop || !hasLightSurfaces()) : !dark;
    if (light !== cache.light) remember({ light });
    if (light === nativelyLight) return;
    nativelyLight = light;
    render();
  };

  /** Everything in the settings that changes how this page looks at rest. */
  const look = ({ apps, seed, variant, forceDark, tintContent }: Settings) =>
    apps[app] ? JSON.stringify([seed, variant, !!forceDark[app], !!tintContent[app]]) : "off";

  /** Brings the page in line with what is stored, and resolves once it is. */
  const applyNow = async () => {
    const [previous, previousDark] = [settings, hostDark];
    const first = !previous;
    let stored: PageCache;
    [settings, hostDark, stored] = await Promise.all([
      loadSettings(),
      loadHostDark(host),
      first ? loadCache(cacheKey) : cache,
    ]);
    if (!first && hostDark === previousDark && JSON.stringify(settings) === JSON.stringify(previous)) return;
    if (first) {
      cache = stored;
      // A guess, which check() corrects if the page has changed since.
      if (!lightOnly) nativelyLight = !!cache.light;
    }
    const show = () => {
      render();
      if (document.readyState !== "loading") check();
    };
    if (isTop && previous && look(previous) !== look(settings)) await reveal(show);
    else show();
  };
  // One at a time, so that each compares itself with the one before.
  let applying = Promise.resolve();
  const apply = () => (applying = applying.catch(() => {}).then(applyNow));

  themer.start();
  apply();
  chrome.storage.onChanged.addListener((changes, area) => {
    // Frames wait until the page around them has been captured for its transition.
    if (area === "sync" || BROWSER_COLOR in changes) isTop ? apply() : setTimeout(apply, 60);
    else if (!isTop && `hostDark.${host}` in changes) apply();
  });
  if (isTop) {
    // The popup asks this after a change, to know when it shows.
    chrome.runtime.onMessage.addListener((message, _sender, respond) => {
      if (message?.type !== "apply") return;
      apply().finally(() => respond(true));
      return true;
    });
  }
  onSettled(check);
}

locate().then((place) => {
  if (place) start(place.app, place.host);
});
if (isTop) {
  const app = appForUrl(location.href);
  if (app) answerFrames(app);
  else if (location.hostname === "mail.google.com") {
    onSettled(() => {
      const dark = looksDark();
      if (dark !== null) report("gmail", dark);
    });
  }
}





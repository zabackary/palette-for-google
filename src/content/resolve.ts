import { colorTable } from "../color/baseline";
import { buildColorMap, buildPalettes, buildScheme, recolor } from "../color/palette";
import type { Settings } from "../settings";
import type { App } from "../sites";
import type { Site, Theme } from "../sites/site";
import { darkRecolor, darkStyles } from "./dark";
import { type Filter, contentFilter } from "./filters";
import { nameLayer } from "./names";
import type { Recolor } from "./themer";
import { buildTokens, layer } from "./tokens";

// Works out how a page should look, without touching it.

/** What is known about a page. The site is its own, which in a frame can differ from the app around it. */
export interface PageState {
  app: App;
  site: Site | null;
  isTop: boolean;
  /** The page is light by itself, as far as we know. */
  nativelyLight: boolean;
  /** The page around this frame is dark. */
  hostDark: boolean;
}

export interface Mode {
  on: boolean;
  forcedDark: boolean;
  tinted: boolean;
}

export function resolveMode(settings: Settings, { app, site, isTop, nativelyLight, hostDark }: PageState): Mode {
  const on = settings.apps[app];
  const wantsDark = isTop ? !!site?.lightOnly && !!settings.forceDark[app] : hostDark;
  return {
    on,
    forcedDark: on && nativelyLight && wantsDark,
    tinted: on && isTop && !!site?.content && !!settings.tintContent[app],
  };
}

export interface Look {
  /** Styles to add to the page. */
  css: string;
  /** SVG filters that those refer to, by id. */
  filters: Record<string, Filter>;
  /** What to do with the page's own styles, or null to leave them alone. */
  recolor: Recolor | null;
}

const CONTENT_FILTER = "palette-content-filter";
const unchanged: Recolor = (css) => css;

/** What a mode that is on looks like. */
export function buildLook(
  settings: Settings,
  { forcedDark, tinted }: Mode,
  site: Site | null,
  /** Whether the page may have a background. Some frames rely on being see-through. */
  ownBackground: boolean,
): Look {
  const palettes = buildPalettes(settings);
  const theme: Theme = { palettes, forcedDark, tinted };
  const table = colorTable(site?.colors);
  const schemes = site?.googleTones
    ? undefined
    : { light: buildScheme(settings, false), dark: buildScheme(settings, true) };
  const tokens = site?.variables === false ? null : buildTokens(palettes, forcedDark, schemes);
  let byValue: Recolor | null;
  if (settings.variablesOnly) byValue = null;
  else if (forcedDark) byValue = darkRecolor(palettes, table);
  else {
    const map = buildColorMap(palettes, table, site?.like);
    byValue = (css) => recolor(css, map);
  }
  if (site?.names && !forcedDark) byValue = nameLayer(palettes, site.names, byValue ?? unchanged);
  return {
    css: [
      tokens?.css,
      forcedDark && darkStyles(palettes, ownBackground),
      tinted && `${site!.content} { filter: url(#${CONTENT_FILTER}); }`,
      site?.styles?.(theme),
    ].filter(Boolean).join("\n"),
    filters: {
      ...(tinted && { [CONTENT_FILTER]: contentFilter(palettes, forcedDark) }),
      ...site?.filters?.(theme),
    },
    recolor: tokens ? layer(tokens, byValue ?? unchanged) : byValue,
  };
}

/** Whether two settings make an app's page look different at rest. */
export function looksDifferent(app: App, before: Settings, after: Settings): boolean {
  const look = ({ apps, seed, variant, variablesOnly, forceDark, tintContent }: Settings) =>
    apps[app] ? JSON.stringify([seed, variant, variablesOnly, !!forceDark[app], !!tintContent[app]]) : "off";
  return look(before) !== look(after);
}

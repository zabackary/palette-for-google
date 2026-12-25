import { colorTable } from "../color/baseline";
import { buildColorMap, buildPalettes, buildScheme, recolor } from "../color/palette";
import { type Settings, usesVariablesOnly } from "../settings";
import { APPS, type App, SITES } from "../sites";
import type { Site, Theme } from "../sites/site";
import { darkRecolor, darkStyles } from "./dark";
import { type Filter, contentFilter } from "./filters";
import { nameLayer } from "./names";
import type { Recolor } from "./themer";
import { buildTokens, layer } from "./tokens";

// Works out how a page should look, without touching it.

/** What is known about a page. The site is its own, which in a frame can differ from the app around it. */
export interface PageState {
  /** Whose settings apply. Null for the Google bar's menus in a page that is no app, such as Gmail. */
  app: App | null;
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
  /** Plain colors are left alone. */
  variablesOnly: boolean;
}

/**
 * This depends on whose styles they are, so a frame goes by its own site if it has one.
 * Keep's panel in Docs, for example, has no variables to theme. The Google bar's menus and
 * the editors' homepages are no app, so they share a setting of their own.
 */
function leavesPlainColors(settings: Settings, app: App | null, site: Site | null): boolean {
  const styledBy = site ? APPS.find((name) => SITES[name] === site) : app;
  if (styledBy) return usesVariablesOnly(settings, styledBy);
  return !!site && (settings.pseudoVariablesOnly ?? !!site.variablesOnly);
}

export function resolveMode(settings: Settings, { app, site, isTop, nativelyLight, hostDark }: PageState): Mode {
  const on = !app || settings.apps[app];
  const wantsDark = isTop ? !!site?.lightOnly && !!app && !!settings.forceDark[app] : hostDark;
  return {
    on,
    forcedDark: on && nativelyLight && wantsDark,
    tinted: on && isTop && !!site?.content && !!app && !!settings.tintContent[app],
    variablesOnly: leavesPlainColors(settings, app, site),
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
  { forcedDark, tinted, variablesOnly }: Mode,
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
  if (variablesOnly) byValue = null;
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

/** Whether two settings make an app's page, which can have a site of its own, look different at rest. */
export function looksDifferent(app: App, site: Site | null, before: Settings, after: Settings): boolean {
  const look = (settings: Settings) => {
    const { apps, seed, variant, forceDark, tintContent } = settings;
    if (!apps[app]) return "off";
    const plain = leavesPlainColors(settings, app, site);
    return JSON.stringify([seed, variant, plain, !!forceDark[app], !!tintContent[app]]);
  };
  return look(before) !== look(after);
}

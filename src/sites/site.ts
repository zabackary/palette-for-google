import type { PaletteName } from "../content/baseline";
import type { Filter } from "../content/filters";
import type { Palettes } from "../content/palette";

/** What a site's overrides can depend on. */
export interface Theme {
  palettes: Palettes;
  /** Dark theme is being forced on a light page. False in a native dark theme. */
  forcedDark: boolean;
  /** "Match content to theme" is on. */
  tinted: boolean;
}

/** Selectors for the parts of a legacy interface that lack Material motion. */
export interface Animations {
  ripples: string;
  /** The color of ripples on elements without text. By default, their own. */
  rippleColor?: string;
  /** Ripple targets that need a position for the ripple to fill them. */
  unpositioned?: string;
  menus?: {
    all: string;
    /** Which of them sit above the button that opens them. */
    opensUp: string;
    /** Buttons whose menu is open. */
    openButtons: string;
  };
  /** Boxes at the top right that aria-hidden closes. */
  panels?: string;
  /** Tooltips, and the class that hides them. */
  tooltips?: { shown: string; hidden: string };
  dialogs?: { all: string; scrims: string };
}

/** Everything specific to one site. To add a site, list it in index.ts. */
export interface Site {
  /** As shown in the popup. */
  name: string;
  owns(url: URL): boolean;
  /** Has no dark theme of its own, so the popup offers to force one. */
  lightOnly?: boolean;
  /** Forced dark theme works well enough here that the popup needs no warning. */
  darkWorksWell?: boolean;
  /** Selects canvas content that "Match content to theme" filters. */
  content?: string;
  /**
   * Whether Google's system color variables carry most of the theme. False leaves
   * them undefined and only replaces colors by value.
   */
  variables?: boolean;
  /** Hex colors used here besides the shared baseline, by the palette to take them from. */
  colors?: Partial<Record<PaletteName, string>>;
  /** Hex colors that take the place of another one, which sets their tone. */
  like?: Record<string, string>;
  /** Matches selectors of rules whose colors are the app's own and have to stay. */
  keeps?: RegExp;
  /** Whether this address is a side panel, which other apps put on white. */
  isPanel?(url: URL): boolean;
  /** Extra CSS. Everything color literals can express is already themed. */
  styles?(theme: Theme): string;
  /** SVG filters that styles() refers to, by id. */
  filters?(theme: Theme): Record<string, Filter>;
  animations?: Animations;
}

export const onHost = (host: string) => (url: URL) => url.hostname === host;
export const always = () => true;

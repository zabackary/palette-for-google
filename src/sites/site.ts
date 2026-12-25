import type { PaletteColors, PaletteName } from "../color/baseline";
import type { Filter } from "../content/filters";
import type { Like, Palettes } from "../color/palette";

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

/**
 * What a variable's name says about its color. "own" is a color to leave alone, such as
 * one of a brand, and "hue" one to judge by how it looks. Undefined goes by value, like
 * everything that is no variable.
 */
export type VariableNames = (name: string) => PaletteName | "own" | "hue" | undefined;

/** Pages by their host, and for hosts that several apps share, by their path. */
export interface Address {
  host: string;
  path?: RegExp;
}

/** Everything specific to one site. To add a site, list it in index.ts. */
export interface Site {
  /** As shown in the popup. */
  name: string;
  /** Where its pages are. */
  at: Address[];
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
  /**
   * The variables cover enough here that replacing plain colors as well does more harm
   * than good. This is a default, which the menu on the popup's logo can change.
   */
  variablesOnly?: boolean;
  /**
   * Gives the variables the tones of Google's baseline instead of the library's, to
   * match the plain colors around them. For sites that use few variables.
   */
  googleTones?: boolean;
  /**
   * Reads the palette of a color variable from its name, for sites with a system of
   * their own. Not used in forced dark theme, which goes by value.
   */
  names?: VariableNames;
  /** Colors used here besides the shared baseline, by the palette to take them from. */
  colors?: Partial<PaletteColors>;
  /** Colors that take the place of another one, which sets their tone. */
  like?: Like;
  /** Matches selectors of rules whose colors are the app's own and have to stay. */
  keeps?: RegExp;
  /** Whether this address is a side panel, which other apps put on white. */
  isPanel?(url: URL): boolean;
  /** Whether to leave one of its frames alone, going by the page around it and the frame's name. */
  skipsFrame?(frame: { host: string; name: string }): boolean;
  /** Extra CSS. Everything color literals can express is already themed. */
  styles?(theme: Theme): string;
  /** SVG filters that styles() refers to, by id. */
  filters?(theme: Theme): Record<string, Filter>;
  animations?: Animations;
}

/**
 * A page that is not themed itself but shows apps that are, in frames. Those keep
 * their own settings, and match whether this page is light or dark.
 */
export interface Embedder {
  name: string;
  at: Address[];
}

export const isAt = (at: Address[], { hostname, pathname }: URL) =>
  at.some(({ host, path }) => hostname === host && (!path || path.test(pathname)));

export const always = () => true;

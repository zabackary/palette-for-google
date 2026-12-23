import type { Animations, Theme } from "./site";

// Shared by Docs, Sheets, Slides and Vids, which are built from the same parts.

export const isEditor = (path: string) => (url: URL) =>
  url.hostname === "docs.google.com" && url.pathname.split("/")[1] === path;

/** The color of links. */
export const editorColors = { primary: "1155cc" };

export const editorStyles = ({ forcedDark }: Theme) =>
  forcedDark
    ? `
  /* Icon sprites: flip lightness, keep hue. Masked icons take a themed color already. */
  .docs-icon-img:not(.docs-main-toolbars .goog-toolbar-button-checked *, #docs-align-palette .goog-toolbar-button-checked *, .docs-icon-masked-image, .chapterItemIconContainer *, :has(svg)),
  .app-switcher-button-icon-container[style*="googlematerialicons/add"] {
    filter: invert(1) hue-rotate(180deg);
  }
  /* Older menus draw a black checkmark on the item itself, where a filter would reach the label. */
  .goog-menu:not(.docs-material) .goog-option-selected { background-image: none !important; }
  .goog-menu:not(.docs-material) .goog-option-selected .goog-menuitem-checkbox {
    background: url(https://ssl.gstatic.com/ui/v1/menu/checkmark.png) no-repeat center;
    top: 50%;
    translate: 0 -50%;
    filter: invert(1);
  }`
    : "";

// Google is rewriting these interfaces piece by piece. The new parts have classes
// like "javascriptMaterialdesignGm3WizButton" and animate by themselves, so this
// names the old components one by one instead of matching buttons in general.
export const editorAnimations: Animations = {
  ripples: [
    ".goog-menuitem",
    ".docs-menubar .menu-button",
    ".goog-toolbar-button",
    ".goog-toolbar-menu-button",
    ".goog-toolbar-combo-button-dropdown",
    ".goog-flat-menu-button",
    ".goog-flat-button",
    ".jfk-button",
    ".docs-titlebar-badge",
    ".docs-sheet-button",
    ".docs-sheet-tab",
    ".app-switcher-button",
    // Document tabs.
    ".chapter-item-label-and-buttons-container",
    ".chapter-overflow-menu-button",
    // Comments, on the page and in the panel. Their round buttons ripple already.
    ".docs-tabbar-tab",
    ".docs-material-menu-button-flat-default",
    ".docos-docomenu-dropdown",
    ".docos-showrepliesbutton-collapsed-internal",
    ".docos-anchoreddocoview:not(.docos-docoview-active)",
    ".docos-streamdocoview",
  ].join(", "),
  menus: {
    all: ".goog-menu",
    opensUp: ".docs-menu-attached-button-below",
    openButtons:
      ".goog-toolbar-menu-button-open, .goog-flat-menu-button-open, .goog-toolbar-combo-button-open",
  },
  tooltips: { shown: ".jfk-tooltip", hidden: ".jfk-tooltip-hide" },
  unpositioned: ".chapter-item-label-and-buttons-container, .chapter-overflow-menu-button, .docs-tabbar-tab",
  dialogs: { all: ".modal-dialog", scrims: ".modal-dialog-bg" },
};

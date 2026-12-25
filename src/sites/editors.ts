import { toneHex } from "../color/rgb";
import type { Address, Animations, Theme } from "./site";

// Shared by Docs, Sheets, Slides, Drawings and Vids, which are built from the same parts.

export const editorAt = (path: string): Address[] => [
  { host: "docs.google.com", path: new RegExp(`^/${path}(/|$)`) },
];

/** The color of links. */
export const editorColors = { primary: [0x1155cc] };

// Product logos among the icons, which keep their colors. Many plain icons have similar
// names, such as "docs-icon-drive-2026-18x18", so this only names the colorful ones.
const LOGOS = [
  '[class*="-type-"]:not([class*="monochrome"], [class*="image-type"])',
  '[class*="docs-icon-logo"]:not([class*="brands"])',
  ...[
    "-revised-2026", "-encrypted-2026", "icon-docs-2026", "-slides-2026", "-vids-2026", "-video-2026", "-sites-2026",
    "-fluent-", "editors-ia-apps-script", "-data-studio", "-looker", "editors-ia-bigquery", "editors-ia-plx",
    "-appsheet", "-spreadsheet-green", "-article-document-blue", "-drawings-red", "-nano-banana-color",
    "-spark-gradient", "-gk-spark",
  ].map((part) => `[class*="${part}"]`),
  ...[
    "document", "presentation", "punch", "spreadsheet", "form", "drawing", "site", "excel", "powerpoint", "word",
    "script", "pdf", "drive", "drive-large", "gmail", "youtube-red", "chrome-store",
    "docs-encrypted", "sheets-encrypted", "slides-encrypted",
  ].map((name) => `.docs-icon-${name}`),
].join(", ");

export const editorStyles = ({ forcedDark }: Theme) =>
  forcedDark
    ? `
  /* Icon sprites: flip lightness, keep hue. Masked icons take a themed color already. */
  .docs-icon-img:not(.docs-main-toolbars .goog-toolbar-button-checked *, #docs-align-palette .goog-toolbar-button-checked *, .docs-icon-masked-image, .chapterItemIconContainer *, :has(svg), ${LOGOS}),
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

/**
 * Selection in Slides and Drawings, drawn with SVG attributes. The handles have frames of
 * their own next to the content, which keeps its colors, but the halo around a selected
 * shape sits among the content, where only its color and opacity tell it apart.
 */
export const handleStyles = ({ palettes, forcedDark }: Theme) => {
  const color = toneHex(palettes.primary, forcedDark ? 80 : 40);
  return `
  #workspace > svg [fill="#1a73e8"] { fill: ${color}; }
  #workspace > svg [stroke="#1a73e8"] { stroke: ${color}; }
  #pages [stroke="#8ab4f8"][stroke-opacity="0.6"] { stroke: ${toneHex(palettes.primary, 80)}; }`;
};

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

import { toneHex } from "../color/rgb";
import { editorAnimations, editorAt, editorColors, editorStyles } from "./editors";
import type { Site, Theme } from "./site";

// Names in the text style menu, drawn in the document's own fonts and colors.
const STYLE_PREVIEW = '.goog-submenu .goog-menuitem-label[style*="font-family"][style*="color: rgb"]';

// Without pages, the canvas is see-through and the scrolling area behind it has the
// document's background color, which is any color people like. A filter there would
// reach everything inside, so this puts the same color on a layer of its own.
const PAGELESS = ".docs-body-pageless .kix-appview-editor";
const pagelessTinted = ({ palettes, forcedDark }: Theme) => {
  const surface = toneHex(palettes.neutral, forcedDark ? 6 : 98);
  return `
  ${PAGELESS} { isolation: isolate; }
  ${PAGELESS}::before {
    content: "";
    position: sticky; top: 0; left: 0; z-index: -1;
    float: left; width: 100%; height: 100%; margin-right: -100%;
    background-color: inherit;
    pointer-events: none;
  }
  ${PAGELESS}::-webkit-scrollbar, ${PAGELESS}::-webkit-scrollbar-track { background-color: ${surface} !important; }`;
};
// The interface around it is meant to be as white as the document. Tinted, both are the
// surface color already.
const PAGELESS_WHITE = "body.docs-body-pageless { --gm3-sys-color-surface: #fff; }";

export const docs: Site = {
  name: "Docs",
  at: editorAt("document"),
  variablesOnly: true,
  lightOnly: true,
  darkWorksWell: true,
  animations: editorAnimations,
  colors: editorColors,
  content: `.kix-canvas-tile-content, .kix-cursor-caret, ${PAGELESS}::before, ${STYLE_PREVIEW}`,
  styles: (theme) => `
  ${editorStyles(theme)}
  ${theme.tinted ? pagelessTinted(theme) : theme.forcedDark ? "" : PAGELESS_WHITE}
  ${
    theme.forcedDark && !theme.tinted
      ? `${STYLE_PREVIEW} {
    background-color: #fff !important;
    box-shadow: 0 0 0 4px #fff;
    border-radius: 1px;
  }`
      : ""
  }`,
};

import { editorAnimations, editorColors, editorStyles, isEditor } from "./editors";
import type { Site } from "./site";

// Names in the text style menu, drawn in the document's own fonts and colors.
const STYLE_PREVIEW = '.goog-submenu .goog-menuitem-label[style*="font-family"][style*="color: rgb"]';

export const docs: Site = {
  name: "Docs",
  owns: isEditor("document"),
  lightOnly: true,
  darkWorksWell: true,
  animations: editorAnimations,
  colors: editorColors,
  content: `.kix-canvas-tile-content, .kix-cursor-caret, ${STYLE_PREVIEW}`,
  styles: (theme) => `
  ${editorStyles(theme)}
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

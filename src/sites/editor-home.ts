import { editorAnimations, editorColors, editorStyles } from "./editors";
import type { Site, Theme } from "./site";

// The few colors that no system variable covers: the search box while in use, and lines in menus.
const UNCOVERED = `
  .docs-homescreen-gb-container form[role=search] input {
    --og-searchform-focused-background: var(--gm3-sys-color-surface) !important;
  }
  .goog-menuseparator { border-top-color: var(--gm3-sys-color-outline-variant) !important; }`;

/**
 * The lists of files that Docs, Sheets, Slides and Vids open with, which are built
 * differently from the editors. They are no app: each belongs to its editor, whose
 * settings apply, except for variables only.
 */
export const editorHome: Site = {
  name: "Editor homepages",
  at: [{ host: "docs.google.com", path: /^\/(document|spreadsheets|presentation|videos)(\/u\/\d+)?\/?$/ }],
  variablesOnly: true,
  lightOnly: true,
  animations: editorAnimations,
  colors: editorColors,
  styles: (theme: Theme) => editorStyles(theme) + UNCOVERED,
};

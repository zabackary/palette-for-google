import { editorAnimations, editorColors, editorStyles } from "./editors";
import type { Site } from "./site";

/**
 * The lists of files that Docs, Sheets, Slides and Vids open with. They are built
 * differently from the editors and use fewer variables, so by default their plain colors
 * get replaced. They are no app: each belongs to its editor, whose settings apply.
 */
export const editorHome: Site = {
  name: "Editor homepages",
  at: [{ host: "docs.google.com", path: /^\/(document|spreadsheets|presentation|videos)(\/u\/\d+)?\/?$/ }],
  lightOnly: true,
  animations: editorAnimations,
  colors: editorColors,
  styles: editorStyles,
};

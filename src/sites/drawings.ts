import { editorAnimations, editorAt, editorColors, editorStyles, handleStyles } from "./editors";
import type { Site } from "./site";

export const drawings: Site = {
  name: "Drawings",
  at: editorAt("drawings"),
  lightOnly: true,
  animations: editorAnimations,
  colors: editorColors,
  styles: (theme) => editorStyles(theme) + handleStyles(theme),
};

import { editorAnimations, editorAt, editorColors, editorStyles } from "./editors";
import type { Site } from "./site";

export const vids: Site = {
  name: "Vids",
  at: editorAt("videos"),
  variablesOnly: true,
  lightOnly: true,
  animations: editorAnimations,
  colors: editorColors,
  styles: editorStyles,
};

import { editorAnimations, editorColors, editorStyles, isEditor } from "./editors";
import type { Site } from "./site";

export const vids: Site = {
  name: "Vids",
  owns: isEditor("videos"),
  lightOnly: true,
  animations: editorAnimations,
  colors: editorColors,
  styles: editorStyles,
};

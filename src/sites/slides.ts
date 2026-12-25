import { toneHex } from "../color/rgb";
import { editorAnimations, editorAt, editorColors, editorStyles, handleStyles } from "./editors";
import type { Site } from "./site";

export const slides: Site = {
  name: "Slides",
  at: editorAt("presentation"),
  variablesOnly: true,
  lightOnly: true,
  animations: editorAnimations,
  colors: editorColors,
  styles: (theme) => `
  ${editorStyles(theme)}
  ${handleStyles(theme)}
  /* The selected slide, which is colored inline. */
  [style*="stroke: rgb(11, 87, 208)"] {
    stroke: ${toneHex(theme.palettes.primary, theme.forcedDark ? 80 : 40)} !important;
  }
  /* Speaker notes are drawn as black SVG text. */
  ${theme.forcedDark ? "#speakernotes svg { filter: invert(1) hue-rotate(180deg); }" : ""}`,
};

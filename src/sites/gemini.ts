import type { Site, VariableNames } from "./site";

// Gemini has three sets of color variables, all defined on the body as literals:
// --gem-sys-color--* has Material's roles, --lumi-sys-color--* a newer look on fewer of
// them, and --bard-color-* the colors of single parts. Angular Material's --mat-* repeat
// Material's baseline, so those go by value, like the Google bar.
const SYSTEM = /^--(?:gem|lumi)-sys-color(?:-[a-z-]+?)?--(.+)$/;
const PART = /^--bard-color-(.+)$/;

/** Gradients and highlights of Gemini's brand, which come in sets that only match each other. */
const BRAND = /brand|glow|gradient|emphasis|outline-solid|mic-|avatar|(^|-)stop(-|$)/;
/** Colors that tell things apart: code, Gems, answers and states. */
const MEANING = /code-|gems-|error|positive|correct|status|fact-|recitation|enterprise|pup-|lumi-|progress/;

const names: VariableNames = (name) => {
  const role = name.match(SYSTEM)?.[1];
  const part = name.match(PART)?.[1];
  if (!role && !part) return undefined;
  if (BRAND.test(role ?? part!) || MEANING.test(role ?? part!)) return "own";
  if (!role) return "hue";
  if (/primary-container|^(on-|inverse-)?primary|accent/.test(role)) return "primary";
  if (/^(on-)?secondary/.test(role)) return "secondary";
  if (/^(on-)?tertiary/.test(role)) return "tertiary";
  if (/^outline|surface-variant$/.test(role)) return "neutralVariant";
  if (/surface|^image-stop$/.test(role)) return "neutral";
  // Hues by name, such as "green-high".
  return "own";
};

export const gemini: Site = {
  name: "Gemini",
  at: [{ host: "gemini.google.com" }],
  variables: false,
  names,
  // The Library is a bundle of its own, with the grays of --lumi-* under scrambled names.
  colors: { neutral: [0xfdfcfc, 0xfaf9f9, 0xf2f0f0, 0xe6e6e6, 0x171717, 0x0f0f0f] },
};

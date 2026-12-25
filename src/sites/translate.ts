import type { Site, VariableNames } from "./site";

// Google's older colors by number, such as --gm-grey-700-dm-compat. The light theme defines
// them as literals. The dark one takes them from the system variables, so it needs no help.
const COMPAT = /^--gm-([a-z]+)-(\d+)-dm-compat/;

const names: VariableNames = (name) => {
  const [, hue, shade] = name.match(COMPAT) ?? [];
  if (!hue) return undefined;
  if (hue === "blue") return "primary";
  if (hue === "grey") return ["200", "900"].includes(shade) ? "neutral" : "neutralVariant";
  // Red, orange and green mean something.
  return "own";
};

export const translate: Site = {
  name: "Translate",
  at: [{ host: "translate.google.com" }],
  names,
};

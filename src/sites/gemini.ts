import { type Site, onHost } from "./site";

// Gemini is built on Angular Material, with tokens of its own (--gem-sys-color-*,
// --bard-color-*, --mat-*). Most hold baseline colors; these are the others.
// Code highlighting and the colors of Gems carry meaning, so they stay.
export const gemini: Site = {
  name: "Gemini",
  owns: onHost("gemini.google.com"),
  variables: false,
  colors: {
    primary: `
      1f3760 e7f2ff 3186ff 4fa0ff 60c1ff 9dd2ff 1f3b9b 487fed 04409f a1c9ff 76acff 4e8ff8
      3b4456 aec6f6 d6e2fb d1e1ff 6991d6 36568d edf2fc e8eefb 32373c 383d45 161c25`,
    tertiary: `
      5848e6 888dff 986dff b6bdff bbc3ff 4d34cf 9d8bff 4854ff a1a8ff 3c76ff afc2ff 6f7aff 7297ff
      969dff 3d2898 5259fd`,
    secondary: "e8f2ff 4b3ba5 ebf1ff 7043c1 46389a e2eeff 6a40b6 ecf1ff",
    neutral: `
      111315 14181d 1c1c1e 161617 141414 171717 191d1c 202424 222327 2a2a2a 35383b 43474e
      d3dbe5 e5ecf2 f0f4f8 f3f6fc f8f9fc f4f3f2 faf9f9 f2f0f0`,
    neutralVariant: "4c505a adb0bc 727676 9a9b9c 5c5f5e a9acaa 6d767c",
  },
};

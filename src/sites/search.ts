import type { Site } from "./site";

// Maps, Finance, Travel and more share this host, so the paths matter.
const PATHS = /^\/(webhp|search|imghp|preferences)?$/;

// Search has a scheme of its own, with bluish greys, in variables with unreadable names
// that change. Its colors stay the same, so this goes by those. Left out are the colors
// of its AI glow and those that mean something: red and green, stars, and the like.
export const search: Site = {
  name: "Search",
  owns: (url) => url.hostname === "www.google.com" && PATHS.test(url.pathname),
  colors: {
    // Links in dark theme come first.
    primary: `
      99c3ff 1558d6 336ef3 0b50d0 a3c9ff b1c5ff 34517d 203da0 223a94 1f3a95 00164f
      446eff 779ad2 a6c8ff 7aacff 4d90fe 4487f6 357ae8 3079ed 2f5bb7 3367d6`,
    secondary: "2c303d 3a3f50 33394d 394457 424654 434a5e 515a7b e5edff ebf1ff f0f7ff c7dbff",
    // Visited links, which have to look different from the others.
    tertiary: "681da8 c58af9",
    neutral: `
      050607 0a0a0a 0d0e11 16171a 171717 090f28 212327 22242a 24252d 242832 25262e 272930 28292a
      2c2e35 2d2f31 303134 363840 373839 42444d
      dcdfe5 dee1e3 e0e2e3 e0e2eb e1e3e8 e4e7ee e6e8f0 e7e8e9 e8e8e8 e8eaf2 e9ebf0 ebedef ececec
      ecedef eef0ff efefef f0f2f5 f2f3f5 f2f4f7 f3f5f6 f5f5f5 f5f8ff f7f8f9 f7f8fa f8f8f8 f8fafc
      fafbff fafcff`,
    neutralVariant: `
      4d5156 4e5059 515254 545d7e 56595e 656773 6d767c 70757a 747878 75757a 80858c 8b8c91 8e9099
      9c9ea6 a0a2ab a7a9b2 adafb8 b5b9c4 c3c6d6 c6c6c6 ced0d9 d2d2d2 dadbe5`,
  },
  // Links in light theme. Only blue still looks like a color when it is this dark.
  like: { "1a0dab": "0b57d0" },
  // Rain is blue, like the numbers above it.
  styles: () => `
  #wob_pg .wob_hw > [style*="height"] {
    background-color: rgb(26, 115, 232, .2);
    border-color: #1a73e8;
  }`,
};

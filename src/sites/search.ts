import type { Site } from "./site";

// Maps, Finance, Travel and more share this host, so the paths matter.
const PATHS = /^\/(webhp|search|imghp|preferences)?$/;

// Search has a scheme of its own, with bluish greys, in variables with unreadable names
// that change. Its colors stay the same, so this goes by those. Left out are the colors
// of its AI glow and those that mean something: red and green, stars, and the like.
export const search: Site = {
  name: "Search",
  at: [{ host: "www.google.com", path: PATHS }],
  googleTones: true,
  colors: {
    // Links in dark theme come first.
    primary: [
      0x99c3ff, 0x1558d6, 0x336ef3, 0x0b50d0, 0xa3c9ff, 0xb1c5ff, 0x34517d, 0x203da0, 0x223a94, 0x1f3a95, 0x00164f,
      0x446eff, 0x779ad2, 0xa6c8ff, 0x7aacff, 0x4d90fe, 0x4487f6, 0x357ae8, 0x3079ed, 0x2f5bb7, 0x3367d6,
    ],
    secondary: [
      0x2c303d, 0x3a3f50, 0x33394d, 0x394457, 0x424654, 0x434a5e, 0x515a7b, 0xe5edff, 0xebf1ff, 0xf0f7ff, 0xc7dbff,
    ],
    // Visited links, which have to look different from the others.
    tertiary: [0x681da8, 0xc58af9],
    neutral: [
      0x050607, 0x0a0a0a, 0x0d0e11, 0x16171a, 0x171717, 0x090f28, 0x212327, 0x22242a, 0x24252d, 0x242832, 0x25262e,
      0x272930, 0x28292a, 0x2c2e35, 0x2d2f31, 0x303134, 0x363840, 0x373839, 0x42444d,
      0xdcdfe5, 0xdee1e3, 0xe0e2e3, 0xe0e2eb, 0xe1e3e8, 0xe4e7ee, 0xe6e8f0, 0xe7e8e9, 0xe8e8e8, 0xe8eaf2, 0xe9ebf0,
      0xebedef, 0xececec, 0xecedef, 0xeef0ff, 0xefefef, 0xf0f2f5, 0xf2f3f5, 0xf2f4f7, 0xf3f5f6, 0xf5f5f5, 0xf5f8ff,
      0xf7f8f9, 0xf7f8fa, 0xf8f8f8, 0xf8fafc, 0xfafbff, 0xfafcff,
    ],
    neutralVariant: [
      0x4d5156, 0x4e5059, 0x515254, 0x545d7e, 0x56595e, 0x656773, 0x6d767c, 0x70757a, 0x747878, 0x75757a, 0x80858c,
      0x8b8c91, 0x8e9099, 0x9c9ea6, 0xa0a2ab, 0xa7a9b2, 0xadafb8, 0xb5b9c4, 0xc3c6d6, 0xc6c6c6, 0xced0d9, 0xd2d2d2,
      0xdadbe5,
    ],
  },
  // Links in light theme. Only blue still looks like a color when it is this dark.
  like: [[0x1a0dab, 0x0b57d0]],
  // Rain is blue, like the numbers above it.
  styles: () => `
  #wob_pg .wob_hw > [style*="height"] {
    background-color: rgb(26, 115, 232, .2);
    border-color: #1a73e8;
  }`,
};

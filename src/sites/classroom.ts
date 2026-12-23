import { type Site, onHost } from "./site";

// Google's newer banners are pale drawings under /themes/gm3/, made for a title in the
// text color. The older ones are photos and darker drawings, made for a white title.
const BANNER = '[style*="/classroom/themes/"]';
const OLD = `${BANNER}:not([style*="/classroom/themes/gm3/"])`;

// A class has one of eight colors. Each comes as seven rules, ".color .part, .color.part",
// for texts, fills and borders in three shades. Two of the colors, a blue and a grey, are
// also in Google's baseline, so they would turn into the theme's.
const CLASS_COLOR = /^\.([\w-]+)((?:\.[\w-]+)?) \.([\w-]+), \.\1\2\.\3(?=,|$)/;

export const classroom: Site = {
  name: "Classroom",
  owns: onHost("classroom.google.com"),
  lightOnly: true,
  keeps: CLASS_COLOR,
  styles: ({ forcedDark }) => `
  /* The variables that text and shades on older banners use, as in the light theme. */
  :has(> ${OLD}) {
    --gm3-sys-color-on-primary: #fff;
    --gm3-sys-color-inverse-surface: #303030;
    --gm3-sys-color-inverse-on-surface: #f2f2f2;
  }
  :has(> ${OLD}) :is(h1, h2, h3, a, p, div, span):not(button *, [role="tooltip"], [role="tooltip"] *, [role="menu"], [role="menu"] *) {
    color: #fff !important;
  }
  ${
    forcedDark
      ? `
  /* Newer banners carry a title in the text color, which is pale now. */
  ${BANNER}[style*="/classroom/themes/gm3/"] {
    background-color: #777 !important;
    background-blend-mode: multiply !important;
  }`
      : ""
  }`,
};

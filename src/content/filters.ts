import type { TonalPalette } from "@material/material-color-utilities";
import type { Palettes } from "./palette";

// Content drawn on a canvas can only be reached by a filter.

export type Rgb = [number, number, number];
export type Matrix = [Rgb, Rgb, Rgb];
/** Computes matrix * color + offset. */
export type Linear = { matrix: Matrix; offset: Rgb };
/**
 * Measures how much of something a color has, as amount * color + offset, and moves
 * the color by what the shifts say for that amount. They are evenly spaced from an
 * amount of 0 to 1, and the ones in between are interpolated.
 */
export type Shifting = { amount: Rgb; offset: number; shifts: Rgb[] };
export type Filter = Linear | Shifting;

export function tone(palette: TonalPalette, value: number): Rgb {
  const argb = palette.getHct(value).toInt();
  return [(argb >> 16) & 255, (argb >> 8) & 255, argb & 255].map((c) => c / 255) as Rgb;
}

export const rgbFromHex = (hex: string) =>
  [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;

export const dot = (a: Rgb, b: Rgb) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const subtract = (a: Rgb, b: Rgb) => a.map((c, i) => c - b[i]) as Rgb;

// What CSS hue-rotate(180deg) does.
const HALF_TURN: Matrix = [
  [-0.574, 1.43, 0.144],
  [0.426, 0.43, 0.144],
  [0.426, 1.43, -0.856],
];

/** Turns white into the background color and keeps hues. */
export function contentFilter(palettes: Palettes, dark: boolean): Linear {
  const background = tone(palettes.neutral, dark ? 6 : 98);
  if (!dark) {
    const matrix = background.map((c, i) => [0, 1, 2].map((j) => (i === j ? c : 0))) as Matrix;
    return { matrix, offset: [0, 0, 0] };
  }
  // Invert, turn hues back around, then fit black and white to the theme:
  // background + (foreground - background) * (1 - rotate(color))
  const foreground = tone(palettes.neutral, 90);
  const matrix = HALF_TURN.map((row, i) =>
    row.map((c) => -c * (foreground[i] - background[i])),
  ) as Matrix;
  return { matrix, offset: foreground };
}

export const applyFilter = ({ matrix, offset }: Linear, color: Rgb) =>
  matrix.map((row, i) => Math.min(Math.max(dot(row, color) + offset[i], 0), 1)) as Rgb;

const SVG = "http://www.w3.org/2000/svg";

function element(name: string, attributes: Record<string, string>, ...children: Element[]) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

function colorMatrix({ matrix, offset }: Linear) {
  const rows = matrix.map((row, i) => [...row, 0, offset[i]].map((n) => n.toFixed(4)).join(" "));
  return element("feColorMatrix", { values: [...rows, "0 0 0 1 0"].join(" ") });
}

// Images can't hold negative numbers, so shifts are halved and centered on this.
const ZERO = 128 / 255;

function steps(filter: Filter): Element[] {
  if ("matrix" in filter) return [colorMatrix(filter)];
  const { amount, offset, shifts } = filter;
  const channels = ["R", "G", "B"].map((channel, i) =>
    element(`feFunc${channel}`, {
      type: "table",
      tableValues: shifts.map((shift) => (ZERO + shift[i] / 2).toFixed(4)).join(" "),
    }),
  );
  return [
    colorMatrix({ matrix: [amount, amount, amount], offset: [offset, offset, offset] }),
    element("feComponentTransfer", { result: "shift" }, ...channels),
    element("feComposite", {
      in: "SourceGraphic", in2: "shift", operator: "arithmetic",
      k1: "0", k2: "1", k3: "2", k4: String(-2 * ZERO),
    }),
  ];
}

/** An invisible element that makes the filters available as url(#id). */
export function createFilters(filters: Record<string, Filter>): SVGSVGElement {
  const svg = element("svg", { width: "0", height: "0" }) as SVGSVGElement;
  svg.style.position = "absolute";
  for (const [id, filter] of Object.entries(filters)) {
    svg.append(element("filter", { id, "color-interpolation-filters": "sRGB" }, ...steps(filter)));
  }
  return svg;
}

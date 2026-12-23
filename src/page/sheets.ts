// Runs as part of the Sheets page itself, to change the canvas it asks for.
//
// Sheets asks for an opaque canvas, where some systems draw text with colored
// (subpixel) edges. Those are meant for dark text on white. Once the content filter
// has turned the text light they stand out, so ask for a canvas that can be
// see-through, which gets gray edges. Sheets still paints all of it.

const getContext = HTMLCanvasElement.prototype.getContext;

/** Set by the content script. Only read when a canvas is set up, so changes need a page reload. */
const contentIsInverted = () => {
  const { palette, paletteContent } = document.documentElement.dataset;
  return palette === "dark" && paletteContent === "tinted";
};

HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: any) {
  if (type === "2d" && options?.alpha === false && contentIsInverted()) {
    options = { ...options, alpha: true };
  }
  return getContext.call(this, type, options);
} as typeof getContext;

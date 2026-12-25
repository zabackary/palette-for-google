/**
 * Lets a layer theme parts of a rule and keep them from the next one. What it passes
 * to hide() is out of sight while next runs. Layers can nest, so each marks its own.
 */
export function hiding(
  css: string,
  next: (css: string) => string,
  theme: (hide: (text: string) => string) => string,
): string {
  const hidden: string[] = [];
  let mark = "--palette-hidden";
  while (css.includes(`${mark}-`)) mark += "-in";
  const themed = theme((text) => `${mark}-${hidden.push(text) - 1}-`);
  return next(themed).replace(new RegExp(`${mark}-(\\d+)-`, "g"), (_, i) => hidden[+i]);
}

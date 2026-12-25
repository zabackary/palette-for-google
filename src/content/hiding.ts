/**
 * Lets a layer theme parts of a rule and keep them from the next one. What it passes
 * to hide() is out of sight while next runs.
 */
export function hiding(
  css: string,
  next: (css: string) => string,
  theme: (hide: (text: string) => string) => string,
): string {
  const hidden: string[] = [];
  const themed = theme((text) => `--palette-hidden-${hidden.push(text) - 1}-`);
  return next(themed).replace(/--palette-hidden-(\d+)-/g, (_, i) => hidden[+i]);
}

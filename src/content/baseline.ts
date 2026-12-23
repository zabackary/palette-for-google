// Google ships its Material 3 baseline as literal hex values, repeated under
// hundreds of obfuscated class names. Each literal belongs to a tonal palette;
// keeping its tone while swapping the palette rethemes light and dark alike.
export type PaletteName = "primary" | "secondary" | "tertiary" | "neutral" | "neutralVariant";

const list: Record<PaletteName, string> = {
  primary: `
    041e49 062e6f 0842a0 0b57d0 1b6ef3 4c8df6 7cacf8 a8c7fa d3e3fd ecf3fe
    1157ce 346bf1 d0e4ff 3271ea
    174ea6 185abc 1967d2 1a73e8 4285f4 669df6 8ab4f8 aecbfa d2e3fc e8f0fe`,
  secondary: `001d35 003355 004a77 00639b 047db7 3998d3 5ab3f0 7fcfff c2e7ff dff3ff`,
  tertiary: `072711 0a3818 0f5223 146c2e 198639 1ea446 37be5f 6dd58c c4eed0 e7f8ed`,
  neutral: `
    0e0e0e 131314 1b1b1b 1e1f20 1f1f1f 282a2c 303030 333537 37393b
    e3e3e3 f2f2f2 dde3ea e9eef6 f0f4f9 f8fafd
    202124 3c4043 e8eaed f1f3f4 f8f9fa`,
  neutralVariant: `
    444746 5e5e5e 747775 8e918f c4c7c5 e1e3e1
    5f6368 80868b 9aa0a6 bdc1c6 dadce0`,
};

export type ColorTable = ReadonlyMap<number, PaletteName>;

/** The baseline, plus any colors a site adds to it. */
export function colorTable(extra: Partial<Record<PaletteName, string>> = {}): ColorTable {
  const table = new Map<number, PaletteName>();
  for (const [palette, hexes] of [...Object.entries(list), ...Object.entries(extra)]) {
    for (const hex of hexes.trim().split(/\s+/)) table.set(parseInt(hex, 16), palette as PaletteName);
  }
  return table;
}

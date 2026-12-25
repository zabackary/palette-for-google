// Google ships its Material 3 baseline as literal hex values, repeated under
// hundreds of obfuscated class names. Each literal belongs to a tonal palette;
// keeping its tone while swapping the palette rethemes light and dark alike.
export type PaletteName = "primary" | "secondary" | "tertiary" | "neutral" | "neutralVariant";

/** Colors by the palette they belong to. */
export type PaletteColors = Record<PaletteName, readonly number[]>;

const BASELINE: PaletteColors = {
  primary: [
    0x041e49, 0x062e6f, 0x0842a0, 0x0b57d0, 0x1b6ef3, 0x4c8df6, 0x7cacf8, 0xa8c7fa, 0xd3e3fd, 0xecf3fe,
    0x1157ce, 0x346bf1, 0xd0e4ff, 0x3271ea,
    0x174ea6, 0x185abc, 0x1967d2, 0x1a73e8, 0x4285f4, 0x669df6, 0x8ab4f8, 0xaecbfa, 0xd2e3fc, 0xe8f0fe,
  ],
  secondary: [0x001d35, 0x003355, 0x004a77, 0x00639b, 0x047db7, 0x3998d3, 0x5ab3f0, 0x7fcfff, 0xc2e7ff, 0xdff3ff],
  tertiary: [0x072711, 0x0a3818, 0x0f5223, 0x146c2e, 0x198639, 0x1ea446, 0x37be5f, 0x6dd58c, 0xc4eed0, 0xe7f8ed],
  neutral: [
    0x0e0e0e, 0x131314, 0x1b1b1b, 0x1e1f20, 0x1f1f1f, 0x282a2c, 0x303030, 0x333537, 0x37393b,
    0xe3e3e3, 0xf2f2f2, 0xdde3ea, 0xe9eef6, 0xf0f4f9, 0xf8fafd,
    0x202124, 0x3c4043, 0xe8eaed, 0xf1f3f4, 0xf8f9fa,
  ],
  neutralVariant: [
    0x444746, 0x5e5e5e, 0x747775, 0x8e918f, 0xc4c7c5, 0xe1e3e1,
    0x5f6368, 0x80868b, 0x9aa0a6, 0xbdc1c6, 0xdadce0,
  ],
};

export type ColorTable = ReadonlyMap<number, PaletteName>;

/** The baseline, plus any colors a site adds to it. */
export function colorTable(extra: Partial<PaletteColors> = {}): ColorTable {
  const table = new Map<number, PaletteName>();
  for (const [palette, colors] of [...Object.entries(BASELINE), ...Object.entries(extra)]) {
    for (const rgb of colors) table.set(rgb, palette as PaletteName);
  }
  return table;
}

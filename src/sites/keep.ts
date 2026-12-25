import { type Site, always } from "./site";

export const keep: Site = {
  name: "Keep",
  at: [{ host: "keep.google.com" }],
  variables: false,
  isPanel: always,
  // Keep's yellow accent. The colors people give their notes are left alone.
  colors: { secondary: [0xfeefc3, 0x41331c] },
};

import { type Site, always } from "./site";

export const keep: Site = {
  name: "Keep",
  at: [{ host: "keep.google.com" }],
  variables: false,
  isPanel: always,
  // Keep's yellow accent. The colors people give their notes are left alone.
  colors: { secondary: "feefc3 41331c" },
};

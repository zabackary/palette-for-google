import { type Site, always } from "./site";

export const calendar: Site = {
  name: "Calendar",
  at: [{ host: "calendar.google.com" }],
  variablesOnly: true,
  isPanel: always,
};

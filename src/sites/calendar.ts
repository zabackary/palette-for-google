import { always, type Site, onHost } from "./site";

export const calendar: Site = {
  name: "Calendar",
  owns: onHost("calendar.google.com"),
  isPanel: always,
};

import { type Filter, contentFilter } from "../content/filters";
import { type Site, onHost } from "./site";

const ILLUSTRATION = "palette-contacts-illustration";

export const contacts: Site = {
  name: "Contacts",
  owns: onHost("contacts.google.com"),
  lightOnly: true,
  isPanel: (url) => !url.pathname.includes("/widget/hovercard"),
  styles: ({ forcedDark }) =>
    forcedDark
      ? `
  /* Illustrations on opaque white, which this turns into the surface color. */
  img[src*="/contactsui/images/emptycontacts/"] { filter: url(#${ILLUSTRATION}); }`
      : "",
  // Only styles() for forced dark uses it.
  filters: ({ palettes }): Record<string, Filter> => ({ [ILLUSTRATION]: contentFilter(palettes, true) }),
};

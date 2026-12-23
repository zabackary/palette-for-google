import { type Site, onHost } from "./site";

export const contacts: Site = {
  name: "Contacts",
  owns: onHost("contacts.google.com"),
  lightOnly: true,
  isPanel: (url) => !url.pathname.includes("/widget/hovercard"),
  styles: ({ forcedDark }) =>
    forcedDark
      ? `
  /* Illustrations on opaque white, which this turns into the surface color. */
  img[src*="/contactsui/images/emptycontacts/"] { filter: invert(0.925) hue-rotate(180deg); }`
      : "",
};

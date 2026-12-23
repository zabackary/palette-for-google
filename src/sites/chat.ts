import type { Site } from "./site";

export const chat: Site = {
  name: "Chat",
  owns: ({ hostname, pathname }) =>
    hostname === "chat.google.com" || (hostname === "mail.google.com" && pathname.startsWith("/chat")),
};

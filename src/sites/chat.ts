import type { Site } from "./site";

export const chat: Site = {
  name: "Chat",
  at: [{ host: "chat.google.com" }, { host: "mail.google.com", path: /^\/chat/ }],
  // Gmail's list of chats is see-through and picks its colors to suit Gmail's background.
  skipsFrame: ({ host, name }) => host === "gmail" && name === "gtn-roster-iframe-id",
};

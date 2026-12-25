import type { Site, VariableNames } from "./site";

// Chat has variables for single parts. Its dark theme takes most of them from the system
// variables, which tells what they are, but its light theme defines them as literals.
const TEXT =
  /^--(?:(?:[a-z-]+-)?secondary-text|list-item-snippet-default|chip-subtitle|threaded-spaces-description|date-divider|calendar-suggestion-banner-toggle-event-details)-color$/;
const BORDER = /^--(?:top-bar-header|streammole-container-threading-panel-reaction)-border-color$/;
/** Labels and states that differ by color, and the gradients of Gemini. */
const MEANING = /^--(?:ws-sys|chat-extended)-color-/;

const names: VariableNames = (name) => {
  if (TEXT.test(name) || BORDER.test(name)) return "neutralVariant";
  if (name === "--app-hovercard-on-secondary-container") return "secondary";
  if (MEANING.test(name)) return "own";
  return undefined;
};

export const chat: Site = {
  name: "Chat",
  at: [{ host: "chat.google.com" }, { host: "mail.google.com", path: /^\/chat/ }],
  names,
  // Gmail's list of chats is see-through and picks its colors to suit Gmail's background.
  skipsFrame: ({ host, name }) => host === "gmail" && name === "gtn-roster-iframe-id",
};

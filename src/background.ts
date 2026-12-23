import { followBrowserTheme } from "./browser-theme";

followBrowserTheme();

// Reads the stylesheets that a content script may not: Google serves some, such
// as Keep's, without the header that lets other origins see them.
chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message?.type !== "fetch-css" || !String(message.url).startsWith("https://www.gstatic.com/")) return;
  fetch(message.url, { credentials: "omit" })
    .then((response) => (response.ok ? response.text() : null))
    .catch(() => null)
    .then(respond);
  return true;
});

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.tabs.create({ url: "onboarding.html" });
});

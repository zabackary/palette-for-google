// Runs on localhost pages only. Loading one wakes the helper; a page event
// reloads an extension by name:
//   dispatchEvent(new CustomEvent("reload-extension", {
//     detail: { name: "My Extension", tabs: ["https://example.com/*"] },
//   }))
chrome.runtime.sendMessage({ type: "wake" });
addEventListener("reload-extension", async (event) => {
  const result = await chrome.runtime.sendMessage({ type: "reload", ...event.detail });
  dispatchEvent(new CustomEvent("reload-extension-result", { detail: JSON.stringify(result) }));
});

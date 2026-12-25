import { BROWSER_COLOR, type Settings } from "../settings";
import { APPS, type App, LIGHT_ONLY, SITES, WITH_CONTENT, appForUrl, embedderForUrl, forAll } from "../sites";
import {
  $, bind, change, loadFirst, pickColor, reloadBrowserColor, renderControls, setUpControls, state,
} from "../ui/state";
import { MORE_SWATCHES, dark, setLabel } from "../ui/theme";

const sections = [...document.querySelectorAll<HTMLElement>("[data-step]")];
let current = sections[0];
/** Whether to offer other colors than the browser theme's, which stay out of the way at first. */
let moreColors = false;

const names = (apps: App[]) => new Intl.ListFormat("en").format(apps.map((app) => SITES[app].name));

/** Forcing a dark theme only makes sense to someone whose system uses one. */
const steps = () => sections.filter(({ dataset }) => dataset.step !== "dark" || dark.matches);

/** Each choice is saved right away, so closing the page early loses nothing. */
function update(changes: Partial<Settings>) {
  change(changes);
  render();
  chrome.storage.sync.set(changes);
}

function render() {
  const { settings, browserColor } = state;
  renderControls();
  // Never hides the color in use.
  moreColors ||= !browserColor || !settings.followBrowser;
  $("swatches").hidden = $("custom").hidden = !moreColors;
  $("more-colors").hidden = moreColors;
  $<HTMLInputElement>("force-dark").checked = LIGHT_ONLY.some((app) => settings.forceDark[app]);
  $<HTMLInputElement>("tint-content").checked = WITH_CONTENT.some((app) => settings.tintContent[app]);

  const all = steps();
  // The system may leave dark theme while its step is showing.
  if (!all.includes(current)) current = sections[sections.indexOf(current) + 1];
  const index = all.indexOf(current);
  for (const section of sections) section.hidden = section !== current;
  $("back").style.visibility = index ? "" : "hidden";
  setLabel($("next"), index === all.length - 1 ? "Done" : "Next");
  $("progress").ariaLabel = `Step ${index + 1} of ${all.length}`;
  // Keeps the dots there are, so that they can animate.
  const dots = $("progress");
  while (dots.childElementCount > all.length) dots.lastElementChild!.remove();
  while (dots.childElementCount < all.length) dots.append(document.createElement("i"));
  [...dots.children].forEach((dot, i) => dot.classList.toggle("current", i === index));
  $("supported").hidden = current.dataset.step !== "done";
}

async function move(by: number) {
  const all = steps();
  const next = all[all.indexOf(current) + by];
  if (!next) {
    const tab = await chrome.tabs.getCurrent();
    if (tab?.id !== undefined) chrome.tabs.remove(tab.id);
    return;
  }
  current = next;
  document.body.classList.toggle("backwards", by < 0);
  render();
  // Lets a screen reader read the new step out.
  current.querySelector("h1")!.focus();
}

/** Reloads the open tabs of every app this themes, and of pages that embed some. */
async function reloadTabs() {
  $<HTMLButtonElement>("reload").disabled = true;
  const tabs = await chrome.tabs.query({ url: "https://*.google.com/*" });
  const themed = tabs.filter(
    // Tabs that Chrome has put to sleep load afresh anyway.
    ({ url, discarded }) => !discarded && url && (appForUrl(url) || embedderForUrl(url)),
  );
  await Promise.allSettled(themed.map(({ id }) => chrome.tabs.reload(id!)));
  const count = themed.length;
  $("reloaded").textContent = count ? ` (reloaded ${count} ${count === 1 ? "tab" : "tabs"})` : " (none are open)";
  $<HTMLButtonElement>("reload").disabled = false;
}
$("reload").onclick = reloadTabs;

$("dark-apps").textContent = names(LIGHT_ONLY);
$("content-apps").textContent = names(WITH_CONTENT);
setUpControls(MORE_SWATCHES, update, render);
$("more-colors").onclick = () => {
  moreColors = true;
  render();
  const swatches = $("swatches");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    swatches.animate(
      { height: ["0", `${swatches.offsetHeight}px`], opacity: [0, 1], overflow: ["hidden", "hidden"] },
      { duration: 350, easing: "cubic-bezier(.2, 0, 0, 1)" },
    );
  }
  // The button is gone, so the keyboard goes on from what it showed.
  swatches.focus();
};
// The Google bar comes with the apps, so it is not one to look for.
APPS.filter((app) => app !== "bar").forEach((app, i) => {
  const item = document.createElement("li");
  item.textContent = SITES[app].name;
  item.style.setProperty("--index", String(i + 1));
  $("supported").querySelector("ul")!.append(item);
});
bind("force-dark", update, ({ checked }) => ({ forceDark: forAll(LIGHT_ONLY, checked) }));
bind("tint-content", update, ({ checked }) => ({ tintContent: forAll(WITH_CONTENT, checked) }));
$("back").onclick = () => move(-1);
$("next").onclick = () => move(1);

/** Starts out with the color of the browser's theme, unless there is a choice already. */
async function start() {
  await loadFirst();
  const chosen = Object.keys(await chrome.storage.sync.get(["seed", "followBrowser"])).length;
  if (state.browserColor && !chosen) update(pickColor(null));
  else render();
}
start();
chrome.storage.onChanged.addListener(async (changes) => {
  if (!(BROWSER_COLOR in changes)) return;
  await reloadBrowserColor();
  render();
});

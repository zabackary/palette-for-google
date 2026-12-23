import { updateBrowserColor } from "../browser-theme";
import { BROWSER_COLOR, DEFAULTS, type Settings, loadBrowserColor, loadSettings } from "../settings";
import { APPS, type App, LIGHT_ONLY, SITES, WITH_CONTENT, appForUrl, forAll } from "../sites";
import { addRipples } from "../ui/ripple";
import {
  MORE_SWATCHES, addSwatches, addVariants, dark, markChosen, paint, pickColor, setLabel, showBrowserColor, withColor,
} from "../ui/theme";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const sections = [...document.querySelectorAll<HTMLElement>("[data-step]")];
let settings: Settings = DEFAULTS;
let browserColor: string | null = null;
let current = sections[0];
/** Whether to offer other colors than the browser theme's, which stay out of the way at first. */
let moreColors = false;

const names = (apps: App[]) => new Intl.ListFormat("en").format(apps.map((app) => SITES[app].name));

/** Forcing a dark theme only makes sense to someone whose system uses one. */
const steps = () => sections.filter(({ dataset }) => dataset.step !== "dark" || dark.matches);

/** Each choice is saved right away, so closing the page early loses nothing. */
function update(change: Partial<Settings>) {
  settings = withColor({ ...settings, ...change }, browserColor);
  render();
  chrome.storage.sync.set(change);
}

function render() {
  paint(settings);
  $<HTMLInputElement>("seed").value = settings.seed;
  markChosen(settings);
  showBrowserColor(settings, browserColor);
  // Never hides the color in use.
  moreColors ||= !browserColor || !settings.followBrowser;
  $("swatches").hidden = $("custom").hidden = !moreColors;
  $("more-colors").hidden = moreColors;
  $<HTMLInputElement>("force-dark").checked = LIGHT_ONLY.some((app) => settings.forceDark[app]);
  $<HTMLInputElement>("tint-content").checked = WITH_CONTENT.some((app) => settings.tintContent[app]);
  $<HTMLInputElement>("animations").checked = settings.animations;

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

/** Reloads the open tabs of every app this themes, as well as Gmail, which embeds some. */
async function reloadTabs() {
  $<HTMLButtonElement>("reload").disabled = true;
  const tabs = await chrome.tabs.query({ url: "https://*.google.com/*" });
  const themed = tabs.filter(
    // Tabs that Chrome has put to sleep load afresh anyway.
    ({ url, discarded }) => !discarded && url && (appForUrl(url) || new URL(url).hostname === "mail.google.com"),
  );
  await Promise.allSettled(themed.map(({ id }) => chrome.tabs.reload(id!)));
  const count = themed.length;
  $("reloaded").textContent = count ? ` (reloaded ${count} ${count === 1 ? "tab" : "tabs"})` : " (none are open)";
  $<HTMLButtonElement>("reload").disabled = false;
}
$("reload").onclick = reloadTabs;

$("dark-apps").textContent = names(LIGHT_ONLY);
$("content-apps").textContent = names(WITH_CONTENT);
addSwatches($("swatches"), MORE_SWATCHES, (seed) => update(pickColor(seed)));
$("browser-color").onclick = () => update(pickColor(null));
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
addVariants($("variants"), (variant) => update({ variant }));
APPS.forEach((app, i) => {
  const item = document.createElement("li");
  item.textContent = SITES[app].name;
  item.style.setProperty("--index", String(i + 1));
  $("supported").querySelector("ul")!.append(item);
});
addRipples("button, .row");
const onChange = (id: string, change: (input: HTMLInputElement) => Partial<Settings>) => {
  const input = $<HTMLInputElement>(id);
  input.onchange = () => update(change(input));
};
onChange("seed", ({ value }) => pickColor(value));
onChange("force-dark", ({ checked }) => ({ forceDark: forAll(LIGHT_ONLY, checked) }));
onChange("tint-content", ({ checked }) => ({ tintContent: forAll(WITH_CONTENT, checked) }));
onChange("animations", ({ checked }) => ({ animations: checked }));
$("back").onclick = () => move(-1);
$("next").onclick = () => move(1);
dark.onchange = render;

/** Starts out with the color of the browser's theme, unless there is a choice already. */
async function start() {
  browserColor = await updateBrowserColor();
  settings = await loadSettings();
  const chosen = Object.keys(await chrome.storage.sync.get(["seed", "followBrowser"])).length;
  if (browserColor && !chosen) update(pickColor(null));
  else render();
}
start();
chrome.storage.onChanged.addListener(async (changes) => {
  if (!(BROWSER_COLOR in changes)) return;
  browserColor = await loadBrowserColor();
  settings = withColor(settings, browserColor);
  render();
});

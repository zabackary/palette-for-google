import { updateBrowserColor } from "../browser-theme";
import { BROWSER_COLOR, DEFAULTS, type Settings, loadBrowserColor, loadSettings } from "../settings";
import { APPS, type App, LIGHT_ONLY, SITES, WITH_CONTENT, appForUrl, forAll } from "../sites";
import { addRipples } from "../ui/ripple";
import {
  SWATCHES, addSwatches, addVariants, dark, markChosen, paint, pickColor, showBrowserColor, withColor,
} from "../ui/theme";

type ToggleName = "apps" | "forceDark" | "tintContent";
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
/** The options page is this popup in a tab of its own, so it has no app to start with. */
const isOptions = document.body.classList.contains("page");
let settings: Settings = DEFAULTS;
let browserColor: string | null = null;
/** The options page's switches for every app at once. */
const GLOBAL = [
  { id: "force-all", name: "forceDark", apps: LIGHT_ONLY },
  { id: "tint-all", name: "tintContent", apps: WITH_CONTENT },
] as const;

/** The open tab, if it belongs to an app this extension themes. */
const openTab = chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
  // The URL is readable because opening the popup grants activeTab.
  const app = tab?.url ? appForUrl(tab.url) : null;
  return { id: tab?.id, app };
});

let applying = false;
/** How long the controls may stay locked if the page never answers. */
const LOCK_MS = 3000;

/** Saves a change and locks the controls until the open page shows it. */
async function update(change: Partial<Settings>) {
  if (applying) return;
  const focused = document.activeElement as HTMLElement | null;
  applying = true;
  settings = withColor({ ...settings, ...change }, browserColor);
  render();
  try {
    await chrome.storage.sync.set(change);
    const { id, app } = await openTab;
    if (id !== undefined && app) {
      await Promise.race([
        chrome.tabs.sendMessage(id, { type: "apply" }, { frameId: 0 }),
        new Promise((resolve) => setTimeout(resolve, LOCK_MS)),
      ]);
    }
  } catch {
    // The page can't answer, for example because it loaded before the extension,
    // or saving failed. Either way, show what is stored.
    settings = await loadSettings();
  } finally {
    applying = false;
    render();
    focused?.focus(); // A control loses focus when it is disabled.
  }
}

function render() {
  paint(settings);
  $<HTMLInputElement>("animations").checked = settings.animations;
  $<HTMLInputElement>("seed").value = settings.seed;
  markChosen(settings);
  showBrowserColor(settings, browserColor);
  for (const { id, name, apps } of GLOBAL) {
    const on = apps.filter((app) => settings[name][app]).length;
    const box = $<HTMLInputElement>(id);
    box.checked = on === apps.length;
    box.indeterminate = on > 0 && on < apps.length;
  }
  for (const box of document.querySelectorAll<HTMLInputElement>("#apps input")) {
    const app = box.value as App;
    const name = box.name as ToggleName;
    box.checked = !!settings[name][app];
    box.dataset.unused = String(name !== "apps" && !settings.apps[app]);
  }
  for (const control of document.querySelectorAll<HTMLInputElement | HTMLButtonElement>(
    "input, #swatches button, #browser-color, #variants button",
  )) {
    control.disabled = applying || control.dataset.unused === "true";
  }
  document.body.ariaBusy = String(applying);
}

addSwatches($("swatches"), SWATCHES, (seed) => update(pickColor(seed)));
$("browser-color").onclick = () => update(pickColor(null));
addVariants($("variants"), (variant) => update({ variant }));
addRipples("button, .row");
function hint(text: string) {
  const p = document.createElement("p");
  p.className = "hint";
  p.textContent = text;
  return p;
}
function toggle(text: string, name: ToggleName, app: App) {
  const label = document.createElement("label");
  label.className = "row";
  const box = document.createElement("input");
  box.type = "checkbox";
  box.name = name;
  box.value = app;
  box.onchange = () => update({ [name]: { ...settings[name], [app]: box.checked } });
  label.append(text, box);
  return label;
}
for (const app of APPS) {
  const { name, lightOnly, darkWorksWell, content } = SITES[app];
  const card = document.createElement("div");
  card.className = "card";
  card.role = "group";
  card.ariaLabel = name;
  card.dataset.app = app;
  // The app's own switch heads the card, and its options sit below a divider.
  const head = toggle(name, "apps", app);
  head.classList.add("card-head");
  head.querySelector("input")!.setAttribute("role", "switch");
  const group = document.createElement("div");
  group.className = "options";
  card.append(head, group);
  if (lightOnly) {
    group.append(
      toggle("Force dark theme", "forceDark", app),
      hint(
        darkWorksWell
          ? "This app doesn't natively support dark theme."
          : "This app doesn't natively support dark theme, and there may be styling issues if you force it.",
      ),
    );
  } else {
    group.append(hint(`To set dark theme, use ${name}'s settings page.`));
  }
  if (content) {
    group.append(
      toggle("Match content to theme", "tintContent", app),
      hint(
        "Blends white pages and cells into the background. This includes images, which may appear inverted in dark theme.",
      ),
    );
  }
  $("apps").append(card);
}

/** The popup is about the open tab's app, and the options page has them all. */
async function initSites() {
  $("show-all").hidden = isOptions;
  if (isOptions) return;
  const { app: current } = await openTab;
  for (const card of document.querySelectorAll<HTMLElement>("[data-app]")) {
    card.hidden = card.dataset.app !== current;
  }
  $("unsupported").hidden = current !== null;
}
$("show-all").onclick = async () => {
  await chrome.runtime.openOptionsPage();
  window.close();
};
initSites();

$<HTMLInputElement>("animations").onchange = (e) =>
  update({ animations: (e.target as HTMLInputElement).checked });
for (const { id, name, apps } of GLOBAL) {
  const box = $<HTMLInputElement>(id);
  box.onchange = () => update({ [name]: forAll(apps, box.checked) });
}
// "change" fires once the picker closes, which stays inside sync write quotas.
$<HTMLInputElement>("seed").onchange = (e) =>
  update(pickColor((e.target as HTMLInputElement).value));
dark.onchange = render;
async function load() {
  browserColor = await loadBrowserColor();
  settings = await loadSettings();
  render();
}
updateBrowserColor().then(load);
if (isOptions) {
  // Beside the apps there is room to keep everything else together.
  $("controls").append($("motion"));
  $("all-apps").hidden = false;
  // Unlike the popup, this stays open while things change elsewhere.
  chrome.storage.onChanged.addListener((changes, area) => {
    if ((area === "sync" || BROWSER_COLOR in changes) && !applying) load();
  });
}

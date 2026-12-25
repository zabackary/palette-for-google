import type { Message } from "../contracts";
import { type Settings, changesSettings, usesVariablesOnly } from "../settings";
import { APPS, type App, LIGHT_ONLY, SITES, WITH_CONTENT, appForUrl, forAll, siteForUrl } from "../sites";
import { $, bind, change, load, loadFirst, renderControls, setUpControls, state } from "../ui/state";
import { SWATCHES, setLabel } from "../ui/theme";

type ToggleName = "apps" | "forceDark" | "tintContent";
/** The options page is this popup in a tab of its own, so it has no app to start with. */
const isOptions = document.body.classList.contains("page");
/** The options page's switches for every app at once. */
const GLOBAL = [
  { id: "force-all", name: "forceDark", apps: LIGHT_ONLY },
  { id: "tint-all", name: "tintContent", apps: WITH_CONTENT },
] as const;

/** The open tab, if it belongs to an app this extension themes. */
const openTab = chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
  // The URL is readable because opening the popup grants activeTab.
  const app = tab?.url ? appForUrl(tab.url) : null;
  // An editor's homepage belongs to its app, but has styles of its own.
  const ownStyles = !!app && siteForUrl(tab.url!) === SITES[app];
  return { id: tab?.id, app, ownStyles };
});

/** The app that the menu on the logo is about. The options page and the editors' homepages have none. */
let menuApp: App | null = null;

let applying = false;
/** How long the controls may stay locked if the page never answers. */
const LOCK_MS = 3000;

/** Saves a change and locks the controls until the open page shows it. */
async function update(changes: Partial<Settings>) {
  if (applying) return;
  const focused = document.activeElement as HTMLElement | null;
  applying = true;
  change(changes);
  render();
  try {
    await chrome.storage.sync.set(changes);
    const { id, app } = await openTab;
    if (id !== undefined && app) {
      await Promise.race([
        chrome.tabs.sendMessage<Message>(id, { type: "apply" }, { frameId: 0 }),
        new Promise((resolve) => setTimeout(resolve, LOCK_MS)),
      ]);
    }
  } catch {
    // The page can't answer, for example because it loaded before the extension,
    // or saving failed. Either way, show what is stored.
    await load();
  } finally {
    applying = false;
    render();
    focused?.focus(); // A control loses focus when it is disabled.
  }
}

function render() {
  const { settings } = state;
  renderControls();
  if (menuApp) {
    $<HTMLInputElement>("variables-only").checked = usesVariablesOnly(settings, menuApp);
    $("reset-variables-only").dataset.unused = String(settings.variablesOnly[menuApp] === undefined);
  }
  const pseudo = $<HTMLInputElement>("pseudo-variables-only");
  pseudo.checked = !!settings.pseudoVariablesOnly;
  // By default some of them do and some don't.
  pseudo.indeterminate = settings.pseudoVariablesOnly === null;
  $("reset-pseudo-variables-only").dataset.unused = String(!settings.pseudoVariablesOnly);
  $("reset-all-variables-only").dataset.unused = String(
    !Object.keys(settings.variablesOnly).length && settings.pseudoVariablesOnly === null,
  );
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
    "input, #swatches button, #browser-color, #variants button, #debug-menu button",
  )) {
    control.disabled = applying || control.dataset.unused === "true";
  }
  document.body.ariaBusy = String(applying);
}

setUpControls(SWATCHES, update, render);

bind("variables-only", update, ({ checked }) => ({
  variablesOnly: { ...state.settings.variablesOnly, [menuApp!]: checked },
}));
$("reset-variables-only").onclick = () => {
  const { [menuApp!]: _, ...variablesOnly } = state.settings.variablesOnly;
  update({ variablesOnly });
};
bind("pseudo-variables-only", update, ({ checked }) => ({ pseudoVariablesOnly: checked }));
$("reset-pseudo-variables-only").onclick = () => update({ pseudoVariablesOnly: false });
$("reset-all-variables-only").onclick = () => update({ variablesOnly: {}, pseudoVariablesOnly: null });
const debugMenu = $("debug-menu");
document.querySelector<HTMLElement>("h1 img")!.oncontextmenu = (event) => {
  event.preventDefault();
  debugMenu.hidden = false;
  debugMenu.querySelector<HTMLElement>(".row:not([hidden]) input, button:enabled:not([hidden])")?.focus();
};
document.addEventListener("pointerdown", ({ target }) => {
  if (!debugMenu.contains(target as Node)) debugMenu.hidden = true;
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || debugMenu.hidden) return;
  event.preventDefault(); // It would close the whole popup.
  debugMenu.hidden = true;
});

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
  box.onchange = () => update({ [name]: { ...state.settings[name], [app]: box.checked } });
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
  const { app: current, ownStyles } = await openTab;
  for (const card of document.querySelectorAll<HTMLElement>("[data-app]")) {
    card.hidden = card.dataset.app !== current;
  }
  $("unsupported").hidden = current !== null;
  if (!current || !ownStyles) return;
  menuApp = current;
  const toggleRow = $("variables-only").parentElement!;
  const reset = $("reset-variables-only");
  setLabel(toggleRow, `Use CSS variables only for ${SITES[current].name}`);
  setLabel(reset, `Reset CSS variables only for ${SITES[current].name}`);
  toggleRow.hidden = reset.hidden = false;
  render();
}
$("show-all").onclick = async () => {
  await chrome.runtime.openOptionsPage();
  window.close();
};
initSites();

for (const { id, name, apps } of GLOBAL) {
  bind(id, update, ({ checked }) => ({ [name]: forAll(apps, checked) }));
}
loadFirst().then(render);
if (isOptions) {
  // Beside the apps there is room to keep everything else together.
  $("controls").append($("motion"));
  $("all-apps").hidden = false;
  // Unlike the popup, this stays open while things change elsewhere.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (changesSettings(changes, area) && !applying) load().then(render);
  });
}

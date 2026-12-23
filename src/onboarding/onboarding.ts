import { DEFAULTS, type Settings, loadSettings } from "../settings";
import { APPS, type App, SITES } from "../sites";
import { addRipples } from "../ui/ripple";
import { MORE_SWATCHES, addSwatches, dark, paint } from "../ui/theme";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const sections = [...document.querySelectorAll<HTMLElement>("[data-step]")];
let settings: Settings = DEFAULTS;
let current = sections[0];

const LIGHT_ONLY = APPS.filter((app) => SITES[app].lightOnly);
const WITH_CONTENT = APPS.filter((app) => SITES[app].content);
const names = (apps: App[]) => new Intl.ListFormat("en").format(apps.map((app) => SITES[app].name));
const forAll = (apps: App[], on: boolean) => Object.fromEntries(apps.map((app) => [app, on]));

/** Forcing a dark theme only makes sense to someone whose system uses one. */
const steps = () => sections.filter(({ dataset }) => dataset.step !== "dark" || dark.matches);

/** Each choice is saved right away, so closing the page early loses nothing. */
function update(change: Partial<Settings>) {
  settings = { ...settings, ...change };
  render();
  chrome.storage.sync.set(change);
}

function render() {
  paint(settings);
  $<HTMLInputElement>("seed").value = settings.seed;
  for (const button of document.querySelectorAll<HTMLButtonElement>("#swatches button")) {
    button.ariaPressed = String(button.value === settings.seed);
  }
  $<HTMLInputElement>("force-dark").checked = LIGHT_ONLY.some((app) => settings.forceDark[app]);
  $<HTMLInputElement>("tint-content").checked = WITH_CONTENT.some((app) => settings.tintContent[app]);
  $<HTMLInputElement>("animations").checked = settings.animations;

  const all = steps();
  // The system may leave dark theme while its step is showing.
  if (!all.includes(current)) current = sections[sections.indexOf(current) + 1];
  const index = all.indexOf(current);
  for (const section of sections) section.hidden = section !== current;
  $("back").style.visibility = index ? "" : "hidden";
  $("next").textContent = index === all.length - 1 ? "Done" : "Next";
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

$("dark-apps").textContent = names(LIGHT_ONLY);
$("content-apps").textContent = names(WITH_CONTENT);
addSwatches($("swatches"), MORE_SWATCHES, (seed) => update({ seed }));
APPS.forEach((app, i) => {
  const item = document.createElement("li");
  item.textContent = SITES[app].name;
  item.style.setProperty("--index", String(i + 1));
  $("supported").querySelector("ul")!.append(item);
});
addRipples("button, .switch");
const onChange = (id: string, change: (input: HTMLInputElement) => Partial<Settings>) => {
  const input = $<HTMLInputElement>(id);
  input.onchange = () => update(change(input));
};
onChange("seed", ({ value }) => ({ seed: value }));
onChange("force-dark", ({ checked }) => ({ forceDark: forAll(LIGHT_ONLY, checked) }));
onChange("tint-content", ({ checked }) => ({ tintContent: forAll(WITH_CONTENT, checked) }));
onChange("animations", ({ checked }) => ({ animations: checked }));
$("back").onclick = () => move(-1);
$("next").onclick = () => move(1);
dark.onchange = render;
loadSettings().then((stored) => {
  settings = stored;
  render();
});

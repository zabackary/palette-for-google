import { account } from "./account";
import { calendar } from "./calendar";
import { chat } from "./chat";
import { classroom } from "./classroom";
import { contacts } from "./contacts";
import { docs } from "./docs";
import { drive } from "./drive";
import { gemini } from "./gemini";
import { keep } from "./keep";
import { meet } from "./meet";
import { search } from "./search";
import { sheets } from "./sheets";
import type { Site } from "./site";
import { slides } from "./slides";
import { tasks } from "./tasks";
import { translate } from "./translate";
import { vids } from "./vids";

const sites = {
  drive, calendar, classroom, docs, sheets, slides, vids, tasks, chat, meet, contacts, account,
  translate, gemini, keep, search,
};
/** Saved settings refer to these keys, so renaming one resets it. */
export type App = keyof typeof sites;
export const SITES: Record<App, Site> = sites;
export const APPS = Object.keys(sites) as App[];
/** The apps that forcing a dark theme and matching content apply to. */
export const LIGHT_ONLY = APPS.filter((app) => SITES[app].lightOnly);
export const WITH_CONTENT = APPS.filter((app) => SITES[app].content);
export const forAll = (apps: App[], on: boolean): Partial<Record<App, boolean>> =>
  Object.fromEntries(apps.map((app) => [app, on]));

export function appForUrl(href: string): App | null {
  const url = new URL(href);
  return APPS.find((app) => SITES[app].owns(url)) ?? null;
}

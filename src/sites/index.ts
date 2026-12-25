import { account } from "./account";
import { bar } from "./bar";
import { calendar } from "./calendar";
import { chat } from "./chat";
import { classroom } from "./classroom";
import { contacts } from "./contacts";
import { docs } from "./docs";
import { drawings } from "./drawings";
import { drive } from "./drive";
import { editorHome } from "./editor-home";
import { gemini } from "./gemini";
import { gmail } from "./gmail";
import { keep } from "./keep";
import { meet } from "./meet";
import { search } from "./search";
import { sheets } from "./sheets";
import { type Embedder, type Site, isAt } from "./site";
import { slides } from "./slides";
import { tasks } from "./tasks";
import { translate } from "./translate";
import { vids } from "./vids";

const sites = {
  drive, calendar, classroom, docs, sheets, slides, drawings, vids, tasks, chat, meet, contacts, account,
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

const embedders = { gmail };
type EmbedderName = keyof typeof embedders;
const EMBEDDERS: Record<EmbedderName, Embedder> = embedders;
/** What can have frames in it that match its theme. */
export type Host = App | EmbedderName;
export const isApp = (host: unknown): host is App => APPS.includes(host as App);
export const isHost = (host: unknown): host is Host => isApp(host) || Object.keys(embedders).includes(host as string);

export function appForUrl(href: string): App | null {
  const url = new URL(href);
  return APPS.find((app) => isAt(SITES[app].at, url)) ?? null;
}

/** Sites that are no app. An address can be at one and still belong to an app, whose settings then apply. */
const INTERNAL = [editorHome, bar];

/** What themes an address, which can differ from the app it belongs to. */
export function siteForUrl(href: string): Site | null {
  const url = new URL(href);
  const internal = INTERNAL.find(({ at }) => isAt(at, url));
  if (internal) return internal;
  const app = appForUrl(href);
  return app && SITES[app];
}

export function embedderForUrl(href: string): EmbedderName | null {
  const url = new URL(href);
  return (Object.keys(embedders) as EmbedderName[]).find((name) => isAt(EMBEDDERS[name].at, url)) ?? null;
}

/** Whether an origin has several apps, or pages that are none, so that only the path can tell. */
export function isShared(origin: string): boolean {
  const { hostname } = new URL(origin);
  return APPS.some((app) => SITES[app].at.some(({ host, path }) => path && host === hostname));
}

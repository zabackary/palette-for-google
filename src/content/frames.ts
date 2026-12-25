import { type App, type Host, SITES, appForUrl, embedderForUrl, isApp, isHost, isShared, siteForUrl } from "../sites";

export const isTop = window === window.top;

/** Which app's settings apply on a page, and which page the theme should match. */
export interface Place {
  /** Null for the Google bar's menus in a page that is no app, such as Gmail. */
  app: App | null;
  host: Host;
}

export async function locate(): Promise<Place | null> {
  const own = appForUrl(location.href);
  if (isTop) return own && { app: own, host: own };
  const top = location.ancestorOrigins[location.ancestorOrigins.length - 1];
  if (!top?.startsWith("https://")) return null;
  const embedder = embedderForUrl(top);
  let place: Place;
  if (embedder && own) place = { app: own, host: embedder };
  else {
    // Of the frames that are no app, an embedder only has the Google bar's menus themed.
    if (embedder && !siteForUrl(location.href)) return null;
    // Asks even where the embedder is known, as Chat has pages on Gmail's origin.
    const host = isShared(top) ? await askTop(top) : (appForUrl(top) ?? embedder);
    if (!host) return null;
    const app = isApp(host) ? host : null;
    place = { app, host };
  }
  if (own && SITES[own].skipsFrame?.({ host: place.host, name: window.name })) return null;
  return place;
}

// A frame can only see the origin of its top page. The copy of this script there knows
// the full address, and says nothing if that is no app or embedder.
const QUESTION = "palette-for-google:which-app";

function askTop(origin: string): Promise<Host | null> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }) => resolve(isHost(data) ? data : null);
    window.top!.postMessage(QUESTION, origin, [port2]);
  });
}

export function answerFrames(host: Host) {
  addEventListener("message", (event) => {
    if (event.data !== QUESTION || !event.origin.endsWith(".google.com")) return;
    event.stopImmediatePropagation();
    event.ports[0]?.postMessage(host);
  });
}

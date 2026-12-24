import { APPS, type App, type Host, SITES, appForUrl, embedderForUrl, isShared } from "../sites";

export const isTop = window === window.top;

/** Which app's settings apply on a page, and which page the theme should match. */
export interface Place {
  app: App;
  host: Host;
}

export async function locate(): Promise<Place | null> {
  const own = appForUrl(location.href);
  if (isTop) return own && { app: own, host: own };
  const top = location.ancestorOrigins[location.ancestorOrigins.length - 1];
  if (!top?.startsWith("https://")) return null;
  const embedder = embedderForUrl(top);
  let place: Place | null;
  if (embedder) place = own && { app: own, host: embedder };
  else {
    const app = isShared(top) ? await askTop(top) : appForUrl(top);
    place = app && { app, host: app };
  }
  if (place && own && SITES[own].skipsFrame?.({ host: place.host, name: window.name })) return null;
  return place;
}

// A frame can only see the origin of its top page. The copy of this script there knows
// the full address, and says nothing if that is not themed.
const QUESTION = "palette-for-google:which-app";

function askTop(origin: string): Promise<App | null> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }) => resolve(APPS.includes(data) ? data : null);
    window.top!.postMessage(QUESTION, origin, [port2]);
  });
}

export function answerFrames(app: App) {
  addEventListener("message", (event) => {
    if (event.data !== QUESTION || !event.origin.endsWith(".google.com")) return;
    event.stopImmediatePropagation();
    event.ports[0]?.postMessage(app);
  });
}

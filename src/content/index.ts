import { appForUrl, embedderForUrl } from "../sites";
import { answerFrames, isTop, locate } from "./frames";
import { Page, reportOnly } from "./page";

locate().then((place) => {
  if (place) new Page(place).start();
});
if (isTop) {
  const app = appForUrl(location.href);
  const embedder = embedderForUrl(location.href);
  const host = app ?? embedder;
  if (host) answerFrames(host);
  if (!app && embedder) reportOnly(embedder);
}

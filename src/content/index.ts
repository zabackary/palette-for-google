import { appForUrl, embedderForUrl } from "../sites";
import { answerFrames, isTop, locate } from "./frames";
import { Page, reportOnly } from "./page";

locate().then((place) => {
  if (place) new Page(place).start();
});
if (isTop) {
  const app = appForUrl(location.href);
  const embedder = embedderForUrl(location.href);
  if (app) answerFrames(app);
  else if (embedder) reportOnly(embedder);
}

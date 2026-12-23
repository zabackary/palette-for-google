// Rebuilds on save, then asks the reload helper extension to reload the
// extension under test. Also reachable by hand:
//   curl -X POST localhost:8790/reload   rebuild and reload
//   curl localhost:8790/status           helper connection and last result
import { readFileSync, watch } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { build } from "./build.mjs";

const PORT = 8790;
// Only the themed apps, so that a reload never interrupts Gmail or Search.
const TABS = [
  "drive", "calendar", "classroom", "tasks", "chat", "meet", "contacts", "myaccount",
  "translate", "gemini", "keep",
].map((app) => `https://${app}.google.com/*`).concat("https://docs.google.com/document/*");
const root = fileURLToPath(new URL("..", import.meta.url));

let helper = null;
let last = null;
let waiting = [];

async function rebuildAndReload() {
  try {
    await build();
  } catch (error) {
    last = { ok: false, error: `Build failed: ${error.message}` };
    return last;
  }
  if (!helper) {
    last = { ok: false, error: "Built, but the reload helper is not connected." };
    return last;
  }
  const result = new Promise((resolve) => {
    waiting.push(resolve);
    setTimeout(() => resolve({ ok: false, error: "The helper did not answer in 15s." }), 15000);
  });
  const { name, version } = JSON.parse(readFileSync(`${root}/dist/manifest.json`, "utf8"));
  helper.send(JSON.stringify({ type: "reload", name, tabs: TABS }));
  last = { ...(await result), at: new Date().toISOString() };
  // Disabling and enabling reloads scripts, but Chrome keeps the old manifest.
  if (last.ok && last.version !== version) {
    last.ok = false;
    last.error = `Chrome still has manifest ${last.version}; click reload on chrome://extensions for ${version}.`;
  }
  return last;
}

// Web pages can reach localhost, so refuse anything a browser page sends from
// another origin, and any Host that is not ours.
function allowed(req, origins) {
  const host = req.headers.host;
  if (host !== `localhost:${PORT}` && host !== `127.0.0.1:${PORT}`) return false;
  return origins(req.headers.origin);
}

const server = createServer(async (req, res) => {
  if (!allowed(req, (o) => !o || o === `http://localhost:${PORT}`)) {
    res.writeHead(403).end();
    return;
  }
  const json = (body) => {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(body, null, 2) + "\n");
  };
  if (req.method === "POST" && req.url === "/reload") json(await rebuildAndReload());
  else if (req.method === "POST" && req.url === "/reload-helper") {
    helper?.send(JSON.stringify({ type: "reload-helper" }));
    json({ sent: !!helper });
  } else if (req.url === "/status") json({ helperConnected: !!helper, last });
  else {
    // Opening this page wakes a sleeping helper through its content script.
    res.writeHead(200, { "content-type": "text/html" });
    res.end("<!doctype html><title>Reload helper</title><p>Palette dev server is running.");
  }
});

const sockets = new WebSocketServer({
  server,
  verifyClient: ({ req }) => allowed(req, (o) => !!o?.startsWith("chrome-extension://")),
});
sockets.on("connection", (socket) => {
  helper = socket;
  console.log("Helper connected");
  socket.on("message", (data) => {
    const message = JSON.parse(data);
    if (message.type !== "result") return;
    console.log("Reload:", JSON.stringify(message.result));
    waiting.splice(0).forEach((resolve) => resolve(message.result));
  });
  socket.on("close", () => {
    if (helper === socket) helper = null;
  });
});

let timer;
for (const dir of ["src", "public"]) {
  watch(`${root}/${dir}`, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(rebuildAndReload, 150);
  });
}
await build();
server.listen(PORT, "127.0.0.1", () => console.log(`Watching; http://localhost:${PORT}`));

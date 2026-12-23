const SERVER = "ws://localhost:8790";
let socket = null;

function connect() {
  if (socket && socket.readyState <= WebSocket.OPEN) return;
  const ws = (socket = new WebSocket(SERVER));
  let ping;
  ws.onopen = () => {
    // Traffic inside Chrome's 30s idle limit keeps the service worker alive.
    ping = setInterval(() => ws.send('{"type":"ping"}'), 20000);
  };
  ws.onmessage = async ({ data }) => {
    const message = JSON.parse(data);
    // Picks up edits to the helper itself.
    if (message.type === "reload-helper") chrome.runtime.reload();
    if (message.type !== "reload") return;
    ws.send(JSON.stringify({ type: "result", result: await reload(message.name, message.tabs) }));
  };
  ws.onclose = () => {
    clearInterval(ping);
    if (socket === ws) socket = null;
  };
}

async function reload(name, patterns = []) {
  try {
    const self = chrome.runtime.id;
    const found = (await chrome.management.getAll()).find(
      (e) => e.name === name && e.installType === "development" && e.id !== self,
    );
    if (!found) return { ok: false, error: `No unpacked extension named "${name}".` };

    await chrome.management.setEnabled(found.id, false);
    await chrome.management.setEnabled(found.id, true);
    const after = await chrome.management.get(found.id);
    if (!after.enabled) {
      return { ok: false, error: `"${name}" stayed disabled (${after.disabledReason ?? "unknown"}). Check chrome://extensions.` };
    }
    const tabs = patterns.length ? await chrome.tabs.query({ url: patterns }) : [];
    await Promise.all(tabs.map((tab) => chrome.tabs.reload(tab.id)));
    return { ok: true, id: found.id, version: after.version, tabsReloaded: tabs.length };
  } catch (error) {
    return { ok: false, error: String(error) };
  }
}

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  connect();
  if (message.type !== "reload") return;
  reload(message.name, message.tabs).then(respond);
  return true;
});
chrome.alarms.create("connect", { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener(connect);
chrome.runtime.onStartup.addListener(connect);
chrome.runtime.onInstalled.addListener(connect);
connect();

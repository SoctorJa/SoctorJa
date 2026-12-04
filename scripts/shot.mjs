import { spawn } from "node:child_process";
import fs from "node:fs";

const [width, height, file, url, waitMs = "7000", scrollTop = "0"] = process.argv.slice(2);
const profile = `/tmp/chrome-shot-${width}`;
fs.rmSync(profile, { recursive: true, force: true });
const chrome = spawn(
  "google-chrome",
  [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--hide-scrollbars",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`,
    "about:blank",
  ],
  { stdio: ["ignore", "pipe", "pipe"] },
);

const port = await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error("chrome did not open a port")), 15000);
  const onData = (buf) => {
    const match = String(buf).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/);
    if (match) {
      clearTimeout(timer);
      resolve(match[1]);
    }
  };
  chrome.stderr.on("data", onData);
  chrome.stdout.on("data", onData);
});

const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((res) => res.json());
const page = list.find((target) => target.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve) => {
  ws.addEventListener("open", resolve, { once: true });
});

let seq = 0;
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout ${method}`)), 20000);
    const onMessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.id !== id) return;
      clearTimeout(timer);
      ws.removeEventListener("message", onMessage);
      if (data.error) reject(new Error(JSON.stringify(data.error)));
      else resolve(data.result);
    };
    ws.addEventListener("message", onMessage);
  });
}

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: Number(width),
  height: Number(height),
  deviceScaleFactor: 1,
  mobile: Number(width) < 500,
});
await send("Page.navigate", { url });
await new Promise((resolve) => setTimeout(resolve, Number(waitMs)));
const audit = await send("Runtime.evaluate", {
  expression: `(() => {
    const sels = ['.minis','.mid','.flow','.result','.tape','.log-panel','.trade','.chart-stage','.agents'];
    const box = (el) => {
      const b = el.getBoundingClientRect();
      return { x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.right), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) };
    };
    const nodes = sels.map((s) => ({ s, el: document.querySelector(s) })).filter((n) => n.el);
    const hits = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const A = box(a.el), B = box(b.el);
        const overlap = A.r > B.x + 2 && B.r > A.x + 2 && A.b > B.y + 2 && B.b > A.y + 2;
        if (overlap) hits.push(a.s + ' vs ' + b.s);
      }
    }
    const agents = document.querySelector('.agents');
    const cards = [...document.querySelectorAll('.agent')].slice(0, 2).map((el) => {
      const pill = el.querySelector('.pill');
      const eb = box(el), pb = pill ? box(pill) : null;
      return { name: el.querySelector('.name')?.textContent, card: eb, pill: pb, pillInside: pb ? pb.r <= eb.r + 1 && pb.x >= eb.x - 1 : false };
    });
    return JSON.stringify({
      hits,
      inner: [window.innerWidth, window.innerHeight],
      doc: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
      agentsScroll: agents ? [agents.scrollWidth, agents.clientWidth] : null,
      cards,
    });
  })()`,
  returnByValue: true,
});
console.log(audit.result.value);
if (Number(scrollTop) > 0) {
  await send("Runtime.evaluate", {
    expression: `document.querySelector('.body')?.scrollTo(0, ${Number(scrollTop)})`,
  });
  await new Promise((resolve) => setTimeout(resolve, 250));
}
const full = process.argv.includes("--full");
if (full) {
  await send("Runtime.evaluate", {
    expression: `(() => {
      document.documentElement.style.overflow = 'visible';
      document.body.style.overflow = 'visible';
      document.body.style.height = 'auto';
      for (const sel of ['.desk', '.window', '.body']) {
        const el = document.querySelector(sel);
        if (!el) continue;
        el.style.height = 'auto';
        el.style.maxHeight = 'none';
        el.style.overflow = 'visible';
      }
      const win = document.querySelector('.window');
      if (win) win.style.display = 'block';
    })()`,
  });
  await new Promise((resolve) => setTimeout(resolve, 200));
}
const shot = await send("Page.captureScreenshot", {
  format: "png",
  captureBeyondViewport: full,
});
fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
ws.close();
chrome.kill("SIGKILL");
console.log(`wrote ${file}`);

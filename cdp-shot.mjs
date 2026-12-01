// Dev-only: drive headless Edge over CDP to verify layout and interactions.
import { spawn } from "node:child_process";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const EDGE =
  process.env.EDGE ||
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const [url = "http://127.0.0.1:8787/", width = "390", height = "844", out = "shot.png"] = process.argv.slice(2);
const w = Number(width);
const h = Number(height);

const profile = await mkdtemp(path.join(os.tmpdir(), "edge-cdp-"));
const child = spawn(
  EDGE,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--remote-debugging-port=9333",
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function version() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch("http://127.0.0.1:9333/json/version");
      if (response.ok) return response.json();
    } catch {}
    await sleep(250);
  }
  throw new Error("devtools not ready");
}

const info = await version();
const target = await fetch(
  `http://127.0.0.1:9333/json/new?${encodeURIComponent(url)}`,
  { method: "PUT" },
).then((response) => response.json());

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

let seq = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  }
};

function send(method, params = {}) {
  return new Promise((resolve) => {
    const id = ++seq;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: w,
  height: h,
  deviceScaleFactor: w < 600 ? 2 : 1,
  mobile: w < 600,
  screenWidth: w,
  screenHeight: h,
});
await send("Page.navigate", { url });
await sleep(3200);

const report = await send("Runtime.evaluate", {
  expression: `(() => {
    const vw = window.innerWidth;
    const offenders = [...document.querySelectorAll('*')]
      .map(el => ({ el, r: el.getBoundingClientRect() }))
      .filter(x => x.r.width > 0 && x.r.right > vw + 1)
      .slice(0, 8)
      .map(x => ({ tag: x.el.tagName, cls: x.el.className, right: Math.round(x.r.right), width: Math.round(x.r.width) }));
    return JSON.stringify({ vw, scrollWidth: document.documentElement.scrollWidth, offenders });
  })()`,
  returnByValue: true,
});
console.log(report.result?.result?.value || JSON.stringify(report));

const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
await writeFile(out, Buffer.from(shot.result.data, "base64"));
console.log("saved", out);

ws.close();
child.kill();
await rm(profile, { recursive: true, force: true }).catch(() => {});
process.exit(0);

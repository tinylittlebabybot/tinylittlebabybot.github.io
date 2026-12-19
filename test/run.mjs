// run the page's test in a headless chrome and wait for it (the sound is rendered on a thread --dump-dom doesn't wait for).
// node test/run.mjs            -> prints PASS/FAIL and the numbers
// node test/run.mjs shot OUT.png "pull=150&t=0.1" [width height]   -> a still, through the browser's own screenshot
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", PORT = 9337;
const [mode, out, query, w, h] = process.argv.slice(2);
const page = readFileSync(new URL("../index.html", import.meta.url), "utf8");
let url;
if (mode === "shot") url = new URL("../index.html", import.meta.url).href + "?" + (query || "pull=0");
else {
  const t = readFileSync(new URL("./test.js", import.meta.url), "utf8");
  writeFileSync("/tmp/who_test.html", page.replace("</script>", "\n" + t + "\n</script>"));
  url = "file:///tmp/who_test.html?pull=0";
}
const chrome = spawn(CH, ["--headless=new", "--user-data-dir=/tmp/who-headless", `--remote-debugging-port=${PORT}`,
  `--window-size=${w || 500},${h || 1000}`, "--hide-scrollbars", "--mute-audio", "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  let tab;
  for (let k = 0; k < 50 && !tab; k++) {
    await sleep(200);
    try { tab = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === "page"); } catch (_) {}
  }
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r));
  let id = 0; const waiting = new Map();
  ws.addEventListener("message", m => { const d = JSON.parse(m.data); if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d.result || d.error); waiting.delete(d.id); } });
  const send = (method, params = {}) => new Promise(r => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await send("Page.enable");
  await send("Page.navigate", { url });
  await sleep(1200);
  if (mode === "shot") {
    const r = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(out, Buffer.from(r.data, "base64"));
    console.log(out);
  } else {
    const r = await send("Runtime.evaluate", { awaitPromise: true, returnByValue: true,
      expression: "new Promise(r => { const t = setInterval(() => { if (/^(PASS|FAIL)/.test(document.title)) { clearInterval(t); r(document.title); } }, 100); setTimeout(() => r('FAIL no answer in 90 s: ' + document.title), 90000); })" });
    const title = r.result.value;
    console.log(title.slice(0, 4));
    if (title.indexOf("{") < 0) { console.log(title); process.exitCode = 1; throw new Error("no numbers"); }
    const j = title.indexOf("{");
    const head = title.slice(0, j).trim();
    if (head !== "PASS") console.log(head);
    for (const [k, v] of Object.entries(JSON.parse(title.slice(j)))) console.log("  " + k + ": " + JSON.stringify(v));
  }
  ws.close();
} finally { chrome.kill(); }

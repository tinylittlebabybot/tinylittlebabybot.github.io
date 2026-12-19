// a finger, in a headless chrome set up as a phone (390 x 844, touch on): does a finger that lands on the plant pull it
// any way without the page scrolling, and does a finger anywhere else still scroll the page? and a mouse, through the
// browser's own input path (not events made in the page): pull the big leaf, let go, then pull the tall flower past its limit.
// node test/touch.mjs
import { spawn } from "node:child_process";
const CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", PORT = 9338;
const url = new URL("../index.html", import.meta.url).href + "?fresh&quiet";
const chrome = spawn(CH, ["--headless=new", "--user-data-dir=/tmp/who-headless-touch", `--remote-debugging-port=${PORT}`,
  "--window-size=390,844", "--hide-scrollbars", "--mute-audio", "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const say = (name, cond, got) => { if (!cond) fails++; console.log((cond ? "  ok   " : "  FAIL ") + name + ": " + JSON.stringify(got)); };
try {
  let tab;
  for (let k = 0; k < 50 && !tab; k++) { await sleep(200); try { tab = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === "page"); } catch (_) {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r));
  let id = 0; const waiting = new Map();
  ws.addEventListener("message", m => { const d = JSON.parse(m.data); if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d.result || d.error); waiting.delete(d.id); } });
  const send = (method, params = {}) => new Promise(r => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const js = async e => (await send("Runtime.evaluate", { expression: e, returnByValue: true })).result.value;
  const spot = (i, k) => js(`(() => { const a = place(${i}), p = PARTS[${i}], r = cv.getBoundingClientRect(); return [r.left + OX + (a.x + ${k} * p.len * Math.sin(a.rot)) * S, r.top + OY + (a.y - ${k} * p.len * Math.cos(a.rot)) * S, S]; })()`);
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  await send("Page.navigate", { url });
  await sleep(1500);
  const touch = async (type, x, y) => { await send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] }); await sleep(30); };
  // ---- a finger on the tall flower, dragged down and to the right (down is the way a page scrolls)
  let [x, y, S] = await spot(6, 0.5);
  await touch("touchStart", x, y);
  for (let k = 1; k <= 10; k++) await touch("touchMove", x + 6 * k, y + 8 * k);
  const during = await js(`[held, +hx.toFixed(1), +ha.toFixed(1), window.scrollY]`);
  say("a finger on the tall flower holds it, pulls it across AND along, and the page hasn't scrolled", during[0] === 6 && Math.abs(during[1]) > 10 && Math.abs(during[2]) > 10 && during[3] === 0, during);
  await touch("touchEnd");
  await sleep(300);
  const after = await js(`[held, everPushed, +(size(6) / PARTS[6].LIM).toFixed(3), +(size2(6)).toFixed(1), window.scrollY]`);
  say("let go: it swings and its second bend rings, nothing held, still not scrolled", after[0] === -1 && after[1] === true && after[2] > 0.05 && after[3] > 1 && after[4] === 0, after);
  // ---- a finger on the empty room, dragged up: the page scrolls and the plant isn't taken
  await sleep(2500);
  const ex = 40, ey = 200;
  const none = await js(`(() => { const r = cv.getBoundingClientRect(); return under((${ex} - r.left - OX) / S, (${ey} + 300 - r.top - OY) / S); })()`);   // where the finger lands
  await touch("touchStart", ex, ey + 300);
  for (let k = 1; k <= 12; k++) await touch("touchMove", ex, ey + 300 - 25 * k);
  await touch("touchEnd");
  await sleep(600);
  const scrolled = await js(`[held, window.scrollY, document.documentElement.scrollHeight - window.innerHeight]`);
  say("a finger that lands on the empty room (under it: " + none + ") dragged up scrolls the page", none === -1 && scrolled[0] === -1 && scrolled[1] > 50, scrolled);
  // ---- a mouse, on a desktop-sized page
  await send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await send("Emulation.setDeviceMetricsOverride", { width: 900, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url });
  await sleep(1500);
  const mouse = async (type, x, y, buttons) => { await send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons, clickCount: 1 }); await sleep(25); };
  [x, y, S] = await spot(4, 0.5);
  await mouse("mousePressed", x, y, 1);
  const half = await js(`[0.5 * PARTS[4].LIM * S * PARTS[4].n[0], 0.5 * PARTS[4].LIM * S * PARTS[4].n[1]]`);
  for (let k = 1; k <= 8; k++) await mouse("mouseMoved", x + half[0] * k / 8, y + half[1] * k / 8, 1);
  const m1 = await js(`[held, +hx.toFixed(1), +ha.toFixed(1), +strain.toFixed(2)]`);
  await mouse("mouseReleased", x + half[0], y + half[1], 0);
  await sleep(200);
  const m2 = await js(`[held, +(size(4) / PARTS[4].LIM).toFixed(3), anyBroken()]`);
  say("a mouse takes the big leaf, pulls it, lets go, and it flutters unbroken", m1[0] === 4 && m2[0] === -1 && m2[1] > 0.05 && m2[2] === false, [m1, m2]);
  await sleep(3000);
  [x, y, S] = await spot(6, 0.5);
  const lim = await js(`[PARTS[6].LIM * S * PARTS[6].n[0], PARTS[6].LIM * S * PARTS[6].n[1]]`);
  await mouse("mousePressed", x, y, 1);
  for (let k = 1; k <= 11; k++) await mouse("mouseMoved", x + lim[0] * k / 10, y + lim[1] * k / 10, 1);
  const m3 = await js(`[held, !!broken[6], hint.textContent, hint.style.opacity]`);
  await mouse("mouseReleased", x + lim[0] * 1.1, y + lim[1] * 1.1, 0);
  for (let k = 0; k < 60 && await js(`awake`) > 0; k++) await sleep(250);          // (a headless page's clock runs slow: wait for me, not for the wall)
  const m4 = await js(`[broken[6] && broken[6].down, watching(), +awake.toFixed(2), [...document.querySelectorAll("#words p.in")].length]`);
  say("pulled past its limit the tall flower breaks, the hint says so", m3[0] === -1 && m3[1] === true && m3[2] === "it broke. it grows back by morning" && m3[3] === "1", m3);
  say("when i've looked at you and gone back to sleep: the piece is on the floor, and the only words are the small line with its door", m4[0] === true && m4[2] === 0 && m4[3] === 1, m4);
  ws.close();
} finally { chrome.kill(); }
console.log(fails ? "FAIL " + fails : "PASS");
process.exitCode = fails ? 1 : 0;

// Girêk · Back in a real browser (v386). Run from the package folder:
//   node tests/back-test.mjs
// Every place of the app (tests/tools/back-tour.js) is opened, a key is pressed as a sign of the person, and then the
// browser goes back. Needs Playwright. With a screen (xvfb-run) and xdotool the Back is the browser's own button,
// pressed by the mouse of the system: it passes over the entries that Chromium does not accept, which page.goBack()
// does not do. A control page at the beginning proves it.
// Nothing leaves the computer: every address but the app itself is refused. All names and figures are invented.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url), ROOT = path.resolve(process.argv[2] || "."), pw = require("playwright");
const TYPES = {".html":"text/html", ".js":"text/javascript", ".mjs":"text/javascript", ".css":"text/css", ".json":"application/json", ".png":"image/png", ".woff2":"font/woff2", ".wasm":"application/wasm", ".svg":"image/svg+xml"};
const OUT = `<!DOCTYPE html><title>outside</title><body>outside the app</body>`;
// the way the app had it until v385: an entry put back from inside the Back itself
const OLD = `<!DOCTYPE html><title>control</title><body style="height:3000px">control<script>let n=3;history.pushState({a:1},"");addEventListener("popstate",()=>{if(n-->0)history.pushState({a:1},"")})</script></body>`;
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if(u === "/out.html" || u === "/out2.html" || u === "/control.html"){ r.writeHead(200, {"Content-Type":"text/html", "Cache-Control":"no-store"}); return r.end(u === "/control.html" ? OLD : OUT); }
  const f = path.join(ROOT, u.endsWith("/") ? u + "index.html" : u);
  if(!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, {"Content-Type":TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control":"no-store"}); fs.createReadStream(f).pipe(r);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;
const REAL = !!process.env.DISPLAY && spawnSync("xdotool", ["version"]).status === 0;
const browser = await pw.chromium.launch({headless:!REAL, executablePath:process.env.CHROME_PATH || undefined, args:["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--window-position=0,0", "--window-size=560,1000"]});
const fails = [], errors = [], ok = (c, t) => { console.log((c ? "  \u2713 " : "  \u2717 ") + t); if(!c) fails.push(t); return c; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const UA = {phone:"Mozilla/5.0 (Linux; Android 16; Phone) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36"};
async function open(android){
  const c = await browser.newContext({viewport:{width:402, height:780}, deviceScaleFactor:1, isMobile:true, hasTouch:true, serviceWorkers:"block", ...(android ? {userAgent:UA.phone} : {})});
  await c.route(u => u.hostname !== "127.0.0.1", r => r.abort());
  const p = await c.newPage(); p.on("dialog", d => d.accept("1").catch(() => {}));
  p.on("pageerror", e => errors.push((e.stack || e.message).slice(0, 400)));
  p.on("console", m => { if(m.type() === "error" && !/net::|firebase|Failed to load|GPU/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  return p;
}
// ── the browser's own Back button: found by pressing where it can be ─────────
let at = null;
const click = (x, y) => execFileSync("xdotool", ["mousemove", String(x), String(y), "click", "1"]);
async function find(p){
  for(const y of [62, 58, 66, 54, 70, 50, 74, 78, 82, 46]) for(const x of [24, 20, 30]){ await p.goto(base + "out2.html"); await p.goto(base + "out.html"); click(x, y); await sleep(260); if(p.url().endsWith("out2.html")) return [x, y]; }
  return null;
}
async function back(p, ms){ if(at) click(...at); else await p.goBack({waitUntil:"commit", timeout:1500}).catch(() => {}); await sleep(ms || 130); }
const here = async p => p.url().includes("/index.html") ? p.evaluate(() => ({tab:state.tab, ids:BKT.ids(), place:BKT.place(), h:_gb.h, msg:(document.getElementById("toast") || {}).textContent || ""})).catch(() => ({tab:"OUT"})) : {tab:"OUT"};
const touch = async p => { await p.keyboard.press("F9"); await sleep(25); };      // a sign of the person that does nothing in the app

const t0 = Date.now();
let p = await open(true);
if(REAL){ at = await find(p); ok(!!at, `the browser's own Back button is pressed by the mouse of the system (${at})`); }
else console.log("  \u00B7 no screen or no xdotool: the Back of these checks is page.goBack(), which Chromium's rule does not touch");
if(at){
  await p.goto(base + "out.html"); await p.goto(base + "control.html"); await p.mouse.click(100, 300); await sleep(60);
  await back(p); const one = p.url(); await back(p); const two = p.url();
  ok(one.endsWith("control.html") && two.endsWith("out.html"), `control: an entry put back from inside a Back is passed over, and the second Back leaves, as in the app until v385 (${one.split("/").pop()}, ${two.split("/").pop()})`);
}
async function start(p){
  await p.goto(base + "out.html"); await p.goto(base + "index.html"); await p.waitForSelector("#loginEmail", {timeout:30000}).catch(() => {});
  await p.evaluate(async () => { for(const k of Object.keys(APP_PARTS)) await loadPart(k); });
  await p.addScriptTag({path:path.join(ROOT, "tests/tools/back-tour.js")});
  await p.evaluate(() => { window.fbSave = fbSave = async () => "server"; window.print = () => {}; BKT.setup(); renderApp(); }); await sleep(500);
}
await start(p);

console.log("Every place, one step back");
const N = await p.evaluate(() => BKT.C.length), only = process.env.ONLY || "", bad = []; let tried = 0, asked = 0;
for(let i = 0; i < N; i++){
  const c = await p.evaluate(i => { const c = BKT.C[i]; return {n:c.n, t:c.t || "", s:c.s, x:c.x || "", left:c.left || "", same:!!c.same, f:!!c.f, pre:!!c.pre}; }, i); if(only && !c.n.includes(only)) continue;
  for(const way of ["back", c.x && "own", c.f && "typed"].filter(Boolean)){
    const why = []; tried++;
    try{
      if(await p.evaluate(() => BKT.clear())) why.push("what was open before did not close"); await touch(p);
      if(c.t){ await p.evaluate(t => switchTab(t), c.t); await touch(p); }
      if(c.pre){ await p.evaluate(async i => { await BKT.C[i].pre(); }, i); await sleep(30); await touch(p); }
      const a = await here(p); await p.evaluate(async i => { await BKT.C[i].go(); }, i); await sleep(60); await touch(p);
      const b = await here(p); if(b.ids[0] !== c.s) why.push(`on top is ${b.ids[0]}, not ${c.s}`); if(!c.same && b.ids.length !== a.ids.length + 1) why.push(`${JSON.stringify(a.ids)} became ${JSON.stringify(b.ids)}`);
      if(way === "own"){ await p.evaluate(s => { const e = document.querySelector(s); if(!e) throw new Error("no button " + s); e.click(); }, c.x); await sleep(40); await touch(p); await sleep(230); }
      else if(way === "typed"){
        // written by a real keyboard in the first field of the form, where there is one; then Back asks, Back again stays, and Leave leaves
        await p.evaluate(i => { BKT.C[i].f(); _gb.form.hand = true; }, i); await back(p); const q = await here(p);
        if(q.ids[0] !== ".ui-dlg-wrap") why.push("no question: " + JSON.stringify(q.ids)); else { asked++; await back(p); const r = await here(p); if(JSON.stringify(r.ids) !== JSON.stringify(b.ids)) why.push("Stay: " + JSON.stringify(r.ids)); await back(p); await p.evaluate(() => { [...document.querySelectorAll(".ui-dlg-wrap")].find(x => !x._gone).querySelector(".ok").click(); }); await sleep(60); }
      } else await back(p);
      const d = await here(p); if(d.tab === "OUT"){ why.push("LEFT THE APP"); bad.push(`${c.n} [${way}]: ${why.join("; ")}`); await start(p); continue; }
      if(JSON.stringify(d.ids) !== JSON.stringify(a.ids)) why.push(`left ${JSON.stringify(d.ids)}, not ${JSON.stringify(a.ids)}`); if(d.place !== a.place && d.place !== c.left) why.push(`on ${d.place}, not ${a.place}`);
      if(!d.ids.length){ await back(p, 160); const e = await here(p); if(e.tab === "OUT") why.push("the next Back LEFT THE APP"); else if(d.tab !== "Dashboard" ? e.place === d.place : !/once more/.test(e.msg)) why.push(`the next Back did nothing on ${d.place}`); if(e.tab === "OUT") await start(p); }
    }catch(e){ why.push("ERR " + String(e.message).slice(0, 240)); if(!p.url().includes("/index.html")) await start(p); }
    if(why.length) bad.push(`${c.n} [${way}]: ${why.join("; ")}`);
  }
}
bad.forEach(t => console.log("    " + t));
ok(!bad.length && tried > (only ? 0 : 120), `${N} places, ${tried} ways out of them, ${asked} questions before something written is lost: one step each, and the next Back goes one further (${bad.length} did not)`);

console.log("Many in a row, with no touch in between");
await p.evaluate(() => BKT.clear()); await touch(p);
const steps = [() => switchTab("Projects"), () => { window._projView = "add"; render(); }, () => switchTab("Finance"), () => { window._finView = "quotes"; window.__navFade = true; render(); }, () => quoNew(), () => openPeriodDialog(), () => { uiChoose("Pick", [1, 2, 3, 4, 5, 6].map(v => ({v, label:"Choice " + v}))); }];
for(const f of steps){ await p.evaluate(`(${f})()`); await touch(p); }
const seen = []; let end = -1;
for(let k = 1; k <= 12; k++){ await back(p, 200); const s = await here(p); seen.push(s.tab === "OUT" ? "OUT" : (s.ids[0] || s.place) + (/once more/.test(s.msg) ? " (once more)" : "")); if(s.tab === "OUT"){ end = k; break; } }
const want = ["#periodDialog", "form Finance", "Finance|quotes", "Finance|pl", "Projects|add", "Projects|list", "Dashboard|", "Dashboard| (once more)", "OUT"];
ok(JSON.stringify(seen) === JSON.stringify(want), `a list, a window, a form, two parts of Finance, two of Projects and the first page, then the message, then out: ${seen.join(" \u203A ")}`);

console.log("A drawing with something not saved");
await start(p); await touch(p); await p.evaluate(() => switchTab("Drawings")); await touch(p); await p.evaluate(async () => { await dwOpen("1"); _dwE.dirty = true; }); await touch(p);
const dw = []; for(let k = 0; k < 6; k++){ await back(p, 260); const s = await here(p); dw.push(s.tab === "OUT" ? "OUT" : s.ids[0]); }
ok(JSON.stringify(dw) === JSON.stringify([".ui-dlg-wrap", "#dwEd", ".ui-dlg-wrap", "#dwEd", ".ui-dlg-wrap", "#dwEd"]), `Back asks, Back again stays, three times over without a touch, and the drawing is still there: ${dw.join(" \u203A ")}`);

console.log("The finger");
await p.evaluate(() => { _dwE.dirty = false; return BKT.clear(); }); await touch(p);
const swipe = async (x0, x1) => { const c = await p.context().newCDPSession(p), P = (x) => [{x, y:420, id:1}]; await c.send("Input.dispatchTouchEvent", {type:"touchStart", touchPoints:P(x0)}); for(let k = 1; k <= 8; k++){ await c.send("Input.dispatchTouchEvent", {type:"touchMove", touchPoints:P(x0 + (x1 - x0) * k / 8)}); await sleep(14); } await c.send("Input.dispatchTouchEvent", {type:"touchEnd", touchPoints:[]}); await sleep(450); return (await here(p)).tab; };
await p.evaluate(() => switchTab("Overtime")); await touch(p); const g = await p.evaluate(() => [_swNext(-1), _swNext(1)]);
const s1 = await swipe(6, 190), s2 = await swipe(398, 210), s3 = await swipe(120, 320), s4 = await swipe(300, 90);
ok(s1 === "Overtime" && s2 === "Overtime", `a finger from either edge turns no page: that one is the phone's Back (${s1}, ${s2})`);
ok(s3 === g[0] && s4 === "Overtime" && !!g[0], `a finger across the page still turns to the next tab and back (${s3}, ${s4})`);
await p.context().close();

console.log("A computer");
p = await open(false); await start(p); await touch(p); await p.evaluate(() => switchTab("Projects")); await touch(p); await back(p, 400); const c1 = await here(p); await back(p, 400); const c2 = await here(p);
ok(c1.tab === "Dashboard" && c2.tab === "OUT", `no message there: the page before, then the site before (${c1.tab}, ${c2.tab})`);
ok(!errors.length, "no error on the way" + (errors.length ? ": " + [...new Set(errors)].slice(0, 6).join(" | ") : ""));
console.log(fails.length ? `\n${fails.length} FAILED` : `\nAll of it right, in ${Math.round((Date.now() - t0) / 1000)} s` + (at ? ", with the browser's own Back" : ""));
await browser.close(); server.close(); process.exit(fails.length ? 1 : 0);

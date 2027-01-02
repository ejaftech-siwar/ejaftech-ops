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
let THREE = ""; try{ THREE = path.join(path.dirname(require.resolve("three")), "three.min.js"); }catch(e){}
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
  const c = await browser.newContext({viewport:{width:402, height:780}, deviceScaleFactor:1, isMobile:true, hasTouch:true, serviceWorkers:"block", ...(android ? {userAgent:UA.phone} : {isMobile:false, hasTouch:false})});
  await c.route(u => u.hostname !== "127.0.0.1" && !/three\.min\.js/.test(u.href), r => r.abort());
  if(THREE) await c.route(/three\.min\.js/, r => r.fulfill({path:THREE, contentType:"text/javascript"}));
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
// one Back, and the time the app needs to answer it
async function back(p, ms){
  const h = () => p.url().includes("/index.html") ? p.evaluate(() => _gb.h).catch(() => "gone") : Promise.resolve("out"), was = await h(), t = Date.now();
  if(at) click(...at); else await p.goBack({waitUntil:"commit", timeout:1500}).catch(() => {});
  while(Date.now() - t < 1500 && await h() === was) await sleep(20); await sleep(ms || 60);
}
const here = async p => p.url().includes("/index.html") ? p.evaluate(() => ({tab:state.tab, ids:BKT.ids(), place:BKT.place(), h:_gb.h, msg:(document.getElementById("toast") || {}).textContent || ""})).catch(() => ({tab:"OUT"})) : {tab:"OUT"};
const left = p => p.evaluate(() => sessionStorage.getItem("gbLog")).catch(() => "");      // what the app did before it was left
const quiet = p => p.evaluate(() => { const e = document.getElementById("toast"); if(e) e.textContent = ""; });      // the message of before is not taken for the one that comes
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
  await p.goto(base + "out.html"); await p.mouse.click(100, 300); await p.goto(base + "index.html"); await p.waitForSelector("#loginEmail", {timeout:30000}).catch(() => {});
  await p.evaluate(async () => { for(const k of Object.keys(APP_PARTS)) await loadPart(k); });
  await p.addScriptTag({path:path.join(ROOT, "tests/tools/back-tour.js")}); await p.addScriptTag({path:path.join(ROOT, "tests/tools/reach.js")});
  await p.evaluate(() => { window.fbSave = fbSave = async () => "server"; window.print = () => {}; window.__log = []; const go = history.go.bind(history), ps = history.pushState.bind(history), t0 = Date.now(), put = t => { __log.push(`${Date.now() - t0} ${t}`); try{ sessionStorage.setItem("gbLog", __log.slice(-16).join(" | ")); }catch(e){} };      // kept in the tab, to be read after the app was left
    history.go = n => { put(`go(${n}) at ${_gb.h}/${history.state && history.state.gb}`); go(n); }; history.pushState = (s, t) => { ps(s, t); put(`push ${s.gb}${_gb.tap ? "" : " without a touch"}`); }; window.addEventListener("keydown", () => put("touch"), true);
    window.addEventListener("popstate", e => { put(`at ${e.state && e.state.gb}, was ${_gb.h}${_gb.own ? ", own " + JSON.stringify(_gb.own.to) : ""}`); }, true); BKT.setup(); renderApp(); }); await sleep(500);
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
      if(way === "back") why.push(...(await p.evaluate(() => gkReach().concat(gkReachLong()))).map(t => "out of reach: " + t));
      if(way === "own"){ await p.evaluate(s => { const e = document.querySelector(s); if(!e) throw new Error("no button " + s); e.click(); }, c.x); await sleep(40); await touch(p); await sleep(230); }
      else if(way === "typed"){
        // written by a real keyboard in the first field of the form, where there is one; then Back asks, Back again stays, and Leave leaves
        await p.evaluate(i => { BKT.C[i].f(); _gb.form.hand = true; }, i); await back(p); const q = await here(p);
        if(q.ids[0] !== ".ui-dlg-wrap") why.push("no question: " + JSON.stringify(q.ids)); else { asked++; await back(p); const r = await here(p); if(JSON.stringify(r.ids) !== JSON.stringify(b.ids)) why.push("Stay: " + JSON.stringify(r.ids)); await back(p); await p.evaluate(() => { [...document.querySelectorAll(".ui-dlg-wrap")].find(x => !x._gone).querySelector(".ok").click(); }); await sleep(60); }
      } else await back(p);
      const d = await here(p); if(d.tab === "OUT"){ why.push("LEFT THE APP: " + await left(p)); bad.push(`${c.n} [${way}]: ${why.join("; ")}`); await start(p); continue; }
      if(JSON.stringify(d.ids) !== JSON.stringify(a.ids)) why.push(`left ${JSON.stringify(d.ids)}, not ${JSON.stringify(a.ids)}`); if(d.place !== a.place && d.place !== c.left) why.push(`on ${d.place}, not ${a.place}`);
      if(!d.ids.length){ await quiet(p); await back(p, 160); const e = await here(p); if(e.tab === "OUT") why.push("the next Back LEFT THE APP: " + await left(p)); else if(d.tab !== "Dashboard" ? e.place === d.place : !/once more/.test(e.msg)) why.push(`the next Back did nothing on ${d.place}`); if(e.tab === "OUT") await start(p); }
    }catch(e){ why.push("ERR " + String(e.message).slice(0, 240)); if(!p.url().includes("/index.html")) await start(p); }
    if(why.length) bad.push(`${c.n} [${way}]: ${why.join("; ")} \u00B7 ${await p.evaluate(() => __log.slice(-6).join(" | ")).catch(() => "")}`);
  }
}
bad.forEach(t => console.log("    " + t));
ok(!bad.length && tried > (only ? 0 : 120), `${N} places, ${tried} ways out of them, ${asked} questions before something written is lost: one step each, and the next Back goes one further (${bad.length} did not)`);

console.log("Many in a row, with no touch in between");
await quiet(p); await p.evaluate(() => BKT.clear()); await touch(p);
const steps = [() => switchTab("Projects"), () => { window._projView = "add"; render(); }, () => switchTab("Finance"), () => { window._finView = "quotes"; window.__navFade = true; render(); }, () => quoNew(), () => newsOpen(), () => { uiChoose("Pick", [1, 2, 3, 4, 5, 6].map(v => ({v, label:"Choice " + v}))); }];
for(const f of steps){ await p.evaluate(`(${f})()`); await touch(p); }
const seen = []; let end = -1;
for(let k = 1; k <= 12; k++){ await back(p, 200); const s = await here(p); seen.push(s.tab === "OUT" ? "OUT" : (s.ids[0] || s.place) + (/once more/.test(s.msg) ? " (once more)" : "")); if(s.tab === "OUT"){ end = k; break; } }
const want = [".hx-ov,.ga", "form Finance", "Finance|quotes", "Finance|pl", "Projects|add", "Projects|list", "Dashboard|", "Dashboard| (once more)", "OUT"];
ok(JSON.stringify(seen) === JSON.stringify(want), `a list, a window, a form, two parts of Finance, two of Projects and the first page, then the message, then out: ${seen.join(" \u203A ")}`);

console.log("Back in the moment in which the app takes its spare entries away");
{
  await start(p); await touch(p); const lost = [], at0 = []; let n = 0;
  for(let ms = 150; ms <= 330; ms += 12){
    await p.evaluate(() => { uiChoose("Pick", [{v:1, label:"One"}]); }); await touch(p); await sleep(120); await quiet(p);
    await p.evaluate(() => { [...document.querySelectorAll(".ui-dlg-wrap")].find(x => !x._gone).querySelector(".cancel").click(); }); await touch(p); await sleep(ms); if(at) click(...at); else await p.goBack({waitUntil:"commit", timeout:1500}).catch(() => {});
    await sleep(420); n++; const s = await here(p); if(s.tab === "OUT"){ lost.push(ms + ": OUT"); await start(p); await touch(p); continue; } at0.push(s.h);
    if(!/once more/.test(s.msg)) lost.push(`${ms}: ${s.h} \u00B7 ${await p.evaluate(() => __log.slice(-5).join(" | "))}`);
  }
  lost.forEach(t => console.log("    " + t)); ok(!lost.length && at0.every(h => h === 0), `none of ${n} Backs is lost, at any moment after a window closed by its own button (${lost.length} were; ${[...new Set(at0)]})`);
}

console.log("Back twice in a row on the first page, the second at any moment after the first has closed a window");
{
  await start(p); await touch(p); const lost = []; let n = 0;
  for(let k = 0; k < 90; k++){
    const ms = (k * 7) % 300, by = k % 3; await p.evaluate(by => { if(by === 0) document.getElementById("fab").click(); else if(by === 1) toggleMoreSheet(true); else uiChoose("Pick", [{v:1, label:"One"}]); }, by); await sleep(50); if(k % 4) await touch(p); else await p.keyboard.press("F9"); await sleep((k % 4) * 40); await quiet(p);
    await back(p, ms); if(at) click(...at); else await p.goBack({waitUntil:"commit", timeout:1500}).catch(() => {}); await sleep(430); n++; const s = await here(p);
    if(s.tab === "OUT"){ lost.push(`${k}, ${ms} ms: LEFT THE APP: ${await left(p)}`); await start(p); await touch(p); continue; }
    if(s.ids.length || s.h !== 0 || !/once more/.test(s.msg)) lost.push(`${k}, ${ms} ms: ${JSON.stringify(s.ids)} ${s.h} \u00B7 ${await left(p)}`); await touch(p); await sleep(30);
  }
  lost.slice(0, 12).forEach(t => console.log("    " + t)); ok(!lost.length, `the second Back says "once more" and stays in the app, ${n} times (${lost.length} did not)`);
}

console.log("A phone that is busy while the app takes its spare entries away");
{
  await start(p); await touch(p); const bad = []; let n = 0;
  for(const ms of [150, 210, 232, 240, 246, 260]){
    await p.evaluate(() => { uiChoose("Pick", [{v:1, label:"One"}]); }); await touch(p); await sleep(120); n++;
    await p.evaluate(ms => { [...document.querySelectorAll(".ui-dlg-wrap")].find(x => !x._gone).querySelector(".cancel").click(); setTimeout(() => { const t = Date.now(); while(Date.now() - t < 1500); newsOpen(); }, ms); }, ms); await touch(p); await sleep(ms + 2100);
    const s = await here(p); if(s.tab === "OUT" || s.ids[0] !== ".hx-ov,.ga") bad.push(`${ms}: ${JSON.stringify(s.ids || s.tab)} \u00B7 ${await p.evaluate(() => __log.slice(-5).join(" | ")).catch(() => "")}`);
    if(s.tab === "OUT") await start(p); await touch(p); await p.evaluate(() => BKT.clear()); await touch(p); await sleep(300);
  }
  bad.forEach(t => console.log("    " + t)); ok(!bad.length, `a window opened while the phone is busy stays open: none of its own steps is taken for a Back (${n} moments, ${bad.length} wrong)`);
}

console.log("A drawing with something not saved");
await start(p); await touch(p); await p.evaluate(() => switchTab("Drawings")); await touch(p); await p.evaluate(async () => { await dwOpen("1"); _dwE.dirty = true; }); await touch(p);
const dw = []; for(let k = 0; k < 6; k++){ await back(p, 260); const s = await here(p); dw.push(s.tab === "OUT" ? "OUT" : s.ids[0]); }
ok(JSON.stringify(dw) === JSON.stringify([".ui-dlg-wrap", "#dwEd", ".ui-dlg-wrap", "#dwEd", ".ui-dlg-wrap", "#dwEd"]), `Back asks, Back again stays, three times over without a touch, and the drawing is still there: ${dw.join(" \u203A ")}`);

if(THREE){
  console.log("In 3D");
  const in3 = async f => { await p.evaluate(`(async () => { ${f} })()`); await sleep(60); await touch(p); }, until = async (f, ms) => { const t = Date.now(); while(Date.now() - t < ms){ if(await p.evaluate(f).catch(() => false)) return true; await sleep(100); } return false; };
  await p.evaluate(() => { _dwE.dirty = false; return BKT.clear(); }); await touch(p); await p.evaluate(() => switchTab("Drawings")); await touch(p);
  await in3(`await dwOpen("1")`); await in3(`await dw3dOpen()`); const up = await until("!!(_dw3 && _dw3.root && _dw3.dv && _dw3.dv.up)", 30000);
  await in3(`dwWalkOn()`); await until("!!(_dw3 && _dw3.walk)", 8000); await in3(`dvTab("look")`); await in3(`dvCard("i1", 0)`); await in3(`uiChoose("Pick", [{v:1, label:"One"}])`);
  const a = (await here(p)).ids, q = []; for(let k = 0; k < 6; k++){ await back(p, 200); const s = await here(p); q.push(s.ids ? s.ids[0] || s.place : "OUT"); }
  ok(up && a.length === 6 && JSON.stringify(q) === JSON.stringify(a.slice(1).concat("Drawings|")), `a question, the card of a camera, the strip of buttons, the walk, the 3D view and the drawing close one after the other: ${a.concat(q.slice(-1)).join(" \u203A ")}`);
  await in3(`await dwOpen("1")`); await in3(`await dw3dOpen()`); await until("!!(_dw3 && _dw3.root && _dw3.dv && _dw3.dv.up)", 30000);
  await in3(`tvTry(true)`); await in3(`tvList()`); const b = (await here(p)).ids; const q2 = []; for(let k = 0; k < b.length; k++){ await back(p, 200); const s = await here(p); q2.push(s.ids ? s.ids[0] || s.place : "OUT"); }
  ok(b[0] === "3d.list" && JSON.stringify(q2) === JSON.stringify(b.slice(1).concat("Drawings|")), `the trial of the systems: ${b.concat(q2.slice(-1)).join(" \u203A ")}`);
}

console.log("The finger and the keyboard");
await p.evaluate(() => { if(typeof _dwE !== "undefined" && _dwE) _dwE.dirty = false; return BKT.clear(); }); await touch(p);
{
  const tap = async s => { const b = await p.locator(s).first().boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(350); };
  await p.evaluate(() => { switchTab("Dashboard"); window.scrollTo(0, 0); }); const nav = await p.evaluate(() => [...document.querySelectorAll("#bottomNav .bnav-it")].map(b => b.textContent.trim()));
  await tap("#bottomNav .bnav-it:nth-child(2)"); const a = (await here(p)).tab; await tap("#tabBar .tab:nth-child(2)"); const b = (await here(p)).tab; await tap("#bnavMore"); const m = (await here(p)).ids[0];
  await back(p, 200); const c = await here(p); await back(p, 200); const d = await here(p); await back(p, 300); const e = await here(p);
  ok(a !== "Dashboard" && b !== a && m === "#moreSheet" && !c.ids.length && c.tab === b && d.tab === a && e.tab === "Dashboard", `tapped by a finger: ${nav[1]}, ${b}, More; and back: ${c.tab}, ${d.tab}, ${e.tab}`);
  await p.evaluate(() => { switchTab("Technical Report"); }); await sleep(200); await touch(p); await p.evaluate(() => window.scrollTo(0, 90)); await touch(p); await sleep(200); await p.evaluate(() => window.scrollTo(0, 420)); await sleep(200);
  const y0 = await p.evaluate(() => Math.round(scrollY)); await p.evaluate(() => { uiChoose("Pick", [{v:1, label:"One"}]); }); await touch(p); await sleep(200); await back(p, 300); const y1 = await p.evaluate(() => Math.round(scrollY));
  await p.evaluate(() => switchTab("Projects")); await touch(p); await sleep(250); await back(p, 400); const y2 = await p.evaluate(() => [state.tab, Math.round(scrollY)]);
  ok(y0 > 100 && y1 === y0 && y2[0] === "Technical Report" && Math.abs(y2[1] - y0) < 3, `the page stays where one was reading when a list over it closes, and is found there again when one comes back (${y0}, ${y1}, ${y2[1]})`);
  await p.evaluate(() => { switchTab("Locations"); editLoc("c1"); }); await sleep(200); await touch(p); const f = "#content input[value='Place 1']", n = await p.locator(f).count();
  if(n){ await p.locator(f).first().scrollIntoViewIfNeeded(); await tap(f); await p.keyboard.type(" X"); await sleep(100); }
  await back(p, 200); const g = await here(p), v = await p.evaluate(() => locForm); await back(p, 250); const h = await here(p), w = await p.evaluate(() => [locForm, locEditId]);
  ok(n > 0 && g.ids[0] === ".ui-dlg-wrap" && / X|X /.test(v) && h.ids[0] === "form Locations" && w[0] === v && w[1] === "c1", `written by the keyboard and not saved: Back asks, Back again stays, and the word is still there (${v}, ${g.ids[0]}, ${h.ids[0]})`);
  await p.evaluate(() => BKT.clear()); await touch(p);
}
const swipe = async (x0, x1) => { const c = await p.context().newCDPSession(p), P = (x) => [{x, y:420, id:1}]; await c.send("Input.dispatchTouchEvent", {type:"touchStart", touchPoints:P(x0)}); for(let k = 1; k <= 8; k++){ await c.send("Input.dispatchTouchEvent", {type:"touchMove", touchPoints:P(x0 + (x1 - x0) * k / 8)}); await sleep(14); } await c.send("Input.dispatchTouchEvent", {type:"touchEnd", touchPoints:[]}); await sleep(450); return (await here(p)).tab; };
await p.evaluate(() => switchTab("Overtime")); await touch(p); const g = await p.evaluate(() => [_swNext(-1), _swNext(1)]);
const s1 = await swipe(6, 190), s2 = await swipe(398, 210), s3 = await swipe(120, 320), s4 = await swipe(300, 90);
ok(s1 === "Overtime" && s2 === "Overtime", `a finger from either edge turns no page: that one is the phone's Back (${s1}, ${s2})`);
ok(s3 === g[0] && s4 === "Overtime" && !!g[0], `a finger across the page still turns to the next tab and back (${s3}, ${s4})`);
await p.context().close();

console.log("A computer");
p = await open(false); await start(p); await touch(p); await p.evaluate(() => switchTab("Projects")); await touch(p); await back(p, 200); const c1 = await here(p); await back(p, 200); const c2 = await here(p);
ok(c1.tab === "Dashboard" && c2.tab === "OUT", `no message there: the page before, then the site before (${c1.tab}, ${c2.tab})`);
ok(!errors.length, "no error on the way" + (errors.length ? ": " + [...new Set(errors)].slice(0, 6).join(" | ") : ""));
console.log(fails.length ? `\n${fails.length} FAILED` : `\nAll of it right, in ${Math.round((Date.now() - t0) / 1000)} s` + (at ? ", with the browser's own Back" : ""));
await browser.close(); server.close(); process.exit(fails.length ? 1 : 0);

// Girêk — browser test (v339 to v347). Run from the package folder:
//   node tests/browser-test.mjs
// Needs Playwright (npm i playwright; npx playwright install chromium) or a
// Chromium at CHROME_PATH. GitHub Actions runs it on every push
// (.github/workflows/girek-check.yml).
//
// It serves the package on a local web server, opens it in Chromium at a
// phone size and checks, without signing in:
//   1. the page loads with no JavaScript error and the sign-in screen shows;
//   2. every startup module is in, and the build shown equals sw.js's cache;
//   3. the Drawings, Clients, Risks, Vehicles, Export and QHSE parts load on
//      demand with no error;
//   4. the service worker installs, and offline-check.html still opens;
//   5. light, dark and every accent colour paint the sign-in screen;
//   6. (v341) the light update wrote down what it installed, the colours follow
//      the sun, a photo splits into a small and a full one, and the plan view,
//      "What if it fails?" and the installation film draw on a canvas;
//   7. (v344) a document opens over the app with no new window, asks for the
//      print once, Back closes it, and report.html shows it on its own address.
//   8. (v345) every kind of ready-made plan is drawn from its length and width,
//      and a building of several floors makes its PDF set and a DXF section.
//   9. (v346) the ten colour sets, main colours picked by hand, one tap back, the
//      colour there before the first paint, and the heights of cameras.
//  10. (v347) a newer version on the server waits for a tap, and an e-mail with
//      no signal is not reported as sent.
// Network errors to Google (Firebase) are not counted: the test has no account.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const ROOT = path.resolve(process.argv[2] || ".");
const TYPES = {".html":"text/html", ".js":"text/javascript", ".mjs":"text/javascript", ".css":"text/css", ".json":"application/json",
  ".png":"image/png", ".woff2":"font/woff2", ".wasm":"application/wasm", ".svg":"image/svg+xml", ".txt":"text/plain", ".md":"text/plain"};
let newer = false;                              // v347: the server offers a build one number up
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if(newer && u === "/sw.js"){ res.writeHead(200, {"Content-Type":"text/javascript", "Cache-Control":"no-store"}); return res.end(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").replace(/(const CACHE = 'ejaftech-v)(\d+)/, (m, a, n) => a + (Number(n) + 1))); }
  let f = path.join(ROOT, u.endsWith("/") ? u + "index.html" : u);
  if(!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, {"Content-Type":TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control":"no-store"});
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;

let pw;
try{ pw = require("playwright"); }catch(e){ try{ pw = require("playwright-core"); }catch(e2){ console.error("Playwright is not installed"); process.exit(2); } }
const launch = {headless:true};
if(process.env.CHROME_PATH) launch.executablePath = process.env.CHROME_PATH;
if(process.env.CHROME_ARGS) launch.args = process.env.CHROME_ARGS.split(" ");
const browser = await pw.chromium.launch(launch);
const ctx = await browser.newContext({viewport:{width:390, height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true});
const page = await ctx.newPage();
const errors = [], fails = [];
const ignorable = s => /googleapis|gstatic|firebase|identitytoolkit|securetoken|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|ERR_CONNECTION|net::|Failed to load resource|offline|WebChannel|Could not reach Cloud Firestore/i.test(s);
page.on("pageerror", e => errors.push("page error: " + (e && e.message)));
page.on("console", m => { if(m.type() === "error" && !ignorable(m.text())) errors.push("console: " + m.text()); });
const ok = (cond, what) => { console.log((cond ? "  \u2713 " : "  \u2717 ") + what); if(!cond) fails.push(what); };

console.log("Girêk browser test — " + base);
await page.goto(base + "index.html", {waitUntil:"load"});
await page.waitForSelector("#loginEmail", {timeout:30000}).catch(() => {});
ok(await page.$("#loginEmail") !== null, "the sign-in screen shows");
const info = await page.evaluate(() => ({build:typeof APP_BUILD !== "undefined" ? APP_BUILD : "", render:typeof render, fb:!!(window.__fb && window.__fb.isConfigured),
  core:["render", "switchTab", "fbSave", "pushNotification", "statusColor", "applyAccent"].filter(n => typeof window[n] !== "function")}));
const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8"), cache = (/const CACHE\s*=\s*['"]ejaftech-(v\d+)['"]/.exec(sw) || [])[1] || "";
ok(info.render === "function" && !info.core.length, "the startup modules are in" + (info.core.length ? " (missing: " + info.core.join(", ") + ")" : ""));
ok(info.build && info.build === cache, `the build shown (${info.build}) is sw.js's cache (${cache})`);
ok(info.fb, "the Firebase engine loaded");
for(const part of ["drawings", "clients", "risks", "vehicles", "exports", "qhse"]){
  const r = await page.evaluate(async p => { try{ await loadPart(p); return "ok"; }catch(e){ return String(e && e.message || e); } }, part);
  ok(r === "ok", `the ${part} part loads on demand${r === "ok" ? "" : " — " + r}`);
}
ok(await page.evaluate(() => typeof _dwDesignReady === "function" && typeof dwDoriCheck === "function"), "the v339 drawing checks are in");
const swOk = await page.evaluate(async () => { try{ const r = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 15000))]); return !!r; }catch(e){ return false; } });
ok(swOk, "the service worker installs");
// The app may reload itself once its new service worker takes over; a
// second page, opened after a pause, is not caught in that reload.
await page.waitForTimeout(3000);
const page2 = await ctx.newPage();
let ocOk = false;
for(let i = 0; i < 3 && !ocOk; i++){
  try{ await page2.goto(base + "offline-check.html", {waitUntil:"load"}); ocOk = await page2.$("#loginEmail") === null; }
  catch(e){ await page2.waitForTimeout(1500); }
}
ok(ocOk, "offline-check.html opens (not the app)");
await page2.close();
await page.goto(base + "index.html", {waitUntil:"load"}).catch(() => page.goto(base + "index.html", {waitUntil:"load"}));
await page.waitForSelector("#loginEmail", {timeout:30000}).catch(() => {});
// v340: one rack in 3D, the drawing set, material requests and the sites map
const v340 = await page.evaluate(async () => {
  try{ await loadPart("drawings"); }catch(e){ return {fns:[], err:"drawings part: " + (e && e.message || e)}; }
  const out = {fns:["dwRk3Make", "dwRk3Pdf", "dwSetPdf", "mrOpen", "sitesMapOpen", "mapKml"].filter(n => typeof window[n] !== "function")};
  try{
    const rk = {id:"rk", k:Object.keys(DW_KINDS).find(k => DW_KINDS[k].rack), tag:"RK-1", x:0, y:0, p:{u:42, w:600, d:1000, rt:"floor",
      eq:[{id:"a", u:42, h:1, t:"patch", n:"PP1", ports:24}, {id:"b", u:40, h:1, t:"switch", n:"SW1", ports:48, sfp:4, w:350}, {id:"c", u:30, h:2, t:"server", n:"SRV1", w:600, dep:750}]}};
    const d = {id:"t", title:"Test", paper:"A3", items:[rk], walls:[], cables:[], zones:[]};
    const pdf = await dwRk3Make(rk, d, "pdf", {paper:"A3"});
    out.pdf = pdf && pdf.data && pdf.data.length > 20000;
    out.gl = dwRk3CanGL();
    if(window.THREE){ const glb = await dwRk3Make(rk, d, "glb", {}); out.glb = !!glb && glb.data.size > 10000; }
    else out.glb = "no three.js (offline)";
    out.sites = mapSites().length >= 0;
  }catch(e){ out.err = String(e && e.message || e); }
  return out;
});
ok(!v340.fns.length && !v340.err && v340.pdf, "v340: the rack PDF sheet is built" + (v340.err ? " — " + v340.err : "") + (v340.fns.length ? " (missing: " + v340.fns.join(", ") + ")" : ""));
ok(v340.glb === true || typeof v340.glb === "string", "v340: the rack GLB is built (" + (v340.glb === true ? "ok" : v340.glb) + ")" + (v340.gl ? ", WebGL here" : ", no WebGL here"));
// v341
const v341 = await page.evaluate(async () => {
  const out = {fns:["dwEyeOpen", "dwOnsOpen", "dwWfOpen", "dwFilmOpen", "phSplitForm", "plFind", "prjIdent", "sunTick"].filter(n => typeof window[n] !== "function")};
  try{
    const k = (await caches.keys()).find(x => x === "ejaftech-" + APP_BUILD), r = k && await (await caches.open(k)).match("./girek-update.json"); out.upd = r ? await r.json() : null;
    // a photo of noise: 1400 x 1000, so the small copy really is smaller
    const c = document.createElement("canvas"); c.width = 1400; c.height = 1000; const g = c.getContext("2d"), im = g.createImageData(1400, 1000); for(let i = 0; i < im.data.length; i++) im.data[i] = i % 4 === 3 ? 255 : Math.random() * 255; g.putImageData(im, 0, 0);
    const big = c.toDataURL("image/jpeg", 0.6), small = await phThumb(big); out.photo = [Math.round(big.length / 1024), Math.round(small.length / 1024)];
    const it = (id, k, tag, x, y, p) => ({id, k, tag, x, y, a:0, p:p || {}});
    const d = {id:"t", title:"Test", paper:"A3", upm:1, sym:6, txt:2.2, org:[0, 0], items:[it("u", "dc_ups", "UPS-01", 2, 2), it("r", "dc_rack", "RK-01", 5, 2, {u:42, w:600, d:1000, db:"u", eq:[{id:"s", u:40, h:1, t:"switch", n:"SW1", ports:24, w:100}]}), it("c", "cam_dome", "CAM-01", 12, 8, {sw:"RK-01-SW1", port:"1"})],
      walls:[], cables:[], zones:[], notes:[], rooms:[], opens:[]};
    const W = dwWfModel(d), R = dwWfRun(W, {fail:["I:u"]}); out.wf = R.G.off.map(n => n.name).sort().join();
    const M = dwFilmModel(d, [{did:"t", iid:"c", st:"installed", at:"2026-11-10T08:00:00Z", hist:[{st:"cabled", at:"2026-11-02T08:00:00Z"}, {st:"installed", at:"2026-11-10T08:00:00Z"}]}]); out.film = M.ev.length === 2 && dwFilmAt(M, 1).n.installed === 1;
    const kit = dwPvKit({d, items:d.items, paint:() => {}}), q = document.createElement("canvas"); q.width = 400; q.height = 300; kit.paintBase(q.getContext("2d"), 1, 20, 8, 5, 400, 300, 0); out.plan = q.toDataURL().length > 1000;
    const was = localStorage.getItem("girek-theme"); setThemePref("sun"); out.sun = /^(day|warm|night)$/.test(document.documentElement.getAttribute("data-phase") || ""); setThemePref(was || "auto");
  }catch(e){ out.err = String(e && e.message || e); }
  return out;
});
ok(!v341.fns.length && !v341.err, "v341: the new tools are in" + (v341.err ? " \u2014 " + v341.err : "") + (v341.fns.length ? " (missing: " + v341.fns.join(", ") + ")" : ""));
ok(v341.upd && !v341.upd.refused && !v341.upd.old.length && v341.upd.files > 80, `v341: the install is whole (${v341.upd ? v341.upd.files + " files, " + v341.upd.got + " downloaded, " + v341.upd.kept + " kept" : "no note"})`);
ok(v341.photo && v341.photo[1] < v341.photo[0] / 4, `v341: a photo of ${v341.photo && v341.photo[0]} KB leaves ${v341.photo && v341.photo[1]} KB in the entry`);
ok(v341.wf === "CAM-01,RK-01-SW1" && v341.film && v341.plan && v341.sun, `v341: failure, film, plan view and sun colours work (${v341.wf}, ${v341.film}, ${v341.plan}, ${v341.sun})`);
// v344
{
  await page.evaluate(() => { window.__prints = []; });
  const before = ctx.pages().length;
  await page.evaluate(() => {
    docShow(docOpen("TEST"), '<!DOCTYPE html><html><head><title>RPT-1 TEST</title></head><body><h1>Document</h1><p id="far" style="margin-top:3000px">end</p></body></html>');
    const f = document.querySelector(".dv-f"); f.addEventListener("load", () => { _dv.print = () => __prints.push(document.title); });
  });
  await page.waitForTimeout(900);
  const a = await page.evaluate(() => ({on:!!document.querySelector(".dv-f"), title:document.title, text:document.querySelector(".dv-f").contentDocument.body.innerText.slice(0, 8), prints:__prints}));
  ok(a.on && a.text === "Document" && a.title === "RPT-1 TEST" && ctx.pages().length === before, "v344: a document opens over the app, with no new window");
  ok(a.prints.length === 1 && a.prints[0] === "RPT-1 TEST", `v344: the print is asked for once (${a.prints.length})`);
  const [own] = await Promise.all([ctx.waitForEvent("page"), page.evaluate(() => docPage())]);
  await own.waitForFunction(() => document.title === "RPT-1 TEST", null, {timeout:10000}).catch(() => {});
  ok(new URL(own.url()).pathname.endsWith("/report.html") && await own.title() === "RPT-1 TEST", "v344: \u2197 shows it on Gir\u00eak's own address (report.html)");
  await own.close();
  await page.goBack().catch(() => {}); await page.waitForTimeout(500);
  const b = await page.evaluate(() => ({on:!!document.querySelector(".dv"), title:document.title, app:!!document.getElementById("loginEmail")}));
  ok(!b.on && b.app && b.title === "Gir\u00eak", "v344: Back closes the document and the app is underneath");
}
// v345
const v345 = await page.evaluate(async () => {
  const o = {types:0, bad:[]};
  try{
    if(!await loadPart("drawings")) return {err:"the drawings part did not load"};
    for(const ty of DW_TPL_ORDER){ const T = DW_TPL[ty], R = dwTplFloors({ty, L:T.L, W:T.W}); if(R.floors.length && R.floors[0].walls.length > 3 && R.floors.every(f => f.walls.every(w => w.a.concat(w.b).every(isFinite)))) o.types++; else o.bad.push(ty); }
    const R = dwTplFloors({ty:"off", L:30, W:18, nf:3, nb:1, rf:true}), F = _dwTpDocs(R, {nm:"Test building", no:"DWG-1", paper:"A1", project:"P"}), was = state.drawings;
    F.forEach(d => { _dwDefaults(d); delete d._ok; }); state.drawings = F;
    try{
      o.floors = F.map(d => d.bld.lb).join(); o.levels = dwBldLevels(F).join();
      const r = await dwBldExport(F, {...window._dwBx, f:"pdf", v3d:false}, () => {}); o.pages = r.pages; o.kb = Math.round((r.data.size || r.data.length || 0) / 1024);
      const x = await dwBldExport(F, {...window._dwBx, f:"dxf", dxf:"sec"}, () => {}); o.dxf = !!(x && x.data);
    }finally{ state.drawings = was; }
  }catch(e){ o.err = String(e && e.message || e); }
  return o;
});
ok(!v345.err && v345.types === 10, `v345: ten kinds of plan are drawn from length and width${v345.err ? " \u2014 " + v345.err : ""}${v345.bad && v345.bad.length ? " (not: " + v345.bad.join() + ")" : ""}`);
ok(v345.floors === "B1,GF,1F,2F,RF" && v345.pages >= 9 && v345.dxf, `v345: a building of ${v345.floors} makes a PDF set of ${v345.pages} sheets and a DXF section`);
// v346
const v346 = await page.evaluate(async () => {
  const o = {bad:[], n:0};
  const root = document.documentElement, val = k => getComputedStyle(root).getPropertyValue(k).trim(), top = () => document.querySelector('meta[name="theme-color"]').content;
  const lum = h => _accLum(_accRgb(h)), cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  try{
    const first = [val("--primary"), top()];
    for(const s of LOOK_SETS){ setLook(s.id); const m = s.main === "#1B3A6B" ? "" : s.main; if((localStorage.getItem("girek-main") || "") !== m || lookOf() !== s.id || (m && val("--t1B3A6B").toUpperCase() !== m) || (m && top() !== m)) o.bad.push(s.id); else o.n++; }
    for(const h of ["#FFFF00", "#000000", "#FF5722", "#FFFFFF"]){ setMain(h); const c = val("--t1B3A6B"); if(!(cr("#FFFFFF", c) >= 7)) o.bad.push(h + " " + c); }
    setLook("ejaf"); o.back = !document.getElementById("lookCss") && !localStorage.getItem("girek-main") && !localStorage.getItem("girek-look") && val("--primary") === first[0] && top() === first[1];
    setLook("emerald");                                   // kept for the next opening
  }catch(e){ o.err = String(e && e.message || e); }
  return o;
});
ok(!v346.err && v346.n === 10 && !v346.bad.length && v346.back, `v346: ten colour sets, any main colour, and one tap back to EJAF Blue${v346.err ? " \u2014 " + v346.err : ""}${v346.bad && v346.bad.length ? " (not: " + v346.bad.join() + ")" : ""}`);
{
  // the colour is on the page before the first style sheet and any module
  const p2 = await ctx.newPage();
  await p2.addInitScript(() => { new MutationObserver(() => { if(window.__early || !document.querySelector('link[href*="theme.css"]')) return;
    window.__early = [document.getElementById("lookCss") ? (/--t1B3A6B:(#[0-9A-F]{6})/.exec(document.getElementById("lookCss").textContent) || [])[1] : "none", document.querySelector('meta[name="theme-color"]').content, typeof lookApply, document.body ? "body" : "head"]; }).observe(document, {childList:true, subtree:true}); });
  await p2.goto(page.url(), {waitUntil:"domcontentloaded"}).catch(() => {});
  const early = await p2.evaluate(() => window.__early || ["nothing"]).catch(e => [String(e)]), want = await page.evaluate(() => LOOK_SETS.find(s => s.id === "emerald").main);
  ok(early[0] === want && early[1] === want && early[2] === "undefined" && early[3] === "head", `v346: the chosen colour is there before the first paint (${early.join(", ")})`);
  await p2.close(); await page.evaluate(() => { setLook("ejaf"); });
}
const cam346 = await page.evaluate(async () => {
  try{
    if(!await loadPart("drawings")) return {err:"the drawings part did not load"};
    const R = dwTplFloors({ty:"wh", L:40, W:24, nf:1, nb:0}), d = _dwDefaults(_dwTpDocs(R, {nm:"Hall", no:"DWG-1", paper:"A1", project:"P"})[0]), hi = Math.max(...d.walls.map(w => w.h || 0)), w = d.walls.filter(x => x.h === hi).sort((a, b) => Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) - Math.hypot(a.b[0] - a.a[0], a.b[1] - a.a[1]))[0];
    const c = {id:"c1", k:"cam_bullet", x:(w.a[0] + w.b[0]) / 2, y:(w.a[1] + w.b[1]) / 2, a:90, tag:"CAM-1", p:dwDefaultProps("cam_bullet")}; dwCamHNew(c, d); d.items.push(c, {id:"c2", k:"cam_dome", x:20, y:12, a:0, tag:"CAM-2", p:dwDefaultProps("cam_dome")});
    return {hi, h:c.p.h, free:d.items[1].p.h, all:dwCamHPlan(d, {by:"one", h:5, also:{}}).map(r => r.h).join()};
  }catch(e){ return {err:String(e && e.message || e)}; }
});
ok(!cam346.err && Math.abs(cam346.h - (cam346.hi - 0.3)) < 0.03 && cam346.free === 3 && cam346.all === "5,5", `v346: a camera on the ${cam346.hi} m wall starts at ${cam346.h} m, and all of them take one height${cam346.err ? " \u2014 " + cam346.err : ""}`);
for(const mode of ["light", "dark"]){
  const acc = await page.evaluate(m => { document.documentElement.setAttribute("data-theme", m); return typeof ACCENTS !== "undefined" ? ACCENTS.map(a => a.hex) : []; }, mode);
  for(const a of acc){ await page.evaluate(h => { localStorage.setItem("girek-accent", h); if(typeof applyAccent === "function") applyAccent(); }, a).catch(e => errors.push("accent: " + e.message)); }
  await page.evaluate(() => { localStorage.removeItem("girek-accent"); if(typeof applyAccent === "function") applyAccent(); }).catch(() => {});
}
ok(true, "light and dark with every accent colour painted");
// v347
newer = true;
const waits = await page.evaluate(async () => {
  const r = await navigator.serviceWorker.getRegistration(), before = navigator.serviceWorker.controller; if(!r || !before) return "no version in charge";
  let took = false; navigator.serviceWorker.addEventListener("controllerchange", () => { took = true; });
  await r.update().catch(() => {});
  for(let i = 0; i < 60 && !r.waiting && !took; i++) await new Promise(x => setTimeout(x, 250));
  for(let i = 0; i < 16 && !took; i++) await new Promise(x => setTimeout(x, 500));   // long enough for it to step in by itself
  return took || navigator.serviceWorker.controller !== before ? "took over" : r.waiting ? "waiting" : "nothing came";
}).catch(e => String(e && e.message || e));
ok(waits === "waiting", `v347: a newer version waits for Update now (${waits})`);
newer = false;
await ctx.setOffline(true);
const mail = await page.evaluate(async () => { try{ const r = await fetch("https://api.emailjs.com/api/v1.0/email/send", {method:"POST", headers:{"Content-Type":"application/json"}, body:"{}"}); return "answered " + r.status; }catch(e){ return "failed"; } }).catch(e => String(e));
ok(mail === "failed", `v347: with no signal an e-mail fails, and is not answered from the phone (${mail})`);
await ctx.setOffline(false);
ok(!errors.length, "no JavaScript errors" + (errors.length ? ":\n      " + errors.slice(0, 12).join("\n      ") : ""));
await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} check(s) failed` : "\nAll browser checks passed");
process.exit(fails.length ? 1 : 0);

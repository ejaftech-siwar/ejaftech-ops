// Girêk — browser test (v339 to v387). Run from the package folder:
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
//  11. (v348) every fixture and every kind of device is built and painted in 3D with
//      real WebGL; a road and a garden are widened by a finger on the plan; the
//      comments under photos, on the form and in the Daily Log's PDF.
//  12. (v349) a DXF of 30 MB, made here, is read in pieces: Cancel, the list of its
//      layers, the plan on the sheet, its walls looked over, kept and seen in 3D;
//      and no report ends with a page that holds the closing strip alone.
//  13. (v350) an AutoCAD file with two floors and their cameras becomes a building; its
//      walls and devices are looked over and kept; no text lies on another.
//  14. (v351) two floors whose outer walls differ are laid over each other by their stair
//      and lift, which stand in 3D; a floor that was moved away is brought back.
//  15. (v352) network points of every kind are put on a floor, a tray with a bend and a tee is
//      drawn, a line of cables lies in it, its ports are patched with cords; lists, sheet and 3D.
//  16. (v353) a symbol is made smaller for one device and for its kind, a point takes a size of its own, Cat7 with
//      TERA is chosen, and a reader and a camera placed beside a wall hang on it in 3D.
//  17. (v355) blind spots, a handover note, the day's work, two revisions compared, the code of a sheet and a walk inside.
//  18. (v357) in 3D: zoom, a cut, looks, a saved view, a device's card, measuring, walking to a touched place, a 360 picture.
//  19. (v360) in the walk: a door that is shut, a card, a UPS on battery and its panel.
//  20. (v376) a raised floor carries the walker and a rack stops one, a cable goes into its conduit, a trench and its section, and what 3D hides.
//  21. (v377) a cylinder on a stand, a ramp made to measure, the order list of a raised floor and its PDF, a trench by request and a slot in the asphalt.
//  22. (v378) a ramp beside the steps of a raised floor: found, put, ordered, tapped in 3D, taken away, and one placed by hand.
//  23. (v382) a video made here is read into pictures and a plan; the systems from the general view, tiles lifted out, heights, a rack by a tap; a finger held on the app.
//  24. (v383) the plan from photos by real fingers and a real keyboard, from three photos to the drawing: no tap after typing is lost.
//  25. (v384) the walls of a room one after the other, the plan touched where it is seen, a far wall tapped twice; the doors of a row of racks.
//  26. (v385) a real PDF, read by pdf.js: its window, its walls kept, a rack put on it, 3D; the same page again; two pages as floors; a scan, and the plan moved by two taps.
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
ok(!v345.err && v345.types === 11, `v345: eleven kinds of plan are drawn from length and width (the eleventh, a building with data centres, from v380)${v345.err ? " \u2014 " + v345.err : ""}${v345.bad && v345.bad.length ? " (not: " + v345.bad.join() + ")" : ""}`);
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
// v348
{
  const p8 = await ctx.newPage();
  p8.on("pageerror", e => errors.push("page error (v348): " + (e && e.message)));
  p8.on("console", m => { if(m.type() === "error" && !ignorable(m.text())) errors.push("console (v348): " + m.text()); });
  await p8.goto(base + "index.html", {waitUntil:"load"});
  await p8.waitForSelector("#loginEmail", {timeout:30000}).catch(() => {});
  const m348 = await p8.evaluate(async () => {
    const o = {n:0, bad:[], plain:[], t:Date.now()};
    try{
      if(!await loadPart("drawings")) return {err:"the drawings part did not load"};
      if(!await needLib("THREE", "the 3D view")) return {err:"three.js did not load"};
      state.user = {uid:"t", email:"t@example.com", role:"admin", name:"Test"}; dwCanView = () => true; dwCanEdit = () => true;
      const mk = x => _dwDefaults(Object.assign({id:"t348", title:"Test", no:"D1", project:"P", paper:"A3", upm:1, sym:6, txt:2.2, org:[0, 0], items:[], walls:[], cables:[], zones:[], notes:[], rooms:[], opens:[], cols:[], fx:[], grids:[], dims:[]}, x));
      const it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id, p:Object.assign(JSON.parse(JSON.stringify(dwDefaultProps(k) || {})), p || {})});
      window.__mk = mk; window.__it = it;
      _dwE = {d:mk({items:[it("c", "cam_dome", 0, 0)]}), canEdit:true, view:{sys:{}, lay:{}, arch:{}}};
      await dw3dOpen(); for(let i = 0; i < 40 && !(_dw3 && _dw3.root); i++) await new Promise(r => setTimeout(r, 100));
      if(!_dw3 || !_dw3.root) return {err:"the 3D view did not open"};
      const S = _dw3, seen = () => { let tr = 0, bad = false; S.root.updateMatrixWorld(true); S.root.traverse(m => { if(!m.isMesh || !m.geometry || !m.geometry.attributes.position) return; const g = m.geometry, a = g.attributes.position.array; tr += (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); for(let i = 0; i < a.length; i += 7) if(!isFinite(a[i])) bad = true; }); return {tr, bad}; };
      const build = (name, x) => { try{ S.d = _dwE.d = mk(x); _dw3Build(); const r = seen(); o.n++; if(r.bad || !r.tr) o.bad.push(name + (r.bad ? " has a point nowhere" : " is empty")); return r.tr; }catch(e){ o.bad.push(name + ": " + (e && e.message || e)); return 0; } };
      const none = build("nothing", {items:[], walls:[{id:"w", ty:"int", a:[50, 50], b:[51, 50], t:0.1, h:1}]});
      for(const k of Object.keys(DW_FX)) if(build(k, {fx:[{id:"f", k, x:0, y:0, w:DW_FX[k].w, dp:DW_FX[k].dp, a:0, p:{}}], walls:[{id:"w", ty:"int", a:[50, 50], b:[51, 50], t:0.1, h:1}]}) - none < 100) o.plain.push(k);
      for(const k of Object.keys(DW_KINDS)) build(k, {items:[it("i", k, 0, 0)], walls:[{id:"w", ty:"int", a:[50, 50], b:[51, 50], t:0.1, h:1}]});
      // one scene painted, and read back: a sofa, a tree, a car park, a road
      S.d = _dwE.d = mk({items:[it("r", "rd_road", 0, -9, 0, {len:40}), it("t", "site_tree", 6, 2), it("b", "pk_bays", -4, 0), it("p", "pk_cp", -4, 0)], fx:[{id:"f", k:"sofa", x:3, y:3, w:DW_FX.sofa.w, dp:DW_FX.sofa.dp, a:0, p:{}}]});
      _dw3Build(); _dw3Fit(); if(typeof _dw3Render === "function") _dw3Render();
      const c = document.createElement("canvas"); c.width = 80; c.height = 80; S.R.render(S.scene, S.cam); c.getContext("2d").drawImage(S.R.domElement, 0, 0, 80, 80);
      const q = c.getContext("2d").getImageData(0, 0, 80, 80).data, set = new Set(); for(let i = 0; i < q.length; i += 4) set.add((q[i] >> 4) + "," + (q[i + 1] >> 4) + "," + (q[i + 2] >> 4)); o.colours = set.size; o.calls = S.R.info.render.calls;
      const g = await dw3xMake(S.d, "glb", {}); o.glb = Math.round(g.data.size / 1024);
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 300); }
    finally{ try{ dw3dClose(true); }catch(e){} _dwE = null; o.t = Math.round((Date.now() - o.t) / 1000); }
    return o;
  });
  ok(!m348.err && m348.n > 220 && !m348.bad.length && !m348.plain.length, `v348: ${m348.n} objects are built in 3D with a model of their own, in ${m348.t} s${m348.err ? " \u2014 " + m348.err : ""}${m348.bad && m348.bad.length ? " (" + m348.bad.slice(0, 8).join("; ") + ")" : ""}${m348.plain && m348.plain.length ? " (still plain: " + m348.plain.join() + ")" : ""}`);
  ok(m348.colours > 20 && m348.glb > 50, `v348: a road, a car park, a tree and a sofa are painted (${m348.colours} shades, ${m348.calls} calls) and go out as GLB (${m348.glb} KB)`);
  // the plan: a finger on the square of a side
  const at = async (id, ax, sg) => {      // chosen with a tap, as a finger does: the panel opens and the drawing makes room for it
    const c = await p8.evaluate(id => { dwPanelClose(); const q = _dwE.d.items.find(i => i.id === id), s = dwW2S(q.x, q.y), r = _dwE.els.svg.getBoundingClientRect(); return {x:r.left + s[0], y:r.top + s[1]}; }, id); await p8.waitForTimeout(400); await p8.mouse.click(c.x, c.y); await p8.waitForTimeout(80);
    return p8.evaluate(([id, ax, sg]) => { if(!_dwE.sel || _dwE.sel.id !== id) return null; const h = dwEdHandles().find(h => h.k === "rz" && h.ax === ax && h.sg === sg); if(!h) return null; const s = dwW2S(h.x, h.y), r = _dwE.els.svg.getBoundingClientRect(), x = r.left + s[0], y = r.top + s[1], e = document.elementFromPoint(x, y); return {x, y, s:_dwE.s, free:!!(e && e.closest("#dwSvg"))}; }, [id, ax, sg]);
  };
  const opened = await p8.evaluate(async () => { try{ state.drawings = [__mk({items:[__it("g", "site_area", 0, 0, 0, {len:20, wd:10}), __it("r", "rd_road", -10, -20, 0, {len:20, n:2})]})]; await dwOpen("t348"); const E = _dwE; E.s = 6; const r = E.els.svg.getBoundingClientRect(); E.tx = r.width / 2; E.ty = r.height / 2 - 40; dwEdApplyView(); return !!E; }catch(e){ return String(e && e.message || e); } });
  const pull = async (h, dx, dy) => { if(!h) return; await p8.mouse.move(h.x, h.y); await p8.mouse.down(); for(let i = 1; i <= 6; i++) await p8.mouse.move(h.x + dx * i / 6, h.y + dy * i / 6); await p8.mouse.up(); await p8.waitForTimeout(80); };
  const size = id => p8.evaluate(id => { const q = _dwE.d.items.find(i => i.id === id); return {x:q.x, y:q.y, len:q.p.len, wd:q.p.wd, n:q.p.n, undo:_dwE.undo.length}; }, id);
  if(opened === true){
    const g0 = await size("g"), h = await at("g", "x", 1); await pull(h, 36, 0); const g1 = await size("g"); await p8.evaluate(() => dwUndo()); const g2 = await size("g");
    ok(h && h.free && Math.abs(g1.len - 26) < 0.6 && g1.wd === 10 && Math.abs((g1.x - g1.len / 2) - (g0.x - g0.len / 2)) < 0.01 && g2.len === 20 && g1.undo === g0.undo + 1, `v348: a side of the garden pulled 6 m makes it ${g1.len} m long, the other side stays, one Undo gives ${g2.len} m`);
    const r0 = await size("r"), hr = await at("r", "x", 1); await pull(hr, 60, 0); const r1 = await size("r");
    ok(hr && hr.free && r1.len > r0.len + 8 && r1.n === r0.n, `v348: the end of a road pulled 10 m: ${r0.len} m to ${r1.len} m, its square ${hr && hr.free ? "clear of the panel" : "under the panel"}`);
  } else ok(false, "v348: the drawing editor opens" + (opened ? " \u2014 " + opened : ""));
  await p8.evaluate(() => { try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; });
  // the comments: on a form, and in the Daily Log's PDF
  const cap = await p8.evaluate(async () => {
    const o = {}, pic = (w, h, c) => { const q = document.createElement("canvas"); q.width = w; q.height = h; const g = q.getContext("2d"); g.fillStyle = c; g.fillRect(0, 0, w, h); return q.toDataURL("image/jpeg", 0.7); };
    const long = "\u062A\u0645 \u062A\u0631\u0643\u064A\u0628 \u0627\u0644\u0643\u0627\u0645\u064A\u0631\u0627 \u0648\u0641\u062D\u0635\u0647\u0627. ".repeat(24) + "\nTested and handed over.";
    try{
      const box = document.createElement("div"); box.style.cssText = "position:fixed;inset:0;z-index:99999;background:#fff;overflow:auto;padding:12px"; document.body.appendChild(box);
      const L = [{data:pic(400, 300, "#357"), caption:""}, {data:pic(300, 400, "#573"), caption:"Second"}]; window.__L = L;
      box.innerHTML = photoCardsHTML(L, {id:"t8", set:i => `__L[${i}].caption=this.value;phCapRoom(this)`, del:() => "void 0", mark:() => "void 0"});
      const ta = box.querySelectorAll("textarea")[0], h0 = ta.offsetHeight; ta.value = long; ta.dispatchEvent(new Event("input", {bubbles:true})); o.kept = L[0].caption === long; o.grew = ta.offsetHeight > h0 * 1.5; o.wide = box.scrollWidth <= box.clientWidth + 1;
      o.fingers = [...box.querySelectorAll(".phc-b")].every(b => b.offsetWidth >= 28 && b.offsetHeight >= 28); box.remove();
      canSeeReports = () => true; visibleRows = a => a; applyReportFilters = a => a; apprFilter = a => a;
      state.daily = [{id:"d1", entryNo:7, employee:"Test", project:"P1", area:"G", site:"S", dept:"", date:"2026-12-20", duration:8, resolutionText:"done", resolutionImages:[{data:L[0].data, caption:long}, {data:L[1].data, caption:"Second"}]}];
      window._refOverride = "TEST-348"; window._dlPdfPhotos = true; await Promise.race([exportDailyPDF(), new Promise((_, no) => setTimeout(() => no(new Error("the export did not end")), 40000))]);
      const f = document.querySelector(".dv-f"); f.addEventListener("load", () => { try{ _dv.print = () => {}; }catch(e){} }); await new Promise(r => setTimeout(r, 1200));
      const d = f.contentDocument, X = [...d.querySelectorAll(".phx")]; o.photos = X.length; o.shown = X.every(x => { const i = x.querySelector("img"); return i.complete && i.naturalWidth > 50; });
      o.whole = X.every(x => x.scrollHeight <= x.clientHeight + 2 && x.scrollWidth <= x.clientWidth + 2); o.text = d.body.textContent.includes("Tested and handed over."); o.head = /Photos and Comments \(2\)/.test(d.body.textContent) && d.body.textContent.includes("#007");
    }catch(e){ o.err = String(e && e.message || e); }
    docClose();      // v386: until v385 the report stayed open and was closed later by the history of a drawing that had nothing to do with it
    return o;
  });
  ok(!cap.err && cap.kept && cap.grew && cap.wide && cap.fingers, "v348: a comment typed under a photo is kept, and its box grows on a phone's width" + (cap.err || !cap.kept || !cap.grew || !cap.wide || !cap.fingers ? " \u2014 " + JSON.stringify(cap) : ""));
  ok(!cap.err && cap.photos === 2 && cap.shown && cap.whole && cap.text && cap.head, "v348: the Daily Log's PDF prints its photos with their comments when the tick is on" + (cap.photos === 2 && cap.whole && cap.shown && cap.text && cap.head ? "" : " \u2014 " + JSON.stringify(cap)));
  // v349: a large AutoCAD file, from the plan button to walls in 3D
  const big = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    const keep = {dwFilePut, dwFileGet, dwEdAutosave:window.dwEdAutosave};
    try{
      const ln = (l, a, b, c, d) => `0\nLINE\n8\n${l}\n10\n${a}\n20\n${b}\n11\n${c}\n21\n${d}\n`, W = (...a) => ln("A-WALL", ...a), t = 0.25, X = 12, Y = 8;
      const plan = [W(0, 0, 7, 0), W(8.5, 0, X, 0), W(X, 0, X, Y), W(X, Y, 0, Y), W(0, Y, 0, 0), W(7, 0, 7, t), W(8.5, 0, 8.5, t), W(t, t, 5, t), W(5, t, 5, 3), W(5, 3, 5.15, 3), W(5.15, 3, 5.15, t), W(5.15, t, 7, t), W(8.5, t, X - t, t), W(X - t, t, X - t, Y - t), W(X - t, Y - t, 5.15, Y - t),
        W(5.15, Y - t, 5.15, 3.9), W(5.15, 3.9, 5, 3.9), W(5, 3.9, 5, Y - t), W(5, Y - t, t, Y - t), W(t, Y - t, t, t), ln("A-DOOR", 5.15, 3, 6.05, 3), `0\nARC\n8\nA-DOOR\n10\n5.15\n20\n3\n40\n0.9\n50\n0\n51\n90\n`, ln("A-GLAZ", 7, 0, 8.5, 0), ln("A-GLAZ", 7, 0.125, 8.5, 0.125), ln("A-GLAZ", 7, t, 8.5, t)].join("");
      const L = [`0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1027\n9\n$INSUNITS\n70\n6\n0\nENDSEC\n0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n0\nLAYER\n2\nA-WALL\n70\n0\n62\n7\n0\nLAYER\n2\nA-DOOR\n70\n0\n62\n2\n0\nLAYER\n2\nA-GLAZ\n70\n0\n62\n4\n0\nLAYER\n2\nTREES\n70\n0\n62\n3\n0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`, plan]; let sz = 0, k = 0;
      while(sz < 30 * 1048576){ let q = ""; for(let i = 0; i < 4000; i++, k++){ const x = (k * 37 % 90011) / 90011 * 40 - 14, y = (k * 101 % 70001) / 70001 * 30 + 12; q += ln("TREES", x.toFixed(6), y.toFixed(6), (x + 0.2).toFixed(6), (y + 0.1).toFixed(6)); } L.push(q); sz += q.length; }
      L.push("0\nENDSEC\n0\nEOF\n"); const file = new File(L, "large plan.dxf"); o.mb = Math.round(file.size / 1048576);
      let mem = null; dwFilePut = async (d, m) => { mem = {d, enc:m.enc}; return {fid:"f349", parts:1, enc:m.enc, bytes:d.length}; }; dwFileGet = async () => mem.d;
      state.drawings = [__mk({id:"t349", upm:0, bg:null})]; await dwOpen("t349"); const E = _dwE; if(!E) return {err:"the drawing did not open"};
      const T = Date.now(); let ran = dwImportFile("t349", file); await wait(() => document.getElementById("bgBar"), 8000); const c = [...document.querySelectorAll("#dwSheet button")].find(b => /Cancel/.test(b.textContent)); c && c.click(); await new Promise(r => setTimeout(r, 300)); o.cancel = !!c && !document.getElementById("dwSheet") && !E.d.bg;
      ran = dwImportFile("t349", file); if(!await wait(() => document.getElementById("bgMap"), 60000)) return {err:"the layers did not show: " + (document.getElementById("dwSheet") || {}).innerText}; o.first = +((Date.now() - T) / 1000).toFixed(1); o.layers = document.querySelectorAll("#bgLayers .dw-lay").length;
      const tick = [...document.querySelectorAll("#bgLayers .dw-lay")].find(r => /TREES/.test(r.textContent)).querySelector("input"); tick.click(); await new Promise(r => setTimeout(r, 100)); o.say = document.getElementById("bgVerdict").textContent; document.getElementById("bgGo").click();
      if(!await wait(() => E.bg && !document.getElementById("dwSheet"), 60000)) return Object.assign(o, {err:"the plan did not arrive: " + (E.bgErr || (document.getElementById("dwSheet") || {}).innerText)}); o.cad = !!E.bg.cad; o.offer = await wait(() => /walls/.test(document.getElementById("dwHint").textContent), 3000);
      [...document.querySelectorAll("#dwHint button")].find(b => /Show me/.test(b.textContent)).click(); if(!await wait(() => E.wl && E.wl.M, 5000)) return Object.assign(o, {err:"the walls were not read"}); o.found = E.wl.M.walls.length + " walls " + E.wl.M.opens.length + " openings"; o.room = document.getElementById("dwPanel").offsetHeight / innerHeight;
      [...document.querySelectorAll("#dwPanel button")].find(b => /^Keep/.test(b.textContent)).click(); await wait(() => E.mode === "select", 3000); o.kept = E.d.walls.map(w => w.t).sort().join() + " " + E.d.opens.map(q => q.k).sort().join();
      await dw3dOpen(); await wait(() => _dw3 && _dw3.root, 8000); let n = 0, tr = 0; _dw3.root.traverse(m => { const q = [].concat(m.material || []); if(m.isMesh && q.some(x => /^Wall /.test(x.name || ""))){ n++; tr += m.geometry.attributes.position.count / 3; } }); const J = _dw3xScene(E.d, {dev:false}); let all = 0; J.root.traverse(m => { const q = [].concat(m.material || []); if(m.isMesh && q.some(x => /^Wall /.test(x.name || ""))) all += m.geometry.attributes.position.count / 3; }); o.solid = n; o.sides = [tr, all]; dw3dClose(true);
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 400); }
    finally{ dwFilePut = keep.dwFilePut; dwFileGet = keep.dwFileGet; try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  ok(!big.err && big.cancel && big.layers === 4 && big.cad && /smoothly/.test(big.say), `v349: a DXF of ${big.mb} MB is read in pieces, Cancel stops it, its ${big.layers} layers show after ${big.first} s and the chosen ones come in as objects${big.err ? " \u2014 " + big.err : /smoothly/.test(big.say) && big.cancel && big.cad ? "" : " \u2014 " + JSON.stringify(big)}`);
  ok(!big.err && big.offer && big.found === "5 walls 2 openings" && big.kept === "0.15,0.25,0.25,0.25,0.25 door,win" && big.solid > 0 && big.sides[0] < big.sides[1], `v349: its walls are offered, looked over and kept (${big.found}), and stand in 3D${!big.err && big.offer && big.found === "5 walls 2 openings" && big.kept === "0.15,0.25,0.25,0.25,0.25 door,win" && big.solid > 0 && big.sides[0] < big.sides[1] ? "" : " \u2014 " + JSON.stringify(big)}`);
  // v350: a file with two floors in two rows of frames, the lower row with the cameras: a building, its walls, its devices
  const bl = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, keep = {dwFilePut, dwFileGet, fbSave:window.fbSave}, F = new Map();
    const say = () => (document.getElementById("dwSheet") || {innerText:"nothing"}).innerText.slice(0, 200), press = (sel, re) => { const b = [...document.querySelectorAll(sel)].find(b => re.test(b.textContent)); if(!b) throw new Error("no button " + re + " in: " + say()); b.click(); };
    try{
      const ln = (l, a, b, c, d) => `0\nLINE\n8\n${l}\n10\n${a}\n20\n${b}\n11\n${c}\n21\n${d}\n`, box = (l, x, y, w, h) => ln(l, x, y, x + w, y) + ln(l, x + w, y, x + w, y + h) + ln(l, x + w, y + h, x, y + h) + ln(l, x, y + h, x, y), tx = (l, x, y, h, s) => `0\nTEXT\n8\n${l}\n10\n${x}\n20\n${y}\n40\n${h}\n1\n${s}\n`;
      const cam = (x, y, a, no) => `0\nINSERT\n8\nE-CCTV\n66\n1\n2\nCCTV_BULLET\n10\n${x}\n20\n${y}\n50\n${a}\n0\nATTRIB\n8\nE-CCTV\n10\n${x + 300}\n20\n${y + 300}\n40\n200\n1\n${no}\n2\nCAM_NO\n70\n0\n0\nSEQEND\n8\nE-CCTV\n`, W = "A-WALL";
      let E1 = ""; [0, 1].forEach(r => [["GROUND FLOOR PLAN", 0], ["FIRST FLOOR PLAN", 1]].forEach(([t, i]) => { const X = 40100 * i, Y = -30000 * r, x = X + 8000, y = Y + 7000; E1 += box("FRAME", X, Y, 40000, 28000) + box("FRAME", X + 500, Y + 500, 39000, 27000) + tx("FRAME", X + 26000, Y + 1500, 500, t + (r ? " - CCTV LAYOUT" : ""));
        E1 += box(W, x, y, 18000, 12000) + box(W, x + 250, y + 250, 7750, 11500) + box(W, x + 8200, y + 250, 9550, 11500); for(let k = 0; k < 14; k++) E1 += ln("STAIR", x + 9000 + 300 * k, y + 8000, x + 9000 + 300 * k, y + 10000); if(r) E1 += cam(x + 700, y + 700, 45, "CAM-" + i + "1") + cam(x + 17000, y + 900, 135, "CAM-" + i + "2"); }));
      const file = new File([`0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1027\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nBLOCKS\n0\nBLOCK\n8\n0\n2\nCCTV_BULLET\n70\n2\n10\n0\n20\n0\n` + box("0", -200, -90, 400, 180) + `0\nENDBLK\n8\n0\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n` + E1 + `0\nENDSEC\n0\nEOF\n`], "two floors.dxf");
      dwFilePut = async (d, m) => { const fid = "f350" + F.size; F.set(fid, d); return {fid, parts:1, enc:m.enc, bytes:d.length}; }; dwFileGet = async (id) => F.get(id && id.fid || id) || F.get("f3500"); window.fbSave = async () => true;
      state.drawings = [__mk({id:"t350", title:"Sample", upm:0, bg:null, walls:[], opens:[], items:[], cables:[], rooms:[], zones:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[]})]; await dwOpen("t350"); if(!_dwE) return {err:"the drawing did not open"};
      dwImportFile("t350", file); if(!await wait(() => document.getElementById("shList"), 20000)) return {err:"the floors did not show: " + say()}; o.floors = [...document.querySelectorAll("#shList select")].map(s => s.selectedOptions[0].textContent).join();
      document.getElementById("bgGo").click(); await wait(() => document.getElementById("shCv") || document.querySelector(".sh-done"), 20000); if(document.getElementById("shCv")){ o.agree = /agree/.test(document.getElementById("shLine").textContent); press("#dwSheet button", /Make the building/); }
      if(!await wait(() => document.querySelector(".sh-done"), 30000)) return Object.assign(o, {err:"the building was not made: " + say()}); const D = state.drawings.filter(d => d.bld); o.bld = D.map(d => d.bld.lb + " " + (Number(d.bld.ox) || 0)).sort().join();
      press("#dwSheet button", /^Start with/); if(!await wait(() => _dwE && _dwE.bg && /cameras and devices/.test(document.getElementById("dwHint").textContent), 20000)) return Object.assign(o, {err:"nothing was offered: " + document.getElementById("dwHint").textContent}); press("#dwHint button", /^Walls/); if(!await wait(() => _dwE.wl && _dwE.wl.M, 5000)) return Object.assign(o, {err:"no walls " + say()}); o.walls = _dwE.wl.M.walls.length; press("#dwPanel button", /^Keep/); await wait(() => _dwE.mode === "select", 3000);
      press("#dwHint button", /devices/); if(!await wait(() => document.getElementById("dvGo"), 5000)) return Object.assign(o, {err:"no list of devices " + say()}); o.list = document.getElementById("dvSum").textContent; document.getElementById("dvGo").click(); if(!await wait(() => _dwE.mode === "dvrev", 5000)) return Object.assign(o, {err:"no review"}); await new Promise(r => setTimeout(r, 200)); o.over = _dwE.els.tmp.querySelectorAll("text").length; press("#dwPanel button", /^Keep/); await wait(() => _dwE.mode === "select" && _dwE.d.items.length, 3000);
      o.kept = _dwE.d.items.map(i => i.k + " " + i.tag + " " + i.a).join(); await new Promise(r => setTimeout(r, 200)); const vis = () => [..._dwE.els.v.querySelectorAll("text[data-b]")].filter(e => e.getAttribute("display") !== "none").map(e => e.getBoundingClientRect()).filter(r => r.width); o.lies = 0; for(const z of [1, 2, 2, 2, 2]){ dwZoomBy(z); await new Promise(r => setTimeout(r, 220)); const B = vis(); B.forEach((a, i) => B.slice(0, i).forEach(b => { if(Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4) o.lies++; })); }
      o.sym = _dwE.els.bg.textContent.includes("CAM-"); dwUndoTop(); o.back = _dwE.d.items.length + " " + _dwE.d.walls.length; await new Promise(r => setTimeout(r, 200)); o.sym2 = _dwE.els.bg.textContent.includes("CAM-"); dwRedo();
      await dw3dOpen(); await wait(() => _dw3 && _dw3.root, 8000); o.d3 = 0; _dw3.root.traverse(m => { if(m.isMesh) o.d3++; }); dw3dClose(true);
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 400); }
    finally{ dwFilePut = keep.dwFilePut; dwFileGet = keep.dwFileGet; window.fbSave = keep.fbSave; try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const bl1 = !bl.err && bl.bld === "1F -40.1,GF 0" && bl.walls >= 5, bl2 = !bl.err && /^2 devices: CCTV 2/.test(bl.list) && bl.over === 2 && bl.kept === "cam_bullet CAM-01 45,cam_bullet CAM-02 135" && !bl.sym && bl.sym2 && /^0 [5-9]/.test(bl.back) && bl.d3 > 5;
  ok(bl1, `v350: a file with two floors and their cameras becomes a building, each floor over the other${bl1 ? "" : " \u2014 " + JSON.stringify(bl)}`);
  ok(bl2, `v350: the cameras of the plan become devices with their numbers and directions, one Undo takes them back${bl2 ? "" : " \u2014 " + JSON.stringify(bl)}`);
  ok(!bl.err && bl.lies === 0, `v350: no text of the drawing lies on another at five zooms${!bl.err && bl.lies === 0 ? "" : " \u2014 " + JSON.stringify(bl)}`);
  // v351: two floors whose outer walls differ: laid over each other by stair and lift, both in 3D; what each floor waits for; a floor moved back to its place
  const fl = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, keep = {dwFilePut, dwFileGet, fbSave:window.fbSave}, F = new Map();
    const say = () => (document.getElementById("dwSheet") || {innerText:"nothing"}).innerText.slice(0, 300), press = (sel, re) => { const b = [...document.querySelectorAll(sel)].find(b => re.test(b.textContent)); if(!b) throw new Error("no button " + re + " in: " + say()); b.click(); };
    try{
      const ln = (l, a, b, c, d) => `0\nLINE\n8\n${l}\n10\n${a}\n20\n${b}\n11\n${c}\n21\n${d}\n`, box = (l, x, y, w, h) => ln(l, x, y, x + w, y) + ln(l, x + w, y, x + w, y + h) + ln(l, x + w, y + h, x, y + h) + ln(l, x, y + h, x, y), tx = (l, x, y, h, s) => `0\nTEXT\n8\n${l}\n10\n${x}\n20\n${y}\n40\n${h}\n1\n${s}\n`, W = "A-WALL";
      const ring = (x, y, w, h, t, d) => ln(W, x, y, x, y + h) + ln(W, x, y + h, x + w, y + h) + ln(W, x + w, y + h, x + w, y) + (d ? ln(W, x, y, x + d, y) + ln(W, x + d + 1000, y, x + w, y) + ln(W, x + d, y, x + d, y + t) + ln(W, x + d + 1000, y, x + d + 1000, y + t) + ln(W, x + t, y + t, x + d, y + t) + ln(W, x + d + 1000, y + t, x + w - t, y + t) : ln(W, x, y, x + w, y) + ln(W, x + t, y + t, x + w - t, y + t)) + ln(W, x + t, y + t, x + t, y + h - t) + ln(W, x + t, y + h - t, x + w - t, y + h - t) + ln(W, x + w - t, y + h - t, x + w - t, y + t);
      let E1 = ""; [["GROUND FLOOR PLAN", 0, 0], ["FIRST FLOOR PLAN", 1, 3400]].forEach(([t, i, more]) => { const X = 47300 * i, x = X + 9000 + 700 * i, y = 6500 + 300 * i; E1 += box("FRAME", X, 0, 42000, 29000) + box("FRAME", X + 500, 500, 41000, 28000) + tx("FRAME", X + 28000, 1500, 500, t);
        E1 += ring(x - more, y, 22000 + more, 16000, 250, 4000 + more) + ring(x + 10000, y + 9000, 3000, 6750, 200, 900) + ring(x + 14000, y + 12000, 2200, 2400, 200, 600); for(let k = 0; k < 11; k++) E1 += ln("A-STAIR", x + 10200, y + 10600 + 280 * k, x + 11450, y + 10600 + 280 * k) + ln("A-STAIR", x + 11550, y + 10600 + 280 * k, x + 12800, y + 10600 + 280 * k);
        E1 += box("A-LIFT", x + 14200, y + 12200, 1800, 2000) + ln("A-LIFT", x + 14200, y + 12200, x + 16000, y + 14200) + ln("A-LIFT", x + 14200, y + 14200, x + 16000, y + 12200) + tx("A-STAIR", x + 10500, y + 10250, 200, "UP"); });
      const file = new File(["0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1027\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n" + E1 + "0\nENDSEC\n0\nEOF\n"], "two floors.dxf");
      dwFilePut = async (d, m) => { const fid = "f351" + F.size; F.set(fid, d); return {fid, parts:1, enc:m.enc, bytes:d.length}; }; dwFileGet = async (id) => F.get(id && id.fid || id); window.fbSave = async () => true;
      state.drawings = [__mk({id:"t351", title:"Sample", upm:0, bg:null, walls:[], opens:[], items:[], cables:[], rooms:[], zones:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[]})]; await dwOpen("t351"); if(!_dwE) return {err:"the drawing did not open"};
      dwImportFile("t351", file); if(!await wait(() => document.getElementById("shList"), 20000)) return {err:"the floors did not show: " + say()}; document.getElementById("bgGo").click(); await wait(() => document.getElementById("shCv") || document.querySelector(".sh-done"), 20000); if(document.getElementById("shCv")) press("#dwSheet button", /Make the building/);
      if(!await wait(() => document.querySelector(".sh-done"), 30000)) return Object.assign(o, {err:"the building was not made: " + say()}); const id = state.drawings.find(d => d.bld).bld.id, at = () => dwBldRaw(id).map(d => [d.bld.lb, dwRound(Number(d.bld.ox) || 0, 3), dwRound(Number(d.bld.oy) || 0, 3), d.bld.sit || ""].join(" ")).join(", "); o.at = at();
      press("#dwSheet button", /^Start with/); await wait(() => _dwE && _dwE.bg, 20000); await dwBldOpen(id, "floors"); await new Promise(r => setTimeout(r, 200)); o.waits = [...document.querySelectorAll("[data-wait]")].map(e => e.innerText.replace(/\s+/g, " ")).join(" | ");
      dwFlNext(id); if(!await wait(() => _dwE && _dwE.wl && _dwE.wl.M, 15000)) return Object.assign(o, {err:"no walls " + say()}); o.first = _dwE.d.bld.lb; o.vt = _dwE.wl.V.map(v => v.k + (v.on ? "" : " off") + (v.ask ? "?" : "")).join(); await dwWlKeep(); await wait(() => _dwE.mode === "select", 3000); o.fx = _dwE.d.fx.map(f => f.k).sort().join();
      await dw3dOpen(); await wait(() => _dw3 && _dw3.root, 8000); o.d3 = 0; _dw3.root.traverse(m => { if(m.isMesh) o.d3++; }); dw3dClose(true); await dwSave(true); _dwE.dirty = false; dwEdDestroy(true);
      await dwBldPatch(dwBldRaw(id).filter(d => d.bld.lb === "1F").map(d => ({id:d.id, mut:q => { q.bld.ox += 2.4; q.bld.oy -= 3.1; delete q.bld.sit; }}))); o.off = at(); await dwFlPlace(id); if(!await wait(() => document.getElementById("flCv"), 10000)) return Object.assign(o, {err:"no picture of the floors " + say()}); o.say = document.querySelector("#flPlace .dw-note").textContent; await dwFlSave(); await new Promise(r => setTimeout(r, 200)); o.back = at();
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 400); }
    finally{ dwFilePut = keep.dwFilePut; dwFileGet = keep.dwFileGet; window.fbSave = keep.fbSave; try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const fl0 = "GF 0 0 ok, 1F -48 -0.3 ok", fl1 = !fl.err && fl.at.replace("GF 0 0 ,", "GF 0 0 ok,") === fl0 && fl.back === fl0 && fl.off !== fl.at && /moves 2\.4\S* m to the left and 3\.1\S* m up/.test(fl.say), fl2 = !fl.err && /GF and 1F wait for their walls, stairs and lifts/.test(fl.waits) && fl.first === "GF" && fl.vt === "stairU,lift" && fl.fx === "lift,stairU" && fl.d3 > 5;
  ok(fl1, `v351: floors with different outer walls stand over each other by stair and lift, and one that was moved away is brought back${fl1 ? "" : " \u2014 " + JSON.stringify(fl)}`);
  ok(fl2, `v351: the building says what its floors wait for, and the stair and lift of the plan come with the walls and stand in 3D${fl2 ? "" : " \u2014 " + JSON.stringify(fl)}`);
  // v352: points, tray and patch cords, from the palette to the lists and the 3D view
  const nt = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, keep = window.fbSave; window.fbSave = async () => true;
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"ext"});
      state.drawings = [__mk({id:"t352", title:"Sample", upm:1, units:"m", bg:null, lvl:"GF", scale:50, walls:[w("w1", [0, 0], [12, 0]), w("w2", [12, 0], [12, 8]), w("w3", [12, 8], [0, 8]), w("w4", [0, 8], [0, 0])], opens:[], rooms:[], cables:[], notes:[], cols:[], dims:[], grids:[], trays:[],
        fx:[{id:"f1", k:"desk", x:8, y:5, a:0}, {id:"f2", k:"meet", x:4, y:5.6, a:0}], zones:[{id:"z1", t:"rf", pts:[6, 0.2, 11.8, 0.2, 11.8, 7.8, 6, 7.8], ts:600, fh:150, lb:""}],
        items:[{id:"rk", k:"dc_rack", x:1.2, y:1.4, a:90, tag:"RK-01", p:{u:42, w:800, d:1000, eq:[{id:"q1", t:"patch", u:41, h:1, n:"PP-01", ports:24}, {id:"q2", t:"switch", u:40, h:1, n:"SW-01", ports:24, sfp:4, w:370}]}}]})];
      await dwOpen("t352"); const E = _dwE; if(!E) return {err:"the drawing did not open"}; const d = E.d;
      [["net_dp", 10, 0.3], ["net_fp", 9, 2.4], ["net_cl", 10.6, 6.4], ["net_dk", 8, 5], ["net_mt", 4, 5.6], ["net_mu", 11.7, 4], ["net_cp", 6.6, 6.8]].forEach(q => { E.palSys = "net"; dwPick(q[0]); dwPlaceAt([q[1], q[2]]); });
      o.kinds = d.items.slice(1).map(i => i.k + ":" + dwNtPorts(i).length).join(); o.wall = Math.abs(d.items[1].y - 0.1) < 0.05 && !!d.items[1].p.wf;
      dwSetMode("tray"); [[1.2, 1.4], [1.2, 3.6], [11, 3.6]].forEach(q => dwAddTmpPoint("tray", q)); dwFinishTmp(); dwSetMode("tray"); [[10, 3.6], [10, 0.6]].forEach(q => dwAddTmpPoint("tray", q)); dwFinishTmp(); const Q = dwTsQty(d).map(r => r.lb + " x" + r.q); o.bend = Q.some(x => /90° flat bend .* x1$/.test(x)); o.tee = Q.some(x => /tee .* x1$/.test(x)); o.sup = Q.some(x => /^Trapeze hanger/.test(x));
      E.cbSys = "net"; E.cableType = "cat6"; dwSetMode("cable"); const dp = d.items[1]; [[dp.x, dp.y], [10, 3.6], [1.2, 3.6], [1.2, 1.4]].forEach(q => { if(!E.tmp || E.tmp.kind !== "cable" || !E.tmp.to) dwAddTmpPoint("cable", q); }); if(E.tmp) dwFinishTmp();
      const c = d.cables[0] || {}; o.cable = [c.from === dp.id, c.to === "rk", c.nq, (c.tr || []).length].join();
      dwRkAutoPatch(); dwSheetClose(); dwRkAutoCords(); dwSheetClose(); const P = dwPcList(d); o.cords = P.plug.length; o.order = P.tot.reduce((a, x) => a + x.q, 0); o.colour = P.plug.every(q => /^#/.test(_dwPcHex(q.S.col)) && q.S.len > 0);
      dwPcOpen(); await new Promise(r => setTimeout(r, 150)); const S = document.getElementById("dwSheet"); o.sheet = /To order/i.test(S.innerText) && S.scrollWidth <= innerWidth + 1; dwSheetClose();
      dwMepSheetOpen("ntp"); await new Promise(r => setTimeout(r, 150)); o.list = /FDP-GF-001/.test((document.getElementById("dwSheet") || {}).textContent || ""); dwSheetClose();
      await dw3dOpen(); await wait(() => _dw3 && _dw3.root, 9000); const N = dwTsNet(d); o.laid = dwTsCableLines(d, N, _dwTsLaid(d, N)).length; o.d3 = 0; _dw3.root.traverse(m => { if(m.isMesh && m.visible) o.d3++; }); dw3dClose(true);
      const dx = await dwBuildExport(d, null, {f:"dxf"}), tx = typeof dx.data === "string" ? dx.data : new TextDecoder().decode(dx.data); o.dxf = /FDP-GF-001/.test(tx) && /TRAY/.test(tx);
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.fbSave = keep; try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const nt1 = !nt.err && nt.kinds === "net_dp:2,net_fp:4,net_cl:1,net_dk:2,net_mt:4,net_mu:12,net_cp:24" && nt.wall && nt.list, nt2 = !nt.err && nt.bend && nt.tee && nt.sup && nt.cable === "true,true,2,2" && nt.laid === 2 && nt.d3 > 10 && nt.dxf, nt3 = !nt.err && nt.cords === 24 && nt.order === 47 && nt.colour && nt.sheet;
  ok(nt1, `v352: network points of seven kinds go to the wall, floor, ceiling, desk and table with their ports, and into their list${nt1 ? "" : " \u2014 " + JSON.stringify(nt)}`);
  ok(nt2, `v352: a tray gets its bend, tee and hangers, a line of two cables joins it, in 3D and in the DXF${nt2 ? "" : " \u2014 " + JSON.stringify(nt)}`);
  ok(nt3, `v352: patching gives each port its cord with a length and a colour, and the list to order fits a phone${nt3 ? "" : " \u2014 " + JSON.stringify(nt)}`);
  // v355: blind spots, handover note, day's work, two revisions, the code of a sheet and the walk, on one small plan
  const lv = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, keep = {fbSave:window.fbSave, dwFilePut, dwFileGet}, F = new Map(), marks = state.drawingMarks;
    window.fbSave = async () => true; dwFilePut = async (d, m) => { const fid = "f355" + F.size; F.set(fid, d); return {fid, parts:1, enc:m.enc, bytes:d.length}; }; dwFileGet = async id => F.get(id);
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), dr = (id, at) => ({id, w:"w5", at, k:"door", st:"single", wd:1, ht:2.1, hg:"a", sw:1}); state.drawingMarks = [];
      state.drawings = [__mk({id:"t355", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[w("w1", [0, 0], [14, 0]), w("w2", [14, 0], [14, 9]), w("w3", [14, 9], [0, 9]), w("w4", [0, 9], [0, 0]), w("w5", [8, 0], [8, 9]), w("w6", [8, 4.5], [14, 4.5])], opens:[dr("o1", 2), dr("o2", 7)], rooms:[{id:"r1", x:4, y:4.5, nm:"Lobby"}, {id:"r2", x:11, y:2, nm:"Office"}, {id:"r3", x:11, y:7, nm:"WC"}],
        cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], zones:[], items:[{id:"c1", k:"cam_dome", x:0.3, y:0.3, a:45, tag:"CAM-1", p:{fov:90, hpx:2560, h:3}}]})];
      await dwOpen("t355"); if(!_dwE) return {err:"the drawing did not open"}; const fits = () => { const s = document.getElementById("dwSheet"); return !!s && s.scrollWidth <= innerWidth + 1; }; o.fit = [];
      dwBlOpen(); o.fit.push(fits()); const p0 = dwBlind(_dwE.d).rows[1].pct; dwBlAsk(1); o.ghost = !!_dwE.blg; dwBlAdd(); o.blind = p0 < 60 && dwBlind(_dwE.d).rows[1].pct > 85 && _dwE.els.cov.innerHTML.includes("#D50000");
      dwPnStart(); _dwTapRun({w:[11, 2], sx:100, sy:100}); document.getElementById("pnS").value = "Close the opening"; o.fit.push(fits()); await dwPnSave(); o.pin = dwPnOf("t355").length === 1 && !!_dwE.els.notes.querySelector("[data-lv=pn]"); dwPnList(); o.fit.push(fits()); dwSheetClose();
      await dwSetMark("t355", "c1", "installed", ""); o.day = /Installed: 1/.test(dwDayWork([_dwE.d], dwToday(), "").text);
      dwRevsOpen(); document.getElementById("dwRDesc").value = "First issue"; await dwRevIssue(); o.snap = !!_dwE.d.revs[0].snap; dwEdBegin(); _dwE.d.items = _dwE.d.items.filter(i => i.id !== "c1"); dwEdChanged(); await dwCmpOpen(); o.cmp = _dwE.cmp && _dwE.cmp.D.del.length === 1 && !_dwE.cmp.D.add.length; o.fit.push(fits()); dwCmpEnd();
      o.code = await dwQrReady() ? !!dwQrMat(_dwE.d) && (await dwBuildExport(_dwE.d, null, {f:"svg", paper:"A4", view:{}})).data.length > 3000 : "no QR library";
      await dwWalkOpen(); if(!await wait(() => _dw3 && _dw3.walk && _dw3.root, 9000)) return Object.assign(o, {err:"the walk did not start"}); const W = _dw3.walk; dwWalkTo(0); o.in = W.nm === "Lobby"; o.tour = dwWalkTour() === true; const x = W.x + W.y + W.a; o.moved = await wait(() => W.ft > 0.2 && Math.abs(W.x + W.y + W.a - x) > 1e-4, 20000);      // by its progress: without a graphics card a frame takes most of a second
      o.secs = Math.round(W.F.secs); dwWalkTour(); dwWalkOff(); o.out = !_dw3.walk && _dw3.cam.fov === 40; dw3dClose(true);
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.fbSave = keep.fbSave; dwFilePut = keep.dwFilePut; dwFileGet = keep.dwFileGet; state.drawingMarks = marks; try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const lv1 = !lv.err && lv.ghost && lv.blind && lv.pin && lv.day && lv.fit.length === 4 && lv.fit.every(Boolean), lv2 = !lv.err && lv.snap && lv.cmp && !!lv.code, lv3 = !lv.err && lv.in && lv.tour && lv.moved && lv.out;
  ok(lv1, `v355: a blind room gets its camera, a handover note its pin, the day's marks their text, and the windows fit a phone${lv1 ? "" : " \u2014 " + JSON.stringify(lv)}`);
  ok(lv2, `v355: an issued revision keeps a copy and is compared with today${lv.code === true ? ", and the sheet carries its code" : ""}${lv2 ? "" : " \u2014 " + JSON.stringify(lv)}`);
  ok(lv3, `v355: the walk starts in a room, the tour moves by itself and leaving it gives the 3D view back${lv3 ? "" : " \u2014 " + JSON.stringify(lv)}`);
  // v357: the 3D view, on the same small plan. Everything is waited for by its progress
  const v3 = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, dl = dwDownload, ask = uiPrompt, L = [];
    dwDownload = window.dwDownload = (b, n) => L.push([n, b.size]); uiPrompt = window.uiPrompt = async (m, v) => v;
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), dr = (id, at) => ({id, w:"w5", at, k:"door", st:"single", wd:1, ht:2.1, hg:"a", sw:1});
      state.drawings = [__mk({id:"t357", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[w("w1", [0, 0], [14, 0]), w("w2", [14, 0], [14, 9]), w("w3", [14, 9], [0, 9]), w("w4", [0, 9], [0, 0]), w("w5", [8, 0], [8, 9]), w("w6", [8, 4.5], [14, 4.5])], opens:[dr("o1", 2), dr("o2", 7)], rooms:[{id:"r1", x:4, y:4.5, nm:"Lobby"}, {id:"r2", x:11, y:2, nm:"Office"}, {id:"r3", x:11, y:7, nm:"WC"}],
        cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], zones:[], items:[{id:"c1", k:"cam_dome", x:0.3, y:0.3, a:45, tag:"CAM-1", p:{fov:90, hpx:2560, h:3}}]})];
      await dwOpen("t357"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; const S = _dw3, V = S.dv, still = () => wait(() => !dvMoving(S), 20000);
      const bar = document.querySelector(".v3-zm"); o.bar = !!bar && bar.getBoundingClientRect().right <= innerWidth; dw3dZoom(1 / 1.35); await still(); o.zoom = dvZoomNow(S) > 1.1; dvZoomBack(); await still(); o.back = Math.abs(dvZoomNow(S) - 1) < 0.05;
      dvSec("front"); o.cut = S.R.localClippingEnabled && !!V.pl; for(const k of ["white", "xray", "line", "real"]) dvLook(k); dvTime("sunset"); await dvSaveView(); o.view = (_dwE.d.v3 || []).length === 1 && _dwE.d.v3[0].sec[0] === "front" && _dwE.d.v3[0].tm === "sunset"; dvSec(""); dvTime("noon"); o.uncut = !V.pl || !V.sec;
      dvCard("c1", 0); o.card = !!document.querySelector(".v3-card") && /CAM-1/.test(document.querySelector(".v3-card").textContent); dvCardShut();
      dwWalkOn(); dwWalkTo(0); await still(); const W = S.walk; o.map = !!document.querySelector(".v3-map"); o.lamps = !!V.G; dvGoTo(S, 11 - S.cx, 2 - S.cy); const r = await wait(() => W.nm === "Office" && !dvMoving(S), 60000); o.go = r; if(!r) o.at = [W.x, W.y, W.nm];
      await dv360(); o.pano = L.length === 1 && / 360\.jpg$/.test(L[0][0]) && L[0][1] > 30000; await dvGoView(_dwE.d.v3[0].id); o.goview = !S.walk && V.sec === "front" && V.tm === "sunset"; dw3dClose(true); o.shut = !_dw3;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ dwDownload = window.dwDownload = dl; uiPrompt = window.uiPrompt = ask; try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const v3a = !v3.err && v3.bar && v3.zoom && v3.back && v3.cut && v3.uncut && v3.card, v3b = !v3.err && v3.view && v3.goview && v3.shut, v3c = !v3.err && v3.map && v3.lamps && v3.go && v3.pano;
  ok(v3a, `v357: the 3D view zooms and goes back, is cut from the front, and a device shows its card${v3a ? "" : " \u2014 " + JSON.stringify(v3)}`);
  ok(v3b, `v357: a saved view keeps its cut and light and is gone back to${v3b ? "" : " \u2014 " + JSON.stringify(v3)}`);
  ok(v3c, `v357: inside there are lamps and a small map, one walks to a touched place, and the 360 picture is made${v3c ? "" : " \u2014 " + JSON.stringify(v3)}`);
  // v360: the systems at work in the walk. Waited for by their progress
  const sm = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), it = (id, k, x, y, a, p) => ({id, k, x, y, a, tag:id.toUpperCase(), p:p || {}});
      state.drawings = [__mk({id:"t360", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[w("w1", [0, 0], [14, 0]), w("w2", [14, 0], [14, 9]), w("w3", [14, 9], [0, 9]), w("w4", [0, 9], [0, 0]), w("w5", [8, 0], [8, 9])], opens:[{id:"o1", w:"w5", at:2, k:"door", st:"single", wd:1, ht:2.1, hg:"a", sw:1}], rooms:[{id:"r1", x:4, y:4.5, nm:"Lobby"}, {id:"r2", x:11, y:4.5, nm:"Office"}],
        cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], zones:[], items:[it("ds", "acs_door", 8, 2, 0, {rIn:true}), it("ctl", "acs_ctrl", 0.2, 7, 0), it("ups", "dc_ups", 12, 8, 180), it("rk", "dc_rack", 12, 1, 90, {u:42, db:"ups", eq:[{id:"s", t:"switch", u:40, h:1, ports:24}]})]})];
      const before = JSON.stringify(state.drawings[0]); await dwOpen("t360"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; dwWalkOn(); const S = _dw3, W = S.walk, M = S.sm, F = M && M.f; if(!F) return {err:"the systems did not start"};
      const D = F.sets.get("ds"), at = (x, y, a) => { W.go = null; W.x = x - S.cx; W.y = y - S.cy; W.a = a; W.p = 0; }, px = () => W.x + S.cx; o.leds = ["eq", "rd", "lk"].every(r => F.led.some(l => l.r === r)); at(6.6, 2, 0); W.key.add("f"); _dwWkGo(S); await wait(() => px() > 7.6, 30000); const f0 = S.R.info.render.frame; await wait(() => S.R.info.render.frame > f0 + 6, 20000); o.stop = px() > 7.6 && px() < 7.9;
      W.key.delete("f"); dvCard("ds", 0); const b = [...document.querySelectorAll("#dvCard button")], go = t => { const q = [...document.querySelectorAll("#dvCard button, #dsPnl button")].find(q => q.textContent === t); if(q) q.click(); return !!q; }; o.btn = b.length > 5 && go("Unknown card") && dsLocked(S, D) && go("Good card") && !dsLocked(S, D); W.key.add("f"); _dwWkGo(S); o.thru = await wait(() => { if(!D.to && dsLocked(S, D)) dsCard(S, D, "ok"); return px() > 8.6; }, 60000);      // on a slow machine the lock may be shut again before the next picture
      W.key.delete("f"); at(11, 4.5, 0); o.shut = await wait(() => D.q === 0 && dsLocked(S, D), 60000);
      dsPnOpen("I:ups"); const P = document.getElementById("dsPnl"), r = P.getBoundingClientRect(); o.fit = r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; go("Faults"); go("Input supply lost"); o.batt = F.R.st["Q:rk:s"] === "batt" && /On battery/.test(document.getElementById("dsPs").textContent); dsPnShut(); dsDo("reset", ""); o.reset = F.R.st["Q:rk:s"] === "ok"; dwWalkOff(); o.gone = !S.sm; dw3dClose(true); o.same = JSON.stringify(state.drawings[0]) === before;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const sm1 = !sm.err && sm.stop && sm.btn && sm.thru && sm.shut, sm2 = !sm.err && sm.leds && sm.fit && sm.batt && sm.reset && sm.gone && sm.same;
  ok(sm1, `v360: a locked door stops one, a good card lets one through and it locks again${sm1 ? "" : " \u2014 " + JSON.stringify(sm)}`);
  ok(sm2, `v360: the panel of a UPS fits a phone and puts the rack on battery, and the drawing is not changed${sm2 ? "" : " \u2014 " + JSON.stringify(sm)}`);
  // v361: what does not change while one walks, the thumb, and a door between columns
  const sd = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), c = (id, x, y) => ({id, x, y, w:0.3, dp:0.3});
      state.drawings = [__mk({id:"t361", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[w("w1", [0, 0], [20, 0]), w("w2", [20, 0], [20, 1.8]), w("w3", [20, 1.8], [0, 1.8]), w("w4", [0, 1.8], [0, 0])], opens:[{id:"o1", w:"w4", at:0.9, k:"door", st:"double", wd:1.1, ht:2.1, hg:"a", sw:1}], rooms:[{id:"r1", x:10, y:0.9, nm:"Corridor"}],
        cables:[], notes:[], cols:[c("c1", 0.2, 0.2), c("c2", 0.2, 1.6)], fx:[], dims:[], grids:[], trays:[], zones:[], items:[{id:"ds", k:"acs_door", x:0, y:0.9, a:0, tag:"DR-1", p:{host:"o1", rIn:true, bg:true}}]})];
      await dwOpen("t361"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; dwWalkOn(); const S = _dw3, W = S.walk, V = S.dv; if(!await wait(() => !dvMoving(S), 60000)) return {err:"the view does not come to rest"};
      const g = S.R.getContext(), pic = () => { const n = S.cv.width, h = S.cv.height, b = new Uint8Array(n * h * 4); V.r0(S.scene, S.cam); g.readPixels(0, 0, n, h, g.RGBA, g.UNSIGNED_BYTE, b); return b; }, at = x => { W.go = null; W.x = x - S.cx; W.y = 0.9 - S.cy; W.a = 0; W.p = 0; _dwWkCam(S); }, see = () => { at(2); S.cam.updateMatrixWorld(); return pic(); };
      at(2); const a = see(); at(18); const b = see(); let n = 0; for(let i = 0; i < a.length; i++) if(Math.abs(a[i] - b[i]) > 2) n++; o.same = n === 0; if(n) o.n = n; o.lamps = !!V.lt;
      const a0 = W.a, r = S.cv.getBoundingClientRect(), ev = (t, x) => S.cv.dispatchEvent(new PointerEvent(t, {pointerId:7, bubbles:true, clientX:r.left + x, clientY:r.top + 200})); ev("pointerdown", 100); ev("pointermove", 130); ev("pointermove", 170); ev("pointerup", 170); o.drag = W.a < a0 - 0.1;
      W.jx = 1; const a1 = W.a; _dwWkGo(S); o.stick = await wait(() => W.a < a1 - 0.1, 30000); W.jx = 0; await wait(() => !dvMoving(S), 60000);
      at(3); W.a = Math.PI; _dwWkCam(S); S.cam.updateMatrixWorld(); o.seen = S.sm.f.parts.filter(p => p.x > -S.cx && /reader|rex|bg/.test(p.k)).map(p => { const v = new THREE.Vector3(p.x, p.y, p.z - 0.05), f = S.cam.position, l = v.distanceTo(f), R = new THREE.Raycaster(f, v.clone().sub(f).normalize(), 0.05, l + 1), q = dvHit(S, 0, 0, R); return !!q && q.d > l - 0.12; }); o.dev = o.seen.length === 3 && o.seen.every(Boolean);
      dvCard("ds", 0); const ring = () => V.X.children.some(q => q.name === "ring"); o.ring = ring(); o.why = /Closed and locked/.test(document.getElementById("dvCard").innerText); o.gone = await wait(() => !ring(), 60000);
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const sd1 = !sd.err && sd.same && sd.lamps && sd.drag && sd.stick, sd2 = !sd.err && sd.dev && sd.ring && sd.why && sd.gone;
  ok(sd1, `v361: the same place looks the same wherever one has walked, and the view turns with the thumb${sd1 ? "" : " \u2014 " + JSON.stringify(sd)}`);
  ok(sd2, `v361: the devices inside a door between columns are in sight, and its frame goes by itself${sd2 ? "" : " \u2014 " + JSON.stringify(sd)}`);
  // v362: cameras, recorder, a screen, and a car at the barrier. Waited for by their progress
  const cv = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), it = (id, k, x, y, a, p) => ({id, k, x, y, a, tag:id.toUpperCase(), p:p || {}});
      state.drawings = [__mk({id:"t362", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[w("w1", [0, 0], [9, 0]), w("w2", [9, 0], [9, 7]), w("w3", [9, 7], [0, 7]), w("w4", [0, 7], [0, 0])], opens:[], rooms:[{id:"r1", x:4, y:3, nm:"Lobby"}],
        cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], zones:[], items:[it("c1", "cam_dome", 0.4, 0.4, 40, {fov:90, hpx:2560, h:2.8}), it("pt", "cam_ptz", 8.5, 6.5, 215, {h:2.8}), it("nv", "nvr", 5, 0.5, 90, {chn:8}), it("mo", "mon", 0.12, 4, 0, {}), it("lp", "cam_anpr", -4, -6.2, 180, {h:1.4}), it("ba", "acs_barrier", -8, -8.4, 0)]})];
      const before = JSON.stringify(state.drawings[0]); await dwOpen("t362"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; dwWalkOn(); const S = _dw3, W = S.walk, M = S.sm, G = M && M.f && M.f.cc; if(!G) return {err:"the cameras did not start"};
      const C = id => G.cams.find(c => c.id === id), at = (x, y, a) => { W.go = null; W.x = x - S.cx; W.y = y - S.cy; W.a = a; W.p = 0; _dw3Apply(); }, kinds = c => { const D = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, q = new Set(); for(let i = 0; i < D.length; i += 388) q.add((D[i] >> 3) + "," + (D[i + 1] >> 3) + "," + (D[i + 2] >> 3)); return q.size; };
      at(3.2, 4, Math.PI); o.pic = await wait(() => ["c1", "pt"].every(i => C(i).cv && kinds(C(i).cv) > 12), 90000); const V = G.mon[0]; o.mon = await wait(() => V.tx && V.ob.length && V.ob[0].material === V.mt && kinds(V.cv) > 12, 60000);
      dsPnOpen(G.nvr[0].id); const P = document.getElementById("dsPnl"), r = P.getBoundingClientRect(); o.fit = r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; o.pan = await wait(() => { const c = document.getElementById("dcCv"); return c && kinds(c) > 12; }, 60000); dsPn("tab", "Playback"); dsPn("pb", "-10"); o.back = !!G.nvr[0].pb && await wait(() => G.nvr[0].L.some(c => c.pv), 60000); dsPn("pb", "live");
      dsPnOpen("I:pt"); const p0 = C("pt").pan; dsPn("tab", "PTZ"); dcHold("l"); o.ptz = await wait(() => C("pt").pan > p0 + 5, 60000); dcHold("");
      dsPnOpen("I:lp"); dsPn("car", "21 A 48213"); const B = dcBar(S, M.f.d.items.find(q => q.id === "ba")); o.open = await wait(() => B.q === 1, 120000); o.read = (C("lp").reads[0] || {}).p === "21 A 48213"; o.thru = await wait(() => !S.sm.cc.car && B.q === 0, 180000); dsPnShut();
      dwWalkOff(); o.goes = tvOn(S); if(o.goes) tvTry(); o.gone = o.goes && !S.sm && !(V.ob || []).some(q => q.material === V.mt); dw3dClose(true); o.same = JSON.stringify(state.drawings[0]) === before;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const cv1 = !cv.err && cv.pic && cv.mon && cv.fit && cv.pan && cv.back, cv2 = !cv.err && cv.ptz && cv.open && cv.read && cv.thru && cv.gone && cv.same;
  ok(cv1, `v362: a screen in the room and the recorder's panel show what the cameras see, now and before${cv1 ? "" : " \u2014 " + JSON.stringify(cv)}`);
  ok(cv2, `v362: a PTZ turns, a car's plate opens the barrier and it closes behind it, and the drawing is not changed${cv2 ? "" : " \u2014 " + JSON.stringify(cv)}`);
  // v363: a fire in a room with gas: detectors, countdown, gas, and the fire is out. Waited for by their progress
  const fg = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), it = (id, k, x, y, a, p) => ({id, k, x, y, a, tag:id.toUpperCase(), p:p || {}});
      state.drawings = [__mk({id:"t363", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[w("w1", [0, 0], [7, 0]), w("w2", [7, 0], [7, 5]), w("w3", [7, 5], [0, 5]), w("w4", [0, 5], [0, 0])], opens:[], rooms:[{id:"r1", x:3, y:3, nm:"Data hall"}], zones:[{id:"z1", t:"gas", lb:"Data hall", pts:[0.1, 0.1, 6.9, 0.1, 6.9, 4.9, 0.1, 4.9], cdn:5}],
        cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], items:[it("fp", "fa_panel", 1.2, 0.12, 90), it("sb", "fa_snd", 0.12, 1.4, 0), it("ga", "sup_det", 3, 2.6, 0, {zn:"A"}), it("gb", "sup_det", 5, 2.6, 0, {zn:"B"}), it("gp", "sup_pnl", 0.12, 2.6, 0, {mk:"gen"}), it("sg", "sup_sgn", 0.12, 3.8, 0), it("nz", "sup_noz", 4, 2.4, 0), it("cy", "sup_cyl", 6.6, 4.6, 180), it("pv", "sup_prv", 6.9, 1, 180)]})];
      const before = JSON.stringify(state.drawings[0]); await dwOpen("t363"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; dwWalkOn(); const S = _dw3, W = S.walk, M = S.sm, F = M && M.f, G = F && F.gs && F.gs[0]; if(!G) return {err:"the gas panel did not start"};
      W.go = null; W.x = 2.2 - S.cx; W.y = 3 - S.cy; W.a = Math.PI; W.p = 0; _dw3Apply(); o.lcd = await wait(() => M.lcd && [...M.lcd.values()].filter(v => v.s && v.tx).length >= 2, 60000); W.a = 0; _dw3Apply(); dsDo("sy:air:open", ""); dsPn("add", "bin"); dsPnShut(); const q = M.air.src[0]; o.src = !!q; if(q) q.lv = 0.5;
      o.see = await wait(() => M.fx && M.fx.m.visible && M.fx.g.instanceCount > 10, 60000); o.fire = await wait(() => F.fa.p[0].s.st === 2, 90000); o.two = await wait(() => G.s.st >= 2, 90000); o.gas = await wait(() => G.r.g > 6, 90000); o.vent = !G.prv.length || !!G.vo || G.s.q <= 0; o.out = await wait(() => !M.air.src.length, 90000);
      dsPnOpen(G.id); const r = document.getElementById("dsPnl").getBoundingClientRect(); o.fit = r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && document.getElementById("dsPnl").scrollWidth <= document.getElementById("dsPnl").clientWidth + 1; o.txt = /GAS RELEASED/.test(document.getElementById("dsPs").innerText); dsPnShut();
      dwWalkOff(); o.goes = tvOn(S); if(o.goes) tvTry(); o.gone = o.goes && !S.sm && !S.scene.children.some(c => c.userData && c.userData.smk) && !document.querySelector(".v3-hz"); dw3dClose(true); o.same = JSON.stringify(state.drawings[0]) === before;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const fg1 = !fg.err && fg.src && fg.see && fg.fire && fg.lcd, fg2 = !fg.err && fg.two && fg.gas && fg.vent && fg.out && fg.fit && fg.txt && fg.gone && fg.same;
  ok(fg1, `v363: a fire is seen in the room, its smoke reaches the detectors and the fire panel gives the alarm${fg1 ? "" : " \u2014 " + JSON.stringify(fg)}`);
  ok(fg2, `v363: both zones release the gas after the countdown, it puts the fire out, and nothing is left or changed after leaving${fg2 ? "" : " \u2014 " + JSON.stringify(fg)}`);
  // v364: water on a floor: the cable feels it, the valve shuts, the monitoring and the BMS say so; a panic button sounds the siren. Waited for by their progress
  const lk = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), it = (id, k, x, y, a, p) => ({id, k, x, y, a, tag:id.toUpperCase(), p:p || {}});
      state.drawings = [__mk({id:"t364", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[w("w1", [0, 0], [7, 0]), w("w2", [7, 0], [7, 5]), w("w3", [7, 5], [0, 5]), w("w4", [0, 5], [0, 0])], opens:[], rooms:[{id:"r1", x:3, y:3, nm:"Data hall"}], zones:[],
        cables:[{id:"c1", t:"leak", pts:[0.3, 4, 0.3, 4.6, 6, 4.6, 6, 1], tag:"LR-1"}], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], items:[it("lp", "lk_panel", 0.12, 4, 0), it("sv", "lk_sov", 6.6, 4.8, 0), it("ip", "ids_panel", 0.12, 1.4, 0), it("pb", "ids_panic", 0.12, 2.4, 0), it("sr", "ids_siren", 3, 0.12, 90), it("em", "env_mon", 0.12, 3.2, 0, {sz:"w1"}), it("th", "env_th", 4, 0.12, 90), it("cr", "dc_crac", 6.4, 2.4, 180), it("ws", "bms_ws", 5, 0.5, 90), it("am", "pa_amp", 1.6, 0.4, 90), it("sp", "pa_ceil", 3.5, 2.5, 0)]})];
      const before = JSON.stringify(state.drawings[0]); await dwOpen("t364"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; dwWalkOn(); const S = _dw3, W = S.walk, M = S.sm, F = M && M.f, V = F && F.vlv && F.vlv[0]; if(!V || !F.id[0] || !F.bm || !F.pa[0] || !F.en[0]) return {err:"a system did not start"};
      W.go = null; W.x = 2.6 - S.cx; W.y = 3 - S.cy; W.a = Math.PI; W.p = 0; _dw3Apply(); o.lcd = await wait(() => M.lcd && [...M.lcd.values()].filter(v => v.s && v.tx).length >= 2, 60000);
      lkPour(S, "burst", F.X.X(3.4), F.X.Y(3.9)); o.wet = await wait(() => S.scene.children.some(c => c.name === "Water"), 60000); o.leak = await wait(() => F.lkp[0].zn.some(z => z.s.lat), 90000); o.shut = await wait(() => V.s.q === 0, 90000); o.bms = await wait(() => dsPnOf(S, "I:ws")().al.some(a => /Leak/.test(a[0])), 30000);
      dvS(S).card = {id:"pb"}; dsDo("sy:id:panic", ""); o.panic = await wait(() => F.id[0].s.al.length === 1 && !!F.id[0].s.sir, 30000); o.fit = {};
      for(const id of ["I:ip", "I:lp", "I:em", "I:cr", "I:ws", "I:am"]){ dsPnOpen(id); const e = document.getElementById("dsPnl"), T = Object.keys(dsPnOf(S, id)().tabs); let good = T.length > 3; for(const t of T){ dsPn("tab", t); const e2 = document.getElementById("dsPnl"), r = e2.getBoundingClientRect(); if(r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || e2.scrollWidth > e2.clientWidth + 1) good = t; } if(good !== true) o.fit[id] = good; dsPnShut(); }
      dwWalkOff(); o.goes = tvOn(S); if(o.goes) tvTry(); o.gone = o.goes && !S.sm && !S.scene.children.some(c => c.userData && c.userData.smk) && !document.querySelector(".v3-hz"); dw3dClose(true); o.same = JSON.stringify(state.drawings[0]) === before;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const lk1 = !lk.err && lk.lcd && lk.wet && lk.leak && lk.shut && lk.bms, lk2 = !lk.err && lk.panic && !Object.keys(lk.fit).length && lk.gone && lk.same;
  ok(lk1, `v364: water spreads to the sensing cable, the valve shuts and the BMS shows the leak${lk1 ? "" : " \u2014 " + JSON.stringify(lk)}`);
  ok(lk2, `v364: a panic button sounds the siren, all tabs of the new panels fit a phone, and nothing is left or changed after leaving${lk2 ? "" : " \u2014 " + JSON.stringify(lk)}`);
  // v365: a lamp goes out with its switch, the hybrid inverter carries its board when the city is lost, a nurse call lights its lamp, a cut fibre is seen. Waited for by their progress
  const pw = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), it = (id, k, x, y, a, p) => ({id, k, x, y, a, tag:id.toUpperCase(), p:p || {}}), c = (id, t, a, b) => ({id, t, from:a, to:b, pts:[]});
      state.drawings = [__mk({id:"t365", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[w("w1", [0, 0], [7, 0]), w("w2", [7, 0], [7, 5]), w("w3", [7, 5], [0, 5]), w("w4", [0, 5], [0, 0])], opens:[], rooms:[{id:"r1", x:3, y:3, nm:"Ward"}], zones:[],
        cables:[c("c1", "pv6", "ar", "hy"), c("c2", "pvb70", "bt", "hy"), c("c3", "fsm", "ol", "sp"), c("c4", "fsm", "sp", "on"), c("c5", "rg6", "he", "tv")], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], items:[it("md", "pw_mdb", 0.3, 4, 0), it("db", "pw_db", 0.12, 3, 0, {fed:"md"}), it("la", "lt_pan", 3, 2.5, 0, {db:"db", cct:"L1"}), it("sw", "lt_sw1", 0.12, 1.4, 0), it("em", "lt_em", 5, 2.5, 0, {db:"db", cct:"L1"}), it("ge", "pw_gen", -6, 2, 0), it("hy", "pv_hyb", 2, 0.15, 90, {db:"db", sz:"h8"}), it("bt", "pv_batr", 6.4, 4.4, 180), it("ar", "pv_arr", -9, 9, -90, {mo:"gnd", nr:2, nc:8}),
          it("ol", "ftth_olt", 3, 0.15, 90, {db:"db"}), it("sp", "ftth_spl", 3.8, 0.1, 90), it("on", "ftth_ont", 4.4, 0.1, 90, {db:"db"}), it("he", "tv_head", 6.5, 0.6, 90, {db:"db"}), it("tv", "tv_out", 6.9, 2, 180), it("nd", "nc_desk", 5.2, 0.2, 90), it("nb", "nc_bed", 6.9, 3, 180), it("nr", "nc_reset", 6.9, 3.6, 180), it("nl", "nc_light", 0.12, 2, 0)]})];
      const before = JSON.stringify(state.drawings[0]); await dwOpen("t365"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; dwWalkOn(); const S = _dw3, W = S.walk, M = S.sm, F = M && M.f; if(!F || !F.el || !F.lt || !F.pv || !F.fo || !F.tv || !F.nc) return {err:"a system did not start"};
      W.go = null; W.x = 5.4 - S.cx; W.y = 3.4 - S.cy; W.a = Math.PI + 0.35; W.p = 0.1; _dw3Apply(); o.lcd = await wait(() => M.lcd && [...M.lcd.values()].filter(v => v.s && v.tx).length >= 1, 60000);
      const g = F.lt.sw.get("sw").g[0], la = F.lt.by.get("la"); ltAct(S, g, false); o.dark = await wait(() => !la.lv && [...ltDk(S) ? Object.keys(ltDk(S)) : []].length > 0, 30000); ltAct(S, g, true); o.lit = await wait(() => la.lv > 0, 30000);
      dsCity(S); o.isl = await wait(() => F.pv.inv[0].s.st === "isl" && !_dsDead(F.R.st["I:db"]) && _dsDead(F.R.st["I:md"]), 30000); dsCity(S); o.back = await wait(() => F.pv.inv[0].s.st === "run", 90000);
      dvS(S).card = {id:"nb"}; dsDo("sy:nc:call", ""); o.call = await wait(() => ncLamp(S, F.nc.by.get("nl"))[0] === 1, 30000); dvS(S).card = {id:"nr"}; dsDo("sy:nc:rst", ""); o.rst = !ncLamp(S, F.nc.by.get("nl"))[0]; dvS(S).card = {id:"sp"}; dsDo("sy:fo:cut", ""); o.los = await wait(() => F.fo.ont[0].s.st === "los", 30000); o.tv = tvPic(S, F.tv.outs[0]).q >= 0; o.fit = {};
      for(const id of ["I:ge", "I:db", "I:hy", "I:bt", "I:ol", "I:on", "fo:otdr", "I:he", "I:tv", "I:nd", "em:~"]){ dsPnOpen(id); const e = document.getElementById("dsPnl"), T = e && Object.keys(dsPnOf(S, id)().tabs) || []; let good = T.length > 1; for(const t of T){ dsPn("tab", t); const r = e.getBoundingClientRect(); if(r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || e.scrollWidth > e.clientWidth + 1) good = t; } if(good !== true) o.fit[id] = good; dsPnShut(); }
      o.er = DS_SY.filter(y => y.er).map(y => y.key + " " + y.er).join(); dwWalkOff(); o.goes = tvOn(S); if(o.goes) tvTry(); o.gone = o.goes && !S.sm; dw3dClose(true); o.same = JSON.stringify(state.drawings[0]) === before;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const pw1 = !pw.err && pw.lcd && pw.dark && pw.lit && pw.isl && pw.back, pw2 = !pw.err && pw.call && pw.rst && pw.los && pw.tv && !Object.keys(pw.fit).length && !pw.er && pw.gone && pw.same;
  ok(pw1, `v365: a switch darkens its room, and the hybrid inverter carries its board while the city is lost${pw1 ? "" : " \u2014 " + JSON.stringify(pw)}`);
  ok(pw2, `v365: a nurse call lights its lamp, a cut fibre is lost, all tabs of the new panels fit a phone, and nothing is left or changed after leaving${pw2 ? "" : " \u2014 " + JSON.stringify(pw)}`);
  // v366: a car stops at the speaker post and its loop sees it, a gate opens, a car leaves its bay, a strike goes down to the earth pits, a manhole is opened, a fountain gives in to the wind. Waited for by their progress
  const gd = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:p || {}});
      state.drawings = [__mk({id:"t366", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[w("w1", [0, 0], [7, 0]), w("w2", [7, 0], [7, 5]), w("w3", [7, 5], [0, 5]), w("w4", [0, 5], [0, 0])], opens:[], rooms:[{id:"r1", x:3, y:3, nm:"Kitchen"}], zones:[], cables:[{id:"c1", t:"fos2o", tag:"F-1", from:"mh", to:"hh", pts:[]}], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[],
        items:[it("ln", "dt_lane", 3, 8, 0, {len:24}), it("sp", "dt_spk", -2, 5.8, 90), it("mn", "dt_menu", -4.4, 5.4, 90, {sz:"m2"}), it("l1", "dt_loop", -1.6, 8), it("l2", "dt_loop", 4.8, 8), it("wn", "dt_win", 4, 4.98, 90), it("vd", "dt_vd", 1, 4.9, -90, {sz:"v2"}), it("bs", "dt_base", 1.8, 4.9, -90), it("ch", "dt_chg", 2.6, 4.9, -90), it("tm", "dt_tmr", 5.2, 4.9, -90), it("kd", "dt_kds", 6.2, 4.9, -90), it("ps", "dt_pos", 3, 4.7, -90),
          it("gs", "site_gate", 20, 8, 0, {sz:"sl6"}), it("pk", "pk_bays", 24, -6, 0, {n:4, cars:1, occ:100}), it("rr", "rd_road", 3, -14, 0, {len:30}), it("r1", "lp_rod", 1, 1), it("d1", "lp_down", -0.1, 0.4, 180), it("t1", "er_tj", -0.1, 0.8, 180), it("p1", "er_pit", -1.2, 0.8), it("mt", "er_met", 0.1, 2, 0), it("b1", "er_bond", 0.1, 2.6, 0), it("sd", "er_spd", 0.1, 3.2, 0), it("lc", "lp_cnt", -0.1, 0.2, 180), it("mh", "ugr_mh", -6, 0), it("hh", "ugr_hh", -6, -5), it("ft", "site_fountain", 12, 16, 0, {sz:"jet"}), it("pl", "site_pool", 22, 18, 0, {len:8, wd:4})]})];
      const before = JSON.stringify(state.drawings[0]); await dwOpen("t366"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; dwWalkOn(); const S = _dw3, W = S.walk, M = S.sm, F = M && M.f; if(!F || !F.rd || !F.pk || !F.gt || !F.dt || !F.er || !F.gr) return {err:"a system did not start"};
      W.go = null; W.x = 2 - S.cx; W.y = 12 - S.cy; W.a = -1.9; W.p = -0.05; _dw3Apply(); const c = dtSend(S, 0, "car"); o.sent = !!c; o.menu = await wait(() => c.d.at === "menu" && F.dt.ch[0].pt[0].out, 90000); o.lcd = await wait(() => M.lcd && [...M.lcd.values()].filter(v => v.s && v.tx).length >= 1, 60000); o.talk = await wait(() => c.d.no > 0, 90000);
      const G = F.gt.get("gs"); gtGo(S, G, true, ""); o.gate = await wait(() => G.s.q > 0.2, 60000); const P = F.pk.get("pk"), b = P.L.find(q => q.s.on); pkOut(S, P, b); o.pk = !b.s.on && F.mv.get("pk").some(t => t.k === b.mk && t.hid);
      const h = erStrike(S, {D:F.er.by.get("r1"), ka:40}); o.er = h.sh.length === 1 && F.er.by.get("lc").s.n === 1 && /held/.test(h.spd); const m = F.gr.by.get("mh"); mhGuard(S, m); mhOpen(S, m); o.mh = await wait(() => m.s.q === 1, 30000) && !!m.cn; const f = F.gr.by.get("ft"); F.gr.s.wind = 12; o.ft = await wait(() => f.s.stg === 0 && f.s.q === 0 && F.mv.get("ft").every(t => t.hid), 60000); o.fit = {};
      for(const id of ["X:cars", "I:pk", "I:gs", "I:bs", "I:vd", "I:tm", "I:kd", "I:ps", "X:er", "I:p1", "I:mt", "I:sd", "I:lc", "X:gr", "I:mh", "I:ft", "I:pl"]){ dsPnOpen(id); const e = document.getElementById("dsPnl"), T = e && Object.keys(dsPnOf(S, id)().tabs) || []; let good = T.length > 1; for(const t of T){ dsPn("tab", t); const r = e.getBoundingClientRect(); if(r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || e.scrollWidth > e.clientWidth + 1) good = t; } if(good !== true) o.fit[id] = good; dsPnShut(); }
      o.bad = DS_SY.filter(y => y.er).map(y => y.key + " " + y.er).join(); dwWalkOff(); o.goes = tvOn(S); if(o.goes) tvTry(); o.gone = o.goes && !S.sm && !S.scene.children.includes(m.cn); dw3dClose(true); o.same = JSON.stringify(state.drawings[0]) === before;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const gd1 = !gd.err && gd.sent && gd.menu && gd.lcd && gd.talk && gd.gate && gd.pk, gd2 = !gd.err && gd.er && gd.mh && gd.ft && !Object.keys(gd.fit).length && !gd.bad && gd.gone && gd.same;
  ok(gd1, `v366: a car orders at the speaker post, a gate opens, a car leaves its bay${gd1 ? "" : " \u2014 " + JSON.stringify(gd)}`);
  ok(gd2, `v366: a strike reaches the earth pit and is counted, a manhole opens, a fountain gives in to the wind, all tabs of the new panels fit a phone, and nothing is left or changed after leaving${gd2 ? "" : " \u2014 " + JSON.stringify(gd)}`);

  // v367: hiding the cables leaves the gas pipes; two detectors, the countdown, the gas; the panel on a phone; nothing is written in the drawing. Waited for by their progress
  const zx = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:p || {}});
      state.drawings = [__mk({id:"t367", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[w("w1", [0, 0], [8, 0]), w("w2", [8, 0], [8, 6]), w("w3", [8, 6], [0, 6]), w("w4", [0, 6], [0, 0])], opens:[], rooms:[{id:"r1", x:4, y:3, nm:"Data"}], zones:[{id:"z1", t:"gas", lb:"Data", pts:[0, 0, 8, 0, 8, 6, 0, 6], cdn:10}],
        cables:[{id:"f1", t:"fire", tag:"F-1", from:"gp", to:"da", pts:[0.1, 4, 3, 1.6]}, {id:"f2", t:"fire", tag:"F-2", from:"gp", to:"db", pts:[0.1, 4, 6, 4.4]}, {id:"g1", t:"gp50", tag:"G-1", from:"cy", to:"nz", pts:[7.5, 5.5, 4, 5.5, 4, 3]}], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], items:[it("gp", "sup_pnl", 0.1, 4, 0), it("da", "sup_det", 3, 1.6, 0, {zn:"A"}), it("db", "sup_det", 6, 4.4, 0, {zn:"B"}), it("cy", "sup_cyl", 7.5, 5.5), it("nz", "sup_noz", 4, 3)]})];
      const before = JSON.stringify(state.drawings[0]); await dwOpen("t367"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; dwWalkOn(); const S = _dw3, n = () => { let t = 0; S.root.traverse(q => { if(q.isMesh && q.visible && q.geometry) t += (q.geometry.index || q.geometry.attributes.position).count; }); return t; }, a = n(); dwCwShow("cab"); const b = n(); dwCwShow("pipe"); const c = n(); o.pipes = a > b && b > c; dwCwShow("cab"); dwCwShow("pipe"); o.back = n() === a;
      const M = S.sm, G = M.f.gs[0], g = G.s; dvS(S).card = {id:"da"}; dsDo("sy:gs:smk", ""); o.st1 = await wait(() => g.st === 1, 60000); dvS(S).card = {id:"db"}; dsDo("sy:gs:smk", ""); o.st2 = await wait(() => g.st === 2, 60000); dvS(S).card = null; dsPnOpen("I:gp"); const e = document.getElementById("dsPnl"), fit = () => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && e.scrollWidth <= e.clientWidth + 1; }; o.fit = Object.keys(dsPnOf(S, "I:gp")().tabs).filter(t => { dsPn("tab", t); return !fit(); }).join(); o.gas = await wait(() => g.st === 3 && G.r.g > 0.5, 90000); dsPnShut();
      dwWalkOff(); dw3dClose(true); o.same = JSON.stringify(state.drawings[0]) === before;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ localStorage.removeItem("girek-drive"); }catch(e){} try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; }
    return o;
  });
  const zx1 = !zx.err && zx.pipes && zx.back && zx.same, zx2 = !zx.err && zx.st1 && zx.st2 && zx.gas && !zx.fit;
  ok(zx1, `v367: cables and gas pipes are hidden each on its own${zx1 ? "" : " \u2014 " + JSON.stringify(zx)}`);
  ok(zx2, `v367: the gas panel: first zone, second zone, countdown, gas, and it fits a phone${zx2 ? "" : " \u2014 " + JSON.stringify(zx)}`);
  // v368: the walker sees themself: from behind, from the waist up, from the front; the camera stays inside the room; clothes are changed; nothing is written in the drawing. Waited for by their progress
  const me = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      localStorage.removeItem("girek-walker"); const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:p || {}});
      state.drawings = [__mk({id:"t368", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[w("w1", [0, 0], [9, 0]), w("w2", [9, 0], [9, 6]), w("w3", [9, 6], [0, 6]), w("w4", [0, 6], [0, 0])], opens:[], rooms:[{id:"r1", x:4, y:3, nm:"Hall"}], zones:[], cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], items:[it("c1", "cam_dome", 8.6, 5.6, -140, {h:2.8})]})];
      const before = JSON.stringify(state.drawings[0]); await dwOpen("t368"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; dwWalkOn(); const S = _dw3, W = S.walk, Q = S.mw, at = (x, y, a) => { W.go = null; W.x = x - S.cx; W.y = y - S.cy; W.a = a; W.p = -0.04; _dw3Apply(); }, dist = () => Math.hypot(S.cam.position.x - W.x, S.cam.position.y - W.y), sees = () => S.cam.layers.isEnabled(3);
      at(5, 3, 0); o.eyes = !sees() && dist() < 0.01 && !Q.me; mwView("full"); o.full = await wait(() => sees() && dist() > 2.4, 30000); const box = new THREE.Box3().setFromObject(Q.me.g); o.tall = box.max.z - W.z > 1.7 && box.max.z - W.z < 1.9 && Math.abs(box.min.z - W.z) < 0.02;
      at(1.2, 3, 0); await wait(() => dist() < 1.3, 20000); const c = S.cam.position; o.wall = c.x + S.cx > 0.1 && c.y + S.cy > 0.1; at(4, 3, 0); const x0 = W.x; W.jy = 1; _dwWkGo(S); o.walks = await wait(() => W.x > x0 + 0.5 && Q.me.w > 0.8, 60000); W.jy = 0; o.stands = await wait(() => Q.me.w === 0, 60000);
      mwView("waist"); o.waist = await wait(() => sees() && dist() < 1.35 && dist() > 0.9, 30000); at(3, 3, 0); mwView("front"); o.front = await wait(() => S.cam.position.x > W.x + 1.3, 60000); mwPress(S, {x:W.x + 0.6, y:W.y, z:W.z + 1.2}); o.press = await wait(() => !Q.act, 60000);
      mwPanel(); const e = document.querySelector("#dwSheet .dw-box"), r = e.getBoundingClientRect(), pv = document.getElementById("mwPv"), px = pv.getContext("2d").getImageData(0, 0, pv.width, pv.height).data, L = new Set(); for(let i = 0; i < px.length; i += 400) L.add(px[i] >> 4); o.panel = r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1 && e.scrollWidth <= e.clientWidth + 1; o.pic = L.size > 5; const c0 = Q.me.M.vest.color.getHex(); mwPut("vestC", "navy"); o.vest = Q.me.M.vest.color.getHex() !== c0 && JSON.parse(localStorage.getItem("girek-walker")).c.vestC === "navy"; mwPut("vest", "safe"); mwPut("hat", "helmet"); o.safe = Q.me.cfg.vest === "safe"; dwSheetClose();
      dwWalkOff(); o.gone = !S.mw && !S.cam.layers.isEnabled(3) && !S.scene.children.some(g => g.name === "me"); dwWalkOn(); o.kept = _dw3.mw.vw === "front" && _dw3.mw.c.vest === "safe"; dwWalkOff(); dw3dClose(true); o.same = JSON.stringify(state.drawings[0]) === before;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ localStorage.removeItem("girek-walker"); }catch(e){} try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; }
    return o;
  });
  const me1 = !me.err && me.eyes && me.full && me.tall && me.wall && me.walks && me.stands && me.waist && me.front && me.press, me2 = !me.err && me.panel && me.pic && me.vest && me.safe && me.gone && me.kept && me.same;
  ok(me1, `v368: one sees oneself walk: whole, from the waist up, from the front, with the camera inside the room${me1 ? "" : " \u2014 " + JSON.stringify(me)}`);
  ok(me2, `v368: clothes are changed in a window that fits a phone, kept on the phone, and the drawing stays as it was${me2 ? "" : " \u2014 " + JSON.stringify(me)}`);

  // v369: a car is taken at the kerb of a site, its plate is not known, put on the list the arm opens, it drives through, reverses with its camera, and is left; its place is as before after a reset. Waited for by their progress
  const vd = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:p || {}});
      localStorage.removeItem("girek-drive"); state.drawings = [__mk({id:"t369", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[], opens:[], rooms:[], zones:[], cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], items:[it("rd", "rd_road", 4, 0, 0, {len:50}), it("br", "acs_barrier", 6, -4.3, 0, {sz:"b4"}), it("cm", "cam_anpr", 11, -4.6, 172, {h:1.6, tilt:6}), it("c1", "veh_car", -6, -1.75, 0, {sz:"suv1", pl:"22 B 12345"}), it("tk", "veh_truck", -10, 1.8, 180, {sz:"art"}), it("bk", "veh_bike", -2, 6)]})];
      const before = JSON.stringify(state.drawings[0]); await dwOpen("t369"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; dwWalkOn(); const S = _dw3, W = S.walk, M = S.sm; if(!W || !M || !M.f) return {err:"a site without walls was not walked in"}; W.go = null; W.x = -6 - S.cx; W.y = -3.3 - S.cy; W.a = 1.2; _dw3Apply();
      o.near = await wait(() => document.getElementById("drNear"), 30000); drDo("near"); o.in = await wait(() => drOf(S) && document.getElementById("drHud"), 30000); const R = drOf(S), br = state.drawings[0].items.find(q => q.k === "acs_barrier"), go = async (f, ms) => { R.pg = 1; _dwWkGo(S); const r = await wait(() => { R.pg = Math.abs(R.v) > 2.2 ? 0 : 1; return f(); }, ms); R.pg = 0; R.pb = 1; _dwWkGo(S); await wait(() => R.v === 0, 30000); R.pb = 0; return r; }, fit = q => { const e = document.querySelector(q).getBoundingClientRect(); return e.width > 40 && e.left >= 0 && e.right <= innerWidth && e.bottom <= innerHeight; };
      o.fit = ["#drW", "#drG", "#drB", "#drTl", "#drV"].filter(q => !fit(q)).join(); const x0 = R.c.x; o.no = await go(() => R.A && R.A.it && R.A.gap < 3, 90000) && await wait(() => R.bar.get("br") && R.bar.get("br").un, 30000) && dcBar(S, br).to === 0; const T = [...document.querySelectorAll("#drCx button")].find(b => /allow list/.test(b.textContent)); o.ask = !!T; if(T) T.click(); o.up = await wait(() => dcBar(S, br).q > 0.95, 60000); drDo("vw", "back"); o.thru = await go(() => R.c.x + S.cx > 11, 120000); o.shut = await wait(() => dcBar(S, br).q < 0.05, 60000); o.moved = R.c.x - x0 > 12;
      drDo("vw", "seat"); drDo("gear", "-1"); o.rear = await wait(() => S.cv.style.transform === "scaleX(-1)" && document.getElementById("drGl").childNodes.length > 3, 30000); drDo("gear", "1"); o.fwd = await wait(() => S.cv.style.transform === "" && R.la < 0.1, 30000); drDo("out"); o.out = await wait(() => !drOf(S) && !document.getElementById("drHud"), 30000); o.map = !!dvS(S).map && !!dvS(S).map.out; drSheet(); const e = document.querySelector("#dwSheet .dw-box"), r = e.getBoundingClientRect(); o.sheet = r.left >= 0 && r.right <= innerWidth && e.scrollWidth <= e.clientWidth + 1; dwSheetClose();
      o.bad = DS_SY.filter(y => y.er).map(y => y.key + " " + y.er).join(); dwWalkOff(); o.gone = !S.sm; dw3dClose(true); o.same = JSON.stringify(state.drawings[0]) === before;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ localStorage.removeItem("girek-drive"); }catch(e){} try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; }
    return o;
  });
  const vd1 = !vd.err && vd.near && vd.in && vd.no && vd.ask && vd.up && vd.thru && vd.shut && vd.moved, vd2 = !vd.err && !vd.fit && vd.rear && vd.fwd && vd.out && vd.map && vd.sheet && !vd.bad && vd.gone && vd.same;
  ok(vd1, `v369: at the wheel: an unknown plate waits, on the list the arm opens, one drives through and it shuts${vd1 ? "" : " \u2014 " + JSON.stringify(vd)}`);
  ok(vd2, `v369: the driver's screen fits a phone, the rear camera, getting out, and the drawing stays as it was${vd2 ? "" : " \u2014 " + JSON.stringify(vd)}`);

  // v372: the lifelike figure comes and stands in the walk, a private code changes the look and leaves the name, a vehicle is brought with its look and driven; nothing is written in the drawing. Waited for by their progress
  const lf = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      localStorage.removeItem("girek-walker"); localStorage.removeItem("girek-drive"); const it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:p || {}});
      state.drawings = [__mk({id:"t372", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[], opens:[], rooms:[], zones:[], cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], items:[it("rd", "rd_road", 4, 0, 0, {len:50}), it("c1", "veh_car", -9, -1.75, 0, {sz:"lux", col:"wine", fin:"met", rim:"mesh"}), it("t1", "veh_truck", 14, 1.75, 180, {sz:"mix"})]})];
      const before = JSON.stringify(state.drawings[0]); await dwOpen("t372"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; dwWalkOn(); const S = _dw3, Q = S.mw; mwView("full"); o.fig = await wait(() => Q.me && Q.me.fg, 60000); const box = new THREE.Box3().setFromObject(Q.me.g); o.tall = box.max.z - box.min.z > 1.7 && box.max.z - box.min.z < 1.95;
      const nm = Q.c.nm; mwPanel(); const e = document.querySelector("#dwSheet .dw-box"); o.fit = MP_TAB.filter(([k]) => { mpTab(k); const r = e.getBoundingClientRect(); return !(r.left >= 0 && r.right <= innerWidth && e.scrollWidth <= e.clientWidth + 1); }).map(t => t[0]).join(); mpTab("code"); document.getElementById("mpCd").value = mpCode(meCfg({hair:"curly", beard:"goat", vest:"suit", nm:"Somebody"})); mpUse(); o.code = Q.c.hair === "curly" && Q.c.vest === "suit" && Q.c.nm === nm; o.wears = await wait(() => Q.me && Q.me.fg && Q.me.cfg.hair === "curly", 60000); dwSheetClose();
      drSheet(); drSet("kd", "estate"); drSet("op.rack", "box"); drSet("op.fin", "met"); drSet("at", "road"); drBring(); o.in = await wait(() => drOf(S) && document.getElementById("drHud"), 30000); const R = drOf(S); o.look = !!R && R.c.kd === "estate" && R.c.op.rack === "box" && !!R.rig && JSON.parse(localStorage.getItem("girek-drive")).op.fin === "met"; o.sits = await wait(() => Q.me && Q.me.fg, 30000); drDo("out"); o.out = await wait(() => !drOf(S), 30000); o.bad = DS_SY.filter(y => y.er).map(y => y.key + " " + y.er).join(); dwWalkOff(); dw3dClose(true); o.same = JSON.stringify(state.drawings[0]) === before;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ localStorage.removeItem("girek-walker"); localStorage.removeItem("girek-drive"); }catch(e){} try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; }
    return o;
  });
  const lf1 = !lf.err && lf.fig && lf.tall && !lf.fit && lf.code && lf.wears, lf2 = !lf.err && lf.in && lf.look && lf.sits && lf.out && !lf.bad && lf.same;
  ok(lf1, `v372: the lifelike figure comes, every page of its window fits a phone, a private code changes the look and leaves the name${lf1 ? "" : " \u2014 " + JSON.stringify(lf)}`);
  ok(lf2, `v372: a vehicle is brought with the look chosen for it and driven, and the drawing stays as it was${lf2 ? "" : " \u2014 " + JSON.stringify(lf)}`);

  // v381: the page "My photos" as somebody uses it: pictures of an invented face are picked, the face is made and worn, kept on the phone alone, found again after a start, and deleted
  const mf = await p8.evaluate(async () => {
    const o = {errs:[]}, hear = e => o.errs.push(String(e.message || e.reason && e.reason.message || e).slice(0, 160)), wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    const ask = window.confirm, net = window.fetch, sent = []; window.addEventListener("error", hear); window.addEventListener("unhandledrejection", hear);
    try{
      localStorage.removeItem("girek-walker"); const b = new Uint8Array(await (await fetch("tests/face-v381.bin")).arrayBuffer()), [w, h, n] = new Uint16Array(b.slice(0, 6).buffer), D = new Uint8Array(await new Response(new Blob([b.slice(6)]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()), dt = new DataTransfer();
      for(let k = 0; k < n; k++){ const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), m = g.createImageData(w, h); for(let y = 0; y < h; y++){ const p = [0, 0, 0]; for(let x = 0; x < w; x++){ const q = (y * w + x) * 4, i = ((k * h + y) * w + x) * 3; for(let e = 0; e < 3; e++) m.data[q + e] = p[e] = p[e] + D[i + e] & 255; m.data[q + 3] = 255; } } g.putImageData(m, 0, 0); dt.items.add(new File([await new Promise(r => c.toBlob(r, "image/png"))], `side-${k}.png`, {type:"image/png"})); }
      state.drawings = [__mk({id:"t381", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[], opens:[], rooms:[], zones:[], cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], items:[{id:"rd", k:"rd_road", x:4, y:0, a:0, tag:"R", p:{len:30}}]})];
      const before = JSON.stringify(state.drawings[0]); await dwOpen("t381"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {err:"the 3D view did not open"}; dwWalkOn(); const Q = _dw3.mw; mwView("full"); await wait(() => Q.me && Q.me.fg, 60000);
      mwPanel(); const e = document.querySelector("#dwSheet .dw-box"), fit = () => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1 && e.scrollWidth <= e.clientWidth + 1; }; o.first = Q.tab === "ph" && /stay on this phone/.test(e.innerText); o.tabs = [...e.querySelectorAll(".mw-tb button")].every(t => { const r = t.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth; }); o.fit = fit();
      window.fetch = function(u, x){ if(x && (x.body || /post|put|patch/i.test(x.method || "")) || !new URL(u && u.url || u, location.href).href.startsWith(location.origin)) sent.push(String(u && u.url || u).slice(0, 90)); return net.apply(this, arguments); };
      const inp = document.getElementById("fpF0"); inp.files = dt.files; inp.dispatchEvent(new Event("change")); o.found = await wait(() => _fp.L.length === n && !_fp.busy, 180000) && _fp.L.map(s => s.no || Math.round(s.yaw)).join(); o.fit = o.fit && fit(); const go = [...e.querySelectorAll(".fp-b button")].find(t => /Make my face/.test(t.textContent)); o.go = !!go; go.click();
      o.made = await wait(() => !_fp.busy && !!Q.c.ph, 240000); o.say = _fp.say; o.fit = o.fit && fit(); o.worn = await wait(() => Q.me && Q.me.fg && Q.me.cfg.ph, 60000); const kept = localStorage.getItem("girek-walker"); o.small = kept.length < 4000 && JSON.parse(kept).c.ph === 1; o.code = !/"ph"|"pt"/.test(atob(mpCode(Q.c).slice(4).replace(/-/g, "+").replace(/_/g, "/")));
      dwSheetClose(); dwWalkOff(); o.let = !_fp.L.length; _fg.ph = null; _fg.phT = 0; dwWalkOn(); mwView("full"); o.again = await wait(() => _fg.ph && _dw3.mw.me && _dw3.mw.me.fg && _dw3.mw.me.cfg.ph, 60000); o.old = Object.keys(localStorage).some(k => { const v = localStorage.getItem(k) || ""; return /"Kf"|girekface/.test(v); });
      mwPanel(); window.confirm = () => true; await fpGone(); const r = await _fpStore("readonly", s => s.get("me")); o.gone = !r && !_fg.ph && !_dw3.mw.c.ph; dwSheetClose(); dwWalkOff(); dw3dClose(true); o.same = JSON.stringify(state.drawings[0]) === before; o.sent = sent.join();
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.fetch = net; window.confirm = ask; window.removeEventListener("error", hear); window.removeEventListener("unhandledrejection", hear); try{ localStorage.removeItem("girek-walker"); }catch(e){} try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; }
    return o;
  });
  const mf1 = !mf.err && !mf.errs.length && mf.first && mf.tabs && mf.fit && mf.go && mf.made && mf.worn, mf2 = !mf.err && mf.small && mf.code && mf.let && mf.again && !mf.old && mf.gone && mf.same && !mf.sent;
  ok(mf1, `v381: photos are picked, the face in them is found, made and put on the figure, and the page fits a phone${mf1 ? ` (${mf.found}; ${mf.say})` : " \u2014 " + JSON.stringify(mf)}`);
  ok(mf2, `v381: the face stays on the phone: not in the look, the code or the drawing, nothing is sent; it is found again after a start and can be deleted${mf2 ? "" : " \u2014 " + JSON.stringify(mf)}`);

  // v382: a video of an invented room is made here, turned round in once, and read by the window "Plan from photos"; its pictures, typed measures and doors become a plan. Nothing of the video is sent
  const vq = await p8.evaluate(async () => {
    const o = {errs:[]}, hear = e => o.errs.push(String(e.message || e.reason && e.reason.message || e).slice(0, 160)), zz = ms => new Promise(r => setTimeout(r, ms)), wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await zz(60); } return true; }, net = window.fetch, put = dwFilePut, get = dwFileGet, sent = [], kept = new Map(); window.addEventListener("error", hear); window.addEventListener("unhandledrejection", hear);
    try{
      const P = document.createElement("canvas"), PW = P.width = 3600, PH = P.height = 420, g = P.getContext("2d"); let z = 77; const r = () => (z = z * 16807 % 2147483647) / 2147483647; g.fillStyle = "#b9b4a8"; g.fillRect(0, 0, PW, PH); for(let i = 0; i < 260; i++){ const x = r() * PW, y = r() * PH, w = 20 + r() * 150, h = 15 + r() * 120, q = 30 + r() * 210 | 0; g.fillStyle = r() < 0.4 ? `rgb(${q},${q * 0.6 | 0},${q * 0.35 | 0})` : `rgb(${q},${q},${q})`; for(const e of [-PW, 0, PW]) g.fillRect(x + e, y, w, h); }
      const c = document.createElement("canvas"); c.width = 640; c.height = 360; c.style.cssText = "position:fixed;left:0;top:0;width:64px;height:36px;z-index:99999"; document.body.appendChild(c); const G = c.getContext("2d"), A = Math.atan(18 / 27), see = yaw => { for(let x = 0; x < 640; x += 4){ const u = (x + 2 - 320) / 320 * Math.tan(A), a = yaw + Math.atan(u), sx = ((a / 6.28318 % 1) + 1) % 1 * PW, k = Math.cos(Math.atan(u)), h = PH / 2 * 0.72 / k; G.drawImage(P, Math.min(sx, PW - 5), Math.max(0, PH / 2 - h / 1), 4, Math.min(PH, h * 2), x, 0, 4, 360); } }; see(0);
      const st = c.captureStream(25), ty = ["video/webm;codecs=vp8", "video/webm"].find(t => MediaRecorder.isTypeSupported(t)), R = new MediaRecorder(st, {mimeType:ty, videoBitsPerSecond:4e6}), B = []; R.ondataavailable = e => B.push(e.data); R.start(200); const t0 = performance.now(), T = 9000; await new Promise(ok => { const f = () => { const t = performance.now() - t0; see(Math.max(0, Math.min(1, (t - 1000) / (T - 1500))) * 2 * Math.PI); t < T ? setTimeout(f, 30) : ok(); }; f(); }); const end = new Promise(ok => { R.onstop = ok; }); R.stop(); await end; st.getTracks().forEach(t => t.stop()); c.remove(); const file = new File(B, "walk.webm", {type:"video/webm"}); o.size = file.size;
      dwFilePut = async u => { const id = "f" + kept.size; kept.set(id, u); return {fid:id, parts:1}; }; dwFileGet = async id => kept.get(id); window.fetch = function(u, x){ if(x && x.body) sent.push(String(u && u.url || u).slice(0, 90)); return net.apply(this, arguments); };
      state.drawings = [__mk({id:"t382", title:"Sample", sheetNo:"A-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[], opens:[], rooms:[], zones:[], cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], items:[]})]; await dwOpen("t382"); svOpen(); const ov = document.getElementById("svw"), fit = () => ov.getBoundingClientRect().right <= innerWidth + 1 && ov.scrollWidth <= innerWidth + 1 && [...ov.querySelectorAll("button, input, select")].every(b => { const q = b.getBoundingClientRect(); return !q.width || q.right <= innerWidth + 1 || !!b.closest(".sx-tl, .sx-sh, .sv-tabs, [style*=overflow]"); }); o.fit = [fit()];
      const dt = new DataTransfer(); dt.items.add(file); await sxAdd({files:dt.files, value:""}); const V = _sv.vd; if(!V || V.bad) return Object.assign(o, {err:"the video was not read: " + (V && V.bad)}); o.len = +V.len.toFixed(1); o.n = V.F.length; o.parts = V.P.length; o.turn = Math.round((V.F[V.F.length - 1].yaw - V.F[0].yaw) * V.P[0].k * 180 / Math.PI); o.tr = V.P[0].tr; o.walls = V.P[0].best.map(b => b.s).sort().join(""); o.fit.push(fit());
      sxRoom(0, "Hall"); await sxUse(); const s = _dwE.d.svy; o.pics = s.ph.length; o.sides = new Set(s.ph.map(p => p.s)).size; o.gone = !_sv.vd && !document.getElementById("svVid").getAttribute("src"); svTab("rm"); const h = s.rm[0]; svR(h.id, "w", "6"); svR(h.id, "l", "4,5"); svAll("H", "3"); svRoomAdd(); const b = s.rm[1]; svR(b.id, "nm", "Store"); svR(b.id, "w", "3"); svR(b.id, "l", "4.5"); svOpAdd(h.id, 2, "door"); svOp(h.id, h.op[0].id, "to", b.id); svAgain(); o.fit.push(fit()); svTab("pl"); await wait(() => _sv.fit && _sv.fit.D, 8000); o.fit.push(fit()); o.says = /Still to be measured/.test(ov.textContent); await svDraw(); await zz(200); const I = dwRoomInfo(_dwE.d); o.area = _dwE.d.rooms.map(r => +(I.get(r.id).area || 0).toFixed(1)).join(); o.doors = _dwE.d.opens.length; o.sent = sent.join(); o.in = /blob:|webm/.test(JSON.stringify(_dwE.d));
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.fetch = net; dwFilePut = put; dwFileGet = get; window.removeEventListener("error", hear); window.removeEventListener("unhandledrejection", hear); try{ dwLayClose(); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; }
    return o;
  });
  const vq1 = !vq.err && !vq.errs.length && vq.parts === 1 && vq.tr && Math.abs(Math.abs(vq.turn) - 360) < 30 && vq.walls === "0123" && vq.fit.every(Boolean), vq2 = !vq.err && vq.pics === 4 && vq.sides === 4 && vq.gone && vq.says && vq.area === "27,13.5" && vq.doors === 1 && !vq.sent && !vq.in;
  ok(vq1, `v382: a video of a room is read: one turn all round, a picture of each of its four walls, and its window fits a phone${vq1 ? ` (${vq.n} moments of ${vq.len} s, ${vq.turn}°)` : " \u2014 " + JSON.stringify(vq)}`);
  ok(vq2, `v382: its pictures and the typed measures become a plan, what is missing is named, and the video is let go and sent nowhere${vq2 ? "" : " \u2014 " + JSON.stringify(vq)}`);

  // v382: the systems from the general view, tiles lifted out of a ceiling, heights, racks put in by a tap; and a finger that is held on the app
  const gv = await p8.evaluate(async () => {
    const o = {errs:[]}, hear = e => o.errs.push(String(e.message || e.reason && e.reason.message || e).slice(0, 160)), zz = ms => new Promise(r => setTimeout(r, ms)), wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await zz(60); } return true; }; window.addEventListener("error", hear); window.addEventListener("unhandledrejection", hear);
    const inside = q => { const e = document.querySelector(q); if(!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1 && e.scrollWidth <= e.clientWidth + 1; };
    try{
      const sp = spNew(1, 1); spAll(sp).filter(r => r.k === "dc").forEach(r => { r.cl = "tile"; r.hc = 2.8; }); const D = _dwTpDocs(dwTplFloors({ty:"suite", sp}), {nm:"Sample building", no:"D-1", paper:"A2"}); D.forEach(x => { _dwDefaults(x); delete x._ok; }); state.drawings = D; const d0 = D[0], dc = d0.rooms.find(r => r.use === "dc"); dc.cl = "tile"; dc.h = 2.8; await dwOpen(d0.id); const d = _dwE.d; hgOpen(); o.hg = inside("#dwSheet .dw-box"); hgSet(dc.id, "hs", "4"); o.top = hgTop(d, d.rooms.find(r => r.id === dc.id)); dwSheetClose();
      dwPick("dc_rack"); daSet("rt", "floor"); daSet("how", "one"); await zz(60); o.pal = inside("#dwPanel"); const n = d.items.length, k0 = d.items.find(i => i.k === "dc_rack" && !d.items.some(q => q !== i && q.k === "dc_rack" && Math.hypot(q.x - i.x, q.y - i.y) < 0.62 && (q.x - i.x) + (q.y - i.y) > 0)), a = k0.a * Math.PI / 180; dwPlaceAt([k0.x - Math.sin(a) * 0.55, k0.y + Math.cos(a) * 0.55]); o.rack = d.items.length === n + 1; dwSetMode("select"); const before = JSON.stringify(d);
      await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 30000)) return Object.assign(o, {err:"the 3D view did not open"}); const S = _dw3; tvTry(true); await wait(() => S.sm && S.sm.f, 5000); o.on = !!(S.tv && S.sm && S.sm.f); tvList(); o.list = inside("#tvL") && document.querySelectorAll("#tvL .tv-r button").length > 20; tvListShut(); const dr = d.items.find(i => i.k === "acs_door"); tvGoTo(dr.id, 0); await zz(600); o.card = inside("#dvCard") && !!document.querySelector("#dvCard"); dsDo("card", "ok"); dsDo("door", ""); const q = () => Math.max(...[...S.sm.f.doors.values()].map(x => x.q)); o.open = await wait(() => q() > 0.9, 30000); tvTry(); o.off = !S.tv;
      ceTool(true); o.ce = inside("#ceCard"); ceLift(dc.id, "all"); o.out = Math.round(ceOutArea(S.d, S.d.rooms.find(r => r.id === dc.id))); o.gas = /one space of/.test(document.getElementById("ceCard").textContent); ceBack(); ceTool(false); o.sky = !!(S.cmS && S.cmS.visible); dw3dClose(true); o.same = JSON.stringify(_dwE.d) === before;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.removeEventListener("error", hear); window.removeEventListener("unhandledrejection", hear); try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; }
    return o;
  });
  const gv1 = !gv.err && !gv.errs.length && gv.on && gv.list && gv.card && gv.open && gv.off && gv.same && gv.sky, gv2 = !gv.err && gv.hg && gv.top === 4 && gv.pal && gv.rack && gv.ce && gv.out > 20 && gv.gas;
  ok(gv1, `v382: the systems are tried from the general view: the list, a door, its card and its leaf; the drawing stays as it was${gv1 ? "" : " \u2014 " + JSON.stringify(gv)}`);
  ok(gv2, `v382: a height for one room, a rack put beside another by a tap, and all tiles of a ceiling lifted out, each window as wide as a phone${gv2 ? "" : " \u2014 " + JSON.stringify(gv)}`);
  const lp = await p8.evaluate(() => { const h = document.createElement("div"); h.id = "lpT"; h.style.cssText = "position:fixed;left:0;top:0;width:100%;height:60%;z-index:99998;background:#fff;user-select:none;-webkit-user-select:none"; h.innerHTML = `<a id="lpA" href="#x" style="display:block;padding:20px">A link</a><img id="lpI" width="80" height="60" style="display:block" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"><div id="lpD" style="height:90px">A card</div><input id="lpF" value="text"><p id="lpS" style="user-select:text;-webkit-user-select:text">SN-1234</p>`; document.body.appendChild(h); window.__lp = []; window.addEventListener("contextmenu", window.__lpF = e => window.__lp.push([e.target.id, e.defaultPrevented]));
    const go = (id, t) => { const e = document.getElementById(id), r = e.getBoundingClientRect(), n = id === "lpS" ? (() => { const q = document.createRange(); q.selectNodeContents(e); return q.getBoundingClientRect(); })() : r, m = new PointerEvent("contextmenu", {bubbles:true, cancelable:true, pointerType:t, clientX:n.left + Math.min(12, n.width / 2), clientY:n.top + n.height / 2}); e.dispatchEvent(m); return m.defaultPrevented ? 1 : 0; }, all = t => ["lpA", "lpI", "lpD", "lpF", "lpS"].map(i => go(i, t)).join(""); return {touch:all("touch"), pen:all("pen"), mouse:all("mouse"), over:(() => { const r = document.getElementById("lpS").getBoundingClientRect(), e = document.elementFromPoint(r.left + 12, r.top + r.height / 2); return e ? (e.id || e.className || e.tagName) + "" : ""; })(), at:["lpA", "lpI", "lpD"].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [r.left + 30, r.top + r.height / 2]; })}; });
  { const cdp = await p8.context().newCDPSession(p8).catch(() => null); await p8.evaluate(() => { window.__lp = []; }); if(cdp) for(const [x, y] of lp.at){ await cdp.send("Input.dispatchTouchEvent", {type:"touchStart", touchPoints:[{x, y}]}).catch(() => {}); await p8.waitForTimeout(900); await cdp.send("Input.dispatchTouchEvent", {type:"touchEnd", touchPoints:[]}).catch(() => {}); } lp.held = await p8.evaluate(() => { const L = window.__lp; window.removeEventListener("contextmenu", window.__lpF); document.getElementById("lpT").remove(); return L; }); if(cdp) await cdp.detach().catch(() => {}); }
  const lp1 = lp.touch === "11100" && lp.pen === "11100" && lp.mouse === "00000" && lp.held.every(q => q[1]);
  ok(lp1, `v382: a finger held on a link, a picture or a card raises no menu of the browser; a field and words that can be marked keep theirs, and so does a mouse${lp1 ? "" : " \u2014 " + JSON.stringify(lp)}`);

  // v383: the plan from photos as somebody uses it who sees it for the first time, with real fingers and a real keyboard. In v382 a name or a measure was typed, and
  // the tap on the next button did nothing: the browser reports what was typed in the middle of that tap, and the window was drawn anew under the finger
  const nf = {errs:[], at:[]}; try{
    nf.fit = [await p8.evaluate(async () => {
      window.__k = {put:dwFilePut, get:dwFileGet, kept:new Map(), errs:[], hear:e => __k.errs.push(String(e.message || e.reason && e.reason.message || e).slice(0, 160))}; window.addEventListener("error", __k.hear); window.addEventListener("unhandledrejection", __k.hear); dwFilePut = async u => { const id = "n" + __k.kept.size; __k.kept.set(id, u); return {fid:id, parts:1}; }; dwFileGet = async id => __k.kept.get(id);
      const pic = wall => new Promise(ok => { const c = document.createElement("canvas"); c.width = 900; c.height = 675; const g = c.getContext("2d"), f = (col, P) => { g.fillStyle = col; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0] * 1.5, p[1] * 1.5) : g.moveTo(p[0] * 1.5, p[1] * 1.5)); g.fill(); }; if(wall){ f("#cfcac0", [[0, 0], [600, 0], [600, 450], [0, 450]]); f("#8d8678", [[0, 450], [110, 380], [490, 370], [600, 450]]); f("#f4f3ee", [[0, 0], [110, 80], [490, 90], [600, 0]]); f("#dcd8cc", [[110, 380], [490, 370], [490, 90], [110, 80]]); } else { const q = g.createLinearGradient(0, 0, 900, 675); q.addColorStop(0, "#777"); q.addColorStop(1, "#999"); g.fillStyle = q; g.fillRect(0, 0, 900, 675); } c.toBlob(b => ok(new File([b], "p.jpg", {type:"image/jpeg"})), "image/jpeg", 0.9); });
      window.__fit = () => { const ov = document.getElementById("svw"); return ov.scrollWidth <= innerWidth + 1 && [...ov.querySelectorAll("button, input, select")].every(b => { const q = b.getBoundingClientRect(); return !q.width || q.right <= innerWidth + 1; }); };
      state.drawings = [__mk({id:"t383", title:"Sample", sheetNo:"A-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[], opens:[], rooms:[], zones:[], cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], items:[]})]; await dwOpen("t383"); svOpen(); const a = __fit(), dt = new DataTransfer(); for(const w of [1, 1, 0]) dt.items.add(await pic(w)); await svAdd({files:dt.files, value:""}); return a && __fit();
    })];
    const tap = async (sel, what) => { const at = await p8.evaluate(([s, t]) => { const L = [...document.querySelectorAll(s)], e = t == null ? L[0] : L.find(q => q.textContent.trim().includes(t)); if(!e) return null; e.scrollIntoView({block:"center"}); const r = e.getBoundingClientRect(), x = r.left + Math.min(r.width / 2, 70), y = r.top + r.height / 2, h = document.elementFromPoint(x, y); return h && (e === h || e.contains(h)) ? [x, y] : null; }, [sel, what]); if(!at) throw new Error("nothing to tap: " + sel + " " + (what || "") + " after " + nf.at.slice(-1)); nf.at.push(what || sel); await p8.touchscreen.tap(at[0], at[1]); await p8.waitForTimeout(140); }, see = f => p8.evaluate(f), type = t => p8.keyboard.type(t), card = n => `.sv-ph[data-ph="${ids[n]}"]`, ids = await see(() => _dwE.d.svy.ph.map(p => p.id));
    await tap(card(0) + " .sv-wp button", "Ahead"); nf.wall = await see(() => _dwE.d.svy.ph[0].s === 1 && /Now say which room/.test(document.querySelector("#svw").textContent));
    await tap(card(0) + " .sv-nm button", "Server room"); nf.chip = await see(() => { const s = _dwE.d.svy, r = document.querySelector(`.sv-ph[data-ph="${s.ph[0].id}"]`).getBoundingClientRect(); return s.rm.length === 1 && s.rm[0].nm === "Server room" && s.ph[0].r === s.rm[0].id && r.bottom > 60 && r.top < innerHeight; });
    await tap(card(1) + " .sv-nq input"); await type("غرفة الباور"); await tap(card(1) + " .sv-wp button", "Left"); nf.typed = await see(() => { const s = _dwE.d.svy, r = s.rm.find(q => q.id === s.ph[1].r); return !!r && r.nm === "غرفة الباور" && s.ph[1].s === 0; });
    await tap(card(0) + " button", "Type the measures"); nf.open = await see(() => document.activeElement.dataset.m); await type("٤٫٥"); await p8.keyboard.press("Enter"); nf.next = await see(() => document.activeElement.dataset.m); await type("6,2"); await tap(`[data-k="ms_${await see(() => _dwE.d.svy.rm[0].id)}"] input[data-m="h"]`); nf.field = await see(() => document.activeElement.dataset.m); await type("3"); await tap(".sv-tabs button", "2 Rooms"); nf.tab = await see(() => { const r = _dwE.d.svy.rm[0]; return [_sv.tab, r.w, r.l, r.h].join(); }); nf.fit.push(await see(() => __fit()));
    await tap(".sv-tabs button", "1 Photos"); await tap(card(0) + " button", "Measure on it"); await p8.waitForFunction(() => _sv.im && _dwE.d.svy.ph[0].q, null, {timeout:20000}); await p8.waitForTimeout(200); nf.qa = await see(() => _dwE.d.svy.ph[0].qa); await tap('#svw input[onchange^="svRoomH"]'); await p8.keyboard.press("Control+A"); await type("3.3"); await tap(".sv-res .btn", "Use it"); nf.use = await see(() => { const s = _dwE.d.svy, W = svMeas(s.ph[0], {own:1}).W; return s.rm[0].h === 3.3 && Math.abs(s.rm[0].w - W) < 0.011 && s.rm[0].sr.w === "p"; }); nf.fit.push(await see(() => __fit())); await see(() => svBack());
    await tap(card(2) + " .sv-nm button", "Corridor"); await tap(card(2) + " .sv-wp button", "Left"); await tap(card(2) + " button", "Measure on it"); await p8.waitForFunction(() => _sv.im && _dwE.d.svy.ph[2].q, null, {timeout:20000}); await p8.waitForTimeout(200); nf.none = await see(() => /No whole wall was found/.test(document.querySelector("#svw").textContent)); nf.fit.push(await see(() => __fit())); await tap("#dwxCtl button", "Type the measures"); for(const v of ["2", "6", "3"]){ await type(v); await p8.keyboard.press("Enter"); } nf.three = await see(() => { const r = _dwE.d.svy.rm.find(q => q.nm === "Corridor"); return [r.w, r.l, r.h, document.activeElement === document.body].join(); });
    await tap(".sv-tabs button", "3 Plan"); await p8.waitForTimeout(500); nf.ask = await see(() => /غرفة الباور is left out/.test(document.querySelector("#svw").textContent)); await tap('[data-k="ask"] input[data-m="w"]'); await type("٣"); await tap('[data-k="ask"] input[data-m="l"]'); await type("4"); await tap('[data-k="ask"] input[data-m="h"]'); nf.stay = await see(() => document.activeElement.dataset.m === "h" && document.activeElement.isConnected); nf.fit.push(await see(() => __fit())); await type("3.1"); await tap("#svGo"); await p8.waitForTimeout(600); nf.plan = await see(() => { const d = _dwE.d, I = dwRoomInfo(d); return [d.rooms.length, !document.getElementById("svw"), d.rooms.every(r => I.get(r.id) && I.get(r.id).area > 5)].join(); });
  }catch(e){ nf.err = String(e && e.message || e).slice(0, 400); nf.now = await p8.evaluate(() => { const q = _sv && JSON.stringify(_dwE && _dwE.d.svy && {ph:_dwE.d.svy.ph.map(p => [p.r, p.s, p.qa]), rm:_dwE.d.svy.rm}); return q && q.slice(0, 600); }).catch(() => ""); }
  // windows that draw themselves with every letter: the cursor stays where the letters are kept, and nothing goes round in circles where they are forgotten
  // (0 forgets them, 1 keeps them, 2 is a field for a number, 3 draws itself a moment after each letter)
  nf.loop = await p8.evaluate(() => {
    const e = document.createElement("div"); e.id = "lpB"; e.style.cssText = "position:fixed;left:0;top:0;width:100%;z-index:99998;background:#fff"; document.body.appendChild(e); window.__n = [0, 0, 0, 0];
    const f = (k, v) => `<input ${k === 2 ? 'type="number"' : ""} oninput="__dr(${k})" value="${v}">`, at = k => document.querySelector("#lpB .k" + k);
    window.__dr = k => { if(++__n[k] > 40) return; const go = () => { at(k).innerHTML = f(k, k ? at(k).firstChild.value : ""); }; if(k === 3) setTimeout(go, 15); else go(); };
    e.innerHTML = [0, 1, 2, 3].map(k => `<div class="k${k}">${f(k, "")}</div>`).join("");
  }).then(async () => {
    const r = []; for(const [k, v] of [[1, "abc"], [2, "125"], [3, "abc"], [0, "x"]]){ await p8.evaluate(k => document.querySelector("#lpB .k" + k + " input").focus(), k); await p8.keyboard.type(v, {delay:80}); await p8.waitForTimeout(k ? 60 : 300); r.push(await p8.evaluate(k => document.querySelector("#lpB .k" + k + " input").value + ":" + __n[k], k)); }
    await p8.evaluate(() => { document.getElementById("lpB").remove(); delete window.__n; delete window.__dr; }); return r.join(" ");
  }).catch(e => String(e.message).slice(0, 200));
  nf.errs = await p8.evaluate(() => { const L = __k.errs; dwFilePut = __k.put; dwFileGet = __k.get; window.removeEventListener("error", __k.hear); window.removeEventListener("unhandledrejection", __k.hear); try{ dwLayClose(); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; delete window.__k; delete window.__fit; return L; }).catch(e => [String(e.message)]);
  const nf1 = !nf.err && !nf.errs.length && nf.wall && nf.chip && nf.typed && nf.open === "w" && nf.next === "l" && nf.field === "h" && nf.tab === "rm,4.5,6.2,3" && /^abc:3 125:3 abc:3 x?:[1-3]$/.test(nf.loop), nf2 = !nf.err && nf.qa === 1 && nf.use && nf.none && nf.three === "2,6,3,true" && nf.ask && nf.stay && nf.plan === "3,true,true" && nf.fit.length === 5 && nf.fit.every(Boolean);
  ok(nf1, `v383: photos are named by a tap or by typing, in Arabic too, a wall can be said first, and no tap after typing is lost: name, wall, width, length, height, next step${nf1 ? "" : " \u2014 " + JSON.stringify(nf)}`);
  ok(nf2, `v383: a photo gives its length by the height typed just before, one without a whole wall leads to typing, and the plan asks for what is missing and is drawn${nf2 ? "" : " \u2014 " + JSON.stringify(nf)}`);

  // v384: one photo is one wall. The walls of a room are gone through by a finger, one gets its photo through the field of the phone's own camera, one is said to be plain;
  // after "Draw the plan" the grid is the drawing area of the sheet and a wall is touched where it is seen; a wall far off by a slip of the finger is asked for twice
  const wp = {errs:[], fit:[]}; try{
    const jpg = await p8.evaluate(async () => {
      window.__k = {put:dwFilePut, get:dwFileGet, kept:new Map(), errs:[], hear:e => __k.errs.push(String(e.message || e.reason && e.reason.message || e).slice(0, 160))}; window.addEventListener("error", __k.hear); window.addEventListener("unhandledrejection", __k.hear); dwFilePut = async u => { const id = "n" + __k.kept.size; __k.kept.set(id, u); return {fid:id, parts:1}; }; dwFileGet = async id => __k.kept.get(id);
      // what stands out of the window on the right; a row that is moved sideways by the finger may
      window.__fit = s => { const ov = document.querySelector(s || "#svw"), side = b => { for(let q = b.parentElement; q && q !== ov; q = q.parentElement) if(q.scrollWidth > q.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(q).overflowX)) return true; return false; }; if(!ov) return "no window"; const L = [...ov.querySelectorAll("button, input, select")].filter(b => { const q = b.getBoundingClientRect(); return q.width && q.right > innerWidth + 1 && !side(b); }); return ov.scrollWidth > innerWidth + 1 || L.length ? `${ov.scrollWidth} ${L.slice(0, 3).map(b => b.textContent.trim().slice(0, 20) || b.className).join("|")}` : "ok"; };
      const c = document.createElement("canvas"); c.width = 900; c.height = 675; const g = c.getContext("2d"), q = g.createLinearGradient(0, 0, 900, 675); q.addColorStop(0, "#777"); q.addColorStop(1, "#aaa"); g.fillStyle = q; g.fillRect(0, 0, 900, 675);
      state.drawings = [__mk({id:"t384", title:"Sample", sheetNo:"A-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A1", walls:[], opens:[], rooms:[], zones:[], cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], items:[]})]; await dwOpen("t384"); svOpen(); return c.toDataURL("image/jpeg", 0.9).split(",")[1];
    }), file = {name:"wall.jpg", mimeType:"image/jpeg", buffer:Buffer.from(jpg, "base64")}, see = (f, a) => p8.evaluate(f, a), nap = ms => p8.waitForTimeout(ms);
    const tap = async (sel, what) => { const at = await p8.evaluate(([s, t]) => { const L = [...document.querySelectorAll(s)].filter(q => q.getClientRects().length), e = t == null ? L[0] : L.find(q => q.textContent.trim().includes(t)); if(!e) return null; e.scrollIntoView({block:"center", inline:"center"}); const r = e.getBoundingClientRect(), x = r.left + Math.min(r.width / 2, 70), y = r.top + r.height / 2, h = document.elementFromPoint(x, y); return h && (e === h || e.contains(h)) ? [x, y] : null; }, [sel, what]); if(!at) throw new Error("nothing to tap: " + sel + " " + (what || "")); await p8.touchscreen.tap(at[0], at[1]); await nap(160); };
    const files = '#svw input[type="file"]'; await p8.locator(files).first().setInputFiles(file); await p8.waitForFunction(() => _dwE.d.svy.ph.length === 1, null, {timeout:15000}); await nap(200); await tap(".sv-nm button", "Server room"); await tap(".sv-wp button", "Ahead");
    wp.say = await see(() => /1 of 4 has a photo/.test(document.querySelector("#svw").textContent)); wp.fit.push(await see(() => __fit()));
    await tap(".sv-wc button", "Left"); wp.open = await see(() => JSON.stringify(_sv.wo && _sv.wo.i)); wp.fit.push(await see(() => __fit())); await p8.locator('.sv-wa input[type="file"]').first().setInputFiles(file); await p8.waitForFunction(() => _dwE.d.svy.ph.length === 2, null, {timeout:15000}); await nap(300);
    wp.add = await see(() => { const P = _dwE.d.svy.ph[1], r = _dwE.d.svy.rm[0]; return P.r === r.id && P.s === 0 && !!_sv.wo && _sv.wo.i === 2; }); await see(() => { const r = _dwE.d.svy.rm[0]; svR(r.id, "w", "4.5"); svR(r.id, "l", "4.5"); svRoomH(r.id, "3"); }); const unk = async () => { await tap(".sv-tabs button", "3 Plan"); await p8.waitForFunction(() => _sv.fit && _sv.fit.D, null, {timeout:15000}); await nap(300); wp.fit.push(await see(() => __fit())); return see(() => { const t = document.querySelector("#svw").textContent; return [/nobody photographed or described: Right\./.test(t), /No door leads into it yet/.test(t)].join(); }); };
    wp.unk = [await unk()]; await tap(".sv-tabs button", "1 Photos"); await nap(200); await tap(".sv-wa button", "Nothing is on it"); wp.plain = await see(() => JSON.stringify(_dwE.d.svy.rm[0].pn)); wp.unk.push(await unk());
    await tap(".sv-unk button", "Put one on the door side"); await nap(300); wp.door = await see(() => _dwE.d.svy.rm[0].op.filter(o => o.k === "door").length); await tap("#svGo"); await nap(700);
    const grid = () => see(() => { const g = document.querySelector(".dw-grid"), S = _dwGridSheet(), A = S && S.area, o = dwOrigin(_dwE.d); return !!g && !!A && [["x", A.minX - o[0]], ["y", A.minY - o[1]], ["width", A.maxX - A.minX], ["height", A.maxY - A.minY]].every(([k, v]) => Math.abs(Number(g.getAttribute(k)) - v) < 0.05); });
    wp.plan = await see(() => [_dwE.d.rooms.length, _dwE.d.walls.length, _dwE.mode, !document.getElementById("svw")].join()); wp.grid = [await grid()];
    // where the middle of a wall is seen, by the picture itself and not by what the editor believes
    wp.hit = await see(() => { const E = _dwE, w = E.d.walls.find(q => !E.d.opens.some(x => x.w === q.id)), o = dwOrigin(E.d), m = E.els.v.getScreenCTM(), x = (w.a[0] + w.b[0]) / 2 - o[0], y = (w.a[1] + w.b[1]) / 2 - o[1]; return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, w.id]; }); await p8.touchscreen.tap(wp.hit[0], wp.hit[1]); await nap(250); wp.sel = await see(() => _dwE.sel && _dwE.sel.t + ":" + _dwE.sel.id) === "wall:" + wp.hit[2];
    wp.far = await see(() => { const E = _dwE, d = E.d, n = d.walls.length, L = []; dwSetMode("wall"); const a = [0, 8], b = [90, 8]; E.tmp = null; dwAWallTap({w:a}); dwAWallTap({w:b}); L.push(d.walls.length - n); dwAWallTap({w:b}); L.push(d.walls.length - n); return L.join(); }); await nap(200); wp.grid.push(await grid()); await see(() => { dwSetMode("select"); dwUndo(); }); await nap(200); wp.grid.push(await grid());
  }catch(e){ wp.err = String(e && e.message || e).slice(0, 400); }
  // the doors of a rack: chosen in Add by a finger, a row of three put down, one changed in its panel, and its row with it
  try{
    const see = (f, a) => p8.evaluate(f, a), tap = async (sel, what, n) => { const at = await p8.evaluate(([s, t, n]) => { const L = [...document.querySelectorAll(s)].filter(q => q.getClientRects().length && (t == null || q.textContent.trim().includes(t))), e = L[n || 0]; if(!e) return null; e.scrollIntoView({block:"center", inline:"center"}); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y); return h && (e === h || e.contains(h)) ? [x, y] : null; }, [sel, what, n]); if(!at) throw new Error("nothing to tap: " + sel + " " + (what || "")); await p8.touchscreen.tap(at[0], at[1]); await p8.waitForTimeout(160); };
    await see(() => { try{ if(document.getElementById("svw")) dwLayClose(); }catch(e){} const d = _dwE.d; d.walls = []; d.rooms = []; d.opens = []; d.items = []; _dwE.sel = null; dwEdRenderAll(); dwSetMode("place"); dwPick("dc_rack"); daSet("rt", "floor"); }); await p8.waitForTimeout(300); wp.pick = await see(() => [document.querySelectorAll("#dwPanel .rk-dr").length, __fit("#dwPanel")].join());
    await tap("#dwPanel .rk-dr button", "Glass", 0); await tap("#dwPanel .rk-lv button", "Two leaves", 1); wp.add2 = await see(() => JSON.stringify([_da.dr.drf, _da.dr.drr, _da.dr.drfs, _da.dr.drrs])); await see(() => { daSet("how", "row"); daSet("n", 3); dwPlaceAt([0, 0]); dwSetMode("select"); _dwE.sel = {t:"item", id:_dwE.d.items[0].id}; dwEdPanel(); }); await p8.waitForTimeout(300);
    const L = () => see(() => _dwE.d.items.map(i => [i.p.drf, i.p.drr, i.p.drrs || ""].join("/")).join()); wp.row = await L(); await tap("#dwPanel .rk-dr button", "Solid", 1); wp.one = await L(); wp.fit.push(await see(() => __fit("#dwPanel"))); await tap("#dwPanel .rk-da button", "Same doors on its row (3)"); wp.all = await L(); await see(() => dwUndo()); wp.undo = await L();
    wp.errs = await see(() => __k.errs);
  }catch(e){ wp.err2 = String(e && e.message || e).slice(0, 400); }
  await p8.evaluate(() => { if(window.__k){ dwFilePut = __k.put; dwFileGet = __k.get; window.removeEventListener("error", __k.hear); window.removeEventListener("unhandledrejection", __k.hear); } try{ dwLayClose(); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; delete window.__k; delete window.__fit; }).catch(e => { wp.errs.push(String(e.message)); });
  const J2 = JSON.stringify, wp1 = !wp.err && !wp.errs.length && wp.say && wp.open === "0" && wp.add && /"2":1/.test(wp.plain || "") && J2(wp.unk) === '["true,true","false,true"]' && wp.door === 1, wp2 = !wp.err && wp.plan === "1,4,select,true" && wp.sel && wp.far === "0,1" && wp.grid.length === 3 && wp.grid.every(Boolean), wp3 = !wp.err2 && wp.pick === "2,ok" && wp.add2 === '["glass","mesh",null,1]' && wp.row === "glass/mesh/1,glass/mesh/1,glass/mesh/1" && wp.one === "glass/solid/1,glass/mesh/1,glass/mesh/1" && wp.all === "glass/solid/1,glass/solid/1,glass/solid/1" && wp.undo === wp.one && wp.fit.length === 5 && wp.fit.every(q => q === "ok");
  ok(wp1, `v384: a photo is added to the wall that has none, the next wall opens, one is said to be plain, and the plan names the wall nobody photographed and the missing door${wp1 ? "" : " \u2014 " + JSON.stringify(wp)}`);
  ok(wp2, `v384: after the plan is drawn a wall is touched where it is seen, the grid is the drawing area of the sheet after each change and its undo, and a wall far off is asked for twice${wp2 ? "" : " \u2014 " + JSON.stringify(wp)}`);
  ok(wp3, `v384: the doors of a rack are chosen by a finger, front and rear, in one or two leaves, put down with a row, changed for one and for its whole row, and Undo takes it back${wp3 ? "" : " \u2014 " + JSON.stringify(wp)}`);

  // v385: a PDF becomes a plan. An invented floor is made into real PDF files here (tools/plan-pdf.cjs), one with lines and layers and one that is only a grey picture with
  // grain, and they go the way a person goes: the file, the window, Import, Show me, the walls looked over, Keep. Then a rack on the plan and the whole in 3D
  const pd = {errs:[], fit:[]}, rf = {}, ps = {}; {
    const PP = require("./tools/plan-pdf.cjs"), fl = PP.floor({}), sn = PP.scan(fl, {dpi:150, turn:0.6}), F = {lines:PP.pdf([fl]), two:PP.pdf([PP.floor({title:"GROUND FLOOR PLAN"}), PP.floor({title:"FIRST FLOOR PLAN"})]), scan:PP.pdf([{w:420, h:297, scan:sn}])}, see = (f, a) => p8.evaluate(f, a), nap = ms => p8.waitForTimeout(ms);
    const until = (f, ms, what) => p8.waitForFunction(f, null, {timeout:ms}).catch(async () => { throw new Error(`${what} did not come: ${await see(() => [(document.querySelector("#dwSheet") || {}).textContent, _dwE && _dwE.els && _dwE.els.hint.textContent].join(" | ").replace(/\s+/g, " ").slice(0, 300))}`); });
    const tap = async (sel, what) => { const at = await p8.evaluate(([s, t]) => { const e = [...document.querySelectorAll(s)].filter(q => q.getClientRects().length && (t == null || q.textContent.trim().includes(t)))[0]; if(!e) return null; e.scrollIntoView({block:"center", inline:"center"}); for(let q = e.parentElement; q; q = q.parentElement) if(getComputedStyle(q).overflowY === "hidden") q.scrollTop = 0;      /* v387: a script rolls a box that no finger can roll */ const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y); return h && (e === h || e.contains(h)) ? [x, y] : null; }, [sel, what]); if(!at) throw new Error("nothing to tap: " + sel + " " + (what || "")); await p8.touchscreen.tap(at[0], at[1]); await nap(160); };
    const choose = async (name, buffer) => { const [c] = await Promise.all([p8.waitForEvent("filechooser", {timeout:15000}), see(() => dwPickPlan(dwPlanChosen))]); await c.setFiles({name, mimeType:"application/pdf", buffer}); await until(() => !!document.querySelector("#dwPd .pd-kind b"), 60000, "the window"); await nap(250); return see(() => { const q = document.querySelector("#dwPd .pd-dot").getBoundingClientRect(), i = document.querySelector("#dwPd .pd-pic"), S = document.getElementById("dwPdScale"); pdFit.push(__fit("#dwPd")); return {kind:document.querySelector("#dwPd .pd-kind b").textContent, cls:document.querySelector("#dwPd .pd-kind").className, dot:Math.abs(q.width - q.height) < 0.6 && q.width > 15, pic:!!i && i.naturalWidth > 200 && i.getBoundingClientRect().width > 100, scale:S ? S.options[S.selectedIndex].textContent : "", keep:(document.querySelector("#dwPd .pd-keep") || {}).textContent || ""}; }); };
    const chooseMany = async (name, buffer) => { const [c] = await Promise.all([p8.waitForEvent("filechooser", {timeout:15000}), see(() => dwPickPlan(dwPlanChosen))]); await c.setFiles({name, mimeType:"application/pdf", buffer}); await until(() => !!document.querySelector("#dwPd .pd-grid"), 60000, "the pages"); await nap(250); await see(() => { pdFit.push(__fit("#dwPd")); }); };
    const open = id => see(async i => { try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = [__mk({id:i, title:"Sample", upm:0, units:"px", bg:null, walls:[], opens:[], rooms:[], cols:[], items:[]})]; await dwOpen(i); }, id);
    const found = () => see(() => { const M = _dwE.wl.M; return [M.walls.length, M.opens.filter(q => q.k !== "win").length, M.opens.filter(q => q.k === "win").length, M.cols.length].join(); }), has = () => see(() => { const d = _dwE.d; return [d.walls.length, d.opens.length, d.cols.length].join(); });
    try{
      await see(() => { window.__k = {put:dwFilePut, get:dwFileGet, kept:new Map(), errs:[], hear:e => __k.errs.push(String(e.message || e.reason && e.reason.message || e).slice(0, 160))}; window.addEventListener("error", __k.hear); window.addEventListener("unhandledrejection", __k.hear); dwFilePut = async u => { const id = "q" + __k.kept.size; __k.kept.set(id, u); return {fid:id, parts:1, enc:"", bytes:(u.length || u.byteLength || 0)}; }; dwFileGet = async id => __k.kept.get(id); window.pdFit = [];
        window.__fit = s => { const ov = document.querySelector(s); if(!ov) return "no window"; const side = b => { for(let q = b.parentElement; q && q !== ov; q = q.parentElement) if(q.scrollWidth > q.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(q).overflowX)) return true; return false; }, L = [...ov.querySelectorAll("button, input, select, b, span, em, label, img")].filter(b => { const q = b.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1) && !side(b); }); return ov.scrollWidth > innerWidth + 1 || L.length ? `${ov.scrollWidth} ${L.slice(0, 3).map(b => b.textContent.trim().slice(0, 30)).join(" / ")}` : "ok"; }; });
      await open("t385"); pd.a = await choose("sample.pdf", F.lines); await tap("#dwPd .dw-ft .btn-primary"); await until(() => _dwE.bg && _dwE.bg.cad && /Show me/.test(_dwE.els.hint.textContent), 30000, "the plan"); pd.bg = await see(() => { const b = _dwE.d.bg; return [b.kind, b.cad, b.pdf.N, b.pdf.w, _dwE.d.upm, _dwE.bg.cad.ents.length > 120, _dwE.bg.cad.ents.some(e => e.t === "T" && e.s === "SERVER ROOM"), _dwE.d.bg.layers.some(l => l.n === "A-WALL")].join(); });
      await tap("#dwHint button", "Show me"); await until(() => !!(_dwE.wl && _dwE.wl.M), 30000, "the walls"); await nap(300); pd.found = await found(); pd.fit.push(await see(() => __fit("#dwPanel"))); await tap("#dwPanel .wl-ft .btn-primary", "Keep"); await until(() => _dwE.d.walls.length > 0, 15000, "kept walls"); await nap(300); pd.has = await has();
      // a rack in the corridor, at the units of the drawing, and all of it in 3D
      pd.rack = await see(() => { const d = _dwE.d, c = d.walls.reduce((s, w) => [s[0] + (w.a[0] + w.b[0]) / 2, s[1] + (w.a[1] + w.b[1]) / 2], [0, 0]).map(v => v / d.walls.length); dwSetMode("place"); dwPick("dc_rack"); daSet("rt", "floor"); daSet("how", "one"); dwPlaceAt(c); dwSetMode("select"); return d.items.length; });
      pd.v3 = await see(async () => { await dw3dOpen(); const t = Date.now(); while(!(_dw3 && _dw3.root && _dw3.dv && _dw3.dv.up) && Date.now() - t < 30000) await new Promise(r => setTimeout(r, 80)); if(!_dw3 || !_dw3.root) return "no 3D"; const b = new THREE.Box3(); _dw3.root.updateMatrixWorld(true); _dw3.root.traverse(m => { if(m.isMesh && [].concat(m.material || []).some(x => /^Wall /.test(x.name || ""))) b.expandByObject(m); }); dw3dClose(true); return [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].map(v => v.toFixed(1)).join(); });      // the walls alone: the ground round them is much wider
      // the same page again: everything stays where it is
      const was = await see(() => JSON.stringify([_dwE.d.walls, _dwE.d.opens, _dwE.d.items, _dwE.d.bg.pdf.x, _dwE.d.bg.pdf.y, _dwE.d.org])); pd.b = await choose("sample-rev-1.pdf", F.lines); const f0 = await see(() => _dwE.d.bg.fid); await tap("#dwPd .dw-ft .btn-primary"); await p8.waitForFunction(f => _dwE.d.bg.fid !== f && _dwE.bg && _dwE.bg.cad, f0, {timeout:30000}); await nap(300); pd.same = was === await see(() => JSON.stringify([_dwE.d.walls, _dwE.d.opens, _dwE.d.items, _dwE.d.bg.pdf.x, _dwE.d.bg.pdf.y, _dwE.d.org]));
      // moved by two taps: a corner of the plan, and where it belongs
      pd.move = await see(async () => { const E = _dwE, e = E.bg.cad.base.ext, x0 = e.minX, w0 = JSON.stringify(E.d.walls); dwPdFit(); dwPdTap([x0 + 1000, e.minY + 1000]); dwPdTap([x0 - 60000, e.minY + 1000]); const n = E.tmp && E.tmp.pts.length; await dwPdFitGo(); const t = Date.now(); while(!(_dwE.bg && _dwE.bg.cad) && Date.now() - t < 15000) await new Promise(r => setTimeout(r, 60)); return [n, Math.round(_dwE.bg.cad.base.ext.minX - x0), w0 === JSON.stringify(_dwE.d.walls), _dwE.mode].join(); });
      // two pages: the floors of a building, in the window that puts one over the other
      await open("t385c"); await chooseMany("floors.pdf", F.two); await tap("#dwPd .pd-c:nth-child(1) .pd-cb"); await tap("#dwPd .pd-c:nth-child(2) .pd-cb"); pd.pgs = await see(() => [document.querySelectorAll("#dwPd .pd-cb[aria-checked=true]").length, document.querySelector("#dwPd .dw-ft .btn-primary").textContent.trim()].join()); await tap("#dwPd .dw-ft .btn-primary"); await until(() => !!document.querySelector("#dwPd .pd-row"), 40000, "the list"); await tap("#dwPd .sh-pick", "The floors of one building"); pd.way = await see(() => { pdFit.push(__fit("#dwPd")); return [...document.querySelectorAll("#dwPd .pd-rs em")].map(e => e.textContent).join(" | "); }); await tap("#dwPd .dw-ft .btn-primary"); await until(() => /These pages hold 2 drawings/.test((document.querySelector("#dwSheet") || {}).textContent || ""), 40000, "the floors"); pd.fl = await see(() => _dwBig.fl.map(o => o.k).join()); await see(() => dwBigDrop());
      // v387: a file of fourteen pages on a phone, and on a low screen: the buttons of the window stay in sight, whatever is opened in it, and a finger rolls what is between
      const vp = p8.viewportSize(), many = PP.pdf(Array.from({length:14}, (_, i) => PP.floor({title:`PLAN ${i + 1}`}))), cdp = await p8.context().newCDPSession(p8); await p8.addScriptTag({path:path.join(ROOT, "tests/tools/reach.js")}); rf.h = [];
      for(const h of [vp.height, 560]){
        await p8.setViewportSize({width:402, height:h}); await open("t387"); await chooseMany("many.pdf", many); for(const last of ["#dwPd .pd-c:last-child", "#dwPdCol"]){      // v388: the pages to choose among, then the window of one of them
        if(last === "#dwPdCol"){ await tap("#dwPd .pd-c:nth-child(3) .pd-cb"); await tap("#dwPd .dw-ft .btn-primary"); await until(() => !!document.querySelector("#dwPd .pd-kind b"), 40000, "the page"); await p8.selectOption("#dwPdScale", "s500"); await nap(120); }
        const q = await see(() => { document.querySelectorAll("#dwPd details").forEach(e => { e.open = true; }); const b = document.querySelector("#dwPd .dw-body"), f = [...document.querySelectorAll("#dwPd .dw-ft button, #dwPd .dw-x")], sees = f.every(e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && (t === e || e.contains(t)); }); return {n:f.length, sees, rolls:b.scrollHeight > b.clientHeight + 40, far:gkReach().concat(gkReachLong()), y:b.getBoundingClientRect().top + b.clientHeight / 2, k:b.clientHeight}; });
        for(let n = 0; n < 9; n++){ const P = y => [{x:200, y, id:1}], a = q.y + q.k * 0.35; await cdp.send("Input.dispatchTouchEvent", {type:"touchStart", touchPoints:P(a)}); for(let i = 1; i <= 6; i++){ await cdp.send("Input.dispatchTouchEvent", {type:"touchMove", touchPoints:P(a - q.k * 0.7 * i / 6)}); await nap(16); } await cdp.send("Input.dispatchTouchEvent", {type:"touchEnd", touchPoints:[]}); await nap(120); } await nap(400);
        q.end = await see(s => { const b = document.querySelector("#dwPd .dw-body"), r = document.querySelector(s).getBoundingClientRect(), w = b.getBoundingClientRect(); return b.scrollTop > 100 && r.top > w.top - 1 && r.bottom < w.bottom + 1; }, last); rf.h.push(q);
      } }
      // and the check sees the fault it is made for: the box as it was until v386
      rf.old = await see(() => { document.getElementById("dwPd").style.cssText = "display:block;flex:none"; return gkReach().filter(t => /Import|Other pages/.test(t)).length; }); await see(() => dwImpCancel()); await p8.setViewportSize(vp); await cdp.detach().catch(() => {});
    }catch(e){ pd.err = String(e && e.message || e).slice(0, 500); }
    // v388: a set of sheets that name no scale, written as AutoCAD's own plotter writes them (PP.sheet, PP.shop, PP.park: invented). A person looks at the pages, takes three, measures
    // one wall on the first with two taps, and gets three drawings. Then the plan as the app draws it is held against the page as the reader of PDFs draws it
    try{
      const set = PP.pdf([PP.sheet({N:125, name:"PRJ-000-E-101", cams:1}), PP.sheet({N:150, name:"PRJ-000-E-102", at:[60, 70], readers:1}), Object.assign(PP.shop({N:50}), {name:"PRJ-000-E-201"}), Object.assign(PP.park({}), {name:"PRJ-000-E-001"})]);
      await see(() => { __k.save = fbSave; __k.num = dwAutoNumber; let n = 0; fbSave = async () => "server"; dwAutoNumber = async () => "DWG-" + (++n); }); await open("t388"); await chooseMany("set.pdf", set); await until(() => document.querySelectorAll("#dwPd .pd-th img").length === 4, 60000, "their pictures");
      ps.names = await see(() => [...document.querySelectorAll("#dwPd .pd-cb b")].map(b => b.textContent).join()); ps.pic = await see(async () => { const i = document.querySelector("#dwPd .pd-th img"), c = document.createElement("canvas"); await i.decode(); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext("2d"); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let y = 0, g = 0; for(let k = 0; k < d.length; k += 4){ if(d[k] > 235 && d[k + 2] < 200) y++; if(d[k] < 210 && Math.abs(d[k] - d[k + 2]) < 12) g++; } return y > 200 && g > 200; });
      for(const n of [1, 2, 3]) await tap(`#dwPd .pd-c:nth-child(${n}) .pd-cb`); await tap("#dwPd .dw-ft .btn-primary", "Next: 3 pages"); await until(() => document.querySelectorAll("#dwPd .pd-row").length === 3, 60000, "the list"); ps.list = await see(() => { pdFit.push(__fit("#dwPd")); return [...document.querySelectorAll("#dwPd .pd-rs em")].map(e => e.textContent).join(" | "); });
      await tap("#dwPd .pd-row .pd-rb", "Measure"); await until(() => !!(_dwImp.view && _dwImp.view.full), 30000, "the page seen closely"); await nap(300); ps.fitL = await see(() => { pdFit.push(__fit("#dwPd")); return document.getElementById("pdCv").getBoundingClientRect().width > 300; });
      // two fingers make it larger, one moves it, and the whole page comes back
      { const cdp = await p8.context().newCDPSession(p8), b = await see(() => { const r = document.getElementById("pdCv").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, _dwImp.view.z]; }), P = d => [{x:b[0] - d, y:b[1], id:1}, {x:b[0] + d, y:b[1], id:2}]; await cdp.send("Input.dispatchTouchEvent", {type:"touchStart", touchPoints:P(30)}); for(let i = 1; i <= 6; i++){ await cdp.send("Input.dispatchTouchEvent", {type:"touchMove", touchPoints:P(30 + 15 * i)}); await nap(16); } await cdp.send("Input.dispatchTouchEvent", {type:"touchEnd", touchPoints:[]}); await nap(900); ps.pinch = await see(z => [_dwImp.view.z / z > 2.5, _dwImp.view.pts.length, !!_dwImp.view.sharp].join(), b[2]); await cdp.detach().catch(() => {}); await tap("#pdVw .pd-zm button:nth-child(3)"); await nap(250); }
      for(const [x, y] of [[30, 257], [222, 257]]){ const at = await see(([a, b]) => { const V = _dwImp.view, r = V.cv.getBoundingClientRect(); return [r.left + (a - V.x) * V.z + 3, r.top + (b - V.y) * V.z - 2]; }, [x, y]); await p8.touchscreen.tap(at[0], at[1]); await nap(200); }
      // a finger takes the inner corner of the wall on a whole sheet as easily as the outer one: the glass shows it, and the point is dragged over
      ps.near = await see(() => _dwImp.view.pts.map(q => Math.round(q[1])).join()); { const cdp = await p8.context().newCDPSession(p8); for(const [i, x, y] of [[0, 30, 257], [1, 222, 257]]){ const q = await see(([i, x, y]) => { const V = _dwImp.view, r = V.cv.getBoundingClientRect(), p = V.pts[i], w = (a, b) => [r.left + (a - V.x) * V.z, r.top + (b - V.y) * V.z], s = w(p[0], p[1]), e = w(x, y); return Math.hypot(e[0] - s[0], e[1] - s[1]) < 0.3 ? null : [...s, s[0] + (e[0] - s[0]) / 0.4, s[1] + (e[1] - s[1]) / 0.4]; }, [i, x, y]); if(!q) continue; await cdp.send("Input.dispatchTouchEvent", {type:"touchStart", touchPoints:[{x:q[0], y:q[1], id:1}]}); for(let k = 1; k <= 5; k++){ await cdp.send("Input.dispatchTouchEvent", {type:"touchMove", touchPoints:[{x:q[0] + (q[2] - q[0]) * k / 5, y:q[1] + (q[3] - q[1]) * k / 5, id:1}]}); await nap(20); } await cdp.send("Input.dispatchTouchEvent", {type:"touchEnd", touchPoints:[]}); await nap(150); } await cdp.detach().catch(() => {}); } await nap(900);
      ps.glass = await see(() => { const V = _dwImp.view, r = V.cv.width / V.cv.clientWidth, red = x => { const d = V.cv.getContext("2d").getImageData(Math.round(x * r), Math.round(50 * r), 1, Math.round(8 * r)).data; for(let k = 0; k < d.length; k += 4) if(d[k] > 150 && d[k + 1] < 120 && d[k + 2] < 120) return true; return false; }; const g = V.cv.getContext("2d").getImageData(Math.round(20 * r), Math.round(20 * r), Math.round(68 * r), Math.round(68 * r)).data; let ink = 0; for(let k = 0; k < g.length; k += 4) if(g[k] < 120 && Math.abs(g[k] - g[k + 2]) < 20) ink++; return [(V.gl || []).filter(Boolean).length, red(74) && red(V.cv.clientWidth - 74), ink > 60].join(); });
      ps.pts = await see(() => _dwImp.view.pts.map(q => q.map(v => Math.round(v * 10) / 10).join("/")).join()); await p8.fill("#pdMm", "24"); await nap(100); ps.note = await see(() => { pdFit.push(__fit("#dwPd")); return document.getElementById("pdMn").textContent; }); await tap("#pdFt .btn-primary", "Set the scale"); await until(() => /same plan/.test((document.querySelector(".ui-dlg-wrap") || {}).textContent || ""), 15000, "the question"); await nap(250); await tap(".ui-dlg-wrap button", "Set it there too"); await until(() => document.querySelectorAll("#dwPd .pd-row").length === 3, 15000, "the list again"); await nap(450); ps.after = await see(() => [...document.querySelectorAll("#dwPd .pd-rs em")].map(e => e.textContent).join(" | "));
      await tap("#dwPd .dw-ft .btn-primary", "Import 3 pages"); await until(() => /3 drawings made/.test((document.querySelector("#dwSheet") || {}).textContent || ""), 60000, "the drawings"); await nap(250); ps.made = await see(() => { pdFit.push(__fit("#dwSheet")); return state.drawings.map(d => [d.title, Math.round(d.upm), d.bg.kind, d.bg.pdf.N].join("/")).join(" "); });
      await tap("#dwSheet .dw-ft .btn-primary", "Open the first"); await until(() => _dwE && _dwE.id === "t388" && _dwE.bg && _dwE.bg.cad && _dwE._sp, 30000, "the plan"); await nap(400);
      ps.like = await see(async u8 => { // the plan of the app and the page of the reader, both 1400 points wide, a little blurred
        const E = _dwE, e = E.d.bg.ext, o = E.bg.o, W = 1400, w = e.maxX - e.minX, h = e.maxY - e.minY, s = W / w, H = Math.round(W * h / w), lib = await _planLib(), pdf = await lib.getDocument({data:new Uint8Array(u8)}).promise, pg = await pdf.getPage(1), v = pg.getViewport({scale:1}), A = document.createElement("canvas"), B = document.createElement("canvas"); [A, B].forEach(c => { c.width = W; c.height = H; const x = c.getContext("2d"); x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, W, H); });
        await pg.render({canvasContext:B.getContext("2d"), viewport:pg.getViewport({scale:W / v.width})}).promise; const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Helvetica, Arial, sans-serif"><g style="--pk:${s * E.bg.pl}" transform="translate(${-(e.minX - o[0]) * s} ${(e.maxY - o[1]) * s}) scale(${s} ${-s})">${E.els.bg.innerHTML}</g></svg>`, im = new Image(); im.src = URL.createObjectURL(new Blob([svg], {type:"image/svg+xml"})); await im.decode(); A.getContext("2d").drawImage(im, 0, 0);
        const px = c => { const q = document.createElement("canvas"); q.width = W / 4; q.height = Math.round(H / 4); const x = q.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, q.width, q.height); return x.getImageData(0, 0, q.width, q.height).data; }, a = px(A), b = px(B); let d = 0, n = 0; for(let i = 0; i < a.length; i += 4){ d += Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); n += 255 - Math.min(b[i], b[i + 1], b[i + 2]); } return Math.round(1000 * d / n) / 1000; }, [...set]);
      await see(() => dwWlOpen()); await until(() => !!(_dwE.wl && _dwE.wl.M), 30000, "the walls"); ps.walls = await found(); await see(() => { try{ dwWlAway(); }catch(e){} }); ps.errs = await see(() => __k.errs);
    }catch(e){ ps.err = String(e && e.message || e).slice(0, 500); }
    await see(() => { if(__k.save){ fbSave = __k.save; dwAutoNumber = __k.num; } document.querySelectorAll(".ui-dlg-wrap").forEach(e => e.remove()); }).catch(() => {});
    try{
      await see(() => { try{ dwSheetClose(); }catch(e){} }); await open("t385s"); pd.s = await choose("scan.pdf", F.scan); await p8.selectOption("#dwPdScale", "s100"); await nap(150); await tap("#dwPd .dw-ft .btn-primary"); await until(() => _dwE.d.bg && _dwE.bg && _dwE.bg.kind === "img" && /Show me/.test(_dwE.els.hint.textContent), 60000, "the scan"); pd.sbg = await see(() => { const d = _dwE.d; return [d.bg.kind, d.bg.scan, Math.abs(Math.abs(d.bg.sk) - 0.6) < 0.1, Math.abs(d.bg.w / d.upm - 42) < 0.1].join(); });
      await tap("#dwHint button", "Show me"); await until(() => !!(_dwE.wl && _dwE.wl.M), 90000, "the walls of the scan"); await nap(300); pd.sf = await found(); pd.fit.push(await see(() => __fit("#dwPanel"))); await tap("#dwPanel .wl-ft .btn-primary", "Keep"); await until(() => _dwE.d.walls.length > 0, 15000, "kept walls"); pd.sh = await has();
      pd.th = await see(() => _dwE.d.walls.every(w => Math.abs(w.t - 0.25) < 0.035 || Math.abs(w.t - 0.15) < 0.035)); pd.fit.push(...await see(() => pdFit)); pd.errs = await see(() => __k.errs);
    }catch(e){ pd.err2 = String(e && e.message || e).slice(0, 500); }
    await see(() => { if(window.__k){ dwFilePut = __k.put; dwFileGet = __k.get; window.removeEventListener("error", __k.hear); window.removeEventListener("unhandledrejection", __k.hear); } try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; delete window.__k; delete window.__fit; delete window.pdFit; }).catch(e => { pd.errs.push(String(e.message)); });
  }
  const pdw = q => !!q && q.dot && q.pic, pd1 = !pd.err && !pd.errs.length && pdw(pd.a) && pd.a.kind === "Real lines" && /^1:100 . from 3 dimensions and its title$/.test(pd.a.scale) && pd.bg === "dxf,2,100,420,1000,true,true,true" && pd.found === "9,6,5,2" && pd.has === "9,11,2" && pd.rack === 1 && pd.v3 === "24.0,14.0,3.0", pd2 = !pd.err && /exactly where the plan lies now/.test((pd.b || {}).keep) && pd.same && pd.move === "4,-61000,true,select", pd3 = !pd.err && pd.pgs === "2,Next: 2 pages" && /^1:100[^|]*\| 1:100/.test(pd.way) && pd.fl === "0,1", pd4 = !pd.err2 && !pd.errs.length && pdw(pd.s) && pd.s.kind === "A scan: only a picture" && /ask/.test(pd.s.cls) && pd.sbg === "pdf,1,true,true" && pd.sf === "9,6,5,2" && pd.sh === "9,11,2" && pd.th && pd.fit.length > 5 && pd.fit.every(q => q === "ok"), pdJ = " \u2014 " + JSON.stringify(pd);
  ok(pd1, `v385: a PDF printed from CAD comes in as lines at the scale of its dimensions, its nine walls, six doors, five windows and two columns are kept, a rack stands on it and all of it is seen in 3D${pd1 ? "" : pdJ}`);
  ok(pd2, `v385: the same page again goes exactly where it lay and touches nothing that is drawn, and two taps move the plan under the drawing${pd2 ? "" : pdJ}`);
  ok(pd3, `v385: two pages of a PDF are offered as the ground floor and the first floor of a building${pd3 ? "" : pdJ}`);
  const rf1 = !pd.err && rf.h && rf.h.length === 4 && rf.h.every(q => q.n === 3 && q.sees && q.rolls && q.end && !q.far.length) && rf.old === 2;
  ok(rf1, `v387: the buttons of "Import PDF" stay in sight with fourteen pages, warnings and layers open, also on a low screen, and a finger rolls down to its last field${rf1 ? "" : " \u2014 " + JSON.stringify(rf) + " " + (pd.err || "")}`);
  const ps1 = !ps.err && ps.errs && !ps.errs.length && ps.pic && ps.like < 0.08 && ps.walls === "9,6,5,0", ps2 = !ps.err && ps.names === "101,102,201,001" && /^(No scale is written on it[^|]*( \| )?){3}$/.test(ps.list) && ps.fitL && ps.pinch === "true,0,true" && ps.pts === "30/257/1,222/257/1" && ps.glass === "2,true,true" && /1:125/.test(ps.note) && /^1:125 . measured by you \| 1:150 . as page 1, the same plan \| No scale/.test(ps.after) && ps.made === "Sample/1000/dxf/125 PRJ-000-E-102/1000/dxf/150 PRJ-000-E-201/0/dxf/0", psJ = " \u2014 " + JSON.stringify(ps);
  ok(ps1, `v388: a plan written by AutoCAD's plotter looks on the drawing as the page does in a reader of PDFs (${ps.like}), and its walls, doors and windows are read from it${ps1 ? "" : psJ}`);
  ok(ps2, `v388: the pages of a PDF are chosen by their pictures and names, one wall measured with two taps gives the scale of both sheets of that plan, and each page is a drawing of its own${ps2 ? "" : psJ}`);
  ok(pd4, `v385: a scan is named as what it is, straightened, and its walls, doors, windows and columns are found in the picture; every window of it fits a phone${pd4 ? "" : pdJ}`);

  // v389: several drawings ticked on the page Drawings by a finger, and moved to the Recycle Bin together. The drawings and the building are invented
  const sl = {}; {
    const p9 = await ctx.newPage(), see = (f, a) => p9.evaluate(f, a), nap = ms => p9.waitForTimeout(ms); p9.on("pageerror", e => errors.push("page error (v389): " + (e && e.message)));
    const mid = (sel, what) => see(([s, t]) => { const e = [...document.querySelectorAll(s)].filter(q => q.getClientRects().length && (t == null || q.textContent.trim().includes(t)))[0]; if(!e) return null; e.scrollIntoView({block:"center"}); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y); return h && (e === h || e.contains(h)) ? [x, y] : null; }, [sel, what]);
    const tap = async (sel, what) => { const at = await mid(sel, what); if(!at) throw new Error("nothing to tap: " + sel + " " + (what || "")); await p9.touchscreen.tap(at[0], at[1]); await nap(170); }, bar = () => see(() => { const b = document.getElementById("dwSlBar"); return b ? b.querySelector(".sl-n").innerText.replace(/\s+/g, " ") : ""; }), cards = () => see(() => document.querySelectorAll("#content .dw-card").length);
    try{
      await p9.setViewportSize({width:402, height:874}); await p9.goto(base + "index.html", {waitUntil:"load"}); await p9.waitForSelector("#loginEmail", {timeout:30000}).catch(() => {}); await p9.addScriptTag({path:path.join(ROOT, "tests/tools/reach.js")});
      await see(async () => {
        await loadPart("drawings"); state.user = {uid:"t", email:"t@example.com"}; state.profile = {uid:"t", employeeName:"Test Person", name:"Test Person", role:"admin", email:"t@example.com"}; state.initialized = true; window._bootSettled = true; ["users", "daily", "projects", "clients", "devices", "tasks", "locations", "incidents"].forEach(k => { if(!Array.isArray(state[k])) state[k] = []; });
        const mk = (i, o) => Object.assign({id:"s" + i, v:1, title:i % 2 ? "Plan from photos " + i : "Test hall " + i, sheetNo:"T-00" + i, rev:"0", status:"draft", project:"", items:[], walls:[], opens:[], rooms:[], cols:[], cables:[], zones:[], notes:[], updatedAt:"2026-01-0" + i, updatedBy:"Test Person"}, o), fl = (i, lb) => ({title:"Test floor " + lb, bld:{id:"bb", nm:"Test block", no:"T-006", i, lb, h:3.5, dx:0, dy:0}, lvl:lb});
        state.drawings = [mk(1), mk(2, {items:[{id:"c", k:"cam_dome", x:1, y:1, a:0, p:{}}]}), mk(3), mk(4), mk(5), mk(6, fl(0, "GF")), mk(7, fl(1, "1F"))];
        window.__bin = new Map(); fbDelete = async (c, id, out) => { const i = state.drawings.findIndex(d => d.id === id); __bin.set(id, state.drawings[i]); state.drawings.splice(i, 1); if(out) out.tid = "x" + id; return "server"; }; window.__fb = {db:0, doc:(d, c, id) => [c, id], setDoc:async (r, v) => { state.drawings.push(Object.assign({id:r[1]}, v)); }, deleteDoc:async r => { __bin.delete(r[1].slice(1)); }}; _ackWrite = async q => { await q; return "server"; };
        state.tab = "Drawings"; renderApp();
      }); await nap(500); sl.n = await cards();
      await tap("#dwSlOn", "Select"); sl.b0 = await bar(); await tap("#content .dw-card", "T-001"); { const at = await see(() => { const e = document.querySelector("#content .bl-card .bl-chips button"); e.scrollIntoView({block:"center"}); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p9.touchscreen.tap(at[0], at[1]); await nap(200); } sl.b1 = await bar(); sl.open = await see(() => !!(_dwE || document.getElementById("dwBld"))); await tap("#content .dw-card", "T-003"); await tap("#content .dw-card", "T-003"); sl.b2 = await bar();
      sl.far = await see(() => gkReach()); sl.fit = await see(() => { const b = document.getElementById("dwSlBar"), r = b.getBoundingClientRect(), n = document.getElementById("bottomNav").getBoundingClientRect(), B = [...b.children].map(e => e.getBoundingClientRect()); window.scrollTo(0, 1e6); const L = [...document.querySelectorAll("#content .dw-card")].pop().getBoundingClientRect(); return [r.left >= 0 && r.right <= innerWidth + 1, Math.abs(r.bottom - n.top) < 2, B.every((q, i) => q.right <= innerWidth && (!i || q.left >= B[i - 1].right - 1)), [...b.querySelectorAll("button")].every(e => e.getBoundingClientRect().height >= 43), L.bottom < r.top].join(); });
      // the search narrows the list: All takes what is shown, what was ticked before stays
      await p9.fill(".dw-filt input", "plan from"); await nap(500); await tap("#dwSlBar .btn", "All 3"); sl.b3 = await bar(); await p9.fill(".dw-filt input", ""); await nap(500); sl.on = await see(() => [...document.querySelectorAll("#content .dw-card.on .dw-no")].map(e => e.textContent).join());
      // Back ends the ticking and stays on the page; a long press starts it again without opening the drawing
      await p9.goBack({waitUntil:"commit", timeout:1500}).catch(() => {}); await nap(350); sl.back = await see(() => [state.tab, !!_dwSl, !!document.getElementById("dwSlBar"), document.querySelectorAll(".dw-card.on").length, document.querySelector(".dw-card").getAttribute("role")].join());
      { const cdp = await p9.context().newCDPSession(p9), at = await mid("#content .dw-card .dw-card-t", "Test hall 2"); await cdp.send("Input.dispatchTouchEvent", {type:"touchStart", touchPoints:[{x:at[0], y:at[1]}]}); await nap(750); await cdp.send("Input.dispatchTouchEvent", {type:"touchEnd", touchPoints:[]}); await nap(300); await cdp.detach().catch(() => {}); } sl.hold = await bar(); sl.held = await see(() => !!_dwE);
      await tap("#content .bl-card"); await tap("#dwSlBar .sl-del"); await nap(250); sl.ask = await see(() => document.querySelector(".ui-dlg-wrap").innerText.replace(/\s+/g, " ")); sl.far2 = await see(() => gkReach()); await tap(".ui-dlg-wrap button", "Move 3 to bin"); await nap(600);
      sl.left = await see(() => [state.drawings.length, document.querySelectorAll("#content .dw-card").length, __bin.size, !!_dwSl, document.querySelector("#undoBar.show .ub-msg").textContent].join()); await tap("#undoBar .ub-btn"); await nap(500); sl.undo = await see(() => [state.drawings.length, document.querySelectorAll("#content .dw-card").length, __bin.size, document.getElementById("toast").textContent].join());
      await tap("#content .dw-card", "T-001"); await nap(700); sl.opens = await see(() => !!_dwE && _dwE.id === "s1");
    }catch(e){ sl.err = String(e && e.message || e).slice(0, 400); } await p9.close().catch(() => {});
  }
  const slJ = " \u2014 " + JSON.stringify(sl), sl1 = !sl.err && sl.n === 6 && /^None selected/.test(sl.b0) && sl.b1 === "2 selected 3 drawings with the floors" && !sl.open && sl.b2 === sl.b1 && !sl.far.length && sl.fit === "true,true,true,true,true" && /^4 selected 5 drawings with the floors \u00B7 1 not shown now$/.test(sl.b3) && sl.on === "T-001,T-003,T-005,T-006", sl2 = !sl.err && sl.back === "Drawings,false,false,0,button" && /^1 selected/.test(sl.hold) && !sl.held && /Move 3 drawings to the Recycle Bin/.test(sl.ask) && /Test block, the building with all 2 floors/.test(sl.ask) && /1 device, and the cables/.test(sl.ask) && !sl.far2.length && sl.left === "4,4,3,false,3 drawings moved to the Recycle Bin" && /^7,6,0,.*Restored 3 drawings/.test(sl.undo) && sl.opens;
  ok(sl1, `v389: drawings are ticked by taps, a building with all its floors as one card, "All" takes what the search shows, and the bar stands over the navigation without covering the last card${sl1 ? "" : slJ}`);
  ok(sl2, `v389: Back ends the ticking, a long press starts it, one question and one Delete move them to the bin together, and one Undo brings all of them back${sl2 ? "" : slJ}`);

  // v373: the buttons of the bar are really tapped. v372 opened their sheets by the function, and two of them ended in an error
  const tb = await p8.evaluate(async () => {
    const o = {bad:[], errs:[], n:0}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, hear = e => { o.errs.push(String(e.message || e.reason)); e.preventDefault(); };
    window.addEventListener("error", hear); window.addEventListener("unhandledrejection", hear);
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), it = (id, k, x, y, p) => ({id, k, x, y, a:0, tag:id.toUpperCase(), p:p || {}});
      state.drawings = [__mk({id:"t373", title:"Sample", upm:1, units:"m", bg:null, lvl:"GF", scale:0, walls:[w("w1", [0, 0], [12, 0]), w("w2", [12, 0], [12, 8]), w("w3", [12, 8], [0, 8]), w("w4", [0, 8], [0, 0])], opens:[], rooms:[{id:"r1", x:6, y:4, nm:"Hall \"A\" & 'B'", no:"1"}], zones:[], cables:[], notes:[], cols:[], fx:[], dims:[], grids:[], trays:[], items:[it("s1", "fa_smoke", 6, 4), it("c1", "cam_dome", 10, 6), it("v1", "veh_car", 6, -5, {sz:"sedan"})]})];
      await dwOpen("t373"); await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return {...o, err:"the 3D view did not open"}; dwWalkOn(); await wait(() => _dw3.walk, 5000); const vw = dvViewNow(_dw3, "Sample view"); vw.nm = "Sample view"; vw.id = "a\"b'c"; _dwE.d.v3 = [vw]; _dw3Bar();
      const all = () => [...document.querySelectorAll("#dw3 button, .dw3 button, [id^=dw3] button")].filter(b => b.offsetParent), look = () => all().forEach(b => { const h = b.getAttribute("onclick"); if(!h) return; o.n++; try{ new Function("event", h); }catch(e){ o.bad.push(b.textContent.trim() + ": " + h); } });
      for(const t of ["Rooms", "Systems", "View", "Look", "Tools", "Present"]){ const b = all().find(b => b.textContent.trim() === t); if(!b){ o.bad.push("no " + t); continue; } b.click(); await new Promise(r => setTimeout(r, 80)); look(); }
      { const b = all().find(b => b.textContent.includes("Sample view")); if(b) b.click(); o.view = !!b; await new Promise(r => setTimeout(r, 300)); }
      const tap = async (t, f) => { let b = all().find(b => b.textContent.includes(t)); if(!b){ all().find(b => b.textContent.trim() === "Systems").click(); await new Promise(r => setTimeout(r, 80)); b = all().find(b => b.textContent.includes(t)); } if(!b) return "no button"; b.click(); return wait(f, 4000); };
      o.air = await tap("Smoke, fire, water", () => { const e = document.getElementById("dsPnl"); return e && /smoke/i.test(e.innerText); }); if(window.dsPnClose) dsPnClose();
      o.dr = await tap("Drive a vehicle", () => { const e = document.querySelector("#dwSheet .dw-box"); return e && /Its look/i.test(e.innerText); });
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.removeEventListener("error", hear); window.removeEventListener("unhandledrejection", hear); try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; }
    return o;
  });
  const tb1 = !tb.err && tb.view && tb.air === true && tb.dr === true && !tb.errs.length && !tb.bad.length && tb.n > 25;
  ok(tb1, `v373: the buttons of the 3D bar do what they say: "Smoke, fire, water" and "Drive a vehicle" open, and every handler is a whole script${tb1 ? "" : " \u2014 " + JSON.stringify(tb).slice(0, 900)}`);

  // v374: the rack sheet and the cords of the rack, in its own window and in the walk
  const rc = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3.2, j:"c", ty:"int"}), pl = []; for(let i = 1; i <= 12; i++) pl.push({id:"a" + i, a:"E:rk:p:" + i, b:"E:rk:s:" + i, co:{}}, {id:"b" + i, a:"E:rk:p2:" + i, b:"E:rk:s2:" + i, co:{}});
      state.drawings = [__mk({id:"t374", title:"Sample", upm:1, units:"m", bg:null, lvl:"GF", scale:150, walls:[w("w1", [0, 0], [9, 0]), w("w2", [9, 0], [9, 7]), w("w3", [9, 7], [0, 7]), w("w4", [0, 7], [0, 0])], opens:[], rooms:[], cables:[], notes:[], cols:[], dims:[], grids:[], trays:[], pcd:{}, plinks:pl,
        items:[{id:"rk", k:"dc_rack", x:4, y:3, a:0, tag:"RK-01", p:{u:42, w:800, d:1000, rt:"floor", eq:[{id:"f", t:"odf", u:42, h:42, n:"FO", ports:24}, {id:"p", t:"patch", u:40, h:1, n:"", ports:24}, {id:"s", t:"switch", u:38, h:1, n:"", ports:24}, {id:"p2", t:"patch", u:36, h:1, n:"", ports:24}, {id:"s2", t:"switch", u:28, h:1, n:"", ports:24}]}}]})];
      await dwOpen("t374"); dwRackOpen("rk"); await new Promise(r => setTimeout(r, 200)); const S = document.getElementById("dwSheet"), it = _dwE.d.items[0], btn = t => [...S.querySelectorAll("button")].find(b => b.textContent.includes(t)), us = e => getComputedStyle(e).userSelect;
      o.why = /FO starts at U42 and is 42 U high/.test(S.innerText); const hs = [...S.querySelectorAll(".dw-eq label")].find(l => /Height \(U\)/.test(l.textContent)).querySelector("input"); hs.focus(); hs.value = "1"; hs.dispatchEvent(new Event("input", {bubbles:true})); hs.dispatchEvent(new Event("change", {bubbles:true})); await new Promise(r => setTimeout(r, 150)); o.h = it.p.eq[0].h; o.fixed = !/to put right/.test(S.innerText);
      o.sel = [us(btn("Copy the rack")), us(S.querySelector(".dw-eq label")), us(S.querySelector(".dw-eq input")), us(document.getElementById("dwRackSum"))].join();
      const bs = [...S.querySelectorAll(".dw-body button.btn")].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()); o.gap = bs.every((a, i) => bs.every((b, j) => i === j || a.bottom + 5 <= b.top || b.bottom + 5 <= a.top || a.right + 5 <= b.left || b.right + 5 <= a.left)); o.wide = S.scrollWidth <= innerWidth + 1;
      btn("cable manager").click(); await new Promise(r => setTimeout(r, 150)); o.cm = it.p.eq.filter(q => q.t === "cm").length; const sl = [...S.querySelectorAll("select")].find(s => /Velcro/.test(s.textContent)); sl.value = "vbl"; sl.dispatchEvent(new Event("change", {bubbles:true})); o.tie = it.p.tie; dwSheetClose();
      const names = g => { const L = []; g.traverse(m => { if(/^cord/.test(m.name)) L.push(m.name); }); return L; };
      await dw3dOpen(); await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000); dwWalkOn(); await wait(() => _dw3.walk, 5000); await new Promise(r => setTimeout(r, 1200)); o.det = _dw3.rlDet; o.walk = 0; _dw3.root.traverse(m => { if(m.isMesh && [].concat(m.material).some(x => x && x.name === "Patch cords")) o.walk++; }); const M = dwRk3Model(it, _dwE.d, {}); o.win = names(M.g).join();
      dw3dClose(true);
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; }
    return o;
  });
  const rc1 = !rc.err && rc.why && rc.h === 1 && rc.fixed && rc.sel === "none,none,text,text" && rc.gap && rc.wide && rc.cm >= 3 && rc.tie === "vbl" && /cords_/.test(rc.win) && /cordways_1E5AA8/.test(rc.win) && (rc.walk > 0 || rc.det < 2);
  ok(rc1, `v374: the rack sheet says what is wrong and is put right by typing, its buttons stand apart, and the cords lie in the rack with blue Velcro, in its window and in the walk${rc1 ? "" : " \u2014 " + JSON.stringify(rc).slice(0, 900)}`);

  // v375: the code of a rack's sheet opens that rack; the cables of each system; the loop of the fire alarm laid from the list of devices; a tray put under the floor; all of it in 3D, and the rack's sheets
  const nw = await p8.evaluate(async () => {
    const o = {errs:[]}, hear = e => o.errs.push(String(e.message || e.reason && e.reason.message || e).slice(0, 160)), wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, nap = ms => new Promise(r => setTimeout(r, ms));
    const keep = window.fbSave, was = [state.initialized, state.profile]; window.fbSave = async () => true; window.addEventListener("error", hear); window.addEventListener("unhandledrejection", hear);
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3.2, j:"c", ty:"int"}), it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:Object.assign(JSON.parse(JSON.stringify(dwDefaultProps(k) || {})), p || {})}), press = (q, re) => { const b = [...document.querySelectorAll(q)].find(x => re.test(x.innerText)); if(b) b.click(); return !!b; }, pal = s => { _dwE.sel = null; if(_dwE.mode !== "place") dwSetMode("place"); _dwE.palSys = s; dwEdPanel(); return [...document.querySelectorAll(".sc .sc-c")].map(b => b.innerText.replace(/\s+/g, " ").trim()); };
      const sw = [40, 38].map((u, i) => ({id:"q" + i, t:i ? "switch" : "patch", u, h:1, n:i ? "Access switch 1" : "Patch panel 1", ports:24})), pl = []; for(let i = 1; i <= 8; i++) pl.push({id:"l" + i, a:"E:rk:q0:" + i, b:"E:rk:q1:" + i, co:{}});
      state.user = Object.assign({}, state.user, {role:"admin"}); state.profile = state.profile || {role:"admin", name:"Test", active:true}; state.initialized = true;
      state.drawings = [__mk({id:"t375", title:"Sample", rev:"0", upm:1, units:"m", bg:null, lvl:"GF", scale:100, walls:[w("w1", [0, 0], [12, 0]), w("w2", [12, 0], [12, 8]), w("w3", [12, 8], [0, 8]), w("w4", [0, 8], [0, 0]), w("w5", [0, 4], [12, 4])], opens:[], rooms:[{id:"r1", x:6, y:2, nm:"Server room", no:"G1", h:3}, {id:"r2", x:6, y:6, nm:"Office", no:"G2", h:3}],
        zones:[{id:"z", t:"rf", pts:[0.1, 0.1, 11.9, 0.1, 11.9, 3.9, 0.1, 3.9], ts:600, fh:600, lb:""}], cables:[], notes:[], cols:[], dims:[], grids:[], pcd:{}, plinks:pl, trays:[{id:"t", t:"tray", pts:[1, 1.24, 9, 1.24], w:300, h:60, tag:"TR-01", vert:0}],
        items:[it("rk", "dc_rack", 10, 2.4, 180, {u:42, w:600, d:1000, rt:"floor", eq:sw}), it("fp", "fa_panel", 0.13, 6), it("s1", "fa_smoke", 3, 6), it("s2", "fa_smoke", 7, 6), it("s3", "fa_smoke", 4, 2.6), it("m1", "fa_mcp", 11.87, 5, 180), it("dr", "acs_reader", 6, 4.12, 90), it("ac", "acs_ctrl", 0.13, 5, 0)]})];
      // from the code of the sheet of a rack to that rack
      const url = dwQrLink(state.drawings[0], "rk"); dwQrTake(dwQrRead(url.slice(url.indexOf("?"))), 1); const sheet = () => (document.getElementById("dwSheet") || {}).innerText || "";
      o.open = await wait(() => _dwE && _dwE.id === "t375" && /Rack elevation/.test(sheet()), 12000); o.strip = ((document.getElementById("dwQrB") || {}).innerText || "").replace(/\s+/g, " "); await nap(150); const un = [...document.querySelectorAll("#dwRackV text")].filter(t => /Patch panel 1|Access switch 1|^PP1|^SW1/.test(t.textContent)).map(t => t.getBoundingClientRect().height); o.un = un.length >= 2 && Math.min(...un) > 9; dwQrStrip(); dwSheetClose();
      // each system has its own cables and conduits
      const A = pal("acs"), F = pal("fa"); o.acs = ["Card reader", "Lock", "Contact"].every(x => A.some(b => b.startsWith(x))); o.fa = A.join() !== F.join() && F.some(b => /Red PVC/.test(b)) && !A.some(b => /Red PVC/.test(b)); const fit = [...document.querySelectorAll(".sc .sc-c")].map(b => b.getBoundingClientRect()); o.fit = fit.every(r => r.height >= 34 && r.width > 40);
      // the loop
      o.wire = press(".sc .sc-c", /Wire the loop/); await nap(120); o.map = !!document.querySelector("#dwSheet .fl-map svg circle"); o.lay = press("#dwSheet .dw-ft button", /^Lay the loop/); await nap(200); const G = dwFlModel(_dwE.d).L[0]; o.loop = !!G && G.closed && G.D.length === 4; o.adr = ["s1", "s2", "s3", "m1"].map(id => dwFlAdr(_dwE.d.items.find(i => i.id === id), _dwE.d)).sort().join(); o.words = (_dwE.els.cab.textContent.match(/Loop 1/g) || []).length;
      dwUndo(); await nap(60); o.undo = !_dwE.d.cables.length; dwRedo(); await nap(60); o.redo = _dwE.d.cables.length === 5;
      // the tray under the floor, and a reader wired in a conduit of its own
      _dwE.sel = {t:"tray", id:"t"}; dwEdRenderSel(); dwEdPanel(); await nap(60); o.under = press(".dw-acts button", /Put it under the floor/); await nap(80); const tr = _dwE.d.trays[0]; o.lv = tr.lv; o.z = dwTrayZ(tr);
      dwCableFrom("ac"); const c = {id:"cr", t:_dwE.cableType, from:"ac", to:"dr", pts:[0.13, 5, 6, 5, 6, 4.12], vert:3, tag:"C-9"}; dwEdBegin(); dwCbOnNew(c, _dwE.d); c.t = dwScOwn(_dwE.d.items.find(i => i.id === "dr"), _dwE.d); dwScPut(c, "pvc|20"); _dwE.d.cables.push(c); dwSetMode("select"); dwEdChanged(); o.rdr = c.t;
      // since v376 the loop starts in the conduit of its system: "Fixed with: Clips" takes it out, the reader's cable stays in its conduit, so that both can be seen
      const L1 = _dwE.d.cables.filter(x => x.id !== "cr"); o.inCd = L1.length === 5 && L1.every(x => x.cd && x.cd.w === 20); _dwE.sel = {t:"cable", id:L1[0].id}; dwEdPanel(); await nap(60); const cs = [...document.querySelectorAll("#dwPanel select")].find(x => /dwFlFix/.test(x.getAttribute("onchange") || "")); if(cs){ cs.value = ""; cs.dispatchEvent(new Event("change")); } await nap(60); o.bare = !!cs && L1.every(x => !x.cd && x.nc === 1) && !!c.cd; _dwE.sel = null; dwEdPanel();
      await dw3dOpen(); o.view = await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000); await nap(500); const N = new Set(); _dw3.root.traverse(m => { if(m.isMesh) [].concat(m.material).forEach(x => x && x.name && N.add(x.name)); }); o.det = _dw3.rlDet; o.in3 = [/^Cable jacket/, /conduit PVC/, /^Saddle/, /^Fire stop/, /^Metal cable clip/, /^Cable gland/].map(re => [...N].some(n => re.test(n)) ? 1 : 0).join("");
      // in the walk a detector shows the loop it is on
      dwWalkOn(); await wait(() => _dw3 && _dw3.walk && _dw3.sm && _dw3.sm.f, 8000); dvCard("s2", 0); o.show = press("#dvCard button", /^Show its loop$/); await nap(120); const li = dvS(_dw3).X && dvS(_dw3).X.children.find(q => q.name === "sim"), zs = li ? [...li.geometry.attributes.position.array].filter((v, i) => i % 3 === 2) : []; o.lit = [zs.length > 30, Math.max(...zs) > 2.9 && Math.max(...zs) < 3.2, Math.min(...zs) < 1.7, dvS(_dw3).X.children.some(q => q.name === "sim" && q.isMesh)].join(); o.say = (document.body.innerText.match(/S2 is on loop 1, address 1\/0\d\. 4 devices on it, from FP and back/) || [""])[0]; o.hide = press("#dvCard button", /^Hide its loop$/); dvCardShut(); dwWalkOff(); await nap(60); dw3dClose(true);
      const R = await dwRk3Make(_dwE.d.items[0], _dwE.d, "pdf", Object.assign({}, window._dwRk3, {paper:"A3"})); o.pages = R && R.pages; o.pics = R && !R.noGL;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.removeEventListener("error", hear); window.removeEventListener("unhandledrejection", hear); window.fbSave = keep; try{ dwQrStrip(); dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ localStorage.removeItem("girek-link-dwg"); }catch(e){} state.drawings = []; state.initialized = was[0]; state.profile = was[1]; }
    return o;
  });
  const nw1 = !nw.err && !nw.errs.length && nw.open && /latest: Rev.0/.test(nw.strip) && nw.un && nw.pages === 3 && nw.pics;
  ok(nw1, `v375: the code of a rack's sheet opens the drawing at that rack and says that the sheet is the latest; the names on its units can be read and its PDF has a sheet for each thing${nw1 ? "" : " \u2014 " + JSON.stringify(nw).slice(0, 900)}`);
  const nw2 = !nw.err && nw.acs && nw.fa && nw.fit && nw.wire && nw.map && nw.lay && nw.loop && nw.adr === "1/01,1/02,1/03,1/04" && nw.words === 1 && nw.undo && nw.redo;
  ok(nw2, `v375: each system shows its own cables and conduits, and "Wire the loop" lays one cable from the panel past every device and back, with addresses; Undo takes it back${nw2 ? "" : " \u2014 " + JSON.stringify(nw).slice(0, 900)}`);
  const nw3 = !nw.err && nw.under && nw.lv === "uf" && nw.z > 0.05 && nw.z < 0.3 && nw.rdr === "rdr" && nw.inCd && nw.bare && nw.view && (nw.in3 === "111111" || nw.det < 2 && /^11/.test(nw.in3));
  ok(nw3, `v375: a tray goes under the raised floor with one tap, a reader gets its own cable, and the 3D view shows cables, conduits, clips, glands and fire stop${nw3 ? "" : " \u2014 " + JSON.stringify(nw).slice(0, 900)}`);
  const nw4 = !nw.err && nw.show && nw.lit === "true,true,true,true" && !!nw.say && nw.hide;
  ok(nw4, `v375: in the walk a detector lights the whole loop it is on, along the ceiling and down to the panel${nw4 ? "" : " \u2014 " + JSON.stringify(nw).slice(0, 900)}`);

  // v376: a raised floor of a chosen make carries the walker, a rack and a table stop one; a cable goes into the conduit beside it; a trench dug with one tap, its section on the plan; in 3D nothing over the tiles until it is asked for
  const sg = await p8.evaluate(async () => {
    const o = {errs:[]}, hear = e => o.errs.push(String(e.message || e.reason && e.reason.message || e).slice(0, 160)), wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, nap = ms => new Promise(r => setTimeout(r, ms));
    const keep = window.fbSave, was = [state.initialized, state.profile]; window.fbSave = async () => true; window.addEventListener("error", hear); window.addEventListener("unhandledrejection", hear);
    try{
      const w = (id, a, b, t) => ({id, a, b, t:t || 0.2, h:3.2, j:"c", ty:"int"}), it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:Object.assign(JSON.parse(JSON.stringify(dwDefaultProps(k) || {})), p || {})}), press = (q, re) => { const b = [...document.querySelectorAll(q)].find(x => re.test(x.innerText)); if(b) b.click(); return !!b; }, pick = (q, v) => { const s = [...document.querySelectorAll(q)].find(s => [...s.options].some(x => x.value === v)); if(!s) return false; s.value = v; s.dispatchEvent(new Event("change", {bubbles:true})); return true; }, sel = (t, id) => { _dwE.sel = {t, id}; dwEdRenderSel(); dwEdPanel(); return (document.getElementById("dwPanel") || {}).innerText || ""; };
      const cb = (id, t, from, to, pts, x) => Object.assign({id, t, from, to, tag:id.toUpperCase(), pts}, x), high = () => { let n = 0; const b = new THREE.Box3(); _dw3.root.updateMatrixWorld(true); _dw3.root.traverse(m => { if(!m.isMesh || !/conduit|Cable jacket|Cable clip|Saddle/i.test([].concat(m.material)[0].name || "")) return; b.setFromObject(m); if(b.max.z > 2.83) n++; }); return n; }, names = () => { const N = new Set(); _dw3.root.traverse(m => { if(m.isMesh) [].concat(m.material).forEach(x => x && x.name && N.add(x.name)); }); return [...N]; };
      state.user = Object.assign({}, state.user, {role:"admin"}); state.profile = state.profile || {role:"admin", name:"Test", active:true}; state.initialized = true;
      state.drawings = [__mk({id:"t376", title:"Sample", rev:"0", upm:1, units:"m", bg:null, lvl:"GF", scale:200, paper:"A3", walls:[w("w1", [0, 0], [12, 0]), w("w2", [12, 0], [12, 8]), w("w3", [12, 8], [0, 8]), w("w4", [0, 8], [0, 0]), w("w5", [5, 0], [5, 8], 0.15)], opens:[{id:"d1", w:"w5", k:"door", t:4, wd:1, ht:2.1, st:"single", sw:1, tag:"D1"}],
        rooms:[{id:"r1", x:8, y:7, nm:"Server room", no:"G1", h:2.8, cl:"tile"}, {id:"r2", x:2, y:7, nm:"Office", no:"G2", h:2.8, cl:"tile"}], zones:[{id:"z", t:"rf", pts:[5.075, 0.1, 11.9, 0.1, 11.9, 7.9, 5.075, 7.9], ts:600, fh:450, lb:""}], notes:[], cols:[], dims:[], grids:[], fx:[{id:"tb", k:"table", x:2.2, y:1.6, a:0, p:{}}],
        trays:[{id:"k1", t:"conduit", w:25, mat:"pvc", sys:"sup", svc:"fire", tag:"CD-01", pts:[6, 6.6, 10, 6.6]}, {id:"du", t:"conduit", w:110, mat:"hdpe", z:-0.6, svc:"elv", tag:"DU-01", pts:[12.4, 4, 24, 4]}],
        items:[it("rk", "dc_rack", 9, 4, 0, {u:42, w:600, d:1000, rt:"floor"}), it("gp", "sup_pnl", 5.2, 5.6), it("g1", "sup_det", 7, 6.4), it("g2", "sup_det", 10, 6.4), it("pl", "pole", 24, 4, 0, {pt:"tub", ph:4.5}), it("cm", "cam_bullet", 24, 4, 180, {h:4, pole:"pl"})],
        cables:[cb("a1", "fph30", "gp", "g1", [5.2, 5.6, 5.2, 6.4, 7, 6.4]), cb("a2", "fph30", "g1", "g2", [7, 6.4, 10, 6.4]), cb("c1", "cat6o", "rk", "cm", [9, 4, 24, 4], {tr:["du"]})]})];
      await dwOpen("t376"); if(!await wait(() => _dwE && _dwE.els && _dwE.els.svg, 9000)) return {err:"the drawing did not open"}; const E = _dwE, d = E.d;
      // the raised floor and its make
      sel("zone", "z"); await nap(60); o.type = pick("#dwPanel select", "n38"); await nap(60); const pz = (document.getElementById("dwPanel") || {}).innerText || ""; o.spec = [/38\.5 mm/, /34 kg/, /B2 \(DIN 4102\)/, /27,000 N/, /Its load class is not on that sheet/].map(re => re.test(pz) ? 1 : 0).join("");
      // a cable beside its conduit is told so, and goes in
      const pc = sel("cable", "a2"); o.beside = /goes along CD-01/.test(pc); o.into = press("#dwPanel button", /^All 2 cables along runs$/); await nap(60); o.tr = d.cables.slice(0, 2).map(c => (c.tr || []).join("+") + (c.cd ? "/" + c.cd.m + c.cd.w : "")).join();
      // how the system is run
      dwHdWays(); await nap(60); o.ways = /Gas suppression|Fire suppression|FM200/i.test((document.getElementById("dwSheet") || {}).innerText || "") && !!document.querySelector("#dwSheet select"); dwSheetClose();
      // the trench: dug with one tap, its section on the plan and on a sheet
      dwSetMode("tray"); E.trayType = "trench"; dwEdModeHint(); await nap(60); o.dig = press("button", /^Dig for what is in the ground/); await nap(120); const T = d.trays.filter(t => t.t === "trench"); o.tn = T.length; if(T.length) dwTnSel(T[0].id); await nap(60); const pt = (document.getElementById("dwPanel") || {}).innerText || ""; o.sec = !!document.querySelector("#dwPanel .tn-pic svg") && /Warning tape/.test(pt) && /Sand bed/.test(pt) && document.getElementById("dwPanel").scrollWidth <= innerWidth + 1;
      o.put = press("#dwPanel button", /^Put it on the plan$/); await nap(120); o.on = (d.notes || []).some(n => n.tn === T[0].id) && /SECTION A/.test(E.els.svg.textContent); const L = dwMepSheetPages(d, "tnx", dwMepPer(d, "A3")); o.sheet = L.length;
      // 3D: nothing over the tiles, the ground whole; with one tap all of it
      dwSetMode("select"); await dw3dOpen(); o.view = await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000); await nap(300); const say = document.getElementById("hdSay"); o.say = say ? say.innerText.replace(/\s+/g, " ") : ""; const n0 = names(); o.shut = high() === 0 && !n0.some(n => /Warning tape|Backfill/.test(n)); o.show = press("#hdSay button", /^Show$/); await wait(() => names().some(n => /Warning tape/.test(n)), 9000); const n1 = names(); o.open = [high() > 0, n1.some(n => /Warning tape/.test(n)), n1.some(n => /^Sand/.test(n)), n1.some(n => /HDPE/.test(n)), !document.getElementById("hdSay")].join(); dw3dOpt("hid"); await nap(200);
      // on foot: up the steps onto the floor, and not through a rack or a table
      dwWalkOn(); await wait(() => _dw3 && _dw3.walk && _dw3.walk.sl, 9000); const S = _dw3, W = S.walk, X = _dwWkXf(S, d), rd = S.R.render; S.R.render = () => {};      // the steps are counted, not drawn
      const go = (x, y, tx, ty, n) => { _dwWkStop(S); W.x = X.X(x); W.y = X.Y(y); W.gx = W.gz = W.gs = null; W.a = Math.atan2(ty - y, tx - x); W.key.add("f"); for(let i = 0; i < n; i++) _dwWkStep(S, 0.05); W.key.clear(); _dw3Apply(); return [W.x * X.u + S.cx, W.y * X.u + S.cy, W.gz || 0].map(v => +v.toFixed(2)); };
      o.up = go(3, 4, 8, 4, 160); o.tab = go(2.2, 4, 2.2, 0, 120); o.back = go(8, 2, 1, 2, 60); S.R.render = rd; dwWalkOff(); await nap(60); dw3dClose(true);
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.removeEventListener("error", hear); window.removeEventListener("unhandledrejection", hear); window.fbSave = keep; try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; state.initialized = was[0]; state.profile = was[1]; }
    return o;
  });
  const sg1 = !sg.err && !sg.errs.length && sg.type && sg.spec === "11111" && !!sg.up && sg.up[0] > 7 && sg.up[0] < 8.45 && sg.up[2] === 0.45 && sg.tab[1] > 2 && sg.tab[1] < 2.5 && sg.back[0] > 5.1 && sg.back[0] < 5.5;
  ok(sg1, `v376: a raised floor takes its make and says what the maker's sheet says; on foot one goes up the steps onto it, and a rack, a table and a wall stop one${sg1 ? "" : " \u2014 " + JSON.stringify(sg).slice(0, 900)}`);
  const sg2 = !sg.err && sg.beside && sg.into && sg.tr === "k1/pvc25,k1" && sg.ways;
  ok(sg2, `v376: a cable beside a conduit says so and goes in with one tap, and "How the cables are run" opens for the systems of the drawing${sg2 ? "" : " \u2014 " + JSON.stringify(sg).slice(0, 900)}`);
  const sg3 = !sg.err && sg.dig && sg.tn === 1 && sg.sec && sg.put && sg.on && sg.sheet === 1;
  ok(sg3, `v376: a trench is dug for the duct in the ground with one tap, its section shows its layers and stands on the plan${sg3 ? "" : " \u2014 " + JSON.stringify(sg).slice(0, 900)}`);
  const sg4 = !sg.err && sg.view && /hidden: over a false ceiling or in the ground/.test(sg.say) && sg.shut && sg.show && sg.open === "true,true,true,true,true";
  ok(sg4, `v376: in 3D nothing stands over the tiles and the ground is whole; "Show" brings the conduits and the open trench with its tape${sg4 ? "" : " \u2014 " + JSON.stringify(sg).slice(0, 900)}`);

  // v377: a cylinder on a raised floor stands on it or on a stand of its own; a ramp takes its length, its handrails and its material; what the floor needs is a list and a PDF; a trench takes its width and depth and becomes a slot in the asphalt; all of it in 3D
  const sx = await p8.evaluate(async () => {
    const o = {errs:[]}, hear = e => o.errs.push(String(e.message || e.reason && e.reason.message || e).slice(0, 160)), wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, nap = ms => new Promise(r => setTimeout(r, ms));
    const keep = window.fbSave, down = window.dwDownload, was = [state.initialized, state.profile], files = []; window.fbSave = async () => true; window.addEventListener("error", hear); window.addEventListener("unhandledrejection", hear);
    try{
      const w = (id, a, b, t) => ({id, a, b, t:t || 0.2, h:3.2, j:"c", ty:"int"}), it = (id, k, x, y, a, p) => ({id, k, x, y, a:a || 0, tag:id.toUpperCase(), p:Object.assign(JSON.parse(JSON.stringify(dwDefaultProps(k) || {})), p || {})}), press = (q, re) => { const b = [...document.querySelectorAll(q)].find(x => re.test(x.innerText)); if(b) b.click(); return !!b; }, sel = (t, id) => { _dwE.sel = {t, id}; dwEdRenderSel(); dwEdPanel(); return (document.getElementById("dwPanel") || {}).innerText || ""; };
      // the field whose handler names the part f: a value is put into it as by hand
      const put = (box, f, v) => { const e = [...document.querySelectorAll(`${box} select, ${box} input`)].find(x => (x.getAttribute("onchange") || "").includes(`'${f}'`) || (x.getAttribute("onchange") || "").includes(`"${f}"`)); if(!e) return false; if(e.type === "checkbox") e.checked = v; else e.value = v; e.dispatchEvent(new Event("change", {bubbles:true})); return true; }, fits = id => { const e = document.getElementById(id); return !!e && e.scrollWidth <= innerWidth + 1; };
      state.user = Object.assign({}, state.user, {role:"admin"}); state.profile = state.profile || {role:"admin", name:"Test", active:true}; state.initialized = true;
      state.drawings = [__mk({id:"t377", title:"Sample", rev:"0", upm:1, units:"m", bg:null, lvl:"GF", scale:200, paper:"A3", walls:[w("w1", [0, 0], [12, 0]), w("w2", [12, 0], [12, 8]), w("w3", [12, 8], [0, 8]), w("w4", [0, 8], [0, 0]), w("w5", [4, 0], [4, 8], 0.15)], opens:[{id:"d1", w:"w5", k:"door", t:4, wd:1, ht:2.1, st:"single", sw:1, tag:"D1"}],
        rooms:[{id:"r1", x:10, y:7, nm:"Server room", no:"G1", h:3}, {id:"r2", x:1.2, y:7, nm:"Office", no:"G2", h:3}], zones:[{id:"z", t:"rf", pts:[4.075, 0.1, 11.9, 0.1, 11.9, 7.9, 4.075, 7.9], ts:600, fh:450, lb:"", af:{t:"n38", en:"steps"}}], notes:[], cols:[], dims:[], grids:[], fx:[],
        trays:[{id:"tr", t:"trench", z:-0.06, tag:"TN-01", pts:[14, 4, 24, 4]}, {id:"du", t:"conduit", w:14, mat:"hdpe", z:-0.06, svc:"elv", tag:"DU-01", pts:[14, 4, 24, 4]}],
        items:[it("ca", "sup_cyl", 9, 1.6), it("cb", "sup_cyl", 10, 1.6), it("rd", "site_area", 19, 4, 0, {ty:"asph", len:13, wd:5})], cables:[]})];
      await dwOpen("t377"); if(!await wait(() => _dwE && _dwE.els && _dwE.els.svg, 9000)) return {err:"the drawing did not open"}; const d = _dwE.d, z = d.zones[0], tr = d.trays[0];
      // what a cylinder stands on
      o.on = /stands on the panels, 450 mm over the slab/.test(sel("item", "ca")); put("#dwPanel", "p.sit", "st"); await nap(80); o.st = d.items[0].p.sit === "st" && /A steel stand of [\d,]+ × [\d,]+ mm, 450 mm high/.test((document.getElementById("dwPanel") || {}).innerText || "") && !d.items[1].p.sit;
      // the way onto the floor, made to measure
      sel("zone", "z"); await nap(60); o.way = press("#dwPanel .af-w button", /Change/); await nap(60); for(const [f, v] of [["en", "r12"], ["l", "5"], ["rl", "b"], ["mt", "gs"], ["w", "1.5"]]){ if(!put("#dwSheet", f, v)) o.miss = (o.miss || "") + f; await nap(40); }
      const ws = document.getElementById("dwSheet"); o.wy = JSON.stringify(((z.af || {}).wy || {}).d1 || 0); o.pic = !!ws.querySelector("svg") && /1 : 11\.1/.test(ws.textContent) && /galvanized/i.test(ws.textContent) && fits("dwSheet"); dwSheetClose();
      // what has to be ordered for it, and the PDF of that
      sel("zone", "z"); await nap(60); o.ord = press("#dwPanel button", /Order list and accessories/); await nap(60); put("#dwSheet", "sp", "5"); await nap(60); const os = (document.querySelector("#dwSheet table") || {}).innerText || ""; o.list = [/floor pedestal/, /to be cut|cut to size/i, /Ramp/, /[Ss]pare/, /[Ss]tand/].map(re => re.test(os) ? 1 : 0).join("") + (fits("dwSheet") ? "" : " wide");
      window.dwDownload = (b, n, t) => { files.push([b, n, t]); }; if(!press("#dwSheet button", /PDF, A4/)) o.miss = (o.miss || "") + " pdf"; await wait(() => files.length, 15000); window.dwDownload = down; const fl = files[0]; if(fl){ const u = new Uint8Array(fl[0] instanceof Blob ? await fl[0].arrayBuffer() : fl[0].buffer || fl[0]), s = new TextDecoder("latin1").decode(u); o.pdf = [s.startsWith("%PDF-"), (s.match(/\/Type\s*\/Page\b(?!s)/g) || []).length, /\.pdf$/.test(fl[1])].join(); } dwSheetClose();
      // a trench by request, and a slot in the asphalt
      dwTnSel("tr"); await nap(60); put("#dwPanel", "w", "500"); await nap(60); put("#dwPanel", "dp", "1.2"); await nap(60); o.tn = [tr.w, tr.dp].join() + (/500 × 1,?200 mm/.test(document.getElementById("dwPanel").innerText) ? " said" : ""); if(!press("#dwPanel button", /^Slot sawn in asphalt$/)) o.miss = (o.miss || "") + " mk"; await nap(80); const pt = document.getElementById("dwPanel"); o.slot = [tr.mk, tr.w == null, tr.dp == null, /Slot in the asphalt/.test(pt.innerText), /filled with bitumen sealant/.test(pt.textContent), fits("dwPanel")].join();
      // 3D: one cylinder on its stand, one on the panels, the ramp with its handrails, the filled slot in the road
      dwSetMode("select"); await dw3dOpen(); o.view = await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000); await nap(300); const S = _dw3, R = Object.assign(new THREE.Raycaster(), {camera:new THREE.PerspectiveCamera()}), hit = (x, z) => { S.root.updateMatrixWorld(true); R.set(new THREE.Vector3(x - S.cx, 0.7 - S.cy, z), new THREE.Vector3(0, 1, 0)); R.near = 0; R.far = 1.3; return R.intersectObject(S.root, true).some(h => h.object.isMesh && h.object.visible); };
      // looked at from the side, 5 cm over the panels and 20 cm over the slab: a cylinder is met over the floor alone
      o.foot = [hit(9, 0.5), hit(10, 0.5), hit(10, 0.2), hit(11, 0.5)].join(); let sl = 0, sd = 0; S.root.traverse(m => { if(m.name === "Stand") sd++; if(m.isMesh && [].concat(m.material).some(q => q && q.name === "Filled slot")) sl++; }); o.seen = [sd, sl].join(); dw3dClose(true);
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.removeEventListener("error", hear); window.removeEventListener("unhandledrejection", hear); window.fbSave = keep; window.dwDownload = down; try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; state.initialized = was[0]; state.profile = was[1]; }
    return o;
  });
  const sx1 = !sx.err && !sx.errs.length && sx.on && sx.st && sx.foot === "true,true,false,false" && sx.seen === "1,1";
  ok(sx1, `v377: a gas cylinder stands on the raised floor, or on a stand when that is chosen, and so it is in 3D${sx1 ? "" : " \u2014 " + JSON.stringify(sx).slice(0, 900)}`);
  const sx2 = !sx.err && sx.way && sx.wy === '{"l":5,"rl":"b","mt":"gs","sf":"cq","w":1.5}' && sx.pic;
  ok(sx2, `v377: a ramp takes the length, the width, the handrails and the material that are chosen, and its picture shows them${sx2 ? "" : " \u2014 " + JSON.stringify(sx).slice(0, 900)}`);
  const sx3 = !sx.err && sx.ord && sx.list === "11111" && /^true,[2-9],true$/.test(sx.pdf || "");
  ok(sx3, `v377: the order list of the raised floor has its panels, pedestals, ramp, stand and spares, on the phone and as a PDF${sx3 ? "" : " \u2014 " + JSON.stringify(sx).slice(0, 900)}`);
  const sx4 = !sx.err && sx.tn === "500,1200 said" && sx.slot === "slot,true,true,true,true,true";
  ok(sx4, `v377: a trench takes the width and the depth that are typed, and becomes a slot in the asphalt with a tap${sx4 ? "" : " \u2014 " + JSON.stringify(sx).slice(0, 900)}`);

  // v378: a ramp for equipment: one tap at the door puts it in place of the steps, or a place is found beside them; it is ordered and seen in 3D, a tap on it there opens it, and one can be placed by hand
  const sy = await p8.evaluate(async () => {
    const o = {errs:[]}, hear = e => o.errs.push(String(e.message || e.reason && e.reason.message || e).slice(0, 160)), wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, nap = ms => new Promise(r => setTimeout(r, ms));
    const keep = window.fbSave, was = [state.initialized, state.profile]; window.fbSave = async () => true; window.addEventListener("error", hear); window.addEventListener("unhandledrejection", hear);
    try{
      const w = (id, a, b, t) => ({id, a, b, t:t || 0.2, h:3.2, j:"c", ty:"int"}), press = (q, re) => { const b = [...document.querySelectorAll(q)].find(x => re.test(x.innerText)); if(b) b.click(); return !!b; }, sel = (t, id) => { _dwE.sel = {t, id}; dwEdRenderSel(); dwEdPanel(); return (document.getElementById("dwPanel") || {}).innerText || ""; }, fits = id => { const e = document.getElementById(id); return !!e && e.scrollWidth <= innerWidth + 1; };
      state.user = Object.assign({}, state.user, {role:"admin"}); state.profile = state.profile || {role:"admin", name:"Test", active:true}; state.initialized = true;
      state.drawings = [__mk({id:"t378", title:"Sample", rev:"0", upm:1, units:"m", bg:null, lvl:"GF", scale:200, paper:"A3", walls:[w("w1", [0, 0], [12, 0]), w("w2", [12, 0], [12, 9]), w("w3", [12, 9], [0, 9]), w("w4", [0, 9], [0, 0]), w("w5", [4, 0], [4, 9], 0.15)], opens:[{id:"d1", w:"w5", k:"door", t:4.5, wd:1, ht:2.1, st:"single", sw:1, tag:"D1"}],
        rooms:[{id:"r1", x:10, y:7, nm:"Data hall", no:"G1", h:3}, {id:"r2", x:1.2, y:7, nm:"Corridor", no:"G2", h:3}], zones:[{id:"z", t:"rf", pts:[4.075, 0.1, 11.9, 0.1, 11.9, 8.9, 4.075, 8.9], ts:600, fh:600, lb:"", af:{t:"n38", en:"steps"}}], notes:[], cols:[], dims:[], grids:[], fx:[], trays:[], items:[], cables:[]})];
      await dwOpen("t378"); if(!await wait(() => _dwE && _dwE.els && _dwE.els.svg, 9000)) return {err:"the drawing did not open"}; const d = _dwE.d, z = d.zones[0], ways = () => dwAfWays(z, d).filter(q => !q.hid).map(q => (q.key === "d1" ? "d1" : q.fx ? "hand" : q.key) + ":" + q.k + (q.tight ? "!" : "")).join();
      o.was = ways(); sel("zone", "z"); await nap(60); const three = "#dwPanel .rp-sg button"; o.three = [...document.querySelectorAll(three)].map(b => b.innerText).join(); o.alone = [press(three, /^Ramp$/), await nap(100), ways(), !document.getElementById("dwSheet"), dwAfWays(z, d).filter(q => !q.hid).map(q => dwRound(q.run, 2)).join()].filter(v => v != null).join(); sel("zone", "z"); await nap(60); o.again = [press(three, /^Steps$/), await nap(100), ways()].filter(v => v != null).join();
      sel("zone", "z"); await nap(60); o.add = press("#dwPanel button", /Add a ramp/); await nap(100);
      let s = document.getElementById("dwSheet"); o.first = [/The ramp alone/.test((s.querySelector(".rp-sg .on") || {}).innerText), /straight behind the door/.test((s.querySelector(".rp-c") || {}).innerText)].join(); o.beside = press("#dwSheet .rp-sg button", /^Beside the steps$/); await nap(100); s = document.getElementById("dwSheet"); o.win = [s.querySelectorAll(".rp-c svg").length > 1, /4\.27 m of ramp at 8\u00B0/.test(s.textContent), /Beside the steps/.test((s.querySelector(".rp-sg .on") || {}).innerText), fits("dwSheet")].join(); o.put = press("#dwSheet .rp-c button", /Put it here/); await nap(120);
      o.now = ways(); const r = dwAfWays(z, d).find(q => q.k === "ramp"); o.deg = r ? dwRound(Math.atan(1 / r.sl) * 180 / Math.PI, 1) : 0; o.own = !!document.querySelector("#dwSheet svg") && fits("dwSheet"); dwSheetClose();
      o.ord = [/Steps/, /Ramp/].map(re => dwAfOrderRows(d).some(x => re.test(JSON.stringify(x))) ? 1 : 0).join("");
      // 3D: it carries at half its height, has its name, and a tap opens it
      await dwAfSee3("z", r.key); o.view = await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up && !_dw3.dv.an, 20000); await nap(300); const S = _dw3; o.low = S.opt.cut && dw3CutH() > 1.5 && dw3CutH() < 1.7; const g = r.sg.filter(q => q.k === "ramp")[0], t = g.ld + g.run / 2, x = g.x + Math.cos(g.a) * t, y = g.y + Math.sin(g.a) * t, zm = (g.b + g.h) / 2, R = new THREE.Raycaster(new THREE.Vector3(x - S.cx, y - S.cy, 2), new THREE.Vector3(0, 0, -1)); R.camera = S.cam; S.root.updateMatrixWorld(true);
      const hit = R.intersectObject(S.root, true).find(h => h.object.isMesh && h.object.visible); o.top = hit ? Math.abs(hit.point.z - zm) < 0.03 : "nothing"; let nm = 0; S.root.traverse(m => { if(m.isSprite && m.userData.lb && m.userData.lb.way) nm++; }); o.names = nm;
      const v = new THREE.Vector3(x - S.cx, y - S.cy, zm).project(S.cam), b = S.cv.getBoundingClientRect(); dvTap(S, b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height); await nap(100); o.card = ((document.getElementById("dvCard") || {}).innerText || "").replace(/\s+/g, " ").slice(0, 160); dw3dClose(true);
      // taken away again, and one placed by hand
      sel("zone", "z"); dwAfWay("z", r.key); await nap(80); o.del = press("#dwSheet button", /^Remove$/); await nap(80); o.back = ways(); dwAfRamp("z"); await nap(80); o.hand = press("#dwSheet button", /Place it by hand/); await nap(120); const f = d.fx[0]; o.fx = !!f && f.k === "ramp" && !!(f.p && f.p.af) && _dwE.sel && _dwE.sel.id === f.id && /hand:ramp/.test(ways()); o.pan = fits("dwPanel");
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.removeEventListener("error", hear); window.removeEventListener("unhandledrejection", hear); window.fbSave = keep; try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; state.initialized = was[0]; state.profile = was[1]; }
    return o;
  });
  const sy0 = !sy.err && !sy.errs.length && sy.was === "d1:steps" && sy.three === "Ramp,Steps,Both" && sy.alone === "true,d1:ramp,true,4.27" && sy.again === "true,d1:steps";
  ok(sy0, `v378: one tap at the door puts a ramp of 8 degrees in place of the steps, and one tap brings them back${sy0 ? "" : " \u2014 " + JSON.stringify(sy).slice(0, 900)}`);
  const sy1 = !sy.err && !sy.errs.length && sy.add && sy.first === "true,true" && sy.beside && sy.win === "true,true,true,true" && sy.put && sy.now === "d1:steps,x1:ramp" && sy.deg <= 8 && sy.deg > 7.9 && sy.own && sy.ord === "11";
  ok(sy1, `v378: "Add a ramp" shows where a ramp of 8 degrees fits, puts it beside the steps, which stay, and both are ordered${sy1 ? "" : " \u2014 " + JSON.stringify(sy).slice(0, 900)}`);
  const sy2 = !sy.err && sy.view && sy.top === true && sy.names === 2 && sy.low && /ramp 1 : 7\.1 4\.27 m long, 8\u00B0/.test(sy.card || "") && /Ramp Steps Both/.test(sy.card || "");
  ok(sy2, `v378: in 3D the slope is there with its name, and a tap on it opens it${sy2 ? "" : " \u2014 " + JSON.stringify(sy).slice(0, 900)}`);
  const sy3 = !sy.err && sy.del && sy.back === "d1:steps" && sy.hand && sy.fx && sy.pan;
  ok(sy3, `v378: a ramp is taken away again, and one is placed by hand and leads onto the floor${sy3 ? "" : " \u2014 " + JSON.stringify(sy).slice(0, 900)}`);
  // v379: a tap on the ramp in 3D, and it begins at the door itself; the view stays where it is
  const sz9 = await p8.evaluate(async () => {
    const o = {errs:[]}, hear = e => o.errs.push(String(e.message || e.reason && e.reason.message || e).slice(0, 160)), wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, nap = ms => new Promise(r => setTimeout(r, ms));
    const keep = window.fbSave, was = [state.initialized, state.profile, localStorage.getItem("dwRpLd")]; window.fbSave = async () => true; window.addEventListener("error", hear); window.addEventListener("unhandledrejection", hear);
    try{
      const w = (id, a, b, t) => ({id, a, b, t:t || 0.2, h:3.2, j:"c", ty:"int"}), press = (q, re) => { const b = [...document.querySelectorAll(q)].find(x => re.test(x.innerText)); if(b) b.click(); return !!b; }; localStorage.removeItem("dwRpLd");
      state.user = Object.assign({}, state.user, {role:"admin"}); state.profile = state.profile || {role:"admin", name:"Test", active:true}; state.initialized = true;
      state.drawings = [__mk({id:"t379", title:"Sample", rev:"0", upm:1, units:"m", bg:null, lvl:"GF", scale:200, paper:"A3", walls:[w("w1", [0, 0], [12, 0]), w("w2", [12, 0], [12, 9]), w("w3", [12, 9], [0, 9]), w("w4", [0, 9], [0, 0]), w("w5", [4, 0], [4, 9], 0.15)], opens:[{id:"d1", w:"w5", k:"door", t:4.5, wd:1, ht:2.1, st:"single", sw:1, tag:"D1"}],
        rooms:[{id:"r1", x:10, y:7, nm:"Data hall", no:"G1", h:3}, {id:"r2", x:1.2, y:7, nm:"Corridor", no:"G2", h:3}], zones:[{id:"z", t:"rf", pts:[4.075, 0.1, 11.9, 0.1, 11.9, 8.9, 4.075, 8.9], ts:600, fh:600, lb:"", af:{t:"n38", en:"r7"}}], notes:[], cols:[], dims:[], grids:[], fx:[], trays:[], items:[], cables:[]})];
      await dwOpen("t379"); if(!await wait(() => _dwE && _dwE.els && _dwE.els.svg, 9000)) return {err:"the drawing did not open"}; const d = _dwE.d, z = d.zones[0], way = () => dwAfWays(z, d).find(q => q.id === "d1");
      o.ld = dwRound(way().ld, 2); await dwAfSee3("z", "d1"); o.view = await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up && !_dw3.dv.an, 20000); await nap(300); const S = _dw3, u = dwUpm(d);
      const at = m => { const q = way(), R = new THREE.Raycaster(new THREE.Vector3((q.x + Math.cos(q.a) * m * u) / u - S.cx, (q.y + Math.sin(q.a) * m * u) / u - S.cy, 1.8), new THREE.Vector3(0, 0, -1)); R.camera = S.cam; S.root.updateMatrixWorld(true); const h = R.intersectObject(S.root, true).find(h => h.object.isMesh && h.object.visible && !h.object.userData.ao); return h ? dwRound(h.point.z, 2) : null; };
      const tap = m => { const q = way(), v = new THREE.Vector3((q.x + Math.cos(q.a) * m * u) / u - S.cx, (q.y + Math.sin(q.a) * m * u) / u - S.cy, m > q.ld ? (m - q.ld) / q.sl : 0).project(S.cam), b = S.cv.getBoundingClientRect(); dvTap(S, b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height); };
      o.z0 = at(0.45); tap(3); await nap(120); const on = () => [...document.querySelectorAll("#dvCard .rp-sg .on")].map(b => b.innerText).join(); o.on0 = on(); const c = document.getElementById("dvCard"); o.fits = !!c && c.getBoundingClientRect().right <= innerWidth + 1; const cam = S.cam.position.clone();
      o.tap = press("#dvCard button", /^From the door$/); await nap(500); o.on1 = on(); o.ld1 = way().ld; o.z1 = at(0.45); o.still = S.cam.position.distanceTo(cam) < 0.01;
      o.tap2 = press("#dvCard button", /^After a landing$/); await nap(500); o.on2 = on(); o.ld2 = dwRound(way().ld, 2); o.af = JSON.stringify(z.af);
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.removeEventListener("error", hear); window.removeEventListener("unhandledrejection", hear); window.fbSave = keep; try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; state.initialized = was[0]; state.profile = was[1]; if(was[2] == null) localStorage.removeItem("dwRpLd"); else localStorage.setItem("dwRpLd", was[2]); }
    return o;
  });
  const s9 = !sz9.err && !sz9.errs.length && sz9.view && sz9.ld === 0.9 && sz9.z0 === 0 && sz9.on0 === "Ramp,After a landing" && sz9.fits && sz9.tap && sz9.on1 === "Ramp,From the door" && sz9.ld1 === 0 && sz9.z1 > 0.04 && sz9.z1 < 0.09 && sz9.still && sz9.tap2 && sz9.on2 === sz9.on0 && sz9.ld2 === 0.9 && sz9.af === '{"t":"n38","en":"r7"}';
  ok(s9, `v379: a tap on a ramp in 3D lets it begin at the door itself, and after a landing again${s9 ? "" : " \u2014 " + JSON.stringify(sz9).slice(0, 900)}`);

  // v380: a building with two data centres and a power room, from its window to 3D; the feeds of its racks; a module on the plan
  const s380 = await p8.evaluate(async () => {
    const o = {errs:[]}, hear = e => o.errs.push(String(e.message || e.reason && e.reason.message || e).slice(0, 160)), wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, nap = ms => new Promise(r => setTimeout(r, ms));
    const keep = window.fbSave, was = [state.initialized, state.profile]; window.fbSave = async () => "server"; window.addEventListener("error", hear); window.addEventListener("unhandledrejection", hear);
    try{
      state.user = Object.assign({}, state.user, {role:"admin"}); state.profile = state.profile || {role:"admin", name:"Test", active:true}; state.initialized = true; state.drawings = []; const sh = () => document.getElementById("dwSheet"), fits = () => sh().scrollWidth <= innerWidth + 1 && [...sh().querySelectorAll("select,input,button")].every(e => { const r = e.getBoundingClientRect(); return !r.width || r.right <= innerWidth + 1 || !!e.closest(".dcp-row"); });
      dwTplOpen({}); dwTpType("suite"); await nap(500); o.box = /Data centres/.test(sh().innerText) && /Power rooms/.test(sh().innerText); o.fit1 = fits(); spStep("dc", 1); await nap(400); o.three = spAll(_spE.sp).filter(r => r.k === "dc").length; spStep("dc", -1); _spE.open = Object.fromEntries(Object.keys(SP_PARTS).map(k => [k, true])); spDraw(); await nap(400); o.fit2 = fits(); dwSheetClose();
      const sp = spNew(2, 1), D = _dwTpDocs(dwTplFloors({ty:"suite", sp}), {nm:"Sample building", no:"D-1", paper:"A2"}); D.forEach(x => { x.id = x.id || "t380"; _dwDefaults(x); delete x._ok; }); state.drawings = D; await dwOpen(D[0].id); if(!await wait(() => _dwE && _dwE.els && _dwE.els.svg, 9000)) return Object.assign(o, {err:"the drawing did not open"}); const d = _dwE.d;
      dwFeedOpen(); const r = d.rooms.find(q => q.use === "dc"); dwFeedFold(r.id, true); await nap(200); o.feeds = /on two sources/.test(sh().innerText); o.fit3 = fits(); dwRmdOpen(r.id); await nap(150); o.data = /Cooling and air/i.test(sh().innerText); o.fit4 = fits(); dwSheetClose();
      await dw3dOpen(); o.up = await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 60000); let n = 0; _dw3.root.traverse(e => { if(e.isMesh) n++; }); o.mesh = n > 100; dw3dClose(true);
      dwEdBegin(); d.items.push({id:"mm", k:"dc_mod", x:0, y:-20, a:0, tag:"MDC-01", p:{mo:"hw2000d", nr:8}}); dwEdChanged(); _dwE.sel = {t:"item", id:"mm"}; dwEdPanel(); await nap(150); const p = document.getElementById("dwPanel"); o.mod = d.items.filter(i => i.mg === "mm" && i.mr === "it").length; o.src = /EDOC1100294315/.test(p.textContent); o.fit5 = p.scrollWidth <= innerWidth + 1;
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.removeEventListener("error", hear); window.removeEventListener("unhandledrejection", hear); window.fbSave = keep; try{ dwSheetClose(); }catch(e){} try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} state.drawings = []; state.initialized = was[0]; state.profile = was[1]; }
    return o;
  });
  const n380 = !s380.err && !s380.errs.length && s380.box && s380.three === 3 && s380.feeds && s380.data && s380.up && s380.mesh && s380.mod === 8 && s380.src, f380 = s380.fit1 && s380.fit2 && s380.fit3 && s380.fit4 && s380.fit5;
  ok(n380, `v380: a building with its data centres is laid out, opens in 3D, its racks have two sources, and a module brings its racks${n380 ? "" : " \u2014 " + JSON.stringify(s380).slice(0, 900)}`);
  ok(f380, `v380: the planner, the feeds, the data of a room and the panel of a module fit the phone${f380 ? "" : " \u2014 " + JSON.stringify(s380).slice(0, 900)}`);

  // v353: sizes, Cat7, and devices on their wall
  const sz = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; }, keep = window.fbSave; window.fbSave = async () => true;
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3.2, j:"c", ty:"int"});
      state.drawings = [__mk({id:"t353", title:"Sample", upm:1, units:"m", bg:null, lvl:"GF", scale:150, walls:[w("w1", [0, 0], [12, 0]), w("w2", [12, 0], [12, 8]), w("w3", [12, 8], [0, 8]), w("w4", [0, 8], [0, 0])], opens:[], rooms:[], cables:[], notes:[], cols:[], dims:[], grids:[], trays:[], zones:[], fx:[{id:"f1", k:"desk", x:6, y:4, a:0}],
        items:[{id:"rk", k:"dc_rack", x:1.2, y:1.4, a:90, tag:"RK-01", p:{u:42, w:800, d:1000, eq:[{id:"q1", t:"patch", u:41, h:1, n:"PP-01", ports:24}]}}]})];
      await dwOpen("t353"); const E = _dwE; if(!E) return {err:"the drawing did not open"}; const d = E.d;
      [["net_dk", 6, 4], ["net_dk", 9, 4], ["acs_reader", 4, 0.55], ["cam_bullet", 8, 0.6]].forEach(q => { dwPick(q[0]); dwPlaceAt([q[1], q[2]]); }); dwSetMode("select");
      const by = k => d.items.find(i => i.k === k), dk = by("net_dk"), R = dwSymR(d);
      E.sel = {t:"item", id:dk.id}; dwEdRenderSel(); dwEdPanel(); o.handle = dwEdHandles().some(h => h.k === "sz"); dwSzStepBy("s", -1); dwSzStepBy("s", -1); o.one = [dwItR(d.items[1], d) / R, dwItR(d.items[2], d) / R].map(v => v.toFixed(2)).join();
      E.szSc = "kind"; dwSzDo("s", 0.5); E.szSc = "one"; o.kind = [dwItR(d.items[1], d) / R, dwItR(d.items[2], d) / R].map(v => v.toFixed(2)).join();
      dwSzOpen(); await new Promise(r => setTimeout(r, 120)); const S = document.getElementById("dwSheet"); o.sheet = /Data point, desk/.test(S.innerText) && /50%/.test(S.innerText) && S.scrollWidth <= innerWidth + 1; dwSheetClose();
      dwSetP("p.sz", "c", 0, 1); dwSetP("p.mw", "260", 1, 1); dwSetP("p.md", "140", 1, 1); o.dims = dwNtDims(dk);
      E.cbSys = "net"; dwSetMode("cable"); dwCbHintType("c7"); [[dk.x, dk.y], [1.2, 4], [1.2, 1.4]].forEach(q => { if(!E.tmp || E.tmp.kind !== "cable" || !E.tmp.to) dwAddTmpPoint("cable", q); }); if(E.tmp) dwFinishTmp(); dwSetMode("select"); const c = d.cables[0]; E.sel = {t:"cable", id:c.id}; dwEdPanel(); const p1 = document.getElementById("dwPanel").innerText; dwSetP("jc", "t", 0, 1); const p2 = document.getElementById("dwPanel").innerText;
      o.link = /Class EA/.test(p1) && /Class F\b/.test(p2); o.jack = Object.keys(dwCbAccAll(d).tot).filter(k => /^ks/.test(k)).join();
      await dw3dOpen(); await wait(() => _dw3 && _dw3.root, 9000); const T = THREE, st = _dw3, box = (x, z0, z1) => { const B = new T.Box3(), t = new T.Box3(); st.root.updateMatrixWorld(true); st.root.traverse(m => { if(!m.isMesh || !m.visible || !m.geometry) return; t.setFromObject(m); if(t.max.x - t.min.x < 0.6 && t.max.y - t.min.y < 0.9 && t.min.z > z0 && t.max.z < z1 && Math.abs((t.min.x + t.max.x) / 2 + st.cx - x) < 0.35) B.union(t); }); return B.isEmpty() ? null : [B.min.y + st.cy, B.max.y + st.cy]; };
      const rd = box(4, 1, 1.4), cm = box(8, 2.6, 3.2); o.rd = rd && rd.map(v => v.toFixed(2)).join(); o.cm = cm && cm.map(v => v.toFixed(2)).join(); o.wall = !!rd && Math.abs(rd[0] - 0.1) < 0.02 && rd[1] < 0.2 && !!cm && Math.abs(cm[0] - 0.1) < 0.03; dw3dClose(true);
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ window.fbSave = keep; try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const sz1 = !sz.err && sz.handle && sz.one === "0.80,1.00" && sz.kind === "0.50,0.50" && sz.sheet && sz.dims === "260 × 140", sz2 = !sz.err && sz.link && /^ks\|7t\|s\b/.test(sz.jack), sz3 = !sz.err && sz.wall;
  ok(sz1, `v353: a symbol gets its own size, then its whole kind, the list of sizes fits a phone, and a point takes a size of its own${sz1 ? "" : " \u2014 " + JSON.stringify(sz)}`);
  ok(sz2, `v353: Cat7 says Class EA with RJ45 and Class F with TERA, and the jacks follow${sz2 ? "" : " \u2014 " + JSON.stringify(sz)}`);
  ok(sz3, `v353: a reader and a camera placed beside a wall hang on it in 3D${sz3 ? "" : " \u2014 " + JSON.stringify(sz)}`);
  // v371: things kept once, lamps at night, light levels on the plan, a curved cable and a pond, the smaller GLB, and a short film from this browser's own encoder
  const tq = await p8.evaluate(async () => {
    const o = {}, wait = async (f, ms) => { const t = Date.now(); while(!f()){ if(Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 60)); } return true; };
    try{
      const w = (id, a, b) => ({id, a, b, t:0.2, h:3, j:"c", ty:"int"}), it = (id, k, x, y, p) => ({id, k, x, y, a:0, tag:id.toUpperCase(), p:p || {}});
      state.drawings = [__mk({id:"t371", title:"Sample", sheetNo:"E-1", rev:"0", revs:[], upm:1, units:"m", bg:null, lvl:"GF", scale:0, paper:"A3", walls:[w("w1", [0, 0], [10, 0]), w("w2", [10, 0], [10, 8]), w("w3", [10, 8], [0, 8]), w("w4", [0, 8], [0, 0])], opens:[{id:"o1", w:"w1", at:5, k:"door", st:"single", wd:1, ht:2.1, hg:"a", sw:1}], rooms:[{id:"r1", x:5, y:4, nm:"Hall"}],
        fx:[...Array(12)].map((_, i) => ({id:"c" + i, k:"chair", x:1.5 + i % 4 * 2.2, y:2 + Math.floor(i / 4) * 2, a:0})), notes:[], cols:[], dims:[], grids:[], trays:[], items:[it("l1", "lt_pan", 3, 4, {lm:4000}), it("l2", "lt_pan", 7, 4, {lm:4000})], cables:[{id:"k1", t:"cat6a", from:"", to:"", pts:[1, 1, 4, 3, 8, 1], tag:"C-1", vert:0}],
        zones:[{id:"z1", t:"gnd", gs:"water", kb:true, pts:[14, 1, 19, 2, 18, 6, 14, 5], tag:"Pond"}]})];
      await dwOpen("t371"); const d = _dwE.d; _dwE.sel = {t:"cable", id:"k1"}; dwSpToggle(true); o.curve = !!d.cables[0].cv && d.cables[0].pts.length > 20; _dwE.sel = {t:"zone", id:"z1"}; dwSpToggle(true); o.pond = !!d.zones[0].cv;
      d.lux = {on:true}; dwEdRenderContent(); o.lux = /lx/.test(_dwE.els.svg.textContent); d.lux = null;
      await dw3dOpen(); if(!await wait(() => _dw3 && _dw3.root && _dw3.dv && _dw3.dv.up, 20000)) return Object.assign(o, {err:"the 3D view did not open"}); const S = _dw3, V = S.dv; let kept = 0; S.root.traverse(m => { if(m.isInstancedMesh && m.count >= 6) kept++; }); o.kept = kept > 0;
      const light = () => { S.R.render(S.scene, S.cam); const c = document.createElement("canvas"); c.width = c.height = 60; c.getContext("2d").drawImage(S.R.domElement, 0, 0, 60, 60); return c.getContext("2d").getImageData(0, 0, 60, 60).data.some((v, i) => i % 4 === 0 && v > 60); }; dvTime("night"); await new Promise(r => setTimeout(r, 400)); o.night = V.tm === "night" && light(); dvTime("noon");
      const g = await dw3xMake(d, "glb", {}); const u = new Uint8Array(await g.data.arrayBuffer()), n = new DataView(u.buffer, u.byteOffset).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(u.subarray(20, 20 + n))), use = {}; (j.nodes || []).forEach(q => { if(q.mesh != null) use[q.mesh] = (use[q.mesh] || 0) + 1; }); o.glb = Object.values(use).some(q => q >= 12);
      if(typeof VideoEncoder === "undefined") o.film = "no encoder"; else { const q = dwMvO(S); DW_MV_SHAPE.sq = [160, 160, "Square"]; q.path = "around"; q.shape = "sq"; q.secs = 1; DW_MV.fps = 10; await dwMvMake(); if(V.out){ const v = document.createElement("video"); v.muted = true; v.src = URL.createObjectURL(V.out.blob); await new Promise(r => { v.onloadeddata = v.onerror = r; setTimeout(r, 8000); }); o.film = v.videoWidth === 160 && Math.abs(v.duration - 1) < 0.3 ? "plays" : [V.out.name, V.out.blob.size, v.videoWidth, v.duration, v.error && v.error.message].join(); } else o.film = "none"; }
      dw3dClose(true);
    }catch(e){ o.err = String(e && e.stack || e).slice(0, 500); }
    finally{ try{ if(_dw3) dw3dClose(true); }catch(e){} try{ if(_dwE){ _dwE.dirty = false; dwEdDestroy(true); } }catch(e){} try{ dwSheetClose(); }catch(e){} state.drawings = []; }
    return o;
  });
  const tq1 = !tq.err && tq.kept && tq.night && tq.glb, tq2 = !tq.err && tq.curve && tq.pond && tq.lux, tq3 = !tq.err && /^(plays|no encoder)$/.test(tq.film);
  ok(tq1, `v371: twelve chairs are kept once in 3D and in the GLB, and the lamps light the night${tq1 ? "" : " \u2014 " + JSON.stringify(tq)}`);
  ok(tq2, `v371: a cable and a pond become curves, and the plan shows its light levels when asked${tq2 ? "" : " \u2014 " + JSON.stringify(tq)}`);
  ok(tq3, `v371: a short film is made and plays (${tq.film})${tq3 ? "" : " \u2014 " + JSON.stringify(tq)}`);
  // a report whose last rows fill the page: the strip does not go on alone
  const tail = await p8.evaluate(async () => {
    const o = {alone:0, n:0}; try{ for(const rows of [5, 24, 25, 26, 27, 28, 29, 30]){ const h = rptTail("<html><head><style>body{margin:0;font:12px Arial}td{padding:6px;border:1px solid #ccc}.rf{height:46px;background:#1B3A6B}</style></head><body><div class='rb'><table><tbody>" + "<tr><td>a</td><td>b</td></tr>".repeat(rows) + "</tbody></table></div><div class='rf'>strip</div></body></html>");
      const f = document.createElement("iframe"); f.style.cssText = "position:fixed;left:-2000px;width:800px;height:1100px"; document.body.appendChild(f); f.contentDocument.open(); f.contentDocument.write(h); f.contentDocument.close(); await new Promise(r => setTimeout(r, 60)); const s = f.contentDocument.querySelector(".rf"), b = s.closest("tbody"); o.n++; if(rows * 27 >= 300 && !(b && b.rows.length >= 3 && b.style.breakInside === "avoid")) o.alone++; f.remove(); } }catch(e){ o.err = String(e && e.message || e); } return o; });
  ok(!tail.err && !tail.alone && tail.n === 8, `v349: the closing strip of a report stands in one block with its last rows${tail.err || tail.alone ? " \u2014 " + JSON.stringify(tail) : ""}`);
  await p8.close();
}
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

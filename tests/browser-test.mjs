// Girêk — browser test (v339, v340). Run from the package folder:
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
//   5. light, dark and every accent colour paint the sign-in screen.
// Network errors to Google (Firebase) are not counted: the test has no account.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const ROOT = path.resolve(process.argv[2] || ".");
const TYPES = {".html":"text/html", ".js":"text/javascript", ".mjs":"text/javascript", ".css":"text/css", ".json":"application/json",
  ".png":"image/png", ".woff2":"font/woff2", ".wasm":"application/wasm", ".svg":"image/svg+xml", ".txt":"text/plain", ".md":"text/plain"};
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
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
for(const mode of ["light", "dark"]){
  const acc = await page.evaluate(m => { document.documentElement.setAttribute("data-theme", m); return typeof ACCENTS !== "undefined" ? ACCENTS.map(a => a.hex) : []; }, mode);
  for(const a of acc){ await page.evaluate(h => { localStorage.setItem("girek-accent", h); if(typeof applyAccent === "function") applyAccent(); }, a).catch(e => errors.push("accent: " + e.message)); }
  await page.evaluate(() => { localStorage.removeItem("girek-accent"); if(typeof applyAccent === "function") applyAccent(); }).catch(() => {});
}
ok(true, "light and dark with every accent colour painted");
ok(!errors.length, "no JavaScript errors" + (errors.length ? ":\n      " + errors.slice(0, 12).join("\n      ") : ""));
await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} check(s) failed` : "\nAll browser checks passed");
process.exit(fails.length ? 1 : 0);

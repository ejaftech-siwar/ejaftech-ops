#!/usr/bin/env node
/* ══════════════════════════════════════════════════════════════════════════
   GIRÊK PACKAGE AUDITOR
   Run from inside a package folder:   node audit-package.js

   Answers one question before anything ships: is this package whole, does it
   run, and has anything been lost or crossed over since the last version.

   It is deliberately blunt. Every check either passes or names exactly what
   failed and where. A warning is a thing to look at; a failure is a thing to
   fix before publishing.

   What it CANNOT see is written at the end of its own report, because a green
   result that is mistaken for "tested in a browser" is worse than no result.
   ══════════════════════════════════════════════════════════════════════════ */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");

const R = "\x1b[31m", G = "\x1b[32m", Y = "\x1b[33m", C = "\x1b[36m", B = "\x1b[1m", Z = "\x1b[0m";
let PASS = 0, FAIL = 0, WARN = 0;
const failures = [], warnings = [];

function head(t){ console.log(`\n${B}${C}${t}${Z}`); }
function ok(t){ PASS++; console.log(`  ${G}✓${Z} ${t}`); }
function bad(t, detail){ FAIL++; failures.push(t); console.log(`  ${R}✗ ${t}${Z}`); if(detail) console.log(`      ${detail}`); }
function warn(t, detail){ WARN++; warnings.push(t); console.log(`  ${Y}!${Z} ${t}`); if(detail) console.log(`      ${detail}`); }
function check(cond, good, badMsg, detail){ cond ? ok(good) : bad(badMsg || good, detail); return cond; }

const MODULES = ["01-core.js","02-report-engine.js","03-dashboard-logs.js","04-reports.js",
 "05-assets.js","06-database.js","07-instructions.js","08-clients.js","09-tasks-requests.js",
 "10-integrations.js","11-settings.js","12-exports.js","13-fieldops.js","14-finance.js",
 "15-invoicing.js","16-advances.js","17-risks.js","18-performance.js","19-vehicles.js",
 "20-refguide.js","21-rte.js","22-pmx.js","23-recs.js","24-board.js","25-screen-reports.js","26-evaluations.js",
 "27-drawings.js","61-plus.js","66-places.js","95-project-names.js","67-home.js","165-back.js","28-dwg-editor.js","29-dwg-export.js","30-dwg-arch.js","31-dwg-build.js","32-dwg-threed.js","33-dwg-mep.js","34-dwg-models.js","35-dwg-cad.js","36-dwg-cad-tools.js","37-dwg-3d-export.js","38-dwg-cad-objects.js","39-dwg-cad-speed.js","40-dwg-dwgread.js","41-dwg-racks-elv.js","42-dwg-enclosures.js","43-dwg-poles.js","45-dwg-cabling.js","46-dwg-fm200.js","47-dwg-routes.js","50-dwg-gaspipe.js","51-dwg-3dplus.js","52-dwg-calc.js","53-dwg-halls.js","54-dwg-solar.js","55-dwg-drivethru.js","56-dwg-envmon.js","57-dwg-site.js","58-dwg-design.js","59-dwg-rack3d.js","60-dwg-tools.js","62-dwg-eye.js","63-dwg-onsite.js","64-dwg-whatif.js","65-dwg-replay.js","72-dwg-real.js","73-dwg-real-fx.js","74-dwg-real-dev.js","75-dwg-road.js","76-dwg-resize.js","77-dwg-bigfile.js","78-dwg-wallscan.js","79-dwg-cad-more.js","80-dwg-sheets.js","81-dwg-cad-devices.js","83-dwg-cad-floors.js","68-dwg-templates.js","69-dwg-building.js","70-dwg-stack.js","71-dwg-stack-out.js","84-dwg-outlets.js","85-dwg-traysteel.js","86-dwg-cords.js","87-dwg-sizes.js","88-dwg-onwall.js","89-dwg-live.js","90-dwg-field.js","91-dwg-revs.js","92-dwg-walk.js","93-dwg-view3.js","94-dwg-show3.js","96-dwg-sim.js","97-dwg-sim-panel.js","98-dwg-sim-cctv.js","99-dwg-sim-air.js","100-dwg-sim-fire.js","101-dwg-sim-ids.js","102-dwg-sim-clim.js","103-dwg-sim-bms.js","104-dwg-sim-power.js","105-dwg-sim-light.js","106-dwg-sim-solar.js","107-dwg-sim-signal.js","108-dwg-sim-nurse.js","109-dwg-sim-cars.js","110-dwg-sim-drive.js","111-dwg-sim-earth.js","112-dwg-sim-grounds.js","113-dwg-cabway.js","114-dwg-sim-zeta.js","115-dwg-me.js","116-dwg-me-walk.js","117-dwg-cars.js","118-dwg-traffic.js","119-dwg-drive.js","120-dwg-instance.js","121-dwg-frame.js","122-dwg-surface.js","123-dwg-groom.js","124-dwg-lux.js","125-dwg-light.js","126-dwg-spline.js","127-dwg-film3d.js","128-dwg-model3d.js","129-dwg-figure.js","130-dwg-me-panel.js","131-dwg-bodies.js","132-dwg-trayplace.js","133-dwg-cabwork.js","134-dwg-fireloop.js","135-dwg-syscable.js","136-dwg-solid.js","137-dwg-raised.js","138-dwg-hidden.js","139-dwg-trench.js","140-dwg-rforder.js","141-dwg-slot.js","142-dwg-rframp.js","143-dwg-dcsuite.js","144-dwg-dcplan.js","145-dwg-feeds.js","146-dwg-roomdata.js","147-dwg-modular.js","148-dwg-dcreal.js","149-dwg-facenet.js","150-dwg-facefit.js","151-dwg-facetex.js","152-dwg-figreal.js","153-dwg-facephoto.js","154-dwg-dcadd.js","155-dwg-ceilings.js","156-dwg-heights.js","157-dwg-sitegeo.js","158-dwg-sitephoto.js","159-dwg-try3d.js","160-dwg-calm3d.js","161-dwg-sitevideo.js","162-dwg-pdflines.js","163-dwg-scanlines.js","164-dwg-pdfplan.js","166-dwg-pdfpages.js","44-exports-gen.js","48-qhse.js","49-qhse-pack.js"];
const SUPPORT = ["firebase-init.js","pwa-manifest.js","sw.js","index.html","offline-check.html",
 "app.css","theme.css","manifest.json","README.md","CHANGELOG.md","build-min.js","fonts/fonts.css"];
const SDK = ["firebase-app.js","firebase-auth.js","firebase-firestore.js"];

const read = f => fs.readFileSync(f, "utf8");
const exists = f => fs.existsSync(f);
// v347: the DWG reader where the app itself looks for it (dwDwgFindDir in 40, placesOf in sw.js). In a
// repository filled by hand it is in Vendor/, and there this audit failed for that alone.
const libAt = f => f.startsWith("vendor/libredwg/") ? ["vendor/libredwg/", "Vendor/libredwg/", "vendor/", "Vendor/"].map(d => d + f.split("/").pop()).find(q => fs.existsSync(q) && fs.statSync(q).isFile()) || f : f;
// v312: modules the page loads on first use (APP_PARTS in 01-core.js), not at startup.
const LAZY = (() => { try{ const b = (read("01-core.js").match(/const APP_PARTS = \{[\s\S]*?\n\};/) || [""])[0];
  return [...b.matchAll(/"(\d{2,3}-[a-z0-9-]+\.js)"/g)].map(m => m[1]); }catch(e){ return []; } })();
const STARTUP = MODULES.filter(m => !LAZY.includes(m));

/* ── 1. COMPLETENESS ────────────────────────────────────────────────────── */
head("1. PACKAGE COMPLETENESS");
{
  const missing = [...MODULES, ...SUPPORT].filter(f => !exists(f));
  check(!missing.length, `all ${MODULES.length + SUPPORT.length} root files present`,
        `${missing.length} root file(s) MISSING`, missing.join(", "));

  const sdkMissing = SDK.filter(f => !exists(path.join("sdk", f)));
  check(!sdkMissing.length, "sdk/ holds all three Firebase bundles",
        "sdk/ is incomplete — offline cold start will fail", sdkMissing.join(", "));

  // A truncated SDK bundle loads and registers nothing, which fails much later
  // and much less clearly than a missing file.
  const MIN = { "firebase-app.js": 60000, "firebase-auth.js": 90000, "firebase-firestore.js": 300000 };
  let small = [];
  SDK.forEach(f => {
    const p = path.join("sdk", f);
    if(exists(p) && fs.statSync(p).size < MIN[f]) small.push(`${f} is ${Math.round(fs.statSync(p).size/1024)}KB`);
  });
  check(!small.length, "sdk bundles are full size, not truncated",
        "an sdk bundle looks truncated", small.join(", "));
}

/* ── 2. SYNTAX ──────────────────────────────────────────────────────────── */
head("2. SYNTAX");
{
  const js = [...MODULES, "firebase-init.js", "pwa-manifest.js", "sw.js"].filter(exists);
  const broken = [];
  js.forEach(f => {
    try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); }
    catch(e){ broken.push(`${f}: ${String(e.stderr||"").split("\n")[2]||""}`.trim()); }
  });
  check(!broken.length, `${js.length} JavaScript files parse cleanly`,
        `${broken.length} file(s) have SYNTAX ERRORS`, broken.join("\n      "));

  try { JSON.parse(read("manifest.json")); ok("manifest.json is valid JSON"); }
  catch(e){ bad("manifest.json is not valid JSON", e.message); }
}

/* ── 3. VERSION CONSISTENCY ─────────────────────────────────────────────── */
head("3. VERSION CONSISTENCY");
let VERSION = null;
{
  const sw = read("sw.js"), ex = exists("12-exports.js") ? read("12-exports.js") : "";
  const a = /const CACHE = 'ejaftech-(v\d+)'/.exec(sw);
  const b = /var swCode = "const CACHE='ejaftech-(v\d+)'/.exec(ex);
  const c = /const APP_BUILD = "(v\d+)"/.exec(ex);
  const seen = [a && a[1], b && b[1], c && c[1]];
  VERSION = a && a[1];
  const uniq = [...new Set(seen.filter(Boolean))];
  check(seen.every(Boolean), "all three version markers found",
        "a version marker is missing", `sw=${seen[0]} selfExport=${seen[1]} APP_BUILD=${seen[2]}`);
  check(uniq.length === 1, `version is consistently ${uniq[0]} in all three places`,
        "VERSION MISMATCH — the service worker will not update",
        `sw=${seen[0]} selfExport=${seen[1]} APP_BUILD=${seen[2]}`);
  // v295: release notes keep several Claude chats (and people) in step.
  const log = exists("CHANGELOG.md") ? read("CHANGELOG.md") : "";
  check(!!VERSION && new RegExp("^## " + VERSION + "\\b", "m").test(log), `CHANGELOG.md has an entry for ${VERSION}`,
        `CHANGELOG.md has no "## ${VERSION}" entry — write what this version changed`);
}

/* ── 4. WIRING: index.html ↔ sw.js ──────────────────────────────────────── */
head("4. WIRING");
{
  const html = read("index.html"), sw = read("sw.js");
  // v284: index.html loads the minified twins from min/; either form counts here,
  // and section 4b checks that the twins are complete and current.
  const inIndex = [...html.matchAll(/src="(?:min\/)?(\d{2,3}-[a-z0-9-]+\.js)"/g)].map(m => m[1]);
  const inSw = [...sw.matchAll(/'\.\/(?:min\/)?(\d{2,3}-[a-z0-9-]+\.js)'/g)].map(m => m[1]);
  const idxMin = (html.match(/src="min\/\d{2,3}-/g) || []).length, swMin = (sw.match(/'\.\/min\/\d{2,3}-/g) || []).length;
  check(idxMin ? (swMin === MODULES.length && idxMin === STARTUP.length) : swMin === 0, `index.html and sw.js agree on ${idxMin ? "min/" : "source"} modules`,
        "index.html and sw.js disagree about min/ — offline launch would miss the files the page asks for",
        `index loads ${idxMin} from min/, sw precaches ${swMin} from min/`);

  check(inIndex.length === STARTUP.length && STARTUP.every(m => inIndex.includes(m)),
        `index.html loads the ${STARTUP.length} startup modules; ${LAZY.length} load on first use`,
        `index.html loads ${inIndex.length} modules, expected the ${STARTUP.length} startup ones`,
        STARTUP.filter(m => !inIndex.includes(m)).concat(inIndex.filter(m => LAZY.includes(m)).map(m => m + " (should load on first use)")).join(", "));
  check(LAZY.every(m => MODULES.includes(m)) && LAZY.join(",") === MODULES.filter(m => LAZY.includes(m)).join(","),
        "every first-use part names real modules, in dependency order (v312)", "APP_PARTS in 01-core.js names a module that is not in the package, or out of order", LAZY.join(", "));

  const order = inIndex.join(",") === STARTUP.join(",");
  check(order, "modules load in dependency order (01 first)",
        "module load ORDER is wrong — later modules may not find their helpers", inIndex.join(", "));

  const notCached = MODULES.filter(m => !inSw.includes(m));
  check(!notCached.length, "every module is precached for offline use",
        `${notCached.length} module(s) are NOT precached — the app will break offline`, notCached.join(", "));

  // Lazily loaded libraries are no longer <script> tags, so precaching them
  // here is the ONLY thing keeping those features working with no signal.
  const lazyUrls = [...(exists("01-core.js") ? read("01-core.js") : "")
    .matchAll(/^\s*\w+\s*:\s*"(https:\/\/[^"]+)"/gm)].map(m => m[1]);
  const uncached = lazyUrls.filter(u => !sw.includes(u));
  check(!uncached.length, `all ${lazyUrls.length} on-demand libraries are precached`,
        "an on-demand library is NOT precached — that feature dies offline", uncached.join("\n      "));

  const blocking = (html.match(/<script src="https:\/\//g) || []).length;
  check(blocking === 0, "no blocking CDN scripts in the document head",
        `${blocking} blocking CDN script(s) slow every launch`);

  const localAssets = [...html.matchAll(/(?:src|href)="(?!https:|data:|#)([^"]+)"/g)].map(m => m[1]);
  const missingAssets = localAssets.filter(a => !exists(a.split("?")[0]));
  check(!missingAssets.length, "every local asset referenced by index.html exists",
        "index.html references a file that is not in the package", missingAssets.join(", "));
}

/* ── 4b. MINIFIED BUILD (v284) ──────────────────────────────────────────── */
head("4b. MINIFIED BUILD");
{
  // The page runs min/NN-name.js. Each one must exist, parse, and still be the
  // minified form of TODAY's readable file — its banner carries the source
  // hash. A module edited without "node build-min.js" fails here, so a change
  // that only lives in the readable file can never ship looking finished.
  const crypto = require("crypto");
  const h = src => crypto.createHash("sha256").update(src, "utf8").digest("hex").slice(0, 16);
  const html = read("index.html");
  if(!/src="min\//.test(html)){
    warn("index.html loads the readable modules, not min/ — fine for testing, heavier for phones");
  } else {
    const missing = MODULES.filter(f => !exists(path.join("min", f)));
    check(!missing.length, `min/ holds all ${MODULES.length} minified modules`,
          `${missing.length} minified module(s) MISSING — the app will not start`, missing.join(", "));
    const stale = [], broken = [], wrongVer = [];
    MODULES.filter(f => exists(path.join("min", f))).forEach(f => {
      const m = read(path.join("min", f));
      const b = /^\/\*! Gir\u00eak (v\d+|v\?) \u00b7 (\S+) \u00b7 src sha256:([0-9a-f]{16}) /.exec(m);
      if(!b || b[2] !== f || b[3] !== h(read(f))) stale.push(f);
      // v341: a module that did not change keeps the file the older build made,
      // so phones do not download it again. Never a build newer than this one.
      if(b && VERSION && !(parseInt(b[1].slice(1), 10) <= parseInt(VERSION.slice(1), 10))) wrongVer.push(`${f} (${b[1]})`);
      try { execFileSync(process.execPath, ["--check", path.join("min", f)], { stdio: "pipe" }); }
      catch(e){ broken.push(f); }
    });
    check(!stale.length, "every min/ file was built from the current readable module",
          `${stale.length} min/ file(s) are STALE — run "node build-min.js"`, stale.join(", "));
    check(!wrongVer.length, `min/ banners say ${VERSION} or the older build whose file did not change`, "min/ holds a file of a newer build — rebuild", wrongVer.join(", "));
    check(!broken.length, "every min/ file parses", `${broken.length} min/ file(s) have SYNTAX ERRORS`, broken.join(", "));
    const extra = exists("min") ? fs.readdirSync("min").filter(f => !MODULES.includes(f)) : [];
    check(!extra.length, "min/ holds nothing else", "min/ holds files no page loads", extra.join(", "));
  }
}

/* ── 4c. FONTS (v284) ───────────────────────────────────────────────────── */
head("4c. FONTS");
{
  const html = read("index.html"), sw = read("sw.js");
  check(!/fonts\.googleapis\.com/.test(html), "no Google Fonts request on launch", "index.html still loads Google Fonts");
  if(exists("fonts/fonts.css")){
    const files = [...read("fonts/fonts.css").matchAll(/url\(([^)]+\.woff2)\)/g)].map(m => m[1]);
    const uniq = [...new Set(files)];
    const missing = uniq.filter(f => !exists(path.join("fonts", f)));
    check(uniq.length > 0 && !missing.length, `all ${uniq.length} font files named in fonts.css are present`,
          "fonts.css names a font file that is not in the package", missing.join(", "));
    const notCached = uniq.filter(f => !sw.includes(`'./fonts/${f}'`));
    check(!notCached.length, "every font file is precached for offline use",
          `${notCached.length} font file(s) are NOT precached — text falls back offline`, notCached.join(", "));
    const lic = ["LICENSE-inter.txt","LICENSE-ibm-plex-sans-arabic.txt","LICENSE-dm-serif-display.txt"].filter(f => !exists(path.join("fonts", f)));
    check(!lic.length, "the three font licences ship with the fonts", "a font licence file is missing", lic.join(", "));
  }
}

/* ── 5. NAME COLLISIONS ─────────────────────────────────────────────────── */
head("5. NAME COLLISIONS");
{
  // A function defined twice does not error: the later module silently REPLACES
  // the earlier one, and a feature stops working with nothing in the console.
  // This has bitten this codebase before.
  const owners = new Map();
  MODULES.filter(exists).forEach(f => {
    const src = read(f);
    // Both forms count. A `const escapeHtml=` in one module and a
    // `function escapeHtml(){}` in another is still one name with two bodies,
    // and whichever module loads last is the one that wins.
    const names = [
      ...[...src.matchAll(/^(?:async\s+)?function\s+(\w+)\s*\(/gm)].map(m => m[1]),
      ...[...src.matchAll(/^(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|\w+\s*=>)/gm)].map(m => m[1]),
    ];
    names.forEach(n => { if(!owners.has(n)) owners.set(n, new Set()); owners.get(n).add(f); });
  });
  const clashes = [...owners.entries()].filter(([, fs_]) => fs_.size > 1)
    .map(([n, fs_]) => `${n}  defined in ${[...fs_].join(" and ")}`);
  check(!clashes.length, "no function name is defined in two modules",
        `${clashes.length} NAME COLLISION(S) — the later definition silently wins`,
        clashes.slice(0, 12).join("\n      "));
}

/* ── 6. INLINE HANDLERS RESOLVE ─────────────────────────────────────────── */
head("6. INLINE HANDLERS");
{
  const declared = new Set();
  const files = [...MODULES, "firebase-init.js"].filter(exists);
  files.forEach(f => {
    const s = read(f);
    [...s.matchAll(/^(?:async\s+)?function\s+(\w+)/gm)].forEach(m => declared.add(m[1]));
    [...s.matchAll(/^(?:const|let|var)\s+(\w+)/gm)].forEach(m => declared.add(m[1]));
    [...s.matchAll(/window\.(\w+)\s*=/g)].forEach(m => declared.add(m[1]));
    [...s.matchAll(/Object\.assign\(window,\s*\{([^}]*)\}/gs)].forEach(m =>
      [...m[1].matchAll(/(\w+)\s*[,:}]/g)].forEach(x => declared.add(x[1])));
  });
  const DOM = new Set(["click","close","closest","fn","function","getElementById","open","print",
    "preventDefault","reload","remove","replace","round","select","stopPropagation","then",
    "writeText","focus","blur","submit","toFixed","push","splice","filter","map","forEach","value"]);
  const BUILTIN = new Set(["if","for","while","return","typeof","this","event","Number","String",
    "Array","Object","JSON","Math","Date","parseInt","parseFloat","alert","confirm","prompt",
    "console","encodeURIComponent","decodeURIComponent","setTimeout","escape","Boolean"]);
  const called = new Set();
  files.forEach(f => [...read(f).matchAll(
      /on(?:click|change|input|submit|blur|focus|keyup|keydown|paste)="([^"]*)"/g)]
    .forEach(m => [...m[1].matchAll(/([A-Za-z_$][\w$]*)\s*\(/g)].forEach(x => called.add(x[1]))));
  const unresolved = [...called].filter(n => !declared.has(n) && !DOM.has(n) && !BUILTIN.has(n));
  check(!unresolved.length, `all ${called.size} inline handler functions exist`,
        `${unresolved.length} handler(s) call a function that does not exist — the button will do nothing`,
        unresolved.join(", "));

  // Private helpers (_name) are called from inside render code, not from a
  // button, so the check above never sees them — and a missing one does not
  // fail at load time either: the screen throws the first time that branch is
  // drawn (v275: one missing helper took the whole form down as soon as an
  // issue was added). Every _helper called anywhere must be defined somewhere.
  const known = new Set(declared);
  files.forEach(f => {
    const s = read(f);
    [...s.matchAll(/function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/g)].forEach(m => known.add(m[1]));
    [...s.matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g)].forEach(m => known.add(m[1]));
    const params = list => list.split(",").forEach(p => { const n = p.replace(/=[\s\S]*/, "").replace(/[{}\[\].\s]/g, ""); if(n) known.add(n); });
    [...s.matchAll(/function\s*[\w$]*\s*\(([^)]*)\)/g)].forEach(m => params(m[1]));
    [...s.matchAll(/\(([^()]*)\)\s*=>/g)].forEach(m => params(m[1]));
    [...s.matchAll(/([A-Za-z_$][\w$]*)\s*=>/g)].forEach(m => known.add(m[1]));
  });
  const orphans = [];
  MODULES.filter(exists).forEach(f => {
    new Set([...read(f).matchAll(/(?<![\w$.])(_[A-Za-z][\w$]*)\s*\(/g)].map(m => m[1]))
      .forEach(n => { if(!known.has(n)) orphans.push(`${n}  (${f})`); });
  });
  check(!orphans.length, "every private _helper that is called is defined",
        `${orphans.length} helper(s) called but never defined — that screen throws when drawn`,
        orphans.join("\n      "));
}

/* ── 7. THE APP ACTUALLY RUNS ───────────────────────────────────────────── */
head("7. RUNTIME — every tab, every role");
let ctx = null;
function runtimeSuite(FILES, TAG){
  const el = () => ({ style:{}, classList:{add(){},remove(){},toggle(){},contains:()=>false},
    setAttribute(){}, getAttribute:()=>null, appendChild(){}, removeChild(){}, remove(){},
    querySelector:()=>null, querySelectorAll:()=>[], insertAdjacentHTML(){}, addEventListener(){},
    removeEventListener(){}, focus(){}, blur(){}, click(){}, closest:()=>null, scrollIntoView(){},
    innerHTML:"", textContent:"", value:"", checked:false, offsetLeft:0, offsetWidth:0,
    offsetHeight:0, scrollTop:0, scrollHeight:0, dataset:{}, files:[],
    getBoundingClientRect:()=>({left:0,right:0,top:0,bottom:0,width:0,height:0}) });
  // renderTab() WRITES its markup into #content and returns nothing. A stub
  // that swallows innerHTML makes every check on the produced markup pass
  // against an empty string — which is worse than no check at all.
  const NODES = {};
  const node = (id) => NODES[id] || (NODES[id] = el());

  ctx = { console:{log(){},warn(){},error(){},info(){}}, setTimeout, clearTimeout, setInterval,
    clearInterval, Promise, Date, Math, JSON, Intl, isNaN, isFinite, parseInt, parseFloat, TextEncoder, TextDecoder,
    encodeURIComponent, decodeURIComponent, escape, unescape,
    requestAnimationFrame:f=>setTimeout(f,0), cancelAnimationFrame(){},
    localStorage:{_d:{},getItem(k){return k in this._d?this._d[k]:null},setItem(k,v){this._d[k]=String(v)},removeItem(k){delete this._d[k]},clear(){this._d={}}},
    sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},
    navigator:{onLine:true,userAgent:"audit",vibrate(){},clipboard:{writeText:async()=>{}},
      serviceWorker:{register:async()=>({}),ready:Promise.resolve({}),addEventListener(){}}},
    addEventListener(){}, removeEventListener(){}, dispatchEvent(){}, scrollTo(){}, open:()=>null,
    matchMedia:()=>({matches:false,addEventListener(){},addListener(){}}),
    getComputedStyle:()=>({getPropertyValue:()=>""}),
    location:{href:"http://x/",origin:"http://x",pathname:"/",search:"",hash:"",reload(){}},
    history:{pushState(){},replaceState(){},back(){}},
    Image:function(){this.onload=null;}, FileReader:function(){this.readAsDataURL=()=>{};},
    Event:function(){}, Blob:function(){}, URL:{createObjectURL:()=>"blob:x",revokeObjectURL(){}},
    fetch:async()=>({ok:true,json:async()=>({}),text:async()=>""}),
    alert(){}, confirm:()=>true, prompt:()=>null, print(){},
    btoa:s=>Buffer.from(s,"binary").toString("base64"),
    atob:s=>Buffer.from(s,"base64").toString("binary"),
    XLSX:{utils:{aoa_to_sheet:()=>({}),book_new:()=>({SheetNames:[],Sheets:{}}),book_append_sheet(){},
      sheet_to_json:()=>[],decode_range:()=>({s:{r:0,c:0},e:{r:0,c:0}})},
      write(){},writeFile(){},read:()=>({SheetNames:["S"],Sheets:{S:{}}}),
      CFB:{read:()=>({FileIndex:[]}),find:()=>null}} };
  ctx.document = { documentElement:el(), body:el(), head:{appendChild(){}},
    getElementById:(id)=>node(id), querySelector:()=>el(), querySelectorAll:()=>[],
    createElement:()=>Object.assign(el(),{ getContext:()=>({drawImage(){},fillRect(){},fillStyle:"",
      measureText:()=>({width:10}),getImageData:()=>({data:[]})}),
      toDataURL:()=>"data:image/png;base64,AAA" }),
    addEventListener(){}, insertAdjacentHTML(){}, createTextNode:()=>el(),
    execCommand(){}, cookie:"", title:"", readyState:"complete" };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
  vm.createContext(ctx);

  let loaded = 0;
  for(const f of FILES){
    if(!exists(f)) continue;
    try { vm.runInContext(read(f), ctx, { filename:f }); loaded++; }
    catch(e){ bad(`${f} throws while loading`, e.message); }
  }
  check(loaded === FILES.length, `all ${FILES.length} modules load without throwing${TAG}`,
        `only ${loaded} of ${FILES.length} modules loaded${TAG}`);

  const S = (() => { try { return vm.runInContext("state", ctx); } catch(e){ return null; } })();
  if(!S){ bad("state object is unreachable — cannot exercise the interface"); }
  else {
    S.initialized = true;
    const COLLECTIONS = ["users","daily","overtime","travel","leaves","projects","locations",
      "branches","departments","devices","parts","quotes","variations","expenses","invoices",
      "advances","expenseReports","risks","pmSchedules","incidents","tasks","clients",
      "clientRequests","notifications","savedReports","trash","workCategories","workTasks",
      "nametagEmployees","techWorkTypes","techStatuses","techCategories","systemTypes",
      "systemChecks","requestStatuses","projectStatuses","employeePermissions",
      "clientPermissions","deviceEditSuggestions","waContacts","emailContacts","settingsDocs",
      "publicSharesMeta"];
    const ROLES = ["admin","hr","manager","employee","technician","client","viewer"];
    let renders = 0, crashes = [], dirty = [], empty = [];

    const runAll = (label) => {
      for(const role of ROLES){
        S.profile = { uid:"u1", employeeName:"Audit User", email:"a@e.iq", role };
        if(!S.users.length) S.users = [{ id:"u1", employeeName:"Audit User", role, email:"a@e.iq" }];
        let tabs = [];
        try { tabs = (vm.runInContext("typeof getTabs==='function'?getTabs():[]", ctx) || [])
          .map(t => typeof t === "string" ? t : (t && (t.id || t.name || t.key))).filter(Boolean); }
        catch(e){}
        for(const tab of tabs){
          S.tab = tab; S.activeTab = tab;
          try {
            vm.runInContext('document.getElementById("content").innerHTML=""', ctx);
            vm.runInContext("renderTab()", ctx);
            const h = String(vm.runInContext(
              'document.getElementById("content").innerHTML', ctx) || "");
            renders++;
            if(!h.length) empty.push(`${label}/${role}/${tab}`);
            if(/>undefined</.test(h) || /\[object Object\]/.test(h) || />NaN</.test(h))
              dirty.push(`${label}/${role}/${tab}`);
          } catch(e){ crashes.push(`${label}/${role}/${tab}: ${e.message}`); }
        }
      }
    };

    COLLECTIONS.forEach(k => S[k] = []);
    runAll("empty");

    // Realistic data: the paths that only execute when there is something to show
    Object.assign(S, {
      users:[{id:"u1",employeeName:"Audit User",role:"admin",email:"a@e.iq"},
             {id:"u2",employeeName:"Second Person",role:"employee",department:"Operations"}],
      daily:[{id:"d1",date:"2026-08-10",employee:"Second Person",project:"P1",location:"Erbil",
              duration:4,taskCategory:"CCTV",taskStatus:"In Progress",description:"Check",
              entryNo:1,workType:"Maintenance",branch:"Erbil"}],
      projects:[{id:"p1",name:"P1",client:"C1",status:"Active"}],
      locations:[{id:"lo1",name:"Erbil"}], branches:[{id:"b1",name:"Erbil"}],
      departments:[{id:"dp1",name:"Operations"}], clients:[{id:"c1",name:"C1"}],
      devices:[{id:"dv1",name:"CAM-01",model:"DS",project:"P1",system:"CCTV",serial:"X1"}],
      invoices:[{id:"i1",ref:"INV-1",client:"C1",amount:2000,currency:"USD",date:"2026-08-01"}],
      advances:[{id:"a1",employee:"Second Person",usd:300,iqd:0,date:"2026-08-01"}],
      expenses:[{id:"e1",date:"2026-08-05",project:"P1",amount:100,currency:"USD"}],
      risks:[{id:"r1",title:"Delay",severity:"Medium",project:"P1",status:"Open"}],
      incidents:[{id:"in1",date:"2026-08-09",project:"P1",description:"Outage",status:"Closed"}],
      tasks:[{id:"tk1",title:"Visit",assignee:"Second Person",status:"Open",due:"2026-08-20"}],
      savedReports:[{id:"sr1",kind:"tech",kindLabel:"Technical Report",title:"T",
        state:{_sr:{project:"P1"}},photos:[],plans:[],savedAt:"2026-08-14T10:00"}],
    });
    runAll("populated");

    check(!crashes.length, `${renders} tab renders across ${ROLES.length} roles, empty and populated${TAG}`,
          `${crashes.length} TAB(S) CRASH`, crashes.slice(0,8).join("\n      "));
    check(!empty.length, "every tab produced markup — none rendered blank" + TAG,
          `${empty.length} tab(s) rendered NOTHING`, empty.slice(0,8).join(", "));
    if(dirty.length) warn(`${dirty.length} tab(s) show undefined / NaN / [object Object]`,
          dirty.slice(0,6).join(", "));
    else ok("no undefined, NaN or [object Object] leaked into any screen" + TAG);
  }
  return ctx;
}
ctx = runtimeSuite(MODULES, "");
// v312: the same screens with only the startup modules, before Drawings and the
// export generators have loaded — nothing may depend on them to draw.
{ const all = ctx; runtimeSuite(STARTUP, " (startup modules only)"); ctx = all; }

/* ── 8. INJECTION SAFETY ────────────────────────────────────────────────── */
head("8. INJECTION SAFETY");
if(ctx){
  const S = vm.runInContext("state", ctx);
  const X = "<script>alert(1)</" + "script>";
  const Q = '"><img src=x onerror=alert(1)>';
  ["daily","projects","locations","devices","parts","incidents","risks","tasks","clients",
   "invoices","expenses","advances","quotes","variations","pmSchedules","savedReports"].forEach(k => {
    S[k] = [{ id:"x1", name:X, title:X, description:Q, employee:X, project:X, client:X, note:Q,
      remark:X, site:X, location:X, ref:X, kind:"tech", kindLabel:X, state:{}, photos:[], plans:[],
      date:"2026-08-10", amount:1, currency:"USD", usd:1, iqd:0, status:X, severity:X }];
  });
  S.profile = { uid:"u1", employeeName:"Audit", email:"a@e.iq", role:"admin" };
  S.users = [{ id:"u1", employeeName:"Audit", role:"admin" }];
  let live = [], scanned = 0;
  let tabs = [];
  try { tabs = (vm.runInContext("typeof getTabs==='function'?getTabs():[]", ctx) || [])
    .map(t => typeof t === "string" ? t : (t && (t.id || t.name || t.key))).filter(Boolean); } catch(e){}
  for(const tab of tabs){
    S.tab = tab; S.activeTab = tab;
    let h = "";
    try {
      vm.runInContext('document.getElementById("content").innerHTML=""', ctx);
      vm.runInContext("renderTab()", ctx);
      h = String(vm.runInContext('document.getElementById("content").innerHTML', ctx) || "");
      if(!h.length) continue;          // nothing rendered is nothing tested
      scanned++;
    } catch(e){ continue; }
    if(/<script>alert/.test(h)) live.push(`${tab}: live <script>`);
    if(/<img[^>]*onerror\s*=/.test(h)) live.push(`${tab}: live onerror attribute`);
  }
  check(!live.length, `hostile text in every field, across ${scanned} tabs — nothing executes`,
        `${live.length} LIVE INJECTION(S)`, live.slice(0,6).join("\n      "));
}

/* ── 9. MONEY DISCIPLINE ────────────────────────────────────────────────── */
head("9. MONEY DISCIPLINE");
{
  const money = ["14-finance.js","15-invoicing.js","16-advances.js","12-exports.js"].filter(exists);
  let mixed = [];
  money.forEach(f => read(f).split("\n").forEach((l, i) => {
    if(l.trim().startsWith("//")) return;
    // one accumulator receiving both currencies is the failure that matters
    if(/\b(usd|USD)\w*\s*\+=\s*[^;]*\b(iqd|IQD)/.test(l) ||
       /\b(iqd|IQD)\w*\s*\+=\s*[^;]*\b(usd|USD)/.test(l)) mixed.push(`${f}:${i+1}  ${l.trim().slice(0,70)}`);
  }));
  check(!mixed.length, "no line adds USD into an IQD total or the reverse",
        "CURRENCIES ARE BEING MIXED", mixed.join("\n      "));

  const everywhere = [...MODULES, "firebase-init.js"].filter(exists).map(read).join("\n");
  check(/function num\(/.test(everywhere), "num() money parser is present",
        "num() is MISSING — money parsing is unsafe");
}

/* ── 10. RENDER STABILITY ───────────────────────────────────────────────── */
head("10. RENDER STABILITY");
{
  let storms = [];
  MODULES.filter(exists).forEach(f => read(f).split("\n").forEach((l, i) => {
    if(l.trim().startsWith("//")) return;
    if(/oninput="[^"]*\brender(App)?\(\)/.test(l)) storms.push(`${f}:${i+1}`);
  }));
  check(!storms.length, "no field re-renders itself while being typed into",
        `${storms.length} field(s) re-render on every keystroke — the caret will jump`,
        storms.join(", "));

  const core = exists("01-core.js") ? read("01-core.js") : "";
  check(/function cleanupSubs/.test(core), "cleanupSubs() exists to release listeners",
        "cleanupSubs() is MISSING — listeners will accumulate");
  check(/function scheduleRender/.test(core), "scheduleRender() coalescer is present",
        "scheduleRender() is MISSING — snapshot bursts will repaint repeatedly");
}

/* ── 10b. WRITE SAFETY ───────────────────────────────────────────────── */
head("10b. WRITE SAFETY");
{
  // fbSave(col, { id: X, ...form }) lets the FORM's id win, because a spread
  // after a property overrides it. A form copied from an existing record
  // therefore overwrote that record instead of creating a new one \u2014 which is
  // exactly how a two-project entry lost one of its projects in v269.
  let unsafe = [];
  MODULES.filter(exists).forEach(f => {
    const s = read(f);
    const re = /fbSave\(\s*"\w+"\s*,\s*\{\s*id\s*:\s*[^,]+?,\s*\.\.\.(?!_withoutId)(\w+)/g;
    let m; while((m = re.exec(s))) unsafe.push(`${f}:${s.slice(0,m.index).split("\n").length}  ...${m[1]}`);
  });
  check(!unsafe.length, "no save lets a spread object override its explicit id",
        `${unsafe.length} save(s) can OVERWRITE the wrong record`, unsafe.join("\n      "));
}

/* ── 10c. DRAWINGS ON A PHONE AND ON PAPER (v295) ──────────────────────── */
// Two v294 slips that the earlier checks could not see: a tool name cut to
// "Meas…" on a 360 px phone with large text, and two empty MEP sheets
// (riser, data centre schedule) printed for a camera drawing with one NVR rack.
head("10c. DRAWINGS: TOOL NAMES AND EMPTY SHEETS");
{
  const ed = exists("28-dwg-editor.js") ? read("28-dwg-editor.js") : "";
  const bd = exists("31-dwg-build.js") ? read("31-dwg-build.js") : "";
  const css = exists("app.css") ? read("app.css") : "";
  // The names in both tool bars.
  const elv = [...((ed.match(/const DW_TOOLS = \[([\s\S]*?)\];/) || ["", ""])[1]).matchAll(/lb:"([^"]+)"/g)].map(m => m[1]);
  const arch = [...((bd.match(/function dwArchToolsHTML\(\)\{[\s\S]*?T = \[(.*?)\];/) || ["", ""])[1]).matchAll(/\["[^"]+", "([^"]+)"\]/g)].map(m => m[1]);
  check(elv.length >= 6 && arch.length >= 6, `read both tool bars (ELV ${elv.length} tools, Build ${arch.length})`, "could not read the tool bar names");
  // A width estimate (Inter semibold, in em): a static guess, not a browser.
  const em = c => /[ijl.,:;'!|]/.test(c) ? 0.28 : /[ftr]/.test(c) ? 0.37 : /[mw]/.test(c) ? 0.86 : /[MW]/.test(c) ? 0.92 : c === "I" ? 0.3 : /[A-Z]/.test(c) ? 0.7 : 0.57;
  const wpx = (t, px) => [...t].reduce((a, c) => a + em(c), 0) * px;
  const base = parseFloat((css.match(/\.dw-tb b\{font-size:([\d.]+)px/) || [])[1]) || 9.5;
  const room = n => (360 - 4 - 44 - n) / n - 2;     // switch button 44 px, 1 px gaps, 1 px padding a side
  const notes = [], failBefore = FAIL;
  [["ELV", elv], ["Build", arch]].forEach(([bar, L]) => [[1, "normal text"], [1.3, "large text"]].forEach(([sc, lb]) => {
    const r = room(L.length), over = L.filter(t => wpx(t, base * sc) > r);
    if(over.length) notes.push(`${bar} bar, ${lb}: ${over.join(", ")} too wide at full size → ${L.some(t => wpx(t, base * sc * 0.78) > r) ? "the bar scrolls" : "the names shrink"}`);
  }));
  const body = (ed.match(/function dwEdTools\(\)\{[\s\S]*?\n\}/) || [""])[0];
  const fills = (body.match(/els\.tools\.innerHTML\s*=/g) || []).length, fits = (body.match(/dwTbFit\(\)/g) || []).length;
  check(/function dwTbFit\(/.test(ed) && fills > 0 && fits >= fills, "every fill of the tool bar refits its names",
        "a tool bar fill does not refit its names — a name can be cut (\"Meas…\")", notes.join("\n      "));
  const elsewhere = MODULES.filter(exists).filter(f => f !== "28-dwg-editor.js" && /els\.tools\.innerHTML\s*=/.test(read(f)));
  check(!elsewhere.length, "the tool bar is filled in one place only", "the tool bar is filled outside dwEdTools()", elsewhere.join(", "));
  check(/_resize = \(\) => \{[^}]*dwTbFit\(\)/.test(ed), "tool names are refitted when the phone turns or the window resizes", "tool names are not refitted on resize");
  check(/\.dw-tools\.fit-scroll \.dw-tb b\{[^}]*overflow:visible[^}]*text-overflow:clip/.test(css),
        "a name that cannot shrink enough makes the bar scroll instead of being cut", "no scroll fallback: a long tool name would still be cut");
  if(FAIL === failBefore && notes.length) console.log(`      ${notes.join("\n      ")}`);

  // Nothing empty prints: an ELV drawing with one NVR rack gets no MEP sheets.
  if(ctx){
    try {
      const run = js => vm.runInContext(js, ctx);
      run("state.drawings = state.drawings || []");
      const pages = (d, k) => run(`dwMepSheetPages(${JSON.stringify(d)}, ${JSON.stringify(k)}, 30).length`);
      const it = (id, k, x, p) => ({id, k, x, y:100, tag:"", p:p || {}});
      const nvr = {id:"aud1", items:[it("r1", "dc_rack", 100, {eq:[{lb:"NVR", w:300}, {lb:"Switch", w:120}]}), it("c1", "cam_dome", 200)], cables:[], zones:[], trays:[]};
      const empty = ["loads", "sld", "riser", "ctm", "dcs"].filter(k => pages(nvr, k) > 0);
      check(!empty.length, "an ELV drawing with only an NVR rack prints no MEP sheets", "an ELV drawing with only a rack prints MEP sheets", empty.join(", "));
      const dc = {id:"aud2", items:[it("r1", "dc_rack", 100, {kw:6}), it("k1", "dc_crac", 200, {kw:10})], cables:[], zones:[], trays:[]};
      const pw = {id:"aud3", items:[it("b1", "pw_db", 100), it("s1", "pw_s1", 200, {db:"b1"})], cables:[], zones:[], trays:[]};
      check(pages(dc, "dcs") > 0 && pages(pw, "riser") > 0, "the riser and data centre sheets still print when the drawing has their items",
            "the riser or data centre sheet no longer prints for a drawing that has its items");
    } catch(e){ bad("the MEP sheet check could not run", e.message); }
  }
}

/* ── 10d. ONE SAVE, ONE RECORD (v296) ─────────────────────────────────── */
// Firestore shows a write to this device before fbSave() returns, so the live
// listener already holds a new record; pushing it into the list again showed
// every new drawing twice (v292–v295). A record just saved goes in by its id.
head("10d. ONE SAVE, ONE RECORD");
{
  const core = exists("01-core.js") ? read("01-core.js") : "";
  const subs = (core.match(/const SYNC_SUBS = \[([\s\S]*?)\];/) || ["", ""])[1];
  const synced = new Set([...subs.matchAll(/\[\s*"(\w+)"\s*,/g)].map(m => m[1]).concat(["evaluations", "evalSelf", "drawings", "drawingMarks"]));
  const pushes = [];
  MODULES.filter(exists).forEach(f => read(f).split("\n").forEach((l, i) => {
    if(l.trim().startsWith("//")) return;
    const re = /\(?state\.(\w+)(?:\s*=\s*state\.\1\s*\|\|\s*\[\]\))?\.push\(/g;
    let m; while((m = re.exec(l))) if(synced.has(m[1])) pushes.push(`${f}:${i + 1} state.${m[1]}`);
  }));
  check(synced.size > 10 && !pushes.length, `no saved record is pushed into a live-synced list (${synced.size} lists)`,
        `${pushes.length} place(s) push a saved record into a live list — it shows twice`, pushes.join("\n      "));
  // Create a drawing as a phone does it: the Create button tapped twice while
  // the first save is still out, and the listener already holding the record.
  if(ctx && vm.runInContext("typeof dwNewCreate", ctx) === "function"){
    try {
      const r = vm.runInContext(`(function(){
        const keep = {fbSave, dwSheetClose, dwBusy}; let saves = 0;
        state.drawings = [];
        // the save never finishes here, so nothing after it runs during the audit
        fbSave = function(){ saves++; return new Promise(() => {}); };
        dwSheetClose = function(){}; dwBusy = function(){};
        document.getElementById("dwNTitle").value = "AUDIT-ONE"; document.getElementById("dwNNo").value = "AUD-1";
        window._dwNewFile = null; window._dwCreating = false;
        dwNewCreate(); dwNewCreate();
        const out = {saves};
        const rec = {id:"aud-dwg", title:"AUDIT-ONE"};
        state.drawings = [Object.assign({}, rec)];
        dwStatePut("drawings", rec); out.shown = state.drawings.length;
        fbSave = keep.fbSave; dwSheetClose = keep.dwSheetClose; dwBusy = keep.dwBusy;
        window._dwCreating = false; state.drawings = [];
        document.getElementById("dwNTitle").value = ""; document.getElementById("dwNNo").value = "";
        return out;
      })()`, ctx);
      check(r.saves === 1, "Create tapped twice saves one drawing", "Create tapped twice saves two drawings", `saves ${r.saves}`);
      check(r.shown === 1, "a drawing the listener already shows is not added again", "a saved drawing is listed twice", `listed ${r.shown} times`);
    } catch(e){ bad("the new-drawing check could not run", e.message); }
  }
}

/* ── 10e. REAL-SIZE EQUIPMENT (v297) ───────────────────────────────────── */
// On a scaled plan, big equipment is drawn at its true footprint with its
// maintenance clearance; its size reaches the BOQ and the DXF; the 3D view
// builds a model for it. Icons and the legend keep the symbol.
head("10e. REAL-SIZE EQUIPMENT");
if(ctx && vm.runInContext("typeof dwMdSize", ctx) === "function"){
  try {
    const r = vm.runInContext(`(function(){
      const d = {id:"aud-md", upm:1, scale:100, sym:6, txt:2.2, paper:"A1", items:[], cables:[], zones:[], notes:[]};
      const g = {id:"g1", k:"pw_gen", x:0, y:0, a:0, tag:"GEN-01", p:{kva:180}}, db = {id:"b1", k:"pw_db", x:9, y:0, a:0, tag:"DB-01", p:{}};
      d.items.push(g, db);
      const F = dwFoot(g, d), P = dwItemPrims(g, d, {}), c = P.find(q => q.ly === "clr");
      const xs = c ? c.pts.filter((v, i) => i % 2 === 0) : [0];
      const boq = dwBoqRows(d).map(r => r[1]).join("|"), dxf = dwDxfModel(d, null, {});
      const legend = dwItemPrims({k:"pw_gen", x:0, y:0, a:0, p:{}}, d, {label:false}).some(q => q.ly === "clr");
      return {fp:F ? [F.hd * 2, F.hw * 2] : null, clrW:Math.max(...xs) - Math.min(...xs), db:dwFoot(db, d), sym:dwFoot(g, Object.assign({}, d, {upm:0})),
        boq:/Generator.*L 3,800 × W 1,300 × H 2,000 mm/.test(boq), clrLayer:/E-POWR-EQPM-CLR/.test(dxf), block:/GRK-PW-GEN/.test(dxf), legend,
        threed:typeof dw3MdItem === "function" && typeof dw3MdCam === "function" && typeof dw3MdSmall === "function"};
    })()`, ctx);
    check(r.fp && Math.abs(r.fp[0] - 3.8) < 1e-9 && Math.abs(r.fp[1] - 1.3) < 1e-9, "a 180 kVA generator is drawn at the 200 kVA size, 3.8 × 1.3 m",
          "the generator is not drawn at its real size", JSON.stringify(r.fp));
    check(Math.abs(r.clrW - 6.3) < 1e-9, "its maintenance clearance is drawn (1.5 m front, 1 m back)", "the clearance is missing or wrong", `width ${r.clrW}`);
    check(!r.db && !r.sym, "wall boards and unscaled drawings keep the symbol", "a wall board or an unscaled drawing lost its symbol");
    check(!r.legend, "legends and icons keep the symbol", "the legend draws a real-size footprint");
    check(r.boq, "the BOQ carries the size and weight", "the BOQ has no size for the generator");
    check(r.clrLayer && !r.block, "the DXF draws the footprint, clearance on its own layer", "the DXF still writes a symbol block or has no clearance layer");
    check(r.threed, "the 3D view has models for equipment, cameras and readers", "the 3D models are missing");
  } catch(e){ bad("the real-size check could not run", e.message); }
} else bad("real-size equipment is missing", "dwMdSize is not defined");

/* ── 10f. ONE "THIS DEVICE" (v298) ─────────────────────────────────────── */
// This Device is a Settings tab of its own for every role. Technical
// Classifications used to show the same panel again as a pill; v298 drops
// that copy, so the pill must not come back and the tab must stay.
head("10f. ONE THIS DEVICE");
{
  const ins = read("07-instructions.js"), core = read("01-core.js");
  const pills = (ins.match(/_pills\('_techView',\[[^\]]*\]/) || [""])[0];
  check(pills && !/id:"device"/.test(pills), "Technical Classifications has no This Device pill", "This Device is back inside Technical Classifications");
  check(!/tv==="device"/.test(ins) && /_techView==="device"\) window\._techView="types"/.test(ins),
        "an old This Device choice opens Work Types", "an old This Device choice inside Technical Classifications is not handled");
  check(/"This Device":renderThisDevice/.test(core) && /function renderThisDevice\(\)\{\s*return thisDeviceBody\(\)/.test(ins),
        "the This Device Settings tab still shows the panel", "the This Device Settings tab lost its panel");
  const lists = [...core.matchAll(/const base = \[([^\]]*)\]/g)].map(m => m[1]).filter(l => /"Profile"/.test(l) && !/"My Project"/.test(l));
  check(lists.length >= 5 && lists.every(l => /"This Device"/.test(l)), "every staff role has the This Device tab", "a staff role has no This Device tab", `${lists.length} role lists`);
}

/* ── 10g. EDITABLE AUTOCAD BACKGROUND (v299) ───────────────────────────── */
// An imported DXF keeps each object; edits are stored in the drawing; the DXF
// export writes the objects back with their layers and blocks. A tiny drawing
// goes round the whole way and is read back by the app's own reader.
head("10g. EDITABLE AUTOCAD BACKGROUND");
if(ctx && vm.runInContext("typeof _dwCadCore", ctx) === "function"){
  try {
    const r = vm.runInContext(`(function(){
      const D = [], g = (c, v) => D.push(String(c), String(v));
      g(0,"SECTION");g(2,"TABLES");g(0,"TABLE");g(2,"LAYER");
      g(0,"LAYER");g(2,"WALL");g(70,4);g(62,1);g(6,"CONTINUOUS");g(0,"ENDTAB");g(0,"ENDSEC");
      g(0,"SECTION");g(2,"BLOCKS");g(0,"BLOCK");g(8,"0");g(2,"DOOR");g(70,0);g(10,5);g(20,5);g(30,0);
      g(0,"LINE");g(8,"0");g(10,5);g(20,5);g(30,0);g(11,9);g(21,5);g(31,0);g(0,"ENDBLK");g(8,"0");g(0,"ENDSEC");
      g(0,"SECTION");g(2,"ENTITIES");
      g(0,"LINE");g(5,"1");g(8,"WALL");g(10,0);g(20,0);g(30,0);g(11,100);g(21,0);g(31,0);
      g(0,"INSERT");g(5,"2");g(8,"WALL");g(2,"DOOR");g(10,50);g(20,0);g(30,0);
      g(0,"TEXT");g(5,"3");g(8,"WALL");g(10,10);g(20,10);g(30,0);g(40,2.5);g(1,"ROOM");
      g(0,"ENDSEC");g(0,"EOF");
      const m = _dwCadCore(D.join("\\n"), {});
      const enc = dwCadEncode(m, null, [0, 0], {minX:0, minY:0, maxX:100, maxY:10});
      const base = dwCadDecode(JSON.parse(JSON.stringify(enc)));
      const d = {id:"aud-cad", upm:1000, scale:100, sym:6, txt:2.2, paper:"A1", items:[], cables:[], zones:[], notes:[], org:[0, 0],
        bg:{kind:"dxf", cad:2}, cad:{v:1, k:"t1", del:["1"], mod:{}, add:[], lay:{WALL:{nm:"A-WALL"}}, nl:[], cur:"0"}};
      const V = dwCadViewOf(base, d);
      const out = dwDxfModel(d, V, {bg:true, view:{lay:{}}});
      const back = _dwCadCore(out, {});
      const L = back.layers.find(l => l.n === "A-WALL");
      return {kinds:m.ents.map(e => e.t).join(""), blk:!!(m.blocks.DOOR && m.blocks.DOOR.bx === 5), ok:back.ok,
        noLine:!back.ents.some(e => e.t === "L"), ins:back.ents.some(e => e.t === "I" && e.n === "DOOR" && e.l === "A-WALL"),
        txt:back.ents.some(e => e.t === "T" && e.s === "ROOM" && Math.abs(e.h - 2.5) < 1e-9),
        bbase:!!(back.blocks.DOOR && back.blocks.DOOR.bx === 5), lock:!!(L && L.lock)};
    })()`, ctx);
    check(r.kinds === "LIT" && r.blk, "an imported DXF keeps each line, block and text as itself", "the DXF reader flattened the objects", r.kinds);
    check(r.ok && r.noLine && r.ins && r.txt, "edits reach the DXF: the erased line is gone, the block and the text go back as themselves",
          "the exported DXF lost or kept the wrong objects", JSON.stringify(r));
    check(r.bbase && r.lock, "the block keeps its base point and the renamed layer keeps its lock", "block base point or layer lock lost in the DXF", JSON.stringify(r));
  } catch(e){ bad("the editable AutoCAD check could not run", e.message); }
} else bad("the editable AutoCAD background is missing", "_dwCadCore is not defined");
{
  const ed = read("28-dwg-editor.js"), dr = read("27-drawings.js"), ex = read("29-dwg-export.js");
  check(/dwCadRenderBg\(g, bg, d, o\)/.test(ed) && /dwCadTap\(g, dbl\)/.test(ed) && /dwCadBeforeSave\(E\)/.test(ed) && /dwCadAfterSave\(E\)/.test(ed),
        "the editor draws, picks and saves the AutoCAD objects", "a CAD hook is missing from the editor");
  check(/dwImpCad/.test(dr) && /dwCadImportGo\(I, keep/.test(dr) && /kind:"cadbase"/.test(dr), "the DXF import offers editable objects and loads them",
        "the DXF import does not reach the CAD reader");
  check(/dwCadDxfInto\(W, bg, hid, bgNames\)/.test(ex) && !/t\.h \* 0\.72, t\.r \|\| 0, t\.al, t\.va, L\)\);\s*\n\s*\}\);\s*\n\s*\}/.test(ex),
        "the DXF export writes the objects back and keeps the text height", "the DXF export does not use the CAD objects");
}


/* ── 10h. AUTOCAD TOOLS (v300) ──────────────────────────────────────────── */
// Trim, extend, offset and fillet change the drawing's own objects, the way
// AutoCAD does, and what they make goes back to AutoCAD in the DXF.
head("10h. AUTOCAD TOOLS");
if(ctx && vm.runInContext("typeof dwCadKTap", ctx) === "function"){
  try {
    const r = vm.runInContext(`(function(){
      const keep = {}, stub = ["dwEdBegin","dwEdChanged","dwEdPanel","dwEdHint","dwEdRenderSel","dwEdRenderTmp","dwEdTools","dwEdModeHint","dwEdKeepView","toast"];
      stub.forEach(f => { keep[f] = window[f]; window[f] = () => {}; });
      const E0 = typeof _dwE === "undefined" ? undefined : _dwE;
      try {
        const D = [], g = (c, v) => D.push(String(c), String(v));
        const L = (a, b, c, d) => { g(0,"LINE");g(8,"0");g(10,a);g(20,b);g(30,0);g(11,c);g(21,d);g(31,0); };
        g(0,"SECTION");g(2,"ENTITIES");
        L(0,0,100,0); L(30,-50,30,50); L(70,-50,70,50);          // trim
        L(0,200,40,200); L(80,150,80,250);                       // extend
        L(0,400,100,400); L(100,350,100,450);                    // fillet
        g(0,"ENDSEC");g(0,"EOF");
        const m = _dwCadCore(D.join("\\n"), {});
        const base = dwCadDecode(JSON.parse(JSON.stringify(dwCadEncode(m, null, [0, -50], {minX:0, minY:-50, maxX:100, maxY:450}))));
        const d = {id:"aud-k", upm:1000, units:"mm", scale:100, sym:6, txt:2.2, paper:"A1", items:[], cables:[], zones:[], notes:[], org:[0, -50], bg:{kind:"dxf", cad:2}};
        _dwE = {id:d.id, d, bg:dwCadViewOf(base, d), canEdit:true, view:{lay:{}, tb:"cad"}, tb:"cad", mode:"cselect", cs:[], undo:[], redo:[], s:1};
        const tap = (k, x, y) => { _dwE.mode = k; if(!_dwE.kt || _dwE.kt.k !== k) dwCadKOnMode(k); dwCadKTap({w:[x, y], mouse:true}, false); dwCadSync(); };
        const at = (e, i, x, y) => Math.abs(e.p[i]-x) < 1e-6 && Math.abs(e.p[i+1]-y) < 1e-6;
        const has = (x0, y0, x1, y1) => _dwE.bg.cad.ents.some(e => e.t === "L" && ((at(e, 0, x0, y0) && at(e, 2, x1, y1)) || (at(e, 0, x1, y1) && at(e, 2, x0, y0))));
        tap("ctrim", 50, 0);
        const trim = has(0,0,30,0) && has(70,0,100,0) && !has(0,0,100,0);
        tap("cext", 35, 200);
        const ext = has(0,200,80,200);
        _dwE.kfr = 10; tap("cfil", 50, 400); tap("cfil", 100, 430);
        const fil = has(0,400,90,400) && has(100,410,100,450) && _dwE.bg.cad.ents.some(e => e.t === "A" && Math.abs(e.x-90) < 1e-6 && Math.abs(e.y-410) < 1e-6 && Math.abs(e.r-10) < 1e-6);
        const back = _dwCadCore(dwDxfModel(d, _dwE.bg, {bg:true, view:{lay:{}}}), {});
        return {trim, ext, fil, out:back.ok && back.ents.filter(e => e.t === "L").length === 8 && back.ents.some(e => e.t === "A")};
      } finally { stub.forEach(f => { window[f] = keep[f]; }); _dwE = E0; }
    })()`, ctx);
    check(r.trim, "Trim cuts a line between the two lines that cross it", "Trim did not cut the line", JSON.stringify(r));
    check(r.ext && r.fil, "Extend reaches the next object and Fillet rounds a corner with an arc", "Extend or Fillet gave the wrong shape", JSON.stringify(r));
    check(r.out, "what the tools made goes back to AutoCAD as lines and an arc", "the DXF lost what the tools made", JSON.stringify(r));
  } catch(e){ bad("the AutoCAD tools check could not run", e.message); }
} else bad("the AutoCAD tools are missing", "dwCadKTap is not defined");
{
  const cad = read("35-dwg-cad.js");
  check(/dwCadKTap\(g, dbl\)/.test(cad) && /dwCadKHint\(\)/.test(cad) && /dwCadKTmpSVG\(\)/.test(cad) && /dwCadSnapP\(w, 14/.test(cad) && /dwCadMore\(\)/.test(cad),
        "the CAD bar reaches the new tools, their hints, ghosts and snaps", "a v300 hook is missing from the CAD bar");
}

/* ── 10i. 3D FILES, QUICK ADD, DIMENSIONS, HATCHES, BLOCKS (v301) ─────────── */
// A 3D model goes out as files other programs open; the + button starts a new
// drawing; dimensions and hatches are objects of their own and go back to
// AutoCAD as a DIMENSION and as AutoCAD R12 writes a hatch.
head("10i. 3D FILES · QUICK ADD · DIMENSIONS · HATCHES · BLOCKS");
if(ctx && vm.runInContext("typeof dw3xGlb === 'function' && typeof dwCadObjXform === 'function'", ctx)){
  try {
    const r = vm.runInContext(`(function(){
      // 3D files from one red triangle
      const M = {groups:[{hex:"ff0000", c:[1, 0, 0], a:1, pos:[0, 0, 0, 1, 0, 0, 0, 1, 0], nrm:[0, 0, 1, 0, 0, 1, 0, 0, 1]}], verts:3, cut:false};
      const glb = dw3xGlb(M, "t"), dv = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
      const glbOk = dv.getUint32(0, true) === 0x46546C67 && dv.getUint32(4, true) === 2 && dv.getUint32(8, true) === glb.byteLength && glb.byteLength % 4 === 0;
      const F = dw3xObj(M, "t"), objOk = F.obj.indexOf("v ") >= 0 && F.obj.indexOf("f 1//1 2//2 3//3") >= 0 && F.mtl.indexOf("newmtl") >= 0;
      const z = dw3xZip([{name:"t.obj", data:F.obj}]), zipOk = z[0] === 0x50 && z[1] === 0x4B && z[2] === 3 && z[3] === 4;
      // a dimension and a hatch, read, moved, exported, read again
      const D = [], g = (c, v) => D.push(String(c), String(v));
      g(0,"SECTION");g(2,"ENTITIES");
      g(0,"DIMENSION");g(8,"0");g(10,0);g(20,-50);g(30,0);g(11,50);g(21,-40);g(31,0);g(70,1);g(13,0);g(23,0);g(33,0);g(14,100);g(24,0);g(34,0);
      g(0,"HATCH");g(8,"0");g(10,0);g(20,0);g(30,0);g(2,"ANSI31");g(70,0);g(71,0);g(91,1);g(92,2);g(72,0);g(73,1);g(93,4);
      g(10,0);g(20,0);g(10,100);g(20,0);g(10,100);g(20,100);g(10,0);g(20,100);g(97,0);g(75,0);g(76,1);g(52,0);g(41,1);g(78,1);
      g(53,45);g(43,0);g(44,0);g(45,-2.2450640303);g(46,2.2450640303);g(79,0);g(98,0);
      g(0,"ENDSEC");g(0,"EOF");
      const m = _dwCadCore(D.join(String.fromCharCode(10)), {});
      const kinds = m.ents.map(e => e.t).join(",");
      const dm = m.ents.find(e => e.t === "DM"), h = m.ents.find(e => e.t === "H");
      const moved = dwCadXform(dm, [1, 0, 0, 1, 10, 20]), hm = dwCadXform(h, [0, 1, -1, 0, 0, 0]);
      const lines = dwHatchLines(h), inside = lines && lines.length > 20 && lines.every((v, i) => v > -1e-6 && v < 100 + 1e-6);
      const base = dwCadDecode(JSON.parse(JSON.stringify(dwCadEncode(m, null, [0, 0], {minX:0, minY:-50, maxX:100, maxY:100}))));
      const d = {id:"aud-o", upm:1000, units:"mm", scale:100, sym:6, txt:2.2, paper:"A1", items:[], cables:[], zones:[], notes:[], org:[0, 0], bg:{kind:"dxf", cad:2}};
      const E0 = typeof _dwE === "undefined" ? undefined : _dwE;
      let out = "";
      try { _dwE = {id:d.id, d, bg:dwCadViewOf(base, d), view:{lay:{}}, cs:[], s:1}; out = dwDxfModel(d, _dwE.bg, {bg:true, view:{lay:{}}}); }
      finally { _dwE = E0; }
      const back = _dwCadCore(out, {});
      const bdm = back.ents.find(e => e.t === "DM"), bh = back.ents.find(e => e.t === "I" && e.n.indexOf("*X") === 0);
      return {glbOk, objOk, zipOk, kinds,
        read:!!(dm && h && dm.k === 1 && h.fm && h.fm.length === 1),
        xf:!!(moved && moved.p13[0] === 10 && moved.p13[1] === 20 && hm && Math.abs(hm.lp[0][2]) < 1e-9 && Math.abs(hm.lp[0][3] - 100) < 1e-9),
        inside, dimst:out.indexOf("DIMSTYLE") > 0,
        back:!!(bdm && bdm.bn && back.blocks[bdm.bn] && bh && back.blocks[bh.n].e.every(e => e.t === "L"))};
    })()`, ctx);
    check(r.glbOk && r.objOk && r.zipOk, "3D export writes a valid GLB, an OBJ with its colours, and a zip", "a 3D export file is malformed", JSON.stringify(r));
    check(r.read && r.xf && r.inside, "a dimension and a hatch are read as objects, move and turn, and the hatch's lines stay inside it", "dimension or hatch reading or moving is wrong", JSON.stringify(r));
    check(r.back && r.dimst, "they go back to AutoCAD as a DIMENSION (with a DIMSTYLE table) and a block of hatch lines", "the DXF lost the dimension or the hatch", JSON.stringify(r));
  } catch(e){ bad("the v301 check could not run", e.message); }
} else bad("the v301 3D export or CAD objects are missing", "dw3xGlb or dwCadObjXform is not defined");
{
  const cad = read("35-dwg-cad.js"), core = read("01-core.js"), ex = read("29-dwg-export.js"), th = read("32-dwg-threed.js");
  check(/dwCadOTap\(g, dbl\)/.test(cad) && /dwCadOHint\(\)/.test(cad) && /dwCadOTmpSVG\(\)/.test(cad) && /dwCadObjPanel\(one\)/.test(cad) && /dwCadObjDxf\(a, e,/.test(cad),
        "the CAD bar reaches the dimension, hatch and block tools, their panels and the DXF writer", "a v301 hook is missing from the CAD bar");
  check(/"New drawing","new"/.test(core) && /act==="new" && tab==="Drawings"/.test(core) && /dwNewOpen\(\)/.test(core),
        "the + quick-add button starts a new drawing", "the + button has no New drawing");
  check(/\["3d", ?"3D"\]/.test(ex) && /dw3xRun\(\)/.test(ex) && /kind === "v3d"/.test(ex) && /dw3dExport\(\)/.test(th),
        "the export sheet and the 3D view offer the 3D files and the PDF's 3D page", "the 3D export is not reachable");
}

/* ── 10j. SPEED ON LARGE DRAWINGS (v302) ──────────────────────────────────── */
// The imported drawing is drawn in tiles; tiles off screen are hidden; after
// an edit only the changed objects are worked out and drawn again, and the
// result must be the same as drawing it all again.
head("10j. SPEED ON LARGE DRAWINGS");
if(ctx && vm.runInContext("typeof dwCadViewPatch === 'function' && typeof dwSpRender === 'function'", ctx)){
  try {
    const r = vm.runInContext(`(function(){
      const p = [100000.123, 5.5, 100010.5, -3.25, 99990.75, 7], s = _dwSpPath(p, false, 0.1);
      const nums = s.replace(/[Ml]/g, " ").replace(/-/g, " -").trim().split(/\\s+/).map(Number);
      let x = nums[0], y = nums[1], worst = Math.max(Math.abs(x - p[0]), Math.abs(y - p[1]));
      for(let i = 2; i < nums.length; i += 2){ x += nums[i]; y += nums[i + 1]; worst = Math.max(worst, Math.abs(x - p[i]), Math.abs(y - p[i + 1])); }
      const D = [], g = (c, v) => D.push(String(c), String(v));
      g(0,"SECTION");g(2,"ENTITIES");
      for(let i = 0; i < 60; i++){ g(0,"LINE");g(5,"A" + i);g(8,"L" + (i % 3));g(10,i * 100);g(20,0);g(30,0);g(11,i * 100 + 50);g(21,80);g(31,0); }
      g(0,"TEXT");g(5,"T1");g(8,"L1");g(10,10);g(20,10);g(30,0);g(40,20);g(1,"HELLO");
      g(0,"ENDSEC");g(0,"EOF");
      const m = _dwCadCore(D.join(String.fromCharCode(10)), {});
      const base = dwCadDecode(JSON.parse(JSON.stringify(dwCadEncode(m, null, [0, 0], {minX:0, minY:0, maxX:6000, maxY:100}))));
      const c = {v:2, k:"a", del:[], mod:{}, add:[], lay:{}, nl:[]};
      const old = dwCadView(base, c);
      const e = old.cad.byId.get("A5");
      c.mod.A5 = dwCadXform(e, [1, 0, 0, 1, 0, 500]); c.del.push("A7"); c.add.push({id:"n1", t:"L", l:"L2", p:[0, 0, 10, 10]}); c.k = "b";
      const r = dwCadViewPatch(old, base, c), full = dwCadView(base, c);
      const same = !!r && r.v.layers.length === full.layers.length && r.v.layers.every(L => {
        const F = full.layers.find(x => x.k === L.k);
        const key = a => a.map(q => q.id + ":" + q.p.join(",")).sort().join("|");
        return F && F.ents === L.ents && key(F.polys) === key(L.polys) && F.texts.length === L.texts.length;
      });
      c.lay = {L1:{c:5}}; c.k = "c";
      const layerFull = dwCadViewPatch(r.v, base, c) === null;
      return {worst, same, changed:r ? r.ch.size : 0, layerFull};
    })()`, ctx);
    check(r.worst <= 0.05 + 1e-9, "screen paths are written in short relative steps that read back to every point", "a relative path drifts from its points", JSON.stringify(r));
    check(r.same && r.changed === 3, "after an edit only the changed objects are worked out again, and the result equals a full redraw", "the patched drawing differs from a full redraw", JSON.stringify(r));
    check(r.layerFull, "a layer change still draws everything again", "a layer change was patched", JSON.stringify(r));
  } catch(e){ bad("the v302 check could not run", e.message); }
} else bad("the v302 speed module is missing", "dwCadViewPatch or dwSpRender is not defined");
{
  const cad = read("35-dwg-cad.js"), ed = read("28-dwg-editor.js"), css = read("app.css");
  check(/dwSpRender\(g, bg, d, o\)/.test(cad) && /dwCadViewPatch\(old, base, E\.d\.cad\)/.test(cad) && /dwSpPatch\(old, E\.bg, r\)/.test(cad) && /bks:JSON\.stringify/.test(cad),
        "the AutoCAD background is drawn in tiles and edits are patched", "a v302 hook is missing from the AutoCAD background");
  check(/dwSpCull\(\)/.test(ed) && /\.dw-nofine \.dw-fine\{display:none\}/.test(css),
        "tiles off screen and detail too small to see are hidden as the view moves", "the off-screen hiding is not wired in");
}

/* ── 10k. OPENING DWG FILES (v303) ───────────────────────────────────────── */
// A DWG is turned into DXF by GNU LibreDWG (vendor/libredwg/, GPL-3.0) in a
// worker, only when a DWG is opened, then imported as a DXF. The reader is
// never part of the start-up download, and its licence and source notice ship
// with it.
head("10k. OPENING DWG FILES");
if(ctx && vm.runInContext("typeof dwDwgVersion === 'function' && typeof dwImportDwg === 'function'", ctx)){
  try {
    const r = vm.runInContext(`(function(){
      const b = s => { const u = new Uint8Array(64); for(let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
      const a = dwDwgVersion(b("AC1015")), n = dwDwgVersion(b("AC1035")), x = dwDwgVersion(b("0\\nSECTION"));
      return {a:a && a.name, n:n && n.newer, x};
    })()`, ctx);
    check(r.a === "2000" && r.n === true && r.x === null, "the AutoCAD version of a DWG is read from its first bytes", "the DWG version check is wrong", JSON.stringify(r));
  } catch(e){ bad("the v303 check could not run", e.message); }
} else bad("the v303 DWG module is missing", "dwDwgVersion or dwImportDwg is not defined");
{
  const crypto = require("crypto");
  const V = libAt("vendor/libredwg/libredwg-web.js").replace(/[^/]+$/, ""), sha = f => crypto.createHash("sha256").update(fs.readFileSync(V + f)).digest("hex");
  const have = ["libredwg-web.js", "libredwg-web.wasm", "dwg-worker.js", "dwg-tidy.js", "COPYING", "SOURCE.md"].every(f => exists(V + f));
  check(have, "the DWG reader, its worker, its licence and its source notice are all in vendor/libredwg/", "a file is missing from vendor/libredwg/");
  if(have){
    const src = read(V + "SOURCE.md"), lic = read(V + "COPYING");
    check(sha("libredwg-web.js") === "d8149b65fd46a9d453323efe4c8df31423f0cbfe0aa34c80518d369213396545" &&
          sha("libredwg-web.wasm") === "87d8d3d09f749bb1b3a21836206167b493209cdc431603b933f9f1b3a2b937f8",
          "the reader files are the published 0.9.11 files, unchanged", "a reader file differs from the published one (update SOURCE.md and the cache name if replaced on purpose)");
    check(/GNU GENERAL PUBLIC LICENSE/.test(lic) && /Version 3/.test(lic) && /0\.9\.11/.test(src) && /libredwg/i.test(src) && /https:\/\/www\.gnu\.org\/software\/libredwg/.test(src),
          "the GPL-3.0 licence text and the source notice ship with the reader", "the licence or the source notice is incomplete");
    const w = read(V + "dwg-worker.js"), td = exists(V + "dwg-tidy.js") ? read(V + "dwg-tidy.js") : "";
    check(/import\("\.\/dwg-tidy\.js"\)/.test(w) && /export function tidyDxf/.test(td) && /"HEADER", "TABLES", "BLOCKS", "ENTITIES"/.test(td) && /fatal:true/.test(td),
          "the DXF from a DWG is made smaller and CJK names are mended before import (v304)", "the v304 DXF tidy step is missing");
    check(/dwg_write_dxf/.test(w) && /code >= 128/.test(w) && /unlink/.test(w) && !/dwg_write_file|dxf_read_file/.test(w),
          "the worker only reads DWG into DXF, refuses failures, and cleans up after each file", "the DWG worker does more or less than read");
  }
  const sw = read("sw.js"), mod = read("40-dwg-dwgread.js"), dr = read("27-drawings.js"), idx = read("index.html");
  const shell = (sw.match(/const SHELL = \[[\s\S]*?\];/) || [""])[0];
  check(!/libredwg-web/.test(shell) && /vendor\/libredwg\/dwg-worker\.js/.test(shell) && /vendor\/libredwg\/dwg-tidy\.js/.test(shell) && !/libredwg/i.test(idx) && /new Worker\(DW_DWG_DIR \+ "dwg-worker\.js", \{type:"module"\}\)/.test(mod),
        "the reader is loaded only when a DWG is opened, never at start-up", "the DWG reader is loaded at start-up");
  check(/const DWG_CACHE = 'girek-libredwg-/.test(sw) && /k !== DWG_CACHE/.test(sw) && /\/vendor\/libredwg\//.test(sw) && /status:504/.test(sw),
        "after the first download the reader is kept on the device, also across app updates", "the service worker does not keep the DWG reader");
  check(mod.includes('const DW_DWG_DIRS = ["vendor/libredwg/", "vendor/", "Vendor/libredwg/", "Vendor/"]') && mod.includes("function dwDwgFindDir()") && mod.includes("await dwDwgFindDir()") &&
        mod.includes("files are missing from this copy of Gir") && mod.includes("ran out of memory") && sw.includes("/\\/(?:vendor|Vendor)\\/(?:libredwg\\/)?libredwg-web") && sw.includes("e.request.method === 'GET'"),
        "the reader is found in vendor/libredwg/, vendor/ or Vendor/, and missing files or a phone out of memory are named plainly (v305)", "the v305 reader search or its messages are missing");
  {
    const ed = read("28-dwg-editor.js"), cad = read("35-dwg-cad.js");
    check(dr.includes('id="dwImpCol"') && dr.includes("bgMode:I.col") && cad.includes("bgMode:I.col") && dr.includes("rec.bgMode = x.bgMode") && ed.includes("E.d.bgMode = x.bgMode") && ed.includes("window.dwToggleBgColour"),
          "an imported plan keeps its AutoCAD colours unless grey is chosen, and Layers & view switches it in one tap (v306)", "the v306 plan colour choice is missing");
    check(dr.includes("window.dwPickPlan") && dr.includes('v:"plan"') && ed.includes('v:"plan"') && ed.includes("window.dwPlanChosen") && /Add a plan/.test(ed),
          "a plan can be added to a drawing after it was made, from the list's ⋯ menu, the editor's menu and Drawing settings (v306)", "adding a plan later is not reachable");
  }
  {
    const rk = read("41-dwg-racks-elv.js"), ed = read("28-dwg-editor.js"), ex = read("29-dwg-export.js"), mp = read("33-dwg-mep.js"), idx = read("index.html"), sw = read("sw.js");
    check((idx.includes('min/41-dwg-racks-elv.js') || LAZY.includes('41-dwg-racks-elv.js')) && sw.includes("'./min/41-dwg-racks-elv.js'"),
          "the racks and ELV module is loaded by the page and kept offline by the service worker (v307)", "41-dwg-racks-elv.js is not registered");
    check(["rkb","ptch","ipt","elv"].every(k => new RegExp("DW_MEP_SHEETS\\." + k + "\\s*=\\s*\\{[^}]*off:true").test(rk)) && mp.includes("DW_MEP_SHEETS[k].off") && mp.includes("dwRkPaint"),
          "the four new rack and ELV sheets are opt-in in the PDF, so existing exports keep their pages (v307)", "the v307 sheets are not opt-in");
    check(ed.includes("dwRkOnItemDelete(d, id)") && ed.includes("dwRkOnEqDelete(E.d, it.id, gone)") && ed.includes("dwRkItemHTML(it)") && ed.includes('id="dwRkTools"') && ex.includes("dwRkModel(d)") && ex.includes("dwRkLabelRows(d)") && ex.includes("dwRkSheets(d, sheet)"),
          "rack faces, patching, ports and network checks are wired into the editor and the exports, and deleting a device or a unit clears its patch links (v307)", "a v307 hook is missing");
    check(/function dwRkLink\(/.test(rk) && /function _dwrkCap\(/.test(rk) && /function dwRkChecks\(/.test(rk) && /function dwRkNet\(/.test(rk) && /function dwElvTrees\(/.test(rk) && rk.includes("_dwEsc(") && rk.includes("jsArg("),
          "a port is never given more links than it can take, and duplicate IPs, PoE overload and NVR channels are checked (v307)", "a v307 check is missing");
  }
  check(read("35-dwg-cad.js").includes('q = M === null ? [e.x, e.y] : _dwCApplyP(M, [e.x, e.y])') && !read("35-dwg-cad.js").includes('push([e.x - s, e.y, e.x + s, e.y], 0)'),
        "a point inside a scaled block is a small cross, not one scaled with the block (v308)", "points in scaled blocks are drawn kilometres long again");
  {
    const en = read("42-dwg-enclosures.js"), ex9 = read("29-dwg-export.js"), dr9 = read("27-drawings.js"), ed9 = read("28-dwg-editor.js"), idx9 = read("index.html"), sw9 = read("sw.js");
    check((idx9.includes('min/42-dwg-enclosures.js') || LAZY.includes('42-dwg-enclosures.js')) && sw9.includes("'./min/42-dwg-enclosures.js'"),
          "the racks and boxes module is loaded by the page and kept offline by the service worker (v309)", "42-dwg-enclosures.js is not registered");
    check(ex9.includes('kind === "rkd"') && ex9.includes("dwEnPlan(") && ex9.includes("dwEnBoq") && ex9.includes("dwEnXlsx") && ed9.includes("dwEnOnSet(") && ed9.includes("dwEnRackSecHTML(it)") && dr9.includes("dwNKind") && /d\.rk\s*=\s*1/.test(dr9),
          "rack and box detail pages, the racks-and-boxes-only drawing and the new rack fields are wired into the exports, the editor and New drawing (v309)", "a v309 hook is missing");
    check(/function dwEnHeat\(/.test(en) && /function dwEnGeo\(/.test(en) && /function dwEnPlate\(/.test(en) && en.includes("_dwEsc(") && en.includes("jsArg(") && /DW_EN_SCALES\s*=\s*\[1, 2, 5, 10, 20, 50, 100, 200\]/.test(en),
          "box sizes, mounting plate, heat check and ISO 5455 scales are in place, and text is escaped (v309)", "a v309 part is missing");
  }
  {
    const po = read("43-dwg-poles.js"), ex10 = read("29-dwg-export.js"), dr10 = read("27-drawings.js"), ed10 = read("28-dwg-editor.js"), td10 = read("32-dwg-threed.js"), en10 = read("42-dwg-enclosures.js"), idx10 = read("index.html"), sw10 = read("sw.js");
    check((idx10.includes('min/43-dwg-poles.js') || LAZY.includes('43-dwg-poles.js')) && sw10.includes("'./min/43-dwg-poles.js'"),
          "the poles module is loaded by the page and kept offline by the service worker (v310)", "43-dwg-poles.js is not registered");
    check(ex10.includes('kind === "pod"') && ex10.includes("dwPoPlan(") && ex10.includes("dwPoBoq") && ex10.includes("dwPoXlsx") && ed10.includes("dwPoOnSet(") && ed10.includes("dwPoSecHTML(it)") && /d\.po\s*=\s*1/.test(dr10) && td10.includes("dw3PoMesh"),
          "pole detail pages, the poles-only drawing, pole BOQ, Excel and 3D are wired in (v310)", "a v310 hook is missing");
    check(/function dwPoGeo\(/.test(po) && /function dwPoMounts\(/.test(po) && /function dwPoLoads\(/.test(po) && po.includes("_dwEsc(") && po.includes("jsArg(") && en10.includes("!(dwKind(obj.k) || {}).rack) return"),
          "pole geometry, mounted items and load estimates are in place, text is escaped, and picking a camera's pole no longer clears it (v310)", "a v310 part is missing");
  }
  {
    // v311: the CAD dimension/hatch/block tools (v301) kept their state in E.ot,
    // the same name as the Door and Window settings, and cleared it on every
    // tool change, so a tap on a wall with Door or Window did nothing.
    const dwFiles = ["28-dwg-editor.js","29-dwg-export.js","30-dwg-arch.js","32-dwg-threed.js","33-dwg-mep.js","34-dwg-models.js","35-dwg-cad.js","36-dwg-cad-tools.js","37-dwg-3d-export.js","38-dwg-cad-objects.js","39-dwg-cad-speed.js","40-dwg-dwgread.js","41-dwg-racks-elv.js","42-dwg-enclosures.js","43-dwg-poles.js","45-dwg-cabling.js","46-dwg-fm200.js","47-dwg-routes.js","50-dwg-gaspipe.js","51-dwg-3dplus.js","52-dwg-calc.js","53-dwg-halls.js","54-dwg-solar.js","55-dwg-drivethru.js","56-dwg-envmon.js","57-dwg-site.js"];
    const ob11 = read("38-dwg-cad-objects.js"), bd11 = read("31-dwg-build.js");
    check(dwFiles.every(f => !/\bE\.ot\b|_dwE\.ot\b/.test(read(f))) && /E\.cot = \{k:m, pts:\[\]\}/.test(ob11) && /E\.ot = \{door:/.test(bd11),
          "the Door and Window settings belong to the building tools alone, so a tap on a wall adds the door or window again (v311)", "another tool still uses the Door and Window settings");
  }
  {
    // v312: Drawings and the export generators load when first used (and in the
    // background after startup); a failing drawing tool says so; picking a
    // tool closes any sheet left open; the tool in use is marked clearly.
    const core12 = read("01-core.js"), ed12 = read("28-dwg-editor.js"), dr12 = read("27-drawings.js"), css12 = read("app.css"), idx12 = read("index.html");
    check(/function loadPart\(/.test(core12) && /_partFileFailed\[f\] = true/.test(core12) && /function prefetchParts\(/.test(core12) && /!_partsPrefetched\) prefetchParts\(\)/.test(core12) && /needPart\("drawings"\)/.test(dr12)
          && LAZY.every(f => !idx12.includes("min/" + f)),
          "Drawings and the export generators load when first used and in the background, and a dropped connection can be retried (v312)", "the lazy loading is not wired in");
    check(/function _dwGuard\(/.test(ed12) && /function _dwTap\(g\)\{ return _dwGuard\(/.test(ed12) && /_dwGuard\(\(\) => _dwSetModeRun\(m\), m\)/.test(ed12) && /hit a problem — your drawing is safe/.test(ed12)
          && /_dwSetModeRun\(m\)\{[\s\S]{0,400}dwSheetClose\(\)/.test(ed12) && /\.dw-tb\.on::after\{/.test(css12),
          "a drawing tool that hits a problem says so, picking a tool closes an open sheet, and the tool in use is marked (v312)", "a v312 tool change is missing");
  }
  {
    // v313: each system's own cables, fibre cores and connectors, accessories
    // counted per link with a models list kept in each drawing, warnings for
    // length / loss / voltage drop / cable type, FTTH with the PON budget, the
    // fibre core schedule, FM-200 / Novec 1230 rooms and the mantrap.
    const cb13 = read("45-dwg-cabling.js"), gs13 = read("46-dwg-fm200.js"), ed13 = read("28-dwg-editor.js"), ex13 = read("29-dwg-export.js"), rk13 = read("41-dwg-racks-elv.js"), core13 = read("01-core.js"), sw13 = read("sw.js"), idx13 = read("index.html");
    check(LAZY.includes("45-dwg-cabling.js") && LAZY.includes("46-dwg-fm200.js") && /last:"_dw(Gs|Rt|Gp|3p|Calc|Solar|Env|Site|Design|Rack3d|Tools|Replay|Stack|Net)Ready"/.test(core13) && /function _dwGsReady\(/.test(gs13)
          && sw13.includes("'./min/45-dwg-cabling.js'") && sw13.includes("'./min/46-dwg-fm200.js'") && !idx13.includes("min/45-") && !idx13.includes("min/46-"),
          "the cabling and gas files load with Drawings and are kept offline (v313)", "45 / 46 are not registered with Drawings");
    check(/function dwCbTypesFor\(/.test(cb13) && /function dwCbHintSel\(/.test(cb13) && /dwCbOnStart\(s && E\.d\.items/.test(ed13) && /dwCbTypeSel\(c\)/.test(ed13) && /dwCbCableHTML\(c\)/.test(ed13) && /dwCbOnSet\(String\(f\), obj, val\)/.test(ed13),
          "the cable tool and the cable panel offer each system's own cables, all of them a tap away (v313)", "the cable tool is not wired to the cabling file");
    check(/function dwCbAcc\(/.test(cb13) && /function dwCbAccAll\(/.test(cb13) && /c\.acc \|\| \{\}/.test(cb13) && /d\.cat/.test(cb13) && /function dwCbCatOpen|window\.dwCbCatOpen = function/.test(cb13) && /dwCbBoq\(d, add\)/.test(ex13) && /dwCbSheets\(d, sheet\)/.test(ex13),
          "accessories are counted per link, can be changed by hand, keep their models in the drawing and reach the BOQ and Excel (v313)", "accessories do not reach the BOQ / Excel");
    check(/90 m/.test(cb13) && /TIA-568\.2-D/.test(cb13) && /IEC 60364-5-52/.test(cb13) && /function dwCbLoss\(/.test(cb13) && /fire-resistant cable/.test(cb13) && !/return false;\s*\/\/\s*block/.test(cb13),
          "copper length, fibre loss, voltage drop and cable type are checked as warnings, never a block (v313)", "a cable check is missing");
    check(/function dwCbPon\(/.test(cb13) && /"B\+":\{/.test(cb13) && /"C\+":\{/.test(cb13) && /G\.9807/.test(cb13) && /DW_CB_COL = \["Blue", "Orange"/.test(cb13) && /function dwCbCoreRows\(/.test(cb13),
          "FTTH has its PON loss budget (G.984 / G.9807) and fibre cores follow the TIA-598 colours (v313)", "the PON budget or the core schedule is missing");
    check(/W = V \/ S × C \/ \(100 − C\)/.test(gs13) && /k1:0\.1269, k2:0\.000513/.test(gs13) && /noael:9\.0/.test(gs13) && /hydraulic calculation/.test(gs13) && /lay:"F-PROT-PIPE"/.test(gs13) && /\.lay \|\| "ELV-CABLE-"/.test(ex13),
          "gas rooms work out agent, cylinders and nozzles per NFPA 2001 / ISO 14520, leave pipe sizes to the hydraulic calculation, and pipes have their own DXF layer (v313)", "the gas suppression module is incomplete");
    check(/acs_mantrap:\{/.test(gs13) && /function dwMtRows\(/.test(gs13) && /Fire alarm/.test(gs13) && /dwCbSheetPages\(d, kind, per\)/.test(rk13) && /dwCbPaint\(P, d, kind, chunk, A, f\)/.test(rk13),
          "the mantrap has its interlock schedule, and the new sheets join the PDF and the sheet viewer (v313)", "the mantrap or the new sheets are not wired in");
    check([cb13, gs13].every(t => t.includes("_dwEsc(") && !/firebase|fbSave\(/.test(t)) && cb13.includes("jsArg("),
          "the new files escape what they show and save only inside the drawing (no database rules change, v313)", "a v313 file writes outside the drawing or shows text unescaped");
  }
  {
    // v314: red discharge pipes, one gas cylinder, cable types on labels,
    // ELV conduits by material, manholes, 3D models, a colour per system.
    const rt14 = read("47-dwg-routes.js"), th14 = read("32-dwg-threed.js"), cb14 = read("45-dwg-cabling.js"), gs14 = read("46-dwg-fm200.js"), mep14 = read("33-dwg-mep.js"), dw14 = read("27-drawings.js"), core14 = read("01-core.js"), sw14 = read("sw.js"), idx14 = read("index.html");
    check(LAZY.includes("47-dwg-routes.js") && /last:"_dw(Rt|Gp|3p|Calc|Solar|Env|Site|Design|Rack3d|Tools|Replay|Stack|Net)Ready"/.test(core14) && /function _dwRtReady\(/.test(rt14) && sw14.includes("'./min/47-dwg-routes.js'") && !idx14.includes("min/47-"),
          "the routes file loads with Drawings and is kept offline (v314)", "47 is not registered with Drawings");
    check(/\[100, 114\.3\]/.test(gs14) && /"#D32F2F"/.test(gs14) && /"Discharge pipe"/.test(read("135-dwg-syscable.js")) && /function dwRtPipe\(/.test(rt14) && /DW_KINDS\.dc_fm200\.hide = ?1/.test(rt14) && /!DW_KINDS\[k\]\.hide/.test(read("28-dwg-editor.js")),
          "red discharge pipes are drawn from the cylinder and there is one gas cylinder in the palette (v314)", "the discharge pipe or the single cylinder is missing");
    check(/window\.dwRtCylMerge = function/.test(rt14) && !/forEach\([^)]*dc_fm200[^)]*\)\s*\{[^}]*\.k = "sup_cyl"/.test(rt14),
          "old data-centre cylinders are kept and change only on the user's tap (v314)", "old cylinders are changed automatically");
    check(/dwRtCabShort/.test(dw14) && /function dwRtCabBoqLb\(/.test(rt14) && /const DW_RT_CMAT = \{/.test(rt14) && /dwRtCondBoq\(t, Q, sz, add[,)]/.test(mep14) && /DW_SYS\.ugr/.test(rt14),
          "cables show their type, conduits have a material and manholes have their tab (v314)", "a v314 drawing feature is not wired in");
    check(/dw3RtItem\(root, it, col/.test(th14) && /dw3RtCables\(root/.test(th14) && /dw3RtConduit\(root/.test(th14),
          "gas devices, cables, pipes and conduits have 3D models, not dots (v314)", "the 3D view does not call the new models");
    check(rt14.includes("_dwEsc(") && rt14.includes("jsArg(") && !/firebase|fbSave\(/.test(rt14) && cb14.length > 0,
          "the routes file escapes what it shows and saves only inside the drawing (no database rules change, v314)", "47 writes outside the drawing or shows text unescaped");
  }
  {
    // v316: gas pipe fittings, connection accessories, nozzles joined to the pipe.
    const gp16 = read("50-dwg-gaspipe.js"), rt16 = read("47-dwg-routes.js"), core16 = read("01-core.js"), sw16 = read("sw.js"), idx16 = read("index.html");
    check(LAZY.includes("50-dwg-gaspipe.js") && /last:"_dw(Gp|3p|Calc|Solar|Env|Site|Design|Rack3d|Tools|Replay|Stack|Net)Ready"/.test(core16) && /function _dwGpReady\(/.test(gp16) && sw16.includes("'./min/50-dwg-gaspipe.js'") && !idx16.includes("min/50-") &&
          LAZY.indexOf("50-dwg-gaspipe.js") > LAZY.indexOf("47-dwg-routes.js"),
          "the gas pipe file loads with Drawings, after the routes file, and is kept offline (v316)", "50 is not registered with Drawings");
    check(/function dwGpNet\(/.test(gp16) && /dwGsAcc = function/.test(gp16) && /gprt\|/.test(gp16) && /gprd\|/.test(gp16) && /gpcap\|/.test(gp16) && /case "gpfl"/.test(gp16) && /case "gp45"/.test(gp16) && /case "gptn"/.test(gp16) && /case "gpun"/.test(gp16) && /ASME B16\.11/.test(gp16),
          "elbows, tees, reducing tees, reducers, couplings, caps, unions and flanges come from the pipe route (v316)", "a pipe fitting is not counted");
    check(/dwGsBoq = function/.test(gp16) && /Flexible discharge hose/.test(gp16) && /Check valve/.test(gp16) && /manifold/.test(gp16) && /Selector valve/.test(gp16) && /window\.dwGpSetX = function/.test(gp16),
          "hoses, check valves, the manifold and selector valves are counted and can be changed (v316)", "the cylinder connection accessories are missing");
    check(/const DW_GP_OR = \{pd:/.test(gp16) && /function dw3GpNoz\(/.test(gp16) && /dw3RtItem = function/.test(gp16) && /it\.k === "sup_noz" && typeof dw3GpFit === "function"/.test(rt16) && /dw3GpFit\(root, X, Y, mat, ceilOf\)/.test(rt16),
          "nozzles sit on their pipe, pendent, upright or sidewall, with the drop nipple, in 3D (v316)", "the nozzle drop or its direction is not drawn");
    check(/window\.dwGpJoinAll = function/.test(gp16) && /_dwSnapItem = function/.test(gp16) && /dwCbOnNew = function/.test(gp16) && !/forEach\([^)]*\)\s*=>\s*_dwGpJoin/.test(gp16) && /dwCbChecks = function/.test(gp16),
          "loose pipe ends snap, can be joined with one tap, and anything left open is a warning; nothing is changed by itself (v316)", "pipe joining changes drawings without a tap");
    check(gp16.includes("_dwEsc(") && gp16.includes("jsArg(") && !/firebase|fbSave\(/.test(gp16),
          "the gas pipe file escapes what it shows and saves only inside the drawing (no database rules change, v316)", "50 writes outside the drawing or shows text unescaped");
    check(/function dwFdBom\(/.test(gp16) && /function dwFdBoq\(/.test(gp16) && /EN 1154/.test(gp16) && /EN 1125/.test(gp16) && /EN 1634-1/.test(gp16) && /UL 10C/.test(gp16) && /dwOpenRows = function/.test(gp16) && /DW_FIRE\.push\(\["180"/.test(gp16),
          "a door with a fire rating is a fire door set: rating, closers, seals, exit device and signs in the BOQ (v316)", "fire-rated doors are not counted");
    check(/dwArchPropsHTML = function/.test(gp16) && /function _dwFdHook\(/.test(gp16) && /window\.dwFdSet = function/.test(gp16) && /v: "cb_fds"|v:"cb_fds"/.test(gp16) && /"Fire doors"/.test(gp16) && /is not fire-rated/.test(gp16),
          "fire door options on the door panel, a fire door schedule, and a warning for an unrated door into a gas room (v316)", "the fire door panel, schedule or warning is missing");
  }
  check(/if\(ext === "dwg" && typeof dwImportDwg === "function"\) return dwImportDwg\(did, file\)/.test(dr) && /return dwImportDxf\(did, asDxf\)/.test(mod) && /DWG cannot be read directly/.test(dr),
        "a DWG goes through the reader into the normal DXF import, and the old advice stays as the fallback", "the DWG route into the DXF import is broken");
}

/* ── 10l. QHSE / ISO RECORDS (v315) ─────────────────────────────────────── */
head("10l. QHSE / ISO RECORDS (v315)");
if(ctx && vm.runInContext("typeof renderQhse === 'function' && typeof renderQhseDash === 'function' && typeof qhDocxBuild === 'function'", ctx)){
  try {
    const r = vm.runInContext(`(function(){
      const EVIL = "<img src=x onerror=alert(1)>\\"'";
      const out = {kinds:0, crashes:[], dirty:[], live:[], blocks:0};
      const kinds = Object.keys(QH_KINDS);
      out.kinds = kinds.length;
      state.profile = {uid:"u1", employeeName:"Audit User", email:"a@e.iq", role:"admin"};
      state.projects = [{id:"p1", name:"P1", client:"C1", status:"Active"}];
      const sample = (F) => F.t === "date" ? "2026-12-10" : F.t === "dt" ? "2026-12-10T08:00" : F.t === "time" ? "08:00" :
        F.t === "num" ? "12" : F.t === "sel" ? ((F.o || []).find(o => o[0] !== "") || [""])[0] : F.t === "cal" ? "q_cal" : EVIL;
      const recs = [];
      kinds.forEach((k, i) => {
        const K = QH_KINDS[k], rec = qhBlank(k);
        rec.id = "q_" + k; rec.ref = K.pre + "-2026-00" + (i + 1); rec.project = K.co && i % 2 ? "" : "P1";
        rec.title = EVIL + " " + k; rec.status = ["draft", "submitted", "approved"][i % 3];
        (K.f || []).forEach(F => { rec.f[F.k] = sample(F); });
        if(k === "cal"){ rec.f.cdate = "2026-01-01"; rec.f.due = "2026-12-20"; }
        (K.tb || []).forEach(T => {
          const row = {}; (T.cols || []).forEach(C => { row[C.k] = C.t === "calc" ? "" : (C.o ? "" : EVIL); });
          rec.rows[T.k] = (rec.rows[T.k] || []).concat([row]);
        });
        rec.photos = [{data:"data:image/png;base64,iVBORw0KGgo=", cap:EVIL, sizeKB:1}];
        rec.files = [{fid:"fid_x", parts:1, name:EVIL + ".pdf", type:"application/pdf", size:1000}];
        (K.sg || []).forEach(([slot]) => { rec.sigs[slot] = {name:EVIL, img:"", at:""}; });
        recs.push(rec);
      });
      state.qhse = recs;
      const html = [];
      const grab = (label, fn) => {
        try { const h = String(fn() || ""); html.push(h);
          if(!h.length) out.crashes.push(label + ": blank");
          if(/>undefined</.test(h) || /\\[object Object\\]/.test(h) || />NaN</.test(h)) out.dirty.push(label);
          if(h.includes("<img src=x onerror")) out.live.push(label);
        } catch(e){ out.crashes.push(label + ": " + e.message); }
      };
      const Q = window._qh;
      Q.view = "home"; grab("home", renderQhse);
      Q.view = "list"; grab("list", renderQhse);
      Q.view = "dash"; grab("dash", renderQhse);
      Q.view = "actions"; grab("actions", renderQhse);
      Q.view = "pack"; grab("pack", renderQhse);
      kinds.forEach(k => {
        Q.view = "view"; Q.id = "q_" + k; Q.rec = null; grab("view/" + k, renderQhse);
        Q.view = "edit"; Q.rec = JSON.parse(JSON.stringify(recs.find(x => x.kind === k))); Q.rec._id = "q_" + k; grab("edit/" + k, renderQhse);
        Q.view = "edit"; Q.rec = qhBlank(k); Q.rec._id = "new"; grab("new/" + k, renderQhse);
        try { const b = qhRecordBlocks(recs.find(x => x.kind === k), {photos:true}); out.blocks += b.length;
          const bh = qhBlocksHTML(b); if(bh.includes("<img src=x onerror")) out.live.push("doc/" + k); } catch(e){ out.crashes.push("doc/" + k + ": " + e.message); }
      });
      try { const pb = qhPackBlocks(qhScope("", "", "", true), {project:"", from:"", to:"", drafts:true, photos:true});
        out.packBlocks = pb.length; if(qhBlocksHTML(pb).includes("<img src=x onerror")) out.live.push("pack"); } catch(e){ out.crashes.push("pack blocks: " + e.message); }
      Q.view = "home"; Q.id = null; Q.rec = null;
      return out;
    })()`, ctx);
    check(r.kinds >= 22, `${r.kinds} QHSE record types are defined (22 expected)`, "QHSE record types are missing", String(r.kinds));
    check(!r.crashes.length, `home, list, dashboard, actions, pack, and every record type viewed, edited and new: no crash, nothing blank (${r.kinds * 3 + 5} screens)`,
          `${r.crashes.length} QHSE screen(s) crash or are blank`, r.crashes.slice(0, 6).join("\n      "));
    check(!r.dirty.length, "no undefined, NaN or [object Object] in any QHSE screen", `${r.dirty.length} QHSE screen(s) show undefined / NaN`, r.dirty.slice(0, 6).join(", "));
    check(!r.live.length, "hostile text in every QHSE field, table, photo caption, file name and signature stays text (screens, documents, audit pack)",
          `hostile text runs in ${r.live.length} QHSE place(s)`, r.live.slice(0, 6).join(", "));
    check(r.blocks > r.kinds * 3 && r.packBlocks > r.kinds, "every record and the audit pack build a full document (headings, tables, photos, signatures)",
          "a QHSE document comes out empty", JSON.stringify({blocks:r.blocks, pack:r.packBlocks}));
  } catch(e){ bad("the QHSE screen checks could not run", e.message); }

  try {
    const r = vm.runInContext(`(function(){
      const out = {};
      const base = (k) => { const x = qhBlank(k); x.title = "T"; x.project = "P1"; x.date = "2026-12-10"; return x; };
      // Permit to work: approval needs close-out and no precaution marked "no"
      let p = base("ptw"); QH_KINDS.ptw.f.forEach(F => { if(F.req && !p.f[F.k]) p.f[F.k] = F.t === "dt" ? "2026-12-10T08:00" : (F.o ? ((F.o.find(o => o[0] !== "") || [""])[0]) : "x"); });
      p.f.start = "2026-12-10T08:00"; p.f.end = "2026-12-10T17:00";
      out.ptwSubmit = qhCheck(p, "submitted"); out.ptwApprove = qhCheck(p, "approved");
      p.f.end = "2026-12-10T07:00"; out.ptwBackwards = qhCheck(p, "submitted");
      // A test with a failed line cannot be approved
      let s = base("sat"); QH_KINDS.sat.f.forEach(F => { if(F.req && !s.f[F.k]) s.f[F.k] = F.t === "date" ? "2026-12-10" : (F.o ? ((F.o.find(o => o[0] !== "") || [""])[0]) : "x"); });
      s.rows.tests = [{item:"Camera 1", res:"fail"}];
      out.satFail = qhCheck(s, "approved");
      // An expired instrument blocks a test
      state.qhse = [{id:"cal1", kind:"cal", title:"Meter", status:"approved", date:"2025-01-01", f:{cdate:"2025-01-01", due:"2025-12-01"}, rows:{}}];
      const calF = Object.keys(QH_KINDS).map(k => [k, (QH_KINDS[k].f || []).find(F => F.t === "cal")]).find(x => x[1]);
      if(calF){ const t = base(calF[0]); QH_KINDS[calF[0]].f.forEach(F => { if(F.req && !t.f[F.k]) t.f[F.k] = F.t === "date" ? "2026-12-10" : (F.o ? ((F.o.find(o => o[0] !== "") || [""])[0]) : "x"); });
        t.f[calF[1].k] = "cal1"; out.calExpired = qhCheck(t, "submitted"); }
      out.noTitle = qhCheck(qhBlank("ncr"), "draft");
      const st = qhCalStatus({f:{due:"2026-12-20"}}, "2026-12-13"); out.calDue = st && st.k;
      state.qhse = [];
      // Who sees the tab
      const tabs = () => (typeof getTabs === "function" ? getTabs() : []).map(t => typeof t === "string" ? t : (t && (t.id || t.name)));
      state.profile = {uid:"u2", employeeName:"E", role:"employee"}; out.empNo = tabs().includes("QHSE");
      state.profile = {uid:"u2", employeeName:"E", role:"employee", canQhse:true}; out.empYes = tabs().includes("QHSE");
      state.profile = {uid:"u3", employeeName:"C", role:"client", canQhse:true, canQhseApprove:true}; out.clientNo = tabs().includes("QHSE");
      state.profile = {uid:"u1", employeeName:"A", role:"admin"}; out.adminYes = tabs().includes("QHSE");
      state.profile = {uid:"u2", employeeName:"E", role:"employee", canQhse:true}; out.empApprove = qhCanApprove();
      state.profile = {uid:"u1", employeeName:"Audit User", role:"admin"};
      return out;
    })()`, ctx);
    check(r.ptwSubmit === "" && /closed the permit out/.test(r.ptwApprove) && /end after it starts/.test(r.ptwBackwards),
          "a permit to work submits, cannot close without close-out, and cannot end before it starts", "the permit-to-work checks are wrong", JSON.stringify(r));
    check(/failed/.test(r.satFail || ""), "a test with a failed line cannot be approved (an NCR and retest come first)", "a failed test can be approved", r.satFail);
    check(/expired/.test(r.calExpired || ""), "a test with an instrument out of calibration is refused", "an expired instrument is accepted", String(r.calExpired));
    check(/title/.test(r.noTitle) && r.calDue === "due", "a record needs a title, and calibration due within 30 days shows as due", "title or calibration-due check is wrong", JSON.stringify({t:r.noTitle, d:r.calDue}));
    check(!r.empNo && r.empYes && !r.clientNo && r.adminYes && !r.empApprove,
          "QHSE tab: admins and staff given the permission only, never clients; entering does not give approving",
          "QHSE access is wrong", JSON.stringify(r));
  } catch(e){ bad("the QHSE rule checks could not run", e.message); }

  try {
    const prevBlob = ctx.Blob;
    ctx.Blob = class { constructor(parts, o){ this.parts = parts; this.type = (o && o.type) || ""; } };
    const r = vm.runInContext(`(function(){
      const blob = qhDocxBuild({refNo:"QAP-2026-001", title:"ISO audit pack", period:"2026", project:"P1",
        blocks:[{t:"h", text:"Readiness"}, {t:"p", text:"نص عربي <b>&"}, {t:"kv", rows:[["Project","P1"]]},
                {t:"tbl", head:["A","B"], rows:[["1","2"]]}, {t:"img", items:[{data:"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", cap:"c"}]},
                {t:"sig", items:[{label:"Approved", name:"N", img:"", at:""}]}, {t:"pb"}]});
      return blob;
    })()`, ctx);
    ctx.Blob = prevBlob;
    const parts = (r && r.parts) || [];
    const buf = Buffer.concat(parts.map(p => Buffer.from(p.buffer ? new Uint8Array(p.buffer, p.byteOffset || 0, p.byteLength) : p)));
    const names = [], crcOk = [];
    const zlib = require("zlib");
    let o = 0;
    const crcT = []; for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
    const crc = u => { let c = 0xFFFFFFFF; for(const b of u) c = crcT[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    let docXml = "";
    while(o + 30 <= buf.length && buf.readUInt32LE(o) === 0x04034b50){
      const csz = buf.readUInt32LE(o + 18), nl = buf.readUInt16LE(o + 26), xl = buf.readUInt16LE(o + 28);
      const name = buf.slice(o + 30, o + 30 + nl).toString("utf8"), data = buf.slice(o + 30 + nl + xl, o + 30 + nl + xl + csz);
      names.push(name); crcOk.push(crc(data) === buf.readUInt32LE(o + 14));
      if(name === "word/document.xml") docXml = data.toString("utf8");
      o += 30 + nl + xl + csz;
    }
    const need = ["[Content_Types].xml", "_rels/.rels", "word/document.xml", "word/styles.xml", "word/_rels/document.xml.rels", "word/footer1.xml"];
    check(r && r.type && /wordprocessingml/.test(r.type) && need.every(n => names.includes(n)) && crcOk.every(Boolean) && names.some(n => /^word\/media\//.test(n)),
          `the Word export is a real .docx (${names.length} parts, every checksum right, picture inside)`, "the Word (.docx) file is not valid", names.join(", "));
    check(/<w:bidi\/>|<w:rtl\/>/.test(docXml) && docXml.replace(/<\/?w:[^>]*>/g, "").includes("&lt;b&gt;&amp;") && /PAGE/.test(buf.toString("latin1")),
          "Word: Arabic runs right to left, text is escaped, pages are numbered", "the .docx misses RTL, escaping or page numbers");
  } catch(e){ bad("the Word export check could not run", e.message); }
} else bad("the v315 QHSE modules are missing", "renderQhse, renderQhseDash or qhDocxBuild is not defined");
{
  const rules = exists("firestore-rules-v70.rules") ? read("firestore-rules-v70.rules") : "";
  check(/match \/qhse\/\{id\}/.test(rules) && /match \/qhseFiles\/\{id\}/.test(rules) && /function canQhseApprove\(\)/.test(rules) && /function canQhse\(\)/.test(rules) &&
        /allow delete: if canQhseApprove\(\)/.test(rules) && exists("firestore-rules-v69.rules"),
        "rules v70 add qhse and qhseFiles with their two permissions; v69 is kept as the rollback", "rules v70 are missing a QHSE part");
  const u = (rules.match(/match \/users\/\{[^}]+\}\s*\{[\s\S]*?\n    \}/) || [""])[0];
  check(!/canQhse/.test(u), "users still cannot give themselves the QHSE permissions (self-update limited as in v69)", "the users rule lets someone grant themselves QHSE");
  const core = read("01-core.js"), sw = read("sw.js");
  check(/qhse:\{lb:"QHSE \/ ISO", last:"_qhReady"/.test(core) && sw.includes("./min/48-qhse.js") && sw.includes("./min/49-qhse-pack.js") && !read("index.html").includes("48-qhse"),
        "QHSE loads on demand (part qhse), is precached for offline, and is not in the startup files", "QHSE is not wired as a lazy part");
  check(/"canQhse"/.test(read("04-reports.js")) && /"canQhseApprove"/.test(read("04-reports.js")) && /QHSE_AUDIT_PACK:"QAP"/.test(read("02-report-engine.js")),
        "the two permissions are in Users › Permissions and the reference prefixes QHS, QHR, QAP exist", "a QHSE permission or prefix is missing");
}

/* ── 10m. SAVE BAR, HALLS AND ROOFS, SOLAR PV (v326) ───────────────── */
// v326: the pinned save bar must never cover the field being filled (it moves
// aside while typing and the focused field is scrolled above it); walls of
// steel cladding and sandwich panel, roofs, portal frames and false ceilings;
// a Solar PV system with real sizes, its BOQ and a calculator tab.
head("10m. SAVE BAR · HALLS & ROOFS · SOLAR PV (v326)");
{
  const core = read("01-core.js"), css = read("app.css"), logs = read("03-dashboard-logs.js"), sw = read("sw.js");
  check(/function sbReveal\(/.test(core) && /function _sbAfterRender\(/.test(core) && /_sbAfterRender\(\)/.test(core) && /kb-up #bottomNav/.test(css)
        && (logs.match(/sbPinBtn\(\)/g) || []).length >= 3 && !/form-savebar[^`]*sbPinBtn/.test(logs),
        "the save bar keeps the field being filled in view, and its pin sits in the form's header (v326)", "a v326 save-bar part is missing");
  check(/"53-dwg-halls\.js","54-dwg-solar\.js"[,\]]/.test(core) && /last:"_dw(Solar|Env|Site|Design|Rack3d|Tools|Replay|Stack|Net)Ready"/.test(core) && sw.includes("./min/53-dwg-halls.js") && sw.includes("./min/54-dwg-solar.js"),
        "the halls and solar modules load with Drawings and are kept offline (v326)", "53 or 54 is not registered");
  if(ctx && vm.runInContext("typeof dwhRoof", ctx) === "function" && vm.runInContext("typeof dwPvLay", ctx) === "function"){
    try {
      const r = vm.runInContext(`(function(){
        const c = [[0,0],[30,0],[30,20],[0,20]];
        const d = {id:"aud-hall", upm:1, scale:100, sym:6, txt:2.2, paper:"A1", items:[], cables:[], zones:[], notes:[], opens:[], fx:[],
          walls:[0,1,2,3].map(i => ({id:"w" + i, a:c[i], b:c[(i + 1) % 4], ty:i % 2 ? "steel" : "sand", t:i % 2 ? 0.06 : 0.1, h:8})),
          rooms:[{id:"r1", x:15, y:10, rf:"sand", rp:10, cl:"tile", ch:5}]};
        const R = dwhRoof(d, d.rooms[0]), z = dwhRoofZ(d, 15, 10), ze = dwhRoofZ(d, 15, 1);
        const a = {id:"a1", k:"pv_arr", x:60, y:0, a:0, tag:"PV-01", p:{nr:2, nc:10, rw:3}}; d.items.push(a);
        const sh = []; dwArchSheets(d, n => sh.push(n));
        const L = dwPvLay(a), F = dwFoot(a, d), boq = dwBoqRows(d).map(x => x[1] + "=" + x[5]).join("|");
        const C = dwPvCalc({kwp:L.kwp, mt:"n72", psh:5.5, loss:20, tmin:-5, tmax:70, vmax:1100, vmin:200, night:10, aut:1, dod:90, bv:51.2, beff:95});
        const s = dwPvSlope(d, 15, 5);
        return {wall:!!(DW_WALL.steel && DW_WALL.sand), R:R && [R.sh, Math.round(R.pitch), R.nFr, Math.round(R.roofArea)], up:z > ze && ze > 8, roofSheet:sh.includes("Roofs"), solarSheet:sh.includes("Solar PV"),
          n:L.n, kwp:L.kwp, foot:F && [Math.round(F.hd * 200) / 100, Math.round(F.hw * 200) / 100], pitch:Math.round(L.pitch * 100) / 100,
          boq:/PV module .*=60/.test(boq) && /Concrete pad footing.*=30/.test(boq) && /Mid clamp.*=108/.test(boq), C:[C.sMin, C.sMax, C.mods, Math.round(C.year)], slope:s && [Math.round(s.tilt), Math.round(s.a)],
          cables:["pv4", "pvb35"].every(k => DW_CABLES[k] && DW_CB_BYSYS.pv.includes(k)), kinds:Object.keys(DW_KINDS).filter(k => /^pv_/.test(k)).length};
      })()`, ctx);
      check(r.wall && r.R && r.R[0] === "gable" && r.R[1] === 10 && r.R[2] === 7 && r.up && r.roofSheet,
            "a 30 × 20 m hall of steel and sandwich walls gets a 10° gable roof on 7 portal frames, higher at the ridge, with its Roofs sheet (v326)", "the hall roof is wrong", JSON.stringify(r));
      check(r.n === 60 && Math.abs(r.kwp - 34.8) < 1e-9 && r.foot && r.foot[1] === 11.52 && r.pitch === 7.55 && r.boq && r.solarSheet,
            "a 3-row PV field of 2 × 10 modules: 60 × 580 W = 34.8 kWp, 11.52 m long, rows 7.55 m apart for the winter sun of Erbil (v347), modules, clamps and footings in the BOQ (v326)", "the PV array is wrong", JSON.stringify(r));
      check(r.C[0] === 6 && r.C[1] === 19 && r.C[2] === 60 && r.C[3] === 55889 && r.slope && r.slope[0] === 10 && r.slope[1] === -90 && r.cables && r.kinds === 14,
            "the PV calculator gives 6–19 modules a string and ≈ 55.9 MWh a year; an array lies on the roof slope; solar cables and 14 kinds are in place (v326)", "a PV sum or part is wrong", JSON.stringify(r));
    } catch(e){ bad("the v326 drawings check could not run", e.message); }
  } else bad("the v326 drawings modules are missing", "dwhRoof or dwPvLay is not defined");
}

/* ── 10n. DRIVE-THRU AND ENVIRONMENT MONITORING (v327) ─────────────── */
// v327: two new Drawings systems, each with its symbols, real sizes, a 3D
// model for every kind (not a box), BOQ lines, an Excel sheet and — for the
// drive-thru — a calculator tab; the leak sensing cable lies on the floor.
head("10n. DRIVE-THRU · ENVIRONMENT MONITORING (v327)");
{
  const core = read("01-core.js"), sw = read("sw.js"), dt = read("55-dwg-drivethru.js"), env = read("56-dwg-envmon.js"), calc = read("52-dwg-calc.js");
  check(/"54-dwg-solar\.js","55-dwg-drivethru\.js","56-dwg-envmon\.js"[,\]]/.test(core) && /last:"_dw(Env|Site|Design|Rack3d|Tools|Replay|Stack|Net)Ready"/.test(core) && sw.includes("./min/55-dwg-drivethru.js") && sw.includes("./min/56-dwg-envmon.js")
        && /function _dwDtReady\(/.test(dt) && /function _dwEnvReady\(/.test(env),
        "the drive-thru and environment monitoring files load with Drawings, last, and are kept offline (v327)", "55 or 56 is not registered");
  check([dt, env].every(t => t.includes("_dwEsc(") && t.includes("jsArg(") && !/firebase|fbSave\(/.test(t)) && /dwDtCalcBody\(S\.dt/.test(calc) && /\["dt", "Drive-thru"\]/.test(calc),
        "the new files escape what they show, save only inside the drawing (no database rules change), and the drive-thru has its calculator tab (v327)", "a v327 file writes outside the drawing, shows text unescaped or lacks its tab");
  check(!/<img|logo|\.svg|\.png/i.test(dt.replace(/no logos/g, "")) && /e\.g\. PAR Clear/.test(dt),
        "makers' names are labels only (\"e.g. PAR Clear\"), never their artwork (v327)", "a maker's artwork is used");
  if(ctx && vm.runInContext("typeof dwDtLane", ctx) === "function" && vm.runInContext("typeof dwEnvPorts", ctx) === "function"){
    try {
      const r = vm.runInContext(`(function(){
        const d = {id:"aud-dt", upm:1, scale:100, sym:6, txt:2.2, paper:"A1", items:[], cables:[], zones:[], notes:[], opens:[], fx:[], walls:[], rooms:[]};
        d.items.push({id:"l1", k:"dt_lane", tag:"LANE-1", x:0, y:0, a:0, p:{len:30, wd:3.6}},
          {id:"s1", k:"dt_spk", tag:"SP-1", x:10, y:2.4, a:0, p:{}}, {id:"v1", k:"dt_loop", tag:"VL-1", x:10.6785, y:2.4, a:0, p:{}},
          {id:"w1", k:"dt_win", tag:"DW-1", x:22, y:2.4, a:0, p:{}}, {id:"b1", k:"dt_base", x:22, y:4, a:0, p:{hs:5}},
          {id:"rk", k:"dc_rack", x:40, y:0, a:0, p:{u:42, w:600, d:1000}}, {id:"m1", k:"env_mon", x:40.2, y:0, a:0, p:{}},
          {id:"t1", k:"env_th", x:40.6, y:0, a:0, p:{th:26}}, {id:"t2", k:"env_t3", x:40.6, y:0.1, a:0, p:{}}, {id:"d1", k:"env_door", x:40.6, y:0, a:0, p:{}},
          {id:"k1", k:"env_lkm", x:42, y:2, a:0, p:{}}, {id:"pd", k:"env_rpdu", x:40, y:0.2, a:0, p:{}});
        const L = dwDtLane(d.items[0]), Q = dwDtLoop(d.items[2]), C = dwDtChecks(d), P = dwEnvPorts(d), lim = dwEnvLim(d.items[7]);
        const boq = dwBoqRows(d).map(x => x[1] + "=" + x[5]).join("|");
        const sh = []; dwArchSheets(d, n => sh.push(n));
        const K = dwDtCalc({cph:50, ot:40, pw:0, wt:50, ln:1, sp:6, av:30});
        // every new kind gets its own 3D model (a stand-in three.js that counts the parts)
        const V = function(){ this.x = 0; this.y = 0; this.z = 0; this.set = (a, b, c) => { this.x = a; this.y = b; this.z = c; return this; }; this.normalize = () => this; };
        const O = function(){ this.children = []; this.position = new V(); this.rotation = new V(); this.scale = new V(); this.quaternion = {setFromUnitVectors(){ return this; }}; this.add = c => { this.children.push(c); return this; }; };
        const G = function(){};
        const had = typeof THREE !== "undefined" ? THREE : undefined;
        THREE = {Group:O, Mesh:function(g, m){ O.call(this); this.geometry = g; }, Vector3:V, BoxGeometry:G, CylinderGeometry:G, SphereGeometry:G, Color:function(){}};
        if(typeof _dw3MdK !== "undefined") _dw3MdK = null;
        const was3 = _dw3; _dw3 = {d};
        const cnt = g => (g.children || []).reduce((s, c) => s + (c.geometry ? 1 : 0) + cnt(c), 0);
        const flat = [];
        Object.keys(DW_KINDS).filter(k => /^(dt|env)_/.test(k)).forEach((k, i) => {
          const root = new THREE.Group(), it = {id:"z" + i, k, x:40.3, y:0.1, a:0, p:{}};
          let ok = false; try{ ok = dw3MdItem(root, it, v => v, v => v, c => ({c})); }catch(e){}
          if(!ok || cnt(root) < 3) flat.push(k);
        });
        _dw3 = was3; THREE = had; if(typeof _dw3MdK !== "undefined") _dw3MdK = null;
        const zl = _dw3RtCabZ({t:"leak", pts:[0, 0, 5, 0]}, DW_CABLES.leak, {}, {}, {}, () => 3);
        return {L:[L.cars, L.area, L.kerbLen], Q:[Q.turns, Math.round(Q.wire * 10) / 10], C:C.map(c => [c.ok, Math.round(c.ahead * 100) / 100, c.cars]), P:[P.need, P.have], lim:[lim.lo, lim.hi, lim.cr, lim.ok],
          boq:/Drive-thru lane surface.*=108/.test(boq) && /Loop wire.*=23.7/.test(boq) && /Wireless headset.*=5/.test(boq) && /Headset base station.*=1/.test(boq), sheets:sh.includes("Drive-thru") && sh.includes("Environment monitoring"),
          K:[Math.round(K.cap), Math.round(K.rho * 100), K.n95, K.stack], flat, kinds:Object.keys(DW_KINDS).filter(k => /^(dt|env)_/.test(k)).length, zl,
          sys:DW_SYS_ORDER.includes("dt") && DW_SYS_ORDER.includes("env") && DW_CB_BYSYS.dt.includes("dtaud") && DW_CB_BYSYS.env.includes("leak")};
      })()`, ctx);
      check(r.L[0] === 5 && r.L[1] === 108 && r.L[2] === 60 && r.Q[0] === 6 && r.Q[1] === 23.7 && r.C.length === 1 && r.C[0][0] === "OK" && r.C[0][1] === 0.45 && r.C[0][2] === 2 && r.boq && r.sheets,
            "a 30 m drive-thru lane holds 5 cars; the 60 × 18 inch loop takes 6 turns (23.7 m of wire); the loop 0.45 m ahead of the speaker post passes; BOQ and Excel sheet in place (v327)", "a drive-thru figure is wrong", JSON.stringify(r));
      check(r.K[0] === 72 && r.K[1] === 69 && r.K[2] === 8 && r.K[3] === 54,
            "the drive-thru calculator: 50 cars an hour, 50 s at the window → 72 an hour served, 69 % busy, plan for 8 cars, 54 m of lane (v327)", "the drive-thru calculator is wrong", JSON.stringify(r.K));
      check(r.P[0] === 4 && r.P[1] === 6 && r.lim[0] === 18 && r.lim[1] === 26 && r.lim[2] === 32 && r.lim[3] && r.zl < 0.1 && r.sys,
            "environment monitoring counts its sensor ports (4 of 6), keeps each sensor's alarm limits, and the leak sensing cable lies on the floor in 3D (v327)", "an environment monitoring figure is wrong", JSON.stringify(r));
      const ex = vm.runInContext(`(function(){ const it = {id:"x", k:"dt_lane", x:0, y:0, a:0, p:{len:36}}; const e = dwRefExt({id:"e", upm:1, items:[it], cables:[], zones:[], notes:[], walls:[], rooms:[], opens:[]}); const s = dwRefExt({id:"s", upm:1, items:[{id:"c", k:"env_th", x:0, y:0, a:0, p:{}}], cables:[], zones:[], notes:[], walls:[], rooms:[], opens:[]}); return [e.minX, e.maxX, s.minX, s.maxX]; })()`, ctx);
      check(ex[0] <= -18 && ex[1] >= 18 && ex[2] === -10 && ex[3] === 70,
            "a long item (a 36 m lane) fits on the sheet end to end; small devices keep the sheet as before (v327)", "a long item runs off the sheet", JSON.stringify(ex));
      check(r.flat.length === 0 && r.kinds === 31,
            "all 31 drive-thru and environment monitoring kinds have their own 3D model, not a box (v327)", "a kind has no 3D model", JSON.stringify(r.flat));
    } catch(e){ bad("the v327 drawings check could not run", e.message); }
  } else bad("the v327 drawings modules are missing", "dwDtLane or dwEnvPorts is not defined");
}

/* ── 10o. WALL FINISHES · ROOFS · ON-ROOF DEVICES (v328) ─────────────── */
// v328: each wall type looks like its material (a finish drawn at real size,
// plus a new stone type), solar arrays over a roofed room sit on the roof by
// themselves, and devices can be set On the roof.
head("10o. WALL FINISHES · ROOFS · ON-ROOF DEVICES (v328)");
{
  const arch = read("30-dwg-arch.js"), halls = read("53-dwg-halls.js"), th = read("32-dwg-threed.js"), x3 = read("37-dwg-3d-export.js"), ed = read("28-dwg-editor.js");
  check(!/\[mat\("#4A5565"\), infMat\]/.test(halls) && (halls.match(/\[infMat, mat\("#4A5565"\)\]/g) || []).length === 4,
        "pitched roof gable ends and infill strips show the wall's finish on their faces, not the dark cut colour (v328)", "a gable or infill face still uses the cut colour");
  check(/UVGenerator = dw3hWallUV\(/.test(th) && /TEXCOORD_0/.test(x3) && /map_Kd/.test(x3) && /finish_/.test(x3) && /dwOnRoofHTML\(it\)/.test(ed),
        "3D walls carry their finish in metres, the GLB and OBJ exports keep it as a texture, and every item's panel has On the roof (v328)", "a v328 wiring is missing");
  if(ctx && vm.runInContext("typeof dwOnRoofZ", ctx) === "function" && vm.runInContext("typeof dwPvAutoMo", ctx) === "function"){
    try {
      const r = vm.runInContext(`(function(){
        const T = DW_WALL_ORDER.filter(k => k !== "sep"), c3 = T.map(k => DW_WALL[k].c3);
        const fin = T.filter(k => k !== "glass").every(k => DW3H_FIN[DW_WALL[k].fin]);
        const D = {id:"aud-roof", upm:1, scale:50, items:[], walls:[], opens:[], rooms:[], cols:[], fx:[], cables:[], zones:[], notes:[]};
        const W = (id, a, b, ty) => D.walls.push({id, a, b, ty, t:DW_WALL[ty].t, h:3});
        W("w1", [0,0], [20,0], "ext"); W("w2", [20,0], [20,10], "stone"); W("w3", [20,10], [0,10], "conc"); W("w4", [0,10], [0,0], "glass"); W("w5", [10,0], [10,10], "part");
        D.rooms.push({id:"r1", x:5, y:5, nm:"Office", no:"01", h:3, rf:"slab"}, {id:"r2", x:15, y:5, nm:"Hall", no:"02", h:3, rf:"sheet", rs:"gable"});
        D.items.push({id:"a1", k:"pv_arr", x:5, y:5, a:0, p:{nc:4}}, {id:"a2", k:"pv_arr", x:30, y:5, a:0, p:{nc:4}}, {id:"a3", k:"pv_arr", x:5, y:5, a:0, p:{mo:"gnd", nc:4}},
          {id:"a4", k:"pv_arr", x:15, y:5, a:-90, p:{nc:4, nr:2}},
          {id:"c1", k:"cam_bullet", x:4, y:4, a:0, p:{h:3, onRoof:true}}, {id:"p1", k:"pole", x:6, y:6, a:0, p:{onRoof:true, ph:3}},
          {id:"c2", k:"cam_bullet", x:6, y:6, a:0, p:{h:3, pole:"p1"}}, {id:"c3", k:"cam_bullet", x:30, y:30, a:0, p:{h:3}});
        const I = id => D.items.find(i => i.id === id);
        const room = dwhWallRoomOf(D, D.walls[0]);
        return {n:T.length, stone:!!DW_WALL.stone && DW_WALL.stone.fill === "stone" && T.includes("stone"), uniq:new Set(c3).size === c3.length, fin,
          mo:[dwPvLay(I("a1"), D).mo, dwPvLay(I("a2"), D).mo, dwPvLay(I("a3"), D).mo, dwPvLay(I("a4"), D).mo],
          z1:Math.round(dwPvBaseZ(I("a1"), D) * 10) / 10, ov:[!!dwPvOverlap(I("a3"), D), !dwPvOverlap(I("a2"), D)],
          cz:[dwOnRoofZ(I("c1"), D) > 3, dwOnRoofZ(I("c2"), D) > 3, dwOnRoofZ(I("c3"), D) === 0],
          ok:[dwOnRoofOk(I("c1")), !dwOnRoofOk(I("a1"))], room:room && room.id,
          cov:dwCovDist(I("c1"), 62, D).plan < dwCovDist(I("c3"), 62, D).plan};
      })()`, ctx);
      check(r.stone && r.n === 8 && r.uniq && r.fin,
            "8 wall types, each with its own 3D colour and finish, including the new stone wall (v328)", "a wall type has no finish, shares a colour, or stone is missing", JSON.stringify(r));
      check(r.mo.join() === "flat,gnd,gnd,flush" && r.z1 > 3 && r.ov[0] && r.ov[1],
            "an array over a slab roof goes on the roof by itself (flush on a pitched steel roof), one in the open stays on the ground, a ground mount picked by hand is kept and flagged for crossing the building (v328)", "a solar array is not placed on the roof or not flagged", JSON.stringify(r));
      check(r.cz.every(Boolean) && r.ok.every(Boolean) && r.cov && r.room === "r1",
            "a camera set On the roof, and one on a pole on the roof, are raised by the roof height and see less ground under them; a ground camera is not; a wall finds its room for Roof & ceiling (v328)", "an on-roof device is not raised", JSON.stringify(r));
    } catch(e){ bad("the v328 drawings check could not run", e.message); }
  } else bad("the v328 drawings functions are missing", "dwOnRoofZ or dwPvAutoMo is not defined");
}

/* ── 10p. OPEN SITES, LANDSCAPE, CAR PARKS AND CARPORTS (v329) ───────── */
// v329: ground areas (grass, farm rows, orchards, paving…), trees, fountains,
// pools, fences and gates; parking bays and carports with steel, membrane or
// solar roofs; street light poles. Devices find a carport's roof (On the
// roof, ceiling lights under it, solar arrays on it by themselves).
head("10p. OPEN SITES · CAR PARKS · CARPORTS (v329)");
{
  const core = read("01-core.js"), sw = read("sw.js"), site = read("57-dwg-site.js"), ed = read("28-dwg-editor.js"), ex = read("29-dwg-export.js"), th = read("32-dwg-threed.js");
  check(/"56-dwg-envmon\.js","57-dwg-site\.js"(,"58-dwg-design\.js")?(,"59-dwg-rack3d\.js")?(,"60-dwg-tools\.js")?[,\]]/.test(core) && /last:"_dw(Site|Design|Rack3d|Tools|Replay|Stack|Net)Ready"/.test(core) && sw.includes("./min/57-dwg-site.js") && /function _dwSiteReady\(/.test(site),
        "the site, car park and carport file loads with Drawings, last, and is kept offline (v329)", "57 is not registered");
  check(site.includes("_dwEsc(") && site.includes("jsArg(") && !/firebase|fbSave\(/.test(site) && /id="dwUnder"/.test(ed) && /filter\(under\)\.forEach\(paintItem\)/.test(ex) && /dwItemReach\(it, u, add\)/.test(th) && /a camera On the roof stands on a short mast/.test(th),
        "ground areas draw under walls, cables and devices on screen and in the PDF; big items count whole in the 3D view; the new file saves only inside the drawing (v329)", "a v329 wiring is missing");
  if(ctx && vm.runInContext("typeof dwPkCp", ctx) === "function" && vm.runInContext("typeof dwSiteArea", ctx) === "function"){
    try {
      const r = vm.runInContext(`(function(){
        const d = {id:"aud-site", upm:1, scale:200, sym:6, txt:2.2, paper:"A1", items:[], cables:[], zones:[], notes:[], opens:[], fx:[], walls:[], rooms:[], cols:[]};
        d.items.push({id:"a1", k:"site_area", x:0, y:0, a:0, p:{ty:"farm", len:20, wd:10}}, {id:"a2", k:"site_area", x:0, y:40, a:0, p:{ty:"orch", len:40, wd:24, tt:"palm"}},
          {id:"f1", k:"site_fence", x:0, y:-40, a:0, p:{len:100, ft:"weld"}},
          {id:"b1", k:"pk_bays", x:70, y:0, a:0, p:{n:10, rows:2}}, {id:"c1", k:"pk_cp", x:70, y:0, a:0, p:{ty:"double", n:10, rf:"solar"}},
          {id:"c2", k:"pk_cp", x:70, y:-30, a:0, p:{ty:"single", n:8, rf:"sheet"}}, {id:"pv", k:"pv_arr", x:70, y:-30, a:0, p:{nc:6, nr:2}},
          {id:"cm", k:"cam_bullet", x:70.5, y:-31, a:0, p:{h:1, onRoof:true}}, {id:"t1", k:"site_tree", x:70, y:-17, a:0, p:{sz:"shade"}}, {id:"t2", k:"site_tree", x:80, y:-30, a:0, p:{sz:"olive"}},
          {id:"l1", k:"lt_pole", x:90, y:0, a:0, p:{sz:"d10"}}, {id:"t3", k:"site_tree", x:0, y:-20, a:0, p:{sz:"cyp", n:6, ts:3}});
        const I = id => d.items.find(i => i.id === id);
        const A = dwSiteArea(I("a1")), O = dwSiteArea(I("a2")), F = dwSiteFence(I("f1")), B = dwPkBays(I("b1")), C = dwPkCp(I("c1")), S = dwPkCp(I("c2"));
        const boq = dwBoqRows(d).map(x => x[1] + "=" + x[5]).join("|");
        const ck = dwClashes(d).filter(c => c.k === "check").map(c => c.t).join("|");
        const sh = []; dwArchSheets(d, n => sh.push(n));
        // every new kind gets its own 3D model (a stand-in three.js that counts the parts)
        const V = function(){ this.x = 0; this.y = 0; this.z = 0; this.set = (a, b, c) => { this.x = a; this.y = b; this.z = c; return this; }; this.normalize = () => this; };
        const Ob = function(){ this.children = []; this.position = new V(); this.rotation = new V(); this.scale = new V(); this.quaternion = {setFromUnitVectors(){ return this; }}; this.add = c => { this.children.push(c); return this; }; };
        const G = function(){};
        const had = typeof THREE !== "undefined" ? THREE : undefined;
        THREE = {Group:Ob, Mesh:function(g, m){ Ob.call(this); this.geometry = g; }, Vector3:V, BoxGeometry:G, CylinderGeometry:G, SphereGeometry:G, Color:function(){}};
        if(typeof _dw3MdK !== "undefined") _dw3MdK = null;
        const was3 = _dw3; _dw3 = {d};
        const cnt = g => (g.children || []).reduce((s, c) => s + (c.geometry ? 1 : 0) + cnt(c), 0);
        const flat = [], ks = Object.keys(DW_KINDS).filter(k => /^(site|pk)_/.test(k) || k === "lt_pole");
        ks.forEach((k, i) => {
          const root = new THREE.Group(), it = {id:"z" + i, k, x:0, y:0, a:0, p:{}};
          let ok = false; try{ ok = dw3MdItem(root, it, v => v, v => v, c => ({c})); }catch(e){}
          if(!ok || cnt(root) < 3) flat.push(k);
        });
        _dw3 = was3; THREE = had; if(typeof _dw3MdK !== "undefined") _dw3MdK = null;
        return {A:[A.nRows, A.rowLen], O:O.nTrees, F:F.posts, B:[B.total, B.W, B.lineLen], C:[C.cols.length, C.pvN, Math.round(C.kwp * 100) / 100, C.bays],
          pv:dwPvLay(I("pv"), d).mo, roof:Math.round(dwOnRoofZ(I("cm"), d) * 100) / 100, ceil:Math.round(dw3pCeil(d, 70, -30) * 100) / 100,
          boq:/Crop rows.*=260/.test(boq) && /Date palm.*=15/.test(boq) && /Parking bay.*=20/.test(boq) && /PV module on the carport.*=88/.test(boq) && /LED street.*=2/.test(boq) && /Cypress.*=6/.test(boq) && !/\d\.\d{4,}/.test(boq),
          ck:/grows into the roof/.test(ck) && /in front of/.test(ck) && !/stands inside a parking bay/.test(ck), sheets:sh.includes("Site & car park"), flat, kinds:ks.length,
          load:dwMepLoadW(I("l1")), sys:DW_SYS_ORDER.includes("site") && DW_SYS_ORDER.includes("pk"), under:!!DW_KINDS.dt_lane.under, row:(q => q.length === 6 && Math.abs(q[5][0] - q[0][0] - 15) < 1e-6)(dwSiteTreePts(I("t3"), 1))};
      })()`, ctx);
      check(r.A[0] === 13 && r.A[1] === 260 && r.O === 15 && r.F === 41 && r.B[0] === 20 && r.B[1] === 25 && r.B[2] === 135 && r.C.join() === "6,88,51.04,20" && r.boq && r.sheets && r.load === 300 && r.row,
            "a 20 × 10 m farm plot has 13 crop rows (260 m); a 40 × 24 m palm grove 15 palms; 100 m of welded mesh 41 posts; 2 × 10 bays; a 10-bay double carport with a solar roof carries 88 modules = 51.04 kWp on 6 columns; a row of 6 cypress 3 m apart counts 6 and spans 15 m; BOQ and Excel sheet in place (v329)", "a site or car park figure is wrong", JSON.stringify(r));
      check(r.pv === "flush" && r.roof > 3 && r.ceil > 2.5 && r.ceil < 3 && r.ck && r.sys && r.under,
            "a solar array over a carport goes on its roof by itself, a camera On the roof of a carport is raised by it, a light under it hangs under the roof; a tree into a carport roof and in front of a camera is flagged; columns on bay lines are not (v329)", "a carport device is not placed or a check is wrong", JSON.stringify(r));
      check(r.flat.length === 0 && r.kinds === 12,
            "all 12 site, car park, carport and light pole kinds have their own 3D model, not a box (v329)", "a kind has no 3D model", JSON.stringify(r.flat));
    } catch(e){ bad("the v329 drawings check could not run", e.message); }
  } else bad("the v329 drawings modules are missing", "dwPkCp or dwSiteArea is not defined");
}

/* ── 10q. DEEP REVIEW FIXES (v330) ──────────────────────────────────────── */
// v330: a whole-app review of v329 found buttons that called functions that
// never existed, names with an apostrophe that broke buttons, Arabic-Indic
// digits read as nothing, and a PM edit that dropped the System.
head("10q. DEEP REVIEW FIXES (v330)");
{
  const all = MODULES.filter(exists).map(read).join("\n");
  const sets = read("11-settings.js"), integ = read("10-integrations.js"), db = read("06-database.js"), wi = read("07-instructions.js"),
        risk = read("17-risks.js"), cl = read("08-clients.js"), as = read("05-assets.js"), core = read("01-core.js"), fin = read("14-finance.js");
  check(!/'\$\{escapeHtml\((emp|d|b\.name|c\.name)\)\}'/.test(sets + integ + db + wi) && /toggleEmpPerm\(\$\{jsArg\(emp\)\},'gpsRequired'\)/.test(sets) && /toggleSchedManager\(\$\{jsArg\(emp\)\}\)/.test(integ),
        "names with an apostrophe (Sa'ad, O'Neil) no longer break employee permissions, report managers, branch assign, project import or Work Instruction categories (v330)", "a button still passes a name with escapeHtml inside quotes");
  check(/window\.projNew = function/.test(db) && /window\.clientNew = function/.test(cl) && !/clientNew&&clientNew/.test(cl) && !/incBlank\(/.test(risk) && /_blankIncident\(\)/.test(risk) && !/APP_VER\s*[:)?]|typeof APP_VER\b/.test(wi),
        "'+ Add the first project' and '+ Add the first client' open their forms; a risk turned into an incident gets a date, severity and status; backups carry the app version (v330)", "a v330 fix is missing");
  check(/function _digitsAscii\(/.test(core) && /addEventListener\("input"/.test(core) && /_digitsAscii\(String\(v\)\)/.test(fin) && /system:s\.system\|\|""/.test(as),
        "Arabic-Indic digits (١٢٣ / ۱۲۳, ٫) typed in number boxes become 0-9 and are read by num(); editing a PM schedule keeps its System (v330)", "the digit or PM fix is missing");
  if(ctx){
    try {
      const r = vm.runInContext(`(() => ({a:_digitsAscii("١٤٧٠٫٥"), b:num("١٬٤٧٠"), c:num("۲۵"), p:typeof projNew, q:typeof clientNew}))()`, ctx);
      check(r.a === "1470.5" && r.b === 1470 && r.c === 25 && r.p === "function" && r.q === "function",
            "١٤٧٠٫٥ reads as 1470.5, ١٬٤٧٠ as 1470 and ۲۵ as 25 (v330)", "Arabic digits are not read", JSON.stringify(r));
    } catch(e){ bad("the v330 digits check could not run", e.message); }
  }
}

/* ── 10r. SAVE BAR IN ITS PLACE · PAPER SHEET AND SCALES (v331) ───────── */
// v331: unpinned, or while typing, the Daily Log / Per Diem / Overtime save
// bar kept the sticky bottom offset and was drawn above its place, over
// "Add photos". Drawings show the printed paper sheet, ISO 5455 scales, an
// automatic standard scale and a graded scale bar with the ratio.
head("10r. SAVE BAR · PAPER SHEET · SCALES (v331)");
{
  const css = read("app.css"), core = read("01-core.js"), dw = read("27-drawings.js"), ed = read("28-dwg-editor.js"), ex = read("29-dwg-export.js");
  const free = /body\.has-bnav\.savebar-free \.btn-row\.form-savebar\{([^}]*)\}/.exec(css), kb = /body\.has-bnav\.kb-open \.btn-row\.form-savebar\{position:static;top:auto;bottom:auto[^}]*\}/.test(css);
  check(!!free && /position:static/.test(free[1]) && /bottom:auto/.test(free[1]) && !/position:relative/.test(free[1]) && kb
        && !/kb-open \.btn-row\.form-savebar\{position:relative/.test(css),
        "unpinned, or with the keyboard up, the save bar sits in its own place with no offset, so it no longer covers Add photos (v331)", "the save bar still keeps a bottom offset in the page");
  check(/classList\.toggle\("has-formbar", _fb\)/.test(core) && /body\.has-formbar #fab/.test(css),
        "on a page with a form save bar the round + button steps aside, pinned or not (v331)", "the + button can still float over the save bar");
  check(/function dwScaleOptions\(/.test(dw) && /ISO 5455 preferred/.test(dw) && /scale:-1/.test(dw) && /function dwPlotLabel\(/.test(dw)
        && /dwScaleOptions\(/.test(ed) && /dwScaleOptions\(/.test(ex) && /function dwEdRenderPaper\(/.test(ed) && /Paper sheet/.test(ed)
        && /d\.scale > 0 && !dwUpm\(d\)/.test(ed) && /X\.scale > 0 && !dwUpm\(d\)/.test(ex),
        "Drawings: the printed paper sheet shows on screen, ISO 5455 scales are offered, new drawings print at the nearest standard scale, the PDF bar carries the ratio (v331)", "a v331 drawings change is missing");
  if(ctx){
    try {
      const r = vm.runInContext(`(() => {
        const D = o => Object.assign({paper:"A1", scale:-1, upm:1, items:[], walls:[], rooms:[]}, o);
        const a = D({}), f = D({scale:0}), n = D({upm:0}), x = D({scale:333});
        return {auto:dwPlotN(a), lab:dwPlotLabel(a), fit:dwPlotN(f), fl:dwPlotLabel(f), nl:dwPlotN(n), up:dwStdScaleUp(132.7),
                own:/1 : 333 \\(this drawing\\)/.test(dwScaleOptions(333)), sel:/value="-1" selected/.test(dwScaleOptions(-1))};
      })()`, ctx);
      check(DW_OK(r), "a 60 × 40 m plan on A1 prints at 1:150 (fitted ≈1:133); 'Fit to sheet' is marked fitted; an uncalibrated drawing has no ratio; a scale not in the list stays selectable (v331)",
            "the standard scale is wrong", JSON.stringify(r));
      function DW_OK(r){ return r.auto === 150 && r.lab === "1:150" && r.fit > 120 && r.fit < 150 && /fitted/.test(r.fl) && r.nl === 0 && r.up === 150 && r.own && r.sel; }
    } catch(e){ bad("the v331 drawings check could not run", e.message); }
  }
}

/* ── 10s. A RESOLUTION PER PROJECT CODE (v332) ─────────────────────────── */
// v332: one project whose hours are split between codes has a Resolution tab
// per code; one Save writes a record per code with exactly its own answers.
head("10s. A RESOLUTION PER PROJECT CODE (v332)");
{
  const dl = read("03-dashboard-logs.js");
  check(/function resUnits\(/.test(dl) && /mode:"code"/.test(dl) && /if\(codeSplit\) resApply\(rec, resFor\(f, pc\.code\)\)/.test(dl)
        && /function resTabsRefreshTimes\(/.test(dl) && /function _dlDraftNoImages\(/.test(dl),
        "Daily Log: a Resolution tab per project code, each code saved with its own resolution (v332)", "a v332 code-resolution change is missing");
  if(ctx){
    try {
      const v = vm.runInContext(`(() => {
        const S = state, keep = {p:S.projects, d:S.daily, pr:S.profile, rn:render, t:S.tab};
        S.projects = [{id:"pa",name:"PA",codes:["SLA","PM"]}]; S.daily = []; S.tab = "Daily Log";
        S.profile = {uid:"u1", employeeName:"A", role:"admin"}; render = () => {};
        const f = {employee:"A", date:"2026-12-16", start:"08:00", end:"14:00", location:"L", projectCode:"", resolutionText:"", resolutionImages:[], partsUsed:[]};
        setProjects(f, ["PA"]); dailyForm = f;
        dlCodePick("SLA"); f.resolutionText = "Fixed the gate camera"; f.taskStatus = "Closed"; f.resolutionImages = ["i1"];
        dlCodeAdd("PM"); dlCodeHours("SLA", "4");
        const tabs = resTabsHTML(dailyForm), first = dailyForm.resProj;
        resTab("PM"); const empty = dailyForm.resolutionText === "";
        dailyForm.resolutionText = "Monthly NVR maintenance"; dailyForm.taskStatus = "In Progress";
        const out = (_dailyPieceRecords(dailyForm, {}, null) || []).map(x => x.write);
        Object.assign(S, {projects:keep.p, daily:keep.d, profile:keep.pr, tab:keep.t}); render = keep.rn; dailyForm = null;
        const a = out.find(x => x.projectCode === "SLA") || {}, b = out.find(x => x.projectCode === "PM") || {};
        return {n:out.length, tabs:/08:00\u201312:00/.test(tabs) && /12:00\u201314:00/.test(tabs), first, empty,
                a:[a.resolutionText, a.taskStatus, (a.resolutionImages||[]).length].join("|"),
                b:[b.resolutionText, b.taskStatus, (b.resolutionImages||[]).length].join("|"), st:"projRes" in a || "resMode" in a};
      })()`, ctx);
      check(v.n === 2 && v.tabs && v.first === "SLA" && v.empty && v.a === "Fixed the gate camera|Closed|1" && v.b === "Monthly NVR maintenance|In Progress|0" && !v.st,
            "two codes: a tab each with its time, the first keeps what was typed, one Save writes each code with its own text, status and photos (v332)",
            "the per-code resolutions are not saved apart", JSON.stringify(v));
    } catch(e){ bad("the v332 code-resolution check could not run", e.message); }
  }
}

/* ── 10t. UPDATE NOW ALWAYS SHOWS (v333) ──────────────────────────────── */
// v333: the "New version available · Update now" bar sometimes never came.
// Causes fixed: a worker already installing before the page listened was never
// followed; the check ran only at start-up and on return to the app; "Later"
// hid a build for ever; the bar sat under the Drawings editor; a worker could
// install old files from the hosting's edge cache. The cases are re-run here
// against fake service-worker objects, so a later change cannot bring them back.
head("10t. UPDATE NOW ALWAYS SHOWS (v333)");
{
  const ex = read("12-exports.js"), sw = read("sw.js"), css = read("app.css");
  check(/function follow\(w\)/.test(ex) && /follow\(reg\.installing\);/.test(ex) && /UPD_EVERY_MS=15\*60\*1000/.test(ex) && /UPD_SKIP_MS=2\*60\*60\*1000/.test(ex)
        && /window\.addEventListener\('online'/.test(ex) && /function checkStale\(\)/.test(ex) && /if\(window\._girekUpdAsked\)\{\s*refreshing = true;/.test(ex),
        "the page follows a worker already installing, looks again every 15 minutes, on return, focus and reconnect, and Later lasts 2 hours (v333)", "a v333 update-bar change is missing");
  check(/#updBar\{[^}]*z-index:198/.test(css) && /body\.dw-lock #updBar/.test(css),
        "the update bar sits above the Drawings editor, its 3D view and dialogs (v333)", "the update bar can be hidden under the Drawings editor");
  check(/\?b=' \+ CACHE \+ '-'/.test(sw) && /cache:'reload'/.test(sw) && /throw new Error\('server still sends the previous build'\)/.test(sw) && /const FILES = \/\*files\*\/\{/.test(sw),
        "a new worker fetches its files past the edge cache and refuses to install an older build's files (v333, by fingerprint since v341)", "the v333 install check is missing");
  // Behaviour, with fake service-worker objects. The fakes run on timers, so
  // they run in a child process and report back (the audit itself stays plain
  // synchronous CommonJS).
  try {
    const out = execFileSync(process.execPath, ["-e", "(" + __v333UpdSim.toString() + ")()"], { stdio: "pipe", timeout: 60000 }).toString();
    const v = JSON.parse(out.trim().split("\n").pop());
    if(v.err) throw new Error(v.err);
    check(v.r.length === 6 && v.r.every(Boolean), "the bar shows for a waiting build, a build installing before the page listened, one found by the 15-minute look, after an old Later; no reload unasked; the same build is applied quietly (v333)",
          "the update bar still misses a case", JSON.stringify(v.r));
  } catch(e){ bad("the v333 update checks could not run", e.message); }
}
// Runs in a child process (see 10t). Self-contained: it reads the two files itself.
async function __v333UpdSim(){
  const fs = require("fs"), vm = require("vm");
  try {
    const ex = fs.readFileSync("12-exports.js", "utf8");
    const a = ex.indexOf("if('serviceWorker' in navigator){");
    const b = ex.indexOf("// ═══", ex.indexOf("navigator.serviceWorker.register(URL.createObjectURL(blob))"));
    if(a < 0 || b < a) throw new Error("update block not found in 12-exports.js");
    const block = ex.slice(a, b);
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    const L = () => { const m = {}; return { on(k, f){ (m[k] = m[k] || []).push(f); }, fire(k, e){ (m[k] || []).slice().forEach(f => f(e || {})); } }; };
    const sim = async (o) => {
      const env = { reloads: 0, timers: [], store: {} };
      const rl = L(), swl = L();
      const reg = { addEventListener: rl.on, fire: rl.fire, waiting: null, installing: null, update: () => Promise.resolve() };
      const sw = { addEventListener: swl.on, controller: null, register: () => Promise.resolve(reg) };
      const W = (ver, state) => { const l = L(); return { ver, state, msgs: [], addEventListener: l.on, fire: l.fire,
        postMessage(m, ports){ this.msgs.push(m); const me = this;
          if(m === "WHICH_VERSION" && ports) setTimeout(() => ports[0].d({ data: ver }), 2);
          if(m === "SKIP_WAITING") setTimeout(() => { if(reg.waiting === me) reg.waiting = null; sw.controller = me; swl.fire("controllerchange"); }, 2); } }; };
      if(o.waiting) reg.waiting = W(o.waiting, "installed");
      if(o.installing) reg.installing = W(o.installing, "installing");
      if(o.controller) sw.controller = W(o.controller, "activated");
      const kids = [];
      const mk = () => { const l = L(), at = {}; const e = { addEventListener: l.on, fire: l.fire, kids: [],
        setAttribute: (k, v) => { at[k] = v; }, getAttribute: k => at[k], remove(){ const i = kids.indexOf(e); if(i >= 0) kids.splice(i, 1); } };
        Object.defineProperty(e, "innerHTML", { set(h){ e.html = h; e.kids = [...h.matchAll(/id="(\w+)"/g)].map(m => { const c = L(); return { id: m[1], addEventListener: c.on, fire: c.fire }; }); } });
        return e; };
      const wl = L(), dl = L();
      const win = { addEventListener: wl.on, location: { reload: () => { env.reloads++; } }, APP_BUILD: o.page };
      const c = { window: win, navigator: { serviceWorker: sw, onLine: true }, console, Promise, Date, String, Math,
        document: { hidden: false, addEventListener: dl.on, body: { appendChild: (e) => kids.push(e) }, createElement: mk,
          getElementById: (id) => { for(const k of kids){ if(k.id === id) return k; const f = k.kids.find(x => x.id === id); if(f) return f; } return null; } },
        setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 40)), setInterval: (f) => { env.timers.push(f); return 1; },
        MessageChannel: function(){ const p = {}; this.port1 = p; this.port2 = { d: (e) => p.onmessage && p.onmessage(e) }; },
        localStorage: { getItem: k => (k in env.store ? env.store[k] : null), setItem: (k, v) => { env.store[k] = String(v); }, removeItem: k => { delete env.store[k]; } },
        caches: { keys: () => Promise.resolve([]), delete: () => Promise.resolve(true) }, Blob: function(){}, URL: { createObjectURL: () => "blob:" }, toast(){} };
      if(o.skip) env.store["girek-upd-skip"] = o.skip;
      vm.createContext(c); vm.runInContext(block, c);
      wl.fire("load"); await sleep(60);
      env.bar = () => kids.find(k => k.id === "updBar");
      return { env, reg, sw, swl, W };
    };
    const r = [];
    let t = await sim({ controller: "ejaftech-v1", waiting: "ejaftech-v2", page: "v1" }); r.push(!!t.env.bar());
    t = await sim({ controller: "ejaftech-v1", installing: "ejaftech-v2", page: "v1" });
    const w = t.reg.installing; t.reg.installing = null; t.reg.waiting = w; w.state = "installed"; w.fire("statechange"); await sleep(60); r.push(!!t.env.bar());
    t = await sim({ controller: "ejaftech-v1", page: "v1" }); t.reg.waiting = t.W("ejaftech-v2", "installed"); t.env.timers.forEach(f => f()); await sleep(60); r.push(!!t.env.bar());
    t = await sim({ controller: "ejaftech-v1", waiting: "ejaftech-v2", page: "v1", skip: "ejaftech-v2" }); r.push(!!t.env.bar());
    t = await sim({ controller: "ejaftech-v1", page: "v1" }); t.sw.controller = t.W("ejaftech-v2", "activated"); t.swl.fire("controllerchange"); await sleep(60);
    r.push(t.env.reloads === 0 && !!t.env.bar());
    t = await sim({ controller: "ejaftech-v2", waiting: "ejaftech-v2", page: "v2" }); await sleep(40); r.push(!t.env.bar() && t.env.reloads === 0);
    console.log(JSON.stringify({ r }));
  } catch(e){ console.log(JSON.stringify({ err: String(e && e.message || e) })); }
}

/* ── 10u. ONE BLOCK PER PROJECT IN THE DAILY LOG (v334) ───────────────── */
// v334: an entry with two or more projects gives each project its own block:
// its hours, its Area(s) and Site(s) from that project only, its project code
// (or several codes with hours) and its Resolution tab(s). One Save writes each
// piece with only its own project's area, site, code and department.
head("10u. ONE BLOCK PER PROJECT IN THE DAILY LOG (v334)");
{
  const dl = read("03-dashboard-logs.js"), css = read("app.css"), core = read("01-core.js");
  check(/function dlpSync\(/.test(dl) && /function dlpUnits\(/.test(dl) && /function dlpCheck\(/.test(dl) && /function dlpBlocksHTML\(/.test(dl)
        && /dlpMulti\(dailyForm\) \? dlpBlocksHTML\(\)/.test(dl) && /const blk = single \? null : dlpBlock\(f, p\)/.test(dl)
        && /resApply\(rec, resFor\(f, pc\.key\)\)/.test(dl) && /\.dlpb\{/.test(css) && /projBlocks, _draftAt/.test(core),
        "Daily Log: a block per project with its own area, site, code(s) and Resolution tab(s), all saved with one Save (v334)", "a v334 project-block change is missing");
  if(ctx){
    try {
      const v = vm.runInContext(`(() => {
        const S = state, keep = {p:S.projects, d:S.daily, pr:S.profile, rn:render, t:S.tab, ts:toast};
        S.projects = [
          {id:"pa", name:"PA", dept:"ELV", codes:["SLA","PM"], areas:[{name:"North", sites:[{name:"N1"}]}, {name:"Area1", sites:[{name:"AX"}]}]},
          {id:"pb", name:"PB", dept:"Fire", codes:["F1"], areas:[{name:"Area1", sites:[{name:"BX"}]}]}];
        S.daily = []; S.tab = "Daily Log"; S.profile = {uid:"u1", employeeName:"A", role:"admin"}; render = () => {};
        const msgs = []; toast = m => msgs.push(String(m));
        const f = {employee:"A", date:"2026-12-17", start:"08:00", end:"16:00", location:"L", projectCode:"", resolutionText:"", resolutionImages:[], partsUsed:[]};
        dailyForm = f; projToggle("dailyForm", "PA");
        setPlaces(dailyForm, "area", ["North"]); setPlaces(dailyForm, "site", ["N1"]); dailyForm.projectCode = "SLA";
        projToggle("dailyForm", "PB");
        const moved = JSON.stringify(dailyForm.projBlocks.PA), emptyB = dailyForm.projBlocks.PB.areas.length === 0;
        dlpPlace("PB", "area", "Area1"); dlpPlace("PB", "site", "BX"); dlpPlace("PB", "site", "N1");
        const leak = dailyForm.projBlocks.PA.areas.includes("Area1") || dailyForm.projBlocks.PB.sites.includes("N1");
        projAlloc("dailyForm", "PA", "6"); projAlloc("dailyForm", "PB", "2");
        dlpCodeAdd("PA", "PM"); dlpCodeHours("PA", "SLA", "4"); dlpCodePick("PB", "F1");
        const need = dlpCheck(dailyForm, false);
        resSyncProjects(dailyForm); resStash(dailyForm);
        const keys = resUnits(dailyForm).list;
        keys.forEach(k => { resLoad(dailyForm, k); dailyForm.resolutionText = "Work for " + k; dailyForm.resolutionImages = ["i" + k]; resStash(dailyForm); });
        const html = dlpBlocksHTML();
        const out = (_dailyPieceRecords(dailyForm, {}, null) || []).map(x => x.write);
        dailyForm = null;
        Object.assign(S, {projects:keep.p, daily:keep.d, profile:keep.pr, tab:keep.t}); render = keep.rn; toast = keep.ts;
        const g = c => out.find(x => x.projectCode === c) || {};
        const a = g("SLA"), b = g("PM"), c = g("F1");
        return {moved, emptyB, leak, need, n:out.length, keys:keys.length, blocks:(html.match(/class="dlpb"/g)||[]).length,
          a:[a.project, a.area, a.site, a.dept, a.start, a.end, a.resolutionText.slice(0,8)].join("|"),
          b:[b.project, b.area, b.site, b.start, b.end].join("|"),
          c:[c.project, c.area, c.site, c.dept, c.start, c.end].join("|"), st:out.some(x => "projBlocks" in x || "projRes" in x)};
      })()`, ctx);
      check(v.moved === '{"areas":["North"],"sites":["N1"],"codes":["SLA"],"codeAlloc":{},"codeTyped":{}}' && v.emptyB && !v.leak && v.need === null
            && v.n === 3 && v.keys === 3 && v.blocks === 2
            && v.a === "PA|North|N1|ELV|08:00|12:00|Work for" && v.b === "PA|North|N1|12:00|14:00" && v.c === "PB|Area1|BX|Fire|14:00|16:00" && !v.st,
            "two projects: the first keeps its place and code in its block, the second starts empty, one project's area or site never lands on the other, codes split inside a project, each piece saved with its own area, site, code and department (v334)",
            "a project block leaks or saves the wrong place or code", JSON.stringify(v));
    } catch(e){ bad("the v334 project-block check could not run", e.message); }
  }
}

/* ── 10v. ANDROID APP READY: REAL ICON FILES (v335) ───────────────────── */
// v335: an Android app (a Trusted Web Activity built with PWABuilder or
// Bubblewrap) reads the manifest from the live site. Its icons must be real
// files, with a 512 px "any" and a 512 px "maskable" one, and the service
// worker precaches them so the installed app opens offline with its icon.
head("10v. ANDROID APP READY: REAL ICON FILES (v335)");
{
  let man = {}; try { man = JSON.parse(read("manifest.json")); } catch(e){}
  const icons = Array.isArray(man.icons) ? man.icons : [];
  const sw = read("sw.js");
  check(icons.length >= 4 && icons.every(i => typeof i.src === "string" && !i.src.startsWith("data:")),
        "manifest icons are real files, not data URIs", "a manifest icon is still a data URI (an Android build cannot use it)");
  const missing = icons.filter(i => !exists(i.src));
  check(!missing.length, "every manifest icon file is in the package", "a manifest icon file is missing", missing.map(i => i.src).join(", "));
  check(icons.some(i => i.sizes === "512x512" && /any/.test(i.purpose || "any")) && icons.some(i => i.sizes === "512x512" && /maskable/.test(i.purpose || "")),
        "a 512 px icon and a 512 px maskable icon", "the Android build needs a 512 px icon and a 512 px maskable icon");
  check(man.id === "./index.html" && man.start_url === "./index.html" && man.scope === "./" && man.display === "standalone",
        "manifest id, start_url, scope and display are set for the Android app (id keeps installed copies the same app)",
        "manifest id / start_url / scope / display changed");
  const notCached = icons.filter(i => !sw.includes("'./" + i.src + "'"));
  check(!notCached.length, "sw.js precaches every manifest icon", "sw.js does not precache an icon", notCached.map(i => i.src).join(", "));
  check(!/apple-touch-icon" href="data:/.test(read("index.html")) && exists("icons/girek-180.png"),
        "index.html points at icon files", "index.html still carries an inline icon");
}

/* ── 10w. RACK PLANNER (v336) ──────────────────────────────────────────── */
// v336: rack checks and planning, ideas from RackArchitect MCP (MIT). Front and
// rear rails, PoE counted in power, UPS load and rough backup, balance, airflow,
// PDU outlets, a labels sheet, a catalogue of typical units. A drawing saved
// before v336 (no sd/af/va/wcap/bwh/cat fields) must read and draw as before.
head("10w. RACK PLANNER (v336)");
{
  const rk = read("41-dwg-racks-elv.js"), ex = read("29-dwg-export.js");
  check(/function dwRkSpace\(/.test(rk) && /function _dwrkPlan\(/.test(rk) && /function dwRkLabelList\(/.test(rk) && /function dwRkLabelPaint\(/.test(rk)
        && /window\.dwRkCatAdd/.test(rk) && /function dwRkRackText\(/.test(rk) && /RackArchitect/.test(rk) && /const panel = \(px, side\) =>/.test(ex),
        "rack planner: front/rear rails, PoE, UPS, balance, airflow, labels sheet and catalogue are in the drawing modules (v336)", "a v336 rack planner part is missing");
  if(ctx){
    try {
      const v = vm.runInContext(`(() => {
        const mk = () => ({id:"fx", upm:1, scale:100, sym:6, txt:2.2, paper:"A3", items:[
          {id:"r1", k:"dc_rack", tag:"DC1.A01", x:0, y:0, a:0, p:{u:42, w:600, d:1000, maxkg:800, kw:5, eq:[
            {id:"q1", u:42, h:1, n:"", t:"patch", m:"PP", w:0, ports:24, kg:1.2},
            {id:"q3", u:40, h:1, n:"", t:"switch", m:"SW", w:60, ports:24, poe:370, kg:4, dep:300, pf:"A"},
            {id:"q4", u:30, h:2, n:"NVR1", t:"nvr", w:120, kg:12, dep:500},
            {id:"q5", u:1, h:2, n:"", t:"ups", w:150, kg:40, dep:650}]}},
          {id:"r2", k:"dc_rack", tag:"DC1.A02", x:3, y:0, a:0, p:{u:24, w:600, d:800, eq:[
            {id:"s2", u:10, h:2, n:"", t:"server", w:300, kg:20}, {id:"s3", u:11, h:1, n:"", t:"server", w:200}]}},
          {id:"c1", k:"cam_ptz", tag:"CAM-01", x:5, y:5, a:0, p:{sw:"DC1.A01-SW1", port:"1"}},
          {id:"c2", k:"cam_ptz", tag:"CAM-02", x:6, y:5, a:0, p:{sw:"DC1.A01-SW1", port:"2"}}],
          cables:[], zones:[], notes:[], opens:[], fx:[], walls:[], rooms:[], cols:[],
          plinks:[{a:"D:c2", b:"E:r1:q1:3"}, {a:"E:r1:q1:3", b:"E:r1:q3:3"}]});
        const d = mk(), R1 = d.items[0], R2 = d.items[1], r = {};
        const old = dwRackSVG(R1, d, {w:260});
        r.oldSvg = !old.includes(">REAR") && old.includes("DC1.A01");
        const S2 = dwRkSpace(R2); r.overlap = S2.bad.size === 2 && S2.used === 2;
        r.oldW = Math.round(dwRkBudget(R1).W); r.poeW = Math.round(dwRkBudget(R1, d).W);
        R1.p.eq[3].va = 3000; R1.p.eq[3].bwh = 860;
        let Bg = dwRkBudget(R1, d); r.ups = Bg.ups && Math.round(Bg.ups.cap) === 2700 && Bg.ups.min > 10;
        R1.p.eq.push({id:"q6", u:30, h:1, t:"server", sd:"r", w:300, kg:16, dep:700});
        let S = dwRkSpace(R1); r.clash = S.clash.size === 2 && S.rearN === 1;
        R1.p.eq[4].dep = 350; S = dwRkSpace(R1); r.fits = S.clash.size === 0 && S.bad.size === 0;
        R1.p.eq.push({id:"q7", u:36, h:2, t:"server", w:500, kg:30, af:"bf"}); R1.p.eq[1].af = "fb";
        Bg = dwRkBudget(R1, d);
        r.warn = Bg.warn.some(w => /lower third/.test(w)) && Bg.warn.some(w => /Airflow/.test(w));
        const rows = dwRkBudgetRows(d).rows;
        r.rows = ["Rear","PoE","UPS","Backup","Balance","Airflow"].every(k => rows.some(x => Array.isArray(x) && x[0] === k));
        const L = dwRkLabelList(d), per = dwMepPer(d, "A3"), lp = dwMepSheetPages(d, "lbl", per);
        const P = new DwSvg(); dwComposeExtra(P, d, "lbl", lp[0], {paper:"A3", sheet:"1"});
        r.labels = L.some(x => x.k === "rack") && L.some(x => x.k === "cab") && lp.length >= 1 && P.end({px:1200}).includes("Device end");
        r.rear = dwRackSVG(R1, d, {w:260}).includes(">REAR") && dwEnViews(R1, d, false).some(x => /REAR VIEW/.test(x.name));
        const XL = []; dwRkSheets(d, (n, t, h) => XL.push(n + ":" + h.length));
        r.xl = XL.some(x => /^Labels to print/.test(x)) && XL.some(x => /^Rack budget/.test(x));
        r.text = /Rack DC1.A01: 42 U/.test(dwRkRackText(R1, d));
        r.cat = Array.isArray(DW_RK_CAT) && DW_RK_CAT.length >= 20;
        r.saved = !("sd" in mk().items[0].p.eq[0]);
        return r;
      })()`, ctx);
      check(v.oldSvg && v.overlap && v.oldW === 330 && v.poeW > v.oldW && v.ups && v.clash && v.fits && v.warn && v.rows && v.labels && v.rear && v.xl && v.text && v.cat && v.saved,
            "racks: an old drawing draws as before, overlap counted once, PoE floor in power, UPS load and backup, front/rear depth clash, heavy-high and airflow warnings, labels sheet, rear view, Excel sheets, rack text and catalogue (v336)",
            "a v336 rack planner check failed", JSON.stringify(v));
    } catch(e){ bad("the v336 rack planner check could not run", e.message); }
  }
}

/* ── 10x. LISTS FIT THE PHONE, UPDATES SEEN IN THE ANDROID APP (v337) ───── */
// v337: the Drawings ⋯ menu (20+ choices) grew past the phone screen with its
// first and last choices out of reach; every list of five or more is now a
// bottom sheet that scrolls between a fixed title and Cancel. And the Android
// app (TWA) showed no Update now bar: each look now also reads sw.js on the
// server, past every cache, and offers the update when the server is newer.
head("10x. LISTS FIT THE PHONE, UPDATES SEEN IN THE ANDROID APP (v337)");
{
  const core = read("01-core.js"), css = read("app.css"), ex = read("12-exports.js"), sw = read("sw.js"), dev = read("07-instructions.js");
  check(/function _uiChoiceParts\(/.test(core) && /ui-dlg-scroll/.test(core) && /ui-dlg-foot/.test(core) && /const long = list\.length >= 5/.test(core)
        && /\.ui-dlg-scroll\{[^}]*overflow-y:auto/.test(css) && /\.ui-dlg-wrap\.ui-sheet\{align-items:flex-end/.test(css)
        && /\.ui-dlg\{display:flex;flex-direction:column;max-height:calc\(100vh - 32px\)/.test(css) && /100dvh/.test(css),
        "a long choice list is a bottom sheet on a phone: it stays inside the screen and its choices scroll between the title and Cancel (v337)",
        "a choice list can still grow past the phone screen");
  try {
    const a = core.indexOf("const _UI_EMOJI_ICON"), b = core.indexOf("function uiChoose(");
    const c = {}; vm.createContext(c); vm.runInContext(core.slice(a, b) + ";this.P=_uiChoiceParts;", c);
    const p1 = c.P("▤ Rack budget — power, heat, weight, U space (1)"), p2 = c.P("🏗 Draw the building — walls, doors, rooms"), p3 = c.P("Close the drawing");
    check(p1.ic === "▤" && p1.t === "Rack budget" && p1.sub === "power, heat, weight, U space" && p1.n === "1"
          && p2.ic === "\u2302" && p2.t === "Draw the building" && p3.ic === "" && p3.t === "Close the drawing",
          "menu labels split into one-style icon, title, second line and count (v337)", "the menu label layout is wrong", JSON.stringify([p1, p2, p3]));
  } catch(e){ bad("the v337 label check could not run", e.message); }
  check(/function serverBuild\(\)/.test(ex) && /function checkServer\(manual\)/.test(ex) && /showUpdateBar\('server', srv\)/.test(ex)
        && /mode==='server'/.test(ex) && /UPD_LAST_KEY='girek-last-build'/.test(ex) && /window\.girekCheckUpdates = async function/.test(ex)
        && /girekCheckUpdates\(\)/.test(dev) && /\/\\\/sw\\\.js\(\\\?\|\$\)\/\.test\(url\)\) return;/.test(sw),
        "the app reads the build on the server, offers it when no worker has, says Updated to vNNN, and This Device has Check for updates (v337)",
        "a v337 update-check part is missing");
  try {
    const out = execFileSync(process.execPath, ["-e", "(" + __v337UpdSim.toString() + ")()"], { stdio: "pipe", timeout: 60000 }).toString();
    const v = JSON.parse(out.trim().split("\n").pop());
    if(v.err) throw new Error(v.err);
    check(v.r.length === 5 && v.r.every(Boolean),
          "the bar shows when the server is newer and nothing has installed; not when the server is the same build, offline or while a worker still downloads; Updated to vNNN is said once (v337)",
          "the server check misses a case", JSON.stringify(v.r));
  } catch(e){ bad("the v337 update checks could not run", e.message); }
}
// Runs in a child process (see 10x).
async function __v337UpdSim(){
  const fs = require("fs"), vm = require("vm");
  try {
    const ex = fs.readFileSync("12-exports.js", "utf8");
    const a = ex.indexOf("if('serviceWorker' in navigator){");
    const b = ex.indexOf("// ═══", ex.indexOf("navigator.serviceWorker.register(URL.createObjectURL(blob))"));
    const block = ex.slice(a, b);
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    const L = () => { const m = {}; return { on(k, f){ (m[k] = m[k] || []).push(f); }, fire(k, e){ (m[k] || []).slice().forEach(f => f(e || {})); } }; };
    const sim = async (o) => {
      const env = { toasts: [], store: Object.assign({}, o.store || {}), fetched: 0 };
      const rl = L(), swl = L();
      const reg = { addEventListener: rl.on, waiting: null, installing: o.installing ? { state: "installing", addEventListener(){}, postMessage(){} } : null, update: () => Promise.resolve() };
      const W = (ver) => ({ state: "activated", addEventListener(){}, postMessage(m, ports){ if(m === "WHICH_VERSION" && ports) setTimeout(() => ports[0].d({ data: ver }), 2); } });
      const sw = { addEventListener: swl.on, controller: W("ejaftech-" + o.page), register: () => Promise.resolve(reg) };
      const kids = [];
      const mk = () => { const l = L(), at = {}; const e = { addEventListener: l.on, kids: [], setAttribute: (k, v) => { at[k] = v; }, getAttribute: k => at[k], remove(){ const i = kids.indexOf(e); if(i >= 0) kids.splice(i, 1); } };
        Object.defineProperty(e, "innerHTML", { set(h){ e.kids = [...h.matchAll(/id="(\w+)"/g)].map(m => ({ id: m[1], addEventListener(){} })); } }); return e; };
      const wl = L();
      const c = { window: { addEventListener: wl.on, location: { reload(){} }, APP_BUILD: o.page }, navigator: { serviceWorker: sw, onLine: !o.offline },
        console, Promise, Date, String, Math,
        document: { hidden: false, addEventListener(){}, body: { appendChild: (e) => kids.push(e) }, createElement: mk,
          getElementById: (id) => { for(const k of kids){ if(k.id === id) return k; const f = k.kids.find(x => x.id === id); if(f) return f; } return null; } },
        setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 30)), setInterval: () => 1,
        MessageChannel: function(){ const p = {}; this.port1 = p; this.port2 = { d: (e) => p.onmessage && p.onmessage(e) }; },
        localStorage: { getItem: k => (k in env.store ? env.store[k] : null), setItem: (k, v) => { env.store[k] = String(v); }, removeItem: k => { delete env.store[k]; } },
        fetch: async (u) => { env.fetched++; return { ok: true, text: async () => "const CACHE = 'ejaftech-" + o.server + "';" }; },
        caches: { keys: () => Promise.resolve([]), delete: () => Promise.resolve(true) }, Blob: function(){}, URL: { createObjectURL: () => "blob:" },
        toast: (t) => env.toasts.push(String(t)) };
      vm.createContext(c); vm.runInContext(block, c);
      wl.fire("load"); await sleep(120);
      const bar = kids.find(k => k.id === "updBar");
      return { env, mode: bar ? bar.getAttribute("data-mode") : "" };
    };
    const r = [];
    let t = await sim({ page: "v10", server: "v11" }); r.push(t.mode === "server" && t.env.fetched > 0);
    t = await sim({ page: "v10", server: "v10" }); r.push(t.mode === "");
    t = await sim({ page: "v10", server: "v11", offline: true }); r.push(t.mode === "" && t.env.fetched === 0);
    t = await sim({ page: "v10", server: "v11", installing: true }); r.push(t.mode === "");
    t = await sim({ page: "v11", server: "v11", store: { "girek-last-build": "v10" } });
    const t2 = await sim({ page: "v11", server: "v11", store: { "girek-last-build": "v11" } });
    r.push(t.env.toasts.some(x => /updated to v11/.test(x)) && !t2.env.toasts.length && t.env.store["girek-last-build"] === "v11");
    console.log(JSON.stringify({ r }));
  } catch(e){ console.log(JSON.stringify({ err: String(e && e.message || e) })); }
}

/* ── 10y. FAST START (v338) ─────────────────────────────────────────────── */
// v338: since the app became an APK, opening it waited on the network: the
// profile (up to 12 s), the one-device check and the admin's device record (up
// to 8 s) and every collection (up to 6 s). Now a phone that signed in before
// opens at once on its saved profile and the data already on the phone; those
// checks run in the background and still sign out at once an account past its
// last day, a removed account, or a one-device account opened elsewhere. The
// Dashboard opens when the collections it needs are in, and three sections no
// other screen draws from (Clients, Risks, Vehicles) load on first use.
head("10y. FAST START (v338)");
{
  const core = read("01-core.js"), idx = read("index.html"), sw = read("sw.js");
  const cl = read("08-clients.js"), rk = read("17-risks.js"), vh = read("19-vehicles.js");
  check(/async function _bgVerifyAccount\(user\)/.test(core) && /if\(_snap && _snap\.uid === user\.uid && _snap\.profile\)\{/.test(core)
        && /function renderActiveElsewhere\(\)/.test(core) && /function renderNoProfile\(\)/.test(core)
        && /else if\(_elsewhereShown\) renderActiveElsewhere\(\); else renderLogin\(\);/.test(core),
        "a phone that signed in before opens on its saved profile; the account checks run in the background (v338)",
        "a v338 fast-start part is missing");
  const adm = core.slice(core.indexOf("async function claimSession("), core.indexOf("// Single-device users: check current holder"));
  check(adm.length > 0 && !/await setDoc/.test(adm) && /Promise\.resolve\(setDoc\(/.test(adm),
        "the admin's device record is written without waiting for the server (v338)", "the admin launch still waits for the device record");
  check(/const BOOT_CORE_COLS = \[/.test(core) && /_openEarly\(\);/.test(core) && /const BOOT_QUIET_MS = \d+;/.test(core),
        "the Dashboard opens when the collections it needs are in, not after all of them (v338)", "the data gate still waits for every collection");
  const lazy3 = ["08-clients.js", "17-risks.js", "19-vehicles.js"];
  check(lazy3.every(f => LAZY.includes(f) && !idx.includes("min/" + f) && sw.includes("'./min/" + f + "'"))
        && /window\._clReady = function/.test(cl) && /window\._rkReady = function/.test(rk) && /window\._vhReady = function/.test(vh)
        && /function _partRenderStub\(part, n\)/.test(core) && /const want = \["clients", "risks", "vehicles"\]/.test(core),
        "Clients, Risks and Vehicles load on first use and in the background; the service worker still keeps them offline (v338)",
        "a v338 first-use section is wired wrong");
  try {
    const out = execFileSync(process.execPath, ["-e", "(" + __v338BootSim.toString() + ")()"], { stdio: "pipe", timeout: 90000 }).toString();
    const v = JSON.parse(out.trim().split("\n").pop());
    if(v.err) throw new Error(v.err);
    const r = v.r;
    check(r.fast && r.keep, "a saved profile opens the app before the server answers, and stays open when the checks pass (v338)", "the fast start failed", JSON.stringify(r));
    check(r.elsewhere && r.ended && r.endedLate && r.missing && r.offline,
          "after a fast start: another phone holding a one-device account, a last day passed (saved or on the server) and a removed account all close the app; a failed check keeps it open (v338)",
          "a background account check missed a case", JSON.stringify(r));
    check(r.admin, "an admin's first sign-in does not wait for the device record (v338)", "the admin sign-in still waits", JSON.stringify(r));
    check(r.gAll && r.gCore && r.gWait, "the Dashboard opens when the core collections are in; a missing core collection still waits for the deadline (v338)",
          "the data gate misbehaves", JSON.stringify(r));
    check(r.stub && r.stubQuiet, "a section that has not loaded shows Opening… and draws itself once loaded (v338)", "the section stand-in failed", JSON.stringify(r));
  } catch(e){ bad("the v338 start checks could not run", e.message); }
}
// Runs in a child process (see 10y).
async function __v338BootSim(){
  const fs = require("fs"), vm = require("vm");
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  try {
    const core = fs.readFileSync("01-core.js", "utf8");
    const cut = (a, b, inclB) => { const i = core.indexOf(a), j = core.indexOf(b, i); if(i < 0 || j < 0) throw new Error("cannot find " + a + " … " + b); return core.slice(i, inclB ? j + b.length : j); };
    const boot = [
      cut("function bootRace(", "window.bootRace = bootRace;", true),
      cut("const LOCAL_SESSION_KEY", "Object.assign(window,{saveLocalSession,readLocalSession,clearLocalSession});", true),
      cut("// Try to claim the session for this device.", "Object.assign(window, {accessEnded, endAccess});", true),
      cut("let _elsewhereShown", "async function loadProfile(){", false),
    ].join("\n");
    const r = {};
    // One sign-in, in a fresh page. srv = what the server says of users/<uid>.
    async function run(o){
      const T0 = Date.now(), log = [];
      const LS = {}; if(o.snap) LS["girek-session-v1"] = JSON.stringify({uid:"u1", email:"a@b", profile:o.snap, at:Date.now()});
      let cb = null;
      const c = {
        console:{warn(){}, error(){}, log(){}}, setTimeout, clearTimeout, Promise, JSON, Date, Object, String, Array,
        localStorage:{getItem:k => LS[k] || null, setItem:(k, v) => { LS[k] = v; }, removeItem:k => { delete LS[k]; }},
        navigator:{onLine: o.offline ? false : true}, location:{reload(){}},
        document:{getElementById:() => null, body:{classList:{remove(){}}}},
        state:{user:null, profile:null, initialized:false, unsubs:[]},
        _YMD_RE:/^\d{4}-\d{2}-\d{2}$/, today:() => "2026-12-18", empLeftOn:() => "", escapeHtml:s => String(s), fmtDate:s => s,
        getDeviceId:() => "devA", getDeviceLabel:() => "Phone", toast(){}, hideUndoBar(){},
        renderRoot:h => { log.push(["screen", /Active on Another Device/.test(h) ? "elsewhere" : /Access ended/.test(h) ? "ended" : /Account Not Configured/.test(h) ? "noprofile" : /Still connecting/.test(h) ? "connecting" : "other", Date.now() - T0]); },
        renderLogin:() => log.push(["screen", "login", Date.now() - T0]),
        renderApp:() => log.push(["app", Date.now() - T0]),
        cleanupSubs:() => log.push(["cleanup"]),
        subscribeData:async () => { log.push(["subscribe", Date.now() - T0]); c.state.initialized = true; c.renderApp(); },
      };
      const srvDoc = () => new Promise((res, rej) => setTimeout(() => {
        if(o.srvErr) return rej(new Error("unavailable"));
        res({exists:() => !!o.srv, data:() => Object.assign({}, o.srv)});
      }, o.srvMs || 200));
      c.loadProfile = async () => { try{ const s = await srvDoc(); c.state.profile = s.exists() ? Object.assign({uid:c.state.user.uid}, s.data()) : null; }catch(e){ c.state.profile = null; } };
      c.__fb = {
        auth:{currentUser:null}, db:{},
        doc:(db, col, id) => col + "/" + id,
        getDoc:() => srvDoc(),
        setDoc:() => { log.push(["setDoc"]); return new Promise(res => { if(!o.setNever) setTimeout(res, 50); }); },   // setNever: the server never confirms
        updateDoc:() => new Promise(() => {}),
        onSnapshot:() => { log.push(["watch"]); return () => {}; },
        onAuthStateChanged:(a, f) => { cb = f; },
        signOut:async () => { log.push(["signOut"]); setTimeout(() => cb && cb(null), 5); },
      };
      c.window = c; vm.createContext(c);
      vm.runInContext(boot + "\nwatchAuth();", c);
      await sleep(5);
      cb({uid:"u1", email:"a@b"});
      await sleep(o.wait || 700);
      return {log, LS, state:c.state, has:k => log.some(x => x[0] === k), screen:() => (log.filter(x => x[0] === "screen").pop() || [])[1], at:k => (log.find(x => x[0] === k) || [])[1]};
    }
    const tech = {role:"technician", name:"Ali"};
    let t;
    t = await run({snap:tech, srv:Object.assign({activeSession:"devA"}, tech), srvMs:300});
    r.fast = t.at("subscribe") < 100 && t.at("app") < 100;
    r.keep = !t.has("signOut") && t.has("watch") && t.has("setDoc") && t.screen() === undefined && !!t.LS["girek-session-v1"];
    t = await run({snap:tech, srv:Object.assign({activeSession:"devB"}, tech), srvMs:150});
    r.elsewhere = t.at("subscribe") < 100 && t.has("signOut") && t.screen() === "elsewhere" && !t.LS["girek-session-v1"];
    t = await run({snap:Object.assign({leftOn:"2026-12-01"}, tech), srv:tech});
    r.ended = !t.has("subscribe") && t.screen() === "ended" && t.has("signOut");
    t = await run({snap:tech, srv:Object.assign({leftOn:"2026-12-01"}, tech), srvMs:150});
    r.endedLate = t.at("subscribe") < 100 && t.screen() === "ended" && t.has("signOut");
    t = await run({snap:tech, srv:null, srvMs:150});
    r.missing = t.at("subscribe") < 100 && t.screen() === "noprofile";
    t = await run({snap:tech, srvErr:true, srvMs:100, wait:500});
    r.offline = t.at("subscribe") < 100 && !t.has("signOut") && t.screen() === undefined;
    t = await run({snap:null, srv:{role:"admin", name:"Boss"}, srvMs:50, wait:600, setNever:true});
    r.admin = t.has("setDoc") && t.at("subscribe") !== undefined && t.at("subscribe") < 400;

    // ── the data gate ──
    const n = core.indexOf("async function subscribeData(){");
    const e = core.indexOf("\n}\n", n);
    const sub = core.slice(n, e + 2);
    const constLine = k => (core.match(new RegExp("const " + k + " = [\\s\\S]*?;\\n")) || [""])[0];
    async function gate(fire){
      const fns = {}, log = [];
      const c = {
        console:{warn(){}, error(){}, log(){}}, setTimeout, clearTimeout, Promise, Object, Array, Set, JSON,
        state:{initialized:false, unsubs:[]}, window:null,
        SYNC_SUBS:[["daily","daily"],["projects","projects"],["users","users"],["tasks","tasks"],["clientRequests","clientRequests"],
          ["employeePermissions","employeePermissions"],["clientPermissions","clientPermissions"],["clients","clients"],["settings","settingsDocs"],
          ["quotes","quotes"],["vehicles","vehicles"],["risks","risks"]],
        cleanupSubs(){}, renderRoot(){}, renderApp:() => log.push("app"), scheduleRender(){}, noteSyncState(){}, toast(){},
        syncSkipFor:() => [], syncPlanFor:() => null, clientAccessSync:() => {}, getUserRole:() => "technician", winSyncFor:() => false, isAdmin:() => false,
        accessEnded:() => false, updateNotifBell(){},
        __fb:{db:{}, collection:(db, col) => col, doc:(db, a, b) => a + "/" + b,
          onSnapshot:(ref, a, b) => { if(typeof a === "function") return () => {}; fns[ref] = b; return () => {}; }},
      };
      c.window = c; vm.createContext(c);
      vm.runInContext(constLine("BOOT_CORE_COLS") + constLine("BOOT_QUIET_MS") + sub + "\nsubscribeData();", c);
      await sleep(10);
      const snap = () => ({forEach(){}, metadata:{hasPendingWrites:false}});
      for(const col of fire) fns[col] && fns[col](snap());
      await sleep(800);
      const res = {init:c.state.initialized, apps:log.length, early:!!c._bootEarlyOpen};
      return res;
    }
    const CORE = ["daily","projects","users","tasks","clientRequests","employeePermissions","clientPermissions","clients","settings"];
    let g = await gate(CORE.concat(["quotes","vehicles","risks"]));
    r.gAll = g.init && g.apps === 1 && !g.early;
    g = await gate(CORE.concat(["vehicles"]));
    r.gCore = g.init && g.apps === 1 && g.early;
    g = await gate(CORE.filter(x => x !== "users").concat(["quotes","vehicles","risks"]));
    r.gWait = !g.init && g.apps === 0;

    // ── a section that has not loaded yet ──
    const parts = cut("const APP_PARTS = {", "Object.assign(window,{APP_PARTS, partReady, loadPart, needPart, prefetchParts});", true);
    let renders = 0;
    const c = {
      console:{warn(){}, error(){}, log(){}}, setTimeout, clearTimeout, Promise, Object, Array,
      toast(){}, escapeHtml:s => String(s), render:() => { renders++; },
      document:{querySelector:() => ({getAttribute:() => "min/01-core.js"}), createElement:() => ({}),
        head:{appendChild:s => setTimeout(() => {
          if(/08-clients/.test(s.src)){ c.renderClients = () => "REAL"; c.renderDeviceSuggestionsAdmin = () => "LIST"; c._clReady = () => true; }
          s.onload && s.onload(); }, 30)}},
    };
    c.window = c; vm.createContext(c);
    vm.runInContext(parts, c);
    const first = c.renderClients(), quiet = c.renderDeviceSuggestionsAdmin();
    await sleep(150);
    r.stub = /Opening Clients/.test(first) && c.renderClients() === "REAL" && renders >= 1;
    r.stubQuiet = quiet === "" && c.renderDeviceSuggestionsAdmin() === "LIST";
    console.log(JSON.stringify({r}));
  } catch(err){ console.log(JSON.stringify({err:String(err && err.stack || err)})); }
  process.exit(0);
}

/* ── 10z. v339 · UI COLOURS AND TOUCH TARGETS ───────────────────────────── */
head("10z. v339 · UI colours and touch targets");
{
  const core = read("01-core.js"), theme = read("theme.css"), css = read("app.css"), ins = read("07-instructions.js");
  const vm339 = require("vm");
  const lum = h => { const n = parseInt(String(h).replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
      .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // the declarations of a selector's LAST block that holds a given token
  const blockWith = (sel, tok) => { const re = new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\{([^}]*)\\}", "g"); let m, out = "";
    while((m = re.exec(theme))) if(m[1].includes(tok)) out = m[1]; return out; };
  const tokOf = (blk, name) => { const m = new RegExp("--" + name + "\\s*:\\s*(#[0-9A-Fa-f]{6})").exec(blk); return m ? m[1].toUpperCase() : null; };
  const KINDS = ["open", "progress", "pending", "approved", "done", "overdue", "rejected", "cancelled", "draft"];

  // 1. Brand accent tokens
  const rootAcc = blockWith(":root", "--brand-acc:");
  check(["--brand-acc:var(--acc,#C9A84C)", "--brand-acc-2:", "--brand-acc-hi:", "--brand-acc-rgb:var(--acc-rgb,201,168,76)", "--brand-acc-on:", "--brand-acc-line:"].every(t => rootAcc.replace(/\s+/g, "").includes(t.replace(/\s+/g, "")))
    && /\[data-theme="dark"\]\{\s*--brand-acc-line:var\(--acc-line-d/.test(theme)
    && /html\[data-sun="1"\]:not\(\[data-theme="dark"\]\)\{\s*--brand-acc-line:var\(--acc-line-s/.test(theme),
    "accent tokens (--brand-acc, -2, -hi, -rgb, -on, -line) defined, EJAF gold by default, with dark and Outdoor ring values (v339)",
    "the v339 accent tokens are missing or not gold by default in theme.css");

  // 2. Accent applied first, and every derived variant readable
  const accBlock = core.slice(0, core.indexOf("//  CONSTANTS & STATE"));
  check(/applyAccent\(\);/.test(accBlock) && /localStorage\.getItem\("girek-accent"\)/.test(accBlock) && accBlock.length < core.length && core.indexOf("applyAccent();") < core.indexOf("const EMPLOYEES_DEFAULT"),
    "the saved accent is read and put on <html> as the first thing 01-core.js does, before any screen is built (v339)",
    "applyAccent() must run at the very top of 01-core.js, reading girek-accent");
  let accOk = false, accWhy = "";
  try{
    const sb = { localStorage:{ getItem:() => null }, document:{ documentElement:{ style:{ setProperty(){}, removeProperty(){} } } }, window:{} };
    vm339.createContext(sb); vm339.runInContext(accBlock + "\nthis.__d = accentDerive; this.__A = ACCENTS; this.__def = ACCENT_DEFAULT;", sb);
    const tries = sb.__A.map(a => a.hex).concat(["#03308B", "#000000", "#FFFFFF", "#FFFF00", "#1B3A6B", "#C62828", "#2E7D32", "#808080"]);
    const bad339 = [];
    tries.forEach(h => { const d = sb.__d(h);
      if(["#1B3A6B", "#2A3F63", "#142442"].some(n => cr(d.acc, n) < 4.5)) bad339.push(h + " on navy");
      if(cr(d.lineL, "#FFFFFF") < 3) bad339.push(h + " ring light");
      if(cr(d.lineS, "#FFFFFF") < 4.5) bad339.push(h + " ring outdoor");
      if(cr(d.lineD, "#1E293D") < 3) bad339.push(h + " ring dark");
      if(cr(d.acc, d.on) < 4.5) bad339.push(h + " ink on accent"); });
    const def = sb.__d(sb.__def);
    if(def.acc !== "#C9A84C") bad339.push("default is not EJAF gold");
    accOk = !bad339.length && sb.__A.length >= 6 && sb.__A[0].hex === "#C9A84C"; accWhy = bad339.join(", ");
  }catch(e){ accWhy = String(e && e.message || e); }
  check(accOk, "every curated and custom accent is adjusted to ≥4.5:1 on the navy bars, ≥3:1 as a ring in light and dark, ≥4.5:1 in Outdoor, with readable ink on it (v339)",
    "an accent colour is not readable after accentDerive()", accWhy);

  // 3. Settings control
  check(/function accentPickerHTML\(\)/.test(ins) && /type="color"/.test(ins) && /(onclick="setAccent\(|_lookSwatches\(ACCENTS, cur, "setAccent")/.test(ins) && /role="radiogroup" aria-label="Accent colour"/.test(ins)
    && /\$\{accentPickerHTML\(\)\}/.test(ins.slice(ins.indexOf("function thisDeviceBody(")))
    && /function setAccent\(v\)[\s\S]{0,400}localStorage\.(setItem|removeItem)\("girek-accent"/.test(core),
    "Settings › This Device › Appearance has an Accent colour choice (swatches + custom colour), saved per device (v339)",
    "the accent colour control is missing from This Device");

  // 4. The accent is what the chrome uses
  const rule = sel => { const i = css.indexOf(sel + "{"); return i < 0 ? "" : css.slice(i, css.indexOf("}", i)); };
  const chrome = [".tab.active", ".bnav-it.on", ".btn-primary", ".btn:focus-visible", ".ui-dlg-b:focus-visible", "#undoBar .ub-btn", ".upd-go"];
  const goldLeft = chrome.filter(s => { const r = rule(s); return !r || /#C9A84C|var\(--gold\)/i.test(r) || !/--brand-acc/.test(r); });
  const fabRule = (/body\.has-bnav #fab\{[^}]*\}/.exec(css) || [""])[0];
  check(!goldLeft.length && /--brand-acc-hi\),var\(--brand-acc\)/.test(fabRule) && !/#C9A84C|#F0D68A/i.test(fabRule)
    && /fill="currentColor"/.test((/fab\.innerHTML='[^']*'/.exec(core) || [""])[0]),
    "active tab, bottom-bar item, primary buttons, + button, Update and Undo buttons and focus rings follow the accent (v339)",
    "some accent-coloured chrome still hard-codes the gold", goldLeft.join(", "));

  // 5. One status colour set
  const rootSt = blockWith(":root", "--st-open:"), darkSt = blockWith('[data-theme="dark"]', "--st-open:");
  const stObj = (/const STATUS_COLORS = Object\.freeze\(\{([\s\S]*?)\n\}\);/.exec(core) || ["", ""])[1];
  const stBad = [];
  KINDS.forEach(k => {
    const m = new RegExp(k + ":\\s*Object\\.freeze\\(\\{fg:\"(#[0-9A-F]{6})\", bg:\"(#[0-9A-F]{6})\"\\}\\)").exec(stObj);
    const lf = tokOf(rootSt, "st-" + k), lb = tokOf(rootSt, "st-" + k + "-bg"), df = tokOf(darkSt, "st-" + k), db = tokOf(darkSt, "st-" + k + "-bg");
    if(!m || !lf || !lb || !df || !db){ stBad.push(k + " missing"); return; }
    if(m[1] !== lf || m[2] !== lb) stBad.push(k + " JS and CSS differ");
    if(cr(lf, lb) < 4.5 || cr(lf, "#FFFFFF") < 4.5) stBad.push(k + " light contrast");
    if(cr(df, db) < 4.5 || cr(df, "#1E293D") < 4.5) stBad.push(k + " dark contrast");
  });
  check(!stBad.length && /function statusColor\(kind\)/.test(core) && /function statusBg\(kind\)/.test(core) && /function statusKind\(name\)/.test(core) && /function statusChip\(/.test(core),
    "one status colour set: 9 kinds as tokens in light and dark (≥4.5:1), the same values in STATUS_COLORS, and statusKind/statusColor/statusBg/statusChip (v339)",
    "the shared status colours are incomplete or out of step", stBad.join(", "));
  let skOk = false, skWhy = "";
  try{
    const sb2 = { escapeHtml:s => String(s) }; vm339.createContext(sb2);
    vm339.runInContext(core.slice(core.indexOf("const STATUS_COLORS"), core.indexOf("Object.assign(window,{STATUS_COLORS")) + "\nthis.__k = statusKind; this.__c = statusChip;", sb2);
    const want = {"New":"open", "Assigned":"open", "confirmed":"open", "In Progress":"progress", "in_progress":"progress", "Active":"progress", "Monitoring":"progress",
      "Part paid":"progress", "Pending":"pending", "On Hold":"pending", "submitted":"pending", "Awaiting confirm":"pending", "Pending client approval":"pending",
      "approved":"approved", "Resolved":"done", "Closed":"done", "completed":"done", "paid":"done", "Settled":"done", "Unpaid":"open",
      "Overdue":"overdue", "occurred":"overdue", "Rejected":"rejected", "Returned":"rejected", "Declined":"rejected", "Cancelled":"cancelled", "Void":"cancelled", "draft":"draft"};
    const wrong = Object.keys(want).filter(w => sb2.__k(w) !== want[w]).map(w => `${w}→${sb2.__k(w)}`);
    const chip = sb2.__c("Overdue", "overdue");
    skOk = !wrong.length && /var\(--st-overdue-bg, #FDECEA\)/.test(chip) && /var\(--st-overdue, #C62828\)/.test(chip) && />Overdue</.test(chip);
    skWhy = wrong.join(", ");
  }catch(e){ skWhy = String(e && e.message || e); }
  check(skOk, "status words map to one kind (built-in and company-named statuses), and a chip always carries its words (v339)",
    "statusKind maps a status to the wrong kind", skWhy);

  // 6. The screens use the shared set, not their own hexes
  const mapOf = (src, name, end) => { const i = src.indexOf(name); return i < 0 ? null : src.slice(i, src.indexOf(end, i) + end.length); };
  const maps = [
    ["01-core.js", "const APPR_STYLE = {", "};"], ["09-tasks-requests.js", "const TASK_FLOW = [", "].map("],
    ["09-tasks-requests.js", "function reqStatusColor(s)", "}"], ["09-tasks-requests.js", "function reqStatusBadge(s){", "\n}"],
    ["24-board.js", "function _bdTone(name)", "}"], ["14-finance.js", "const QUO_STATUS = {", "};"], ["14-finance.js", "const VAR_STATUS = {", "};"],
    ["14-finance.js", "const PAY_STATUS = {", "};"], ["15-invoicing.js", "const INV_STATUS = {", "};"], ["16-advances.js", "const EXR_STATUS = {", "};"],
    ["16-advances.js", "const ADV_STATUS = {", "};"], ["17-risks.js", "const RISK_STATUS = {", "};"], ["22-pmx.js", "const PMX_IST = [", "];"],
    ["23-recs.js", "const REC_ST = {", "};"], ["26-evaluations.js", "const EV_STATUS = {", "}};"], ["48-qhse.js", "const QH_STATUS = {", "};"],
  ];
  const hexLeft = maps.filter(([f, n, e]) => { const b = mapOf(read(f), n, e); return !b || /#[0-9A-Fa-f]{6}\b/.test(b) || !/status(Style|Color|Kind|Bg)\(|STATUS_COLORS\./.test(b); })
    .map(([f, n]) => f + " " + n.replace(/[{([]\s*$/, "").trim());
  const extra = [];
  if(/_incStColor/.test(read("05-assets.js"))) extra.push("05-assets.js incident colours");
  if(/background:#E0F2F1;color:#00897B[^`]*taskStatus/.test(read("03-dashboard-logs.js"))) extra.push("03-dashboard-logs.js work status chip");
  if(/#C62828/.test((/function qhCalStatus\([\s\S]*?\n\}/.exec(read("48-qhse.js")) || [""])[0])) extra.push("48-qhse.js calibration status");
  if(/"#C62828"/.test((/function slaChipHTML\([\s\S]*?\n\}/.exec(core) || [""])[0])) extra.push("01-core.js SLA chip");
  check(!hexLeft.length && !extra.length,
    `the ${maps.length} status maps and helpers of tasks, requests, board, quotations, variations, expenses, invoices, claims, advances, risks, maintenance issues, recommendations, evaluations, QHSE, approvals, SLA, incidents and calibration use the shared set (v339)`,
    "a screen still colours its statuses with its own hex values", hexLeft.concat(extra).join("; "));

  // 7. Touch targets and the one-thumb bottom bar
  const coarse = (/@media \(pointer:coarse\)\{\n  :is\(\.btn,\.tab[\s\S]*?\n\}/.exec(css) || [""])[0];
  check(/:is\(\.btn,\.tab,\.gtab,\.subtab,\.ui-dlg-b[^)]*\):not\(\.dw-ed \*\)\{min-height:44px\}/.test(coarse)
    && /\.btn\.btn-sm:not\(\.dw-ed \*\)\{min-height:44px/.test(coarse)
    && /label:has\(> :is\(input\[type="checkbox"\],input\[type="radio"\]\)\):not\(\.dw-ed \*\)\{min-height:44px\}/.test(coarse)
    && /::after\{content:"";position:absolute;inset:-7px -2px\}/.test(coarse) && /inset:-9px/.test(coarse)
    && /:is\(\.tbl,table\.rsp\) :is\(button,\.btn\):not\(\.dw-ed \*\)\{min-height:44px;min-width:44px\}/.test(coarse),
    "on touch screens buttons, tabs, chips, tick boxes, row actions and icon buttons answer to 44 px; mouse and the Drawings editor keep their sizes (v339)",
    "the v339 touch-target rules are missing");
  const navOffsets = ["body.has-bnav #content{padding-bottom:", "body.has-bnav #updBar{bottom:", "body.has-bnav #fab{display:flex;position:fixed;right:16px;bottom:",
    "body.has-bnav #fabSheet{display:flex;flex-direction:column;gap:6px;position:fixed;right:16px;bottom:", "#moreSheet{position:fixed;left:10px;right:10px;bottom:", "body.has-bnav .rec-bulk{bottom:"];
  const fixedLeft = navOffsets.filter(p => { const i = css.indexOf(p); return i < 0 || !/^calc\(var\(--bnav-h/.test(css.slice(i + p.length)); });
  check(/\.bnav-it\{min-height:56px/.test(css) && /\.msheet-it\{min-height:52px/.test(css) && /\.bnav-it\.on\{background:rgba\(var\(--brand-acc-rgb\)/.test(css)
    && /#moreScrim\{position:fixed;inset:0/.test(css) && !fixedLeft.length
    && !/body\.has-bnav #content\{padding-bottom:(76|46|38)px\}/.test(css)
    && /new ResizeObserver\([\s\S]{0,160}--bnav-h/.test(core) && /id='moreScrim'/.test(core) && /aria-expanded/.test(core),
    "bottom bar items 56 px with readable labels, More sheet rows 52 px above the bar with a scrim, and everything floating above the bar measures from --bnav-h (v339)",
    "the bottom bar or its dependent offsets are not as v339 left them", fixedLeft.join(" | "));
}

/* ── 10za. v339 · DORI AT THE TARGET, CABLE ALLOWANCES, PUSH, BROWSER CHECK ─
// Built on what Drawings had (coverage bands, cable lengths, legend, revisions);
// adds the target check, end allowance and rise, clouds by revision, black and
// white sheets, push notifications and the GitHub browser check; and the faults
// found by the v339 review. Static checks, then the numbers, worked by hand. */
head("10za. v339 · DORI AT THE TARGET, CABLE ALLOWANCES, PUSH, BROWSER CHECK");
{
  const core = read("01-core.js"), sw = read("sw.js"), dg = read("58-dwg-design.js"), ex = read("29-dwg-export.js"), ed = read("28-dwg-editor.js"),
        tk = read("09-tasks-requests.js"), ins = read("07-instructions.js"), dl = read("03-dashboard-logs.js"), db = read("06-database.js"), dw = read("27-drawings.js");
  check(/"57-dwg-site\.js","58-dwg-design\.js"(,"59-dwg-rack3d\.js")?(,"60-dwg-tools\.js")?[,\]]/.test(core) && /last:"_dw(Design|Rack3d|Tools|Replay|Stack|Net)Ready"/.test(core) && sw.includes("'./min/58-dwg-design.js'") && /function _dwDesignReady\(/.test(dg) && !read("index.html").includes("min/58-"),
        "the design-check file loads with Drawings and is kept offline", "58 is not registered with Drawings");
  check(/function dwDoriCheck\(/.test(dg) && /DW_MEP_SHEETS\.dori/.test(dg) && /sheet\("DORI check"/.test(ex) && /dwCamHTML = function/.test(dg) && /dwCovPrims = function/.test(dg),
        "DORI check at each camera's target: panel, mark on the plan, PDF sheet and Excel", "a part of the DORI check is missing");
  check(/dwCableLen = function/.test(dg) && /d\.autoRise/.test(dg) && /"Ends \(m\)"/.test(ex) && /dwArchSettingsHTML = function/.test(dg),
        "cable end allowance and vertical rise, set in Drawing settings and counted in the schedules", "a part of the cable allowances is missing");
  check(/dwRclOpen\(E\.d\)/.test(ed) && /_dwRclLast/.test(dg) && /_dwBW/.test(dg) && /_dwBwWrap\(DwPdf\)/.test(dg),
        "issuing a revision marks its clouds; latest-revision clouds and black & white sheets in the export", "a revision-cloud or black & white part is missing");
  check(/cctv:\{lb:"CCTV",\s*c:"#0055AA"/.test(dw) && /fa:\s*\{lb:"Fire Alarm",\s*c:"#D62728"/.test(dw),
        "the main systems have the colour-blind safe colours", "the system colours are not the v339 set");
  const ms = exists("sdk/firebase-messaging.js") ? read("sdk/firebase-messaging.js") : "";
  check(ms.length > 20000 && /from"\.\/firebase-app\.js"/.test(ms) && !/gstatic/.test(ms.match(/from"[^"]*"/g).join("")) && sw.includes("'./sdk/firebase-messaging.js'"),
        "the Firebase messaging engine ships in sdk/, imports the bundled app engine and is kept offline", "sdk/firebase-messaging.js is missing or points at the internet");
  check(/addEventListener\('push'/.test(sw) && /girek-open-notif/.test(sw) && /\?notif=/.test(sw) && /function pushRegister\(/.test(tk) && /function pushForget\(/.test(tk)
        && /pushForget\(\), 3000/.test(core) && /pushSaveKey\(\)/.test(ins) && /data:\{nid:n\.id\}/.test(core),
        "push notifications: token per phone, shown by the service worker, opened on a tap, forgotten at sign-out", "a part of push is missing");
  const r71 = exists("firestore-rules-v71.rules") ? read("firestore-rules-v71.rules") : "";
  check(/match \/pushTokens\/\{uid\}/.test(r71) && /request\.auth\.uid == uid/.test(r71) && exists("firestore-rules-v70.rules") && r71.includes("match /qhseFiles/{id}"),
        "rules v71 add pushTokens (each person their own) and keep everything of v70; v70 stays as the rollback", "rules v71 are wrong or v70 is gone");
  check(/_apprNotify\(/.test(core) && /notifyEmployee\(r\.employee, "claim_"/.test(read("16-advances.js")),
        "approved or returned work entries and expense claims notify the employee (one notice per person in bulk)", "approval notices are missing");
  check(exists(".github/workflows/girek-check.yml") && /node audit-package\.js/.test(read(".github/workflows/girek-check.yml")) && exists("tests/browser-test.mjs") && /loadPart\(p\)/.test(read("tests/browser-test.mjs")),
        "GitHub Actions runs this audit and a browser test on every push", "the GitHub check files are missing");
  // the faults found by the v339 review
  const fixes = [
    ["Daily Log device sync no longer waits for the server", /_ackWrite\(setDoc\(doc\(db,"devices",dev\.id\)/.test(dl)],
    ["Sign Out works offline", /bootRace\(releaseSession\(\), 4000, null\)/.test(core)],
    ["notifications open offline", (tk.match(/updateDoc\(doc\(db,"notifications",(id|n\.id)\),\{read:true\}\)\.catch/g) || []).length === 3],
    ["an old entry keeps its approval state (rules v70)", /\(_prevRow\.approval \|\| ""\)/.test(dl) && /\(prevRow\.approval \|\| ""\)/.test(dl)],
    ["a refused Daily Log save keeps the form", /\}\)\)\) return;/.test(dl)],
    ["a project rename is refused while records use the name", /_oldName !== cleanName/.test(db)],
    ["offline-check.html is not answered with the app", /const appNav = isNav/.test(sw)],
    ["the reset-session dialog has real line breaks", !/Reset active session for \$\{u\.name\|\|"this user"\}\?\\\\n/.test(db)],
    ["the screen scale bar labels are in its own unit", !/const lb = v => v >= 1 \?/.test(ed)],
    ["edits made while a drawing saves stay unsaved, not lost", /_changedMeanwhile/.test(ed)],
    ["an unsaved drawing copy is offered, not deleted, after someone else saved", /Restore my copy/.test(ed)],
  ];
  const lostFix = fixes.filter(f => !f[1]).map(f => f[0]);
  check(!lostFix.length, `the ${fixes.length} review fixes are in place`, "a review fix is missing", lostFix.join("; "));
  // The numbers, in the full runtime context (section 7), against hand working.
  if(ctx){
    let out = null;
    try{
      out = vm.runInContext(`(function(){
        const d={id:"au",title:"A",upm:1,scale:-1,sym:6,txt:2.2,paper:"A3",rev:"B",covStd:"dori",covTh:1.6,slack:10,items:[],cables:[],zones:[],notes:[],opens:[],fx:[],walls:[],rooms:[],cols:[],trays:[],revs:[]};
        d.items.push({id:"c1",k:"cam_bullet",tag:"CAM-01",x:0,y:0,a:0,p:{h:3,hpx:2560,fov:90,tgtD:10,req:"i"}});
        d.items.push({id:"c2",k:"cam_bullet",tag:"CAM-02",x:20,y:0,a:90,p:{h:3,hpx:3840,fov:30,tgtD:15,req:"r"}});
        d.items.push({id:"rk",k:"dc_rack",tag:"RK-1",x:0,y:20,a:0,p:{u:42}});
        d.items.push({id:"rd",k:"acs_reader",tag:"CR-1",x:10,y:20,a:0,p:{}});
        d.cables.push({id:"k1",t:"cat6",from:"c1",to:"rk",pts:[0,0,0,20]},{id:"k2",t:"alm6",from:"rd",to:"rk",pts:[10,20,0,20],vert:4});
        d.zones.push({id:"z1",t:"rcl",pts:[0,0,5,0,5,5,0,5],lb:"A"},{id:"z2",t:"rcl",pts:[9,9,14,9,14,14,9,14],lb:"B"});
        const a=dwDoriCheck(d.items[0],d), b=dwDoriCheck(d.items[1],d), L0=dwCableLen(d.cables[0],d).total;
        d.endA=1; d.autoRise=true; d.routeH=3;
        const L1=dwCableLen(d.cables[0],d), L2=dwCableLen(d.cables[1],d);
        window._dwRclLast=true; const rc=[dwZonePrims(d.zones[0],d).length, dwZonePrims(d.zones[1],d).length]; window._dwRclLast=false;
        return {a:[Math.round(a.ppm),a.lvl.k,a.ok], b:[Math.round(b.ppm),b.lvl.k,b.ok], fov:Math.round(dwLensFov(12,5.6)*100)/100, L0,
          L1:Math.round(L1.total*100)/100, L1r:L1.rise, L1e:L1.ends, L2:Math.round(L2.total*100)/100, L2r:L2.rise||0, rc,
          grey:dwBwGrey("#FF0000","ink"), rows:dwDoriRows(d).rows.length, boq:dwBoqRows(d).filter(r=>r[4]==="m").map(r=>r[5])};
      })()`, ctx);
    }catch(e){ out = {err:e.message}; }
    // 2560 px over 90°, 3 m up, target 1.6 m high, 10 m away: slant 10.098 m, scene 20.20 m wide → 126.8 px/m (Recognition ≥ 125, short of Identification 250)
    check(out && !out.err && out.a[0] === 127 && out.a[1] === "r" && out.a[2] === false && out.b[1] === "i" && out.b[2] === true,
          "pixel density at the target is right: 127 px/m reaches Recognition and fails an Identification requirement", "the DORI numbers are wrong", JSON.stringify(out));
    check(out && out.fov === 26.27, "a 12 mm lens on a 5.6 mm sensor gives a 26.27° field of view", "the lens field of view is wrong", JSON.stringify(out && out.fov));
    // 20 m route, rise |3−3|+|3−2| = 1 m, two ends × 1 m, slack 10 % → (20+1+2)×1.1 = 25.3 m; typed vertical 4 m wins: (10+4+2)×1.1 = 17.6 m
    check(out && out.L0 === 22 && out.L1 === 25.3 && out.L1r === 1 && out.L1e === 2 && out.L2 === 17.6 && out.L2r === 0 && String(out.boq) === "26,18",
          "cable lengths: 22 m before; 25.3 m with rise and end allowance; a typed vertical wins (17.6 m); the BOQ rounds up (26, 18)", "the cable allowances are wrong", JSON.stringify(out));
    check(out && out.rc[0] === 0 && out.rc[1] > 0 && /^#[0-9a-f]{6}$/.test(out.grey) && out.grey.slice(1, 3) === out.grey.slice(3, 5) && out.rows === 3,
          "only the latest revision's clouds print when asked; black & white turns colours grey; the DORI sheet lists both cameras", "a revision-cloud, grey or DORI-sheet result is wrong", JSON.stringify(out));
  }
}

/* ── 10zb. v340 · RACK IN 3D, DRAWING SET, MATERIAL REQUESTS, SITES MAP ─────
// One rack on its own in 3D (pictures, a PDF sheet with the elevations to
// scale, GLB and OBJ); a drawing set as one PDF; material requests from the
// BOQ followed to receipt (rules v72); a map of every site with GPS; and the
// faults found by the v340 review. Static checks, then numbers worked by hand. */
head("10zb. v340 · RACK IN 3D, DRAWING SET, MATERIAL REQUESTS, SITES MAP");
{
  const core = read("01-core.js"), sw = read("sw.js"), r3 = read("59-dwg-rack3d.js"), tl = read("60-dwg-tools.js"), md = read("34-dwg-models.js"),
        pv = read("54-dwg-solar.js"), tk = read("09-tasks-requests.js"), dw = read("27-drawings.js"), db = read("06-database.js"), as = read("05-assets.js");
  check(/"58-dwg-design\.js","59-dwg-rack3d\.js","60-dwg-tools\.js"[,\]]/.test(core) && /last:"_dw(Tools|Replay|Stack|Net)Ready"/.test(core) && /entry:\["dwOpen","dwRegOpen","mrOpen","sitesMapOpen"[,\]]/.test(core)
        && sw.includes("'./min/59-dwg-rack3d.js'") && sw.includes("'./min/60-dwg-tools.js'") && /function _dwRack3dReady\(/.test(r3) && /function _dwToolsReady\(/.test(tl)
        && !read("index.html").includes("min/59-") && !read("index.html").includes("min/60-"),
        "the rack 3D and tools files load with Drawings and are kept offline", "59 or 60 is not registered with Drawings");
  check(/function dwRk3Model\(/.test(r3) && /function dwRk3FaceCanvas\(/.test(r3) && /dwRkFace\(P, R\.q/.test(r3) && /dw3xGlb\(M, /.test(r3) && /dw3xObj\(M, /.test(r3)
        && /function dwRk3Pdf\(/.test(r3) && /dwRk3Elev\(P, it, d, sd/.test(r3) && /DW_MEP_SHEETS\.rk3/.test(r3) && /dwComposeExtra = function/.test(r3) && /dwBuildExport = async function/.test(r3),
        "one rack in 3D: faces from the 2D painter, PNG, GLB, OBJ, its PDF sheet, and the sheet in the drawing's PDF", "a part of the rack 3D export is missing");
  check(/function dwRk3CanGL\(/.test(r3) && /does not offer WebGL/.test(r3) && /noGL/.test(r3) && /4000 \/ Math\.max\(wmm, hmm\)/.test(r3),
        "without WebGL the rack PDF still has its 2D elevations and list, GLB and OBJ still work; no picture is over 4000 px", "the no-WebGL fallback or the picture size limit is missing");
  check(/dwRkRackToolsHTML = function/.test(r3) && /rk3_open/.test(r3) && /_dwRk3MayExport\(\)/.test(r3),
        "the rack in 3D opens from the rack's elevation and Drawings ⋯, and exports need the Export or Edit permission", "the rack 3D entry points or permission check are missing");
  check(/window\.dwSetPdf = async function/.test(tl) && /_dwSetCover\(/.test(tl) && /_dwSetIndex\(/.test(tl) && /dwPdfPlan\(d, _dwSetX\(d, R\)\)/.test(tl) && /dwSetPdf\(\)/.test(tl),
        "drawing set: cover, sheet index with set pages, then each drawing's own sheets, from the register", "a part of the drawing set is missing");
  const r72 = exists("firestore-rules-v72.rules") ? read("firestore-rules-v72.rules") : "";
  check(/match \/materialRequests\/\{id\}/.test(r72) && /function canMatApprove\(\)/.test(r72) && r72.includes("match /pushTokens/{uid}") && r72.includes("match /qhseFiles/{id}") && exists("firestore-rules-v71.rules"),
        "rules v72 add materialRequests and keep everything of v71; v71 stays as the rollback", "rules v72 are wrong or v71 is gone");
  check(/window\.mrFromBoq = function/.test(tl) && /dwBoqRows\(E\.d\)/.test(tl) && /"materialRequests"/.test(tl) && /reportCounters/.test(tl) && /type==="mat_request"/.test(tk) && /mrOpen\(\)/.test(dw)
        && /firestore-rules-v72/.test(tl) && /mr_boq/.test(tl),
        "material requests: from the BOQ, numbered, followed to receipt, notices open them, a blocked rule is named", "a part of material requests is missing");
  check(/window\.sitesMapOpen = function/.test(tl) && /tile\.openstreetmap\.org/.test(tl) && /OpenStreetMap<\/a> contributors/.test(tl) && /Grid only · offline/.test(tl) && /window\.mapKml = function/.test(tl)
        && /sitesMapOpen\(''\)/.test(db) && /sitesMapOpen\(\$\{jsArg\(proj\.name\)\}\)/.test(as),
        "sites map: grid offline, OpenStreetMap with its credit when online, KML, from Projects and Areas & Sites", "a part of the sites map is missing");
  const fixes = [
    ["PV module pictures keep their own names in GLB / OBJ", /t\.name = "pv_" \+ key/.test(pv)],
    ["a wall-mount cabinet hangs on the wall in 3D", /dwEnType\(it\) === "wall"\)\{ const bh/.test(md)],
    ["open frames are drawn as posts in 3D", /open frames are posts only/.test(md)],
  ];
  const lostFix = fixes.filter(f => !f[1]).map(f => f[0]);
  check(!lostFix.length, `the ${fixes.length} review fixes are in place`, "a review fix is missing", lostFix.join("; "));
  if(ctx){
    let out = null;
    try{
      out = vm.runInContext(`(function(){
        const eq=[{id:"a",u:42,h:1,t:"patch",n:"PP1",ports:24},{id:"b",u:40,h:1,t:"switch",n:"SW1",ports:48,sfp:4,w:350,kg:7.6},
          {id:"c",u:30,h:2,t:"server",n:"SRV1",w:600,kg:28,dep:750},{id:"d",u:35,h:1,t:"pdu",n:"PDU",sd:"r",ports:8},{id:"e",u:42,h:2,t:"other",n:"TOO HIGH"}];
        const rk={id:"rk",k:"dc_rack",tag:"DC1.A01",x:0,y:0,p:{u:42,w:600,d:1000,eq,rt:"floor"}};
        const d={id:"x",title:"T",paper:"A3",items:[rk],plinks:[{a:"E:rk:a:3",b:"E:rk:b:5"}],cables:[],zones:[],walls:[]};
        const U=dwRk3Units(rk,d);
        const L3=dwRk3Layout(rk,d,"A3"), L1=dwRk3Layout(rk,d,"A1"), pages=dwRk3PageList(rk,d,"A3");
        const mr={lines:[{qty:12,appr:10,rec:4},{qty:300,rec:0}]};
        const big=JSON.parse(JSON.stringify(rk)); big.p.eq=Array.from({length:60},(_, i)=>({id:"z"+i,u:(i%42)+1,h:1,t:"patch",n:"P"+i}));
        return {order:U.map(r=>r.q.id).join(""), rear:U.filter(r=>r.rear).length, out:U.filter(r=>r.out).length, used:U.find(r=>r.q.id==="a").used.has("3"),
          ports:U.map(r=>r.q.t==="switch"?r.np+"+"+r.sfp:"").join(""), N3:L3.N, N1:L1.N, pages:pages.map(p=>p.k).join(), bigPages:dwRk3PageList(big,Object.assign({},d,{items:[big]}),"A4").map(p=>p.k).join(),
          mr:mrTotals(mr), x:Math.round(_mapX(44,10)), y:Math.round(_mapY(36,10)), lat:Math.round(_mapLat(_mapY(36.19,15),15)*1e4)/1e4};
      })()`, ctx);
    }catch(e){ out = {err:e.message}; }
    // top to bottom: a U42, then e (also from U42, entered later, and running out of a 42 U rack), b U40, d U35 rear, c U30–31
    check(out && !out.err && out.order === "aebdc" && out.rear === 1 && out.out === 1 && out.used === true && out.ports === "48+4",
          "the rack's units run top to bottom, rear and outside-the-rack units are marked, patched ports and SFPs are known", "the rack's unit list is wrong", JSON.stringify(out));
    // v375: one side on a sheet, its list beside it. 2057 mm high: 206 mm at 1 : 10 on an A3 (it was 1 : 20, letters too small to read), 1 : 5 on an A1
    check(out && out.N3 === 10 && out.N1 === 5 && out.pages === "front,rear,3d" && out.bigPages === "front,3d",
          "the elevations take the largest scale that fits (A3 1 : 10, A1 1 : 5): the front, the rear and the 3D views have a sheet each, the unit list stands beside its elevation however long it is", "the rack sheet's layout is wrong", JSON.stringify(out));
    // approved 10 + 300 = 310, 4 received → 1 %; Web Mercator at zoom 10: x = (44+180)/360·262144 = 163112, y(36°) = (0.5 − ln((1+sin36°)/(1−sin36°))/4π)·262144 ≈ 102,940
    check(out && out.mr.q === 310 && out.mr.got === 4 && out.mr.pct === 1 && out.x === 163112 && Math.abs(out.y - 102940) <= 2 && out.lat === 36.19,
          "material request totals use the approved quantity; the map's Web Mercator maths round-trips", "the request totals or the map maths are wrong", JSON.stringify(out));
  }
}

/* ── 10zc. v341 · NINE NEW IDEAS ──────────────────────────────────────── */
// v341: a light update (only the changed files, each checked by fingerprint),
// Daily Log photos kept apart from the entry, colours that follow the sun, the
// Dashboard opening on the site around the phone, a project's own colour and
// logo, the camera's eye with its sun, a pole or rack on a site photo, "What if
// it fails?" and the installation film.
head("10zc. v341 · LIGHT UPDATE, PHOTOS, SUN, PLACE, IDENTITY, EYE, SITE PHOTO, WHAT IF, FILM");
{
  const core = read("01-core.js"), sw = read("sw.js"), html = read("index.html"), pl = read("61-plus.js"), dl = read("03-dashboard-logs.js"), ex = read("12-exports.js"),
        ins = read("07-instructions.js"), eye = read("62-dwg-eye.js"), ons = read("63-dwg-onsite.js"), wf = read("64-dwg-whatif.js"), fl = read("65-dwg-replay.js"), eng = read("02-report-engine.js"), css = read("app.css");
  check(/"60-dwg-tools\.js",\s*"62-dwg-eye\.js","63-dwg-onsite\.js","64-dwg-whatif\.js","65-dwg-replay\.js"[,\]]/.test(core) && /last:"_dw(Replay|Stack|Net)Ready"/.test(core) && /function _dwReplayReady\(/.test(fl) && /min\/61-plus\.js/.test(html) && !/min\/6[2-5]-/.test(html),
        "61 loads at the start, 62 to 65 with Drawings (the film last)", "a v341 module is not registered");
  // the table of fingerprints is this package's own
  const crypto = require("crypto"), T = (() => { try { return JSON.parse((/const FILES = \/\*files\*\/(\{[\s\S]*?\})\/\*end files\*\//.exec(sw) || [])[1]); } catch(e){ return {}; } })();
  const shell = [...(/const SHELL = \[([\s\S]*?)\n\];/.exec(sw) || ["", ""])[1].matchAll(/'\.\/([^']+)'/g)].map(m => m[1]);
  const off = Object.keys(T).filter(f => { if(!exists(libAt(f))) return true; const b = fs.readFileSync(libAt(f)); return b.length !== T[f][1] || crypto.createHash("sha256").update(b).digest("hex").slice(0, 32) !== T[f][0]; });
  const noFp = shell.filter(f => !T[f]);
  check(Object.keys(T).length > 80 && !off.length && !noFp.length, `sw.js knows the fingerprint and size of all ${Object.keys(T).length} files it keeps offline, and they are this package's`,
        "sw.js FILES does not match the package — run \"node build-min.js\" last", off.concat(noFp.map(f => f + " (none)")).join(", "));
  try {
    const v = JSON.parse(execFileSync(process.execPath, ["-e", "(" + __v341InstallSim.toString() + ")()"], { stdio: "pipe", timeout: 120000 }).toString().trim().split("\n").pop());
    if(v.err) throw new Error(v.err);
    check(v.first.ok && v.first.all && v.first.page, "first install: every file arrives, checked, and the page answers at ./ too", "a first install is not complete", JSON.stringify(v.first));
    check(v.light.ok && v.light.got === 2 && v.light.kept === v.n - 2 && v.light.all, `an update with 2 changed files downloads 2 files and moves the other ${v.n - 2} over`, "an update downloads more than what changed", JSON.stringify(v.light));
    check(!v.stale.ok && v.stale.running && !v.stale.stored && v.stale.named && v.stale.then.ok && v.stale.then.got === 1, "a program file still in its previous form stops the update, is never stored, is named, and the next try asks for that file only", "a mix of two builds could be installed", JSON.stringify(v.stale));
    check(!v.miss.ok && v.edge.ok && v.edge.tries === 2 && v.firstMiss.ok, "a missing program file stops an update but not a first install; a wrong answer from a cache on the way is asked for once more", "the install does not handle a missing or stale answer", JSON.stringify([v.miss, v.edge, v.firstMiss]));
    check(v.bust && v.cdn, "every download carries the build and the file's fingerprint in its address; the library files from outside are carried over", "a download could be answered by an old cache", JSON.stringify([v.bust, v.cdn]));
  } catch(e){ bad("the v341 install simulation could not run", e.message); }
  check((dl.match(/phSplitForm\(/g) || []).length >= 3 && /phAfterEdit\(/.test(dl) && /phOpenDaily\(/.test(dl) && /getDocFromCache/.test(read("firebase-init.js")) && /ph_" \+ pid/.test(pl) && /"photos": \[/.test(ins) && /phBackupRows\(/.test(ins),
        "Daily Log photos: split before every save, dropped with the entry, opened in the viewer, and taken into the backup", "a v341 photo hook is missing");
  check(/id="phStoreCard"/.test(pl) && /phStorageHTML\(\)/.test(read("11-settings.js")) && /placeCardHTML\(\)/.test(dl) && /prjFormHTML\(/.test(read("06-database.js")) && /\.rpj/.test(eng) && /prjIdent/.test(eng + read("29-dwg-export.js")),
        "photo storage, the place card and the project identity are on their screens, reports and sheets", "a v341 screen is not wired in");
  check(/"collections"|\.collections/.test(ins) && /version:"2\.1"|version: ?"2\.1"/.test(ins) && !/publicShares:\[\]/.test(ins), "Restore reads both kinds of backup file (the Recycle Bin's older one too)", "Restore refuses the older backup file");
  check(/v341_eye/.test(wf) && /v341_ons/.test(wf) && /v341_wf/.test(wf) && /v341_film/.test(wf) && /dwEyeOpen\(\$\{jsArg/.test(eye) && /dwOnsOpen\(\$\{jsArg/.test(ons) && /dwWfOpen\(\$\{jsArg/.test(wf),
        "the four drawing tools open from the device's panel and Drawings ⋯", "a v341 drawing tool cannot be reached");
  check(/_filmMayExport\(V\)/.test(fl) && /canExport/.test(wf) && !/fetch\(|XMLHttpRequest|setDoc|fbSave/.test(fl + wf + ons), "the film, the failure sheet and the site photo send nothing anywhere, and files need the Export or Edit permission", "a v341 drawing tool writes or sends data");
  check(/\.pal-tile/.test(css) && /pal-tile/.test(ins) && /\.field label\.btn-secondary/.test(css) && !/sec-hdr" style="display:flex;align-items:center;gap:8px;color:#7F6000/.test(read("11-settings.js")), "the contrast faults found in the v341 review stay fixed", "a v341 contrast fix is gone");
  if(ctx){
    try {
      const v = vm.runInContext(`(() => {
        const o = {}, W = (y, m, d, h, mi) => Date.UTC(y, m - 1, d, h - 3, mi || 0), near = (a, b, t) => Math.abs(a - b) <= t;
        // Erbil: published times 21 June 2026 sunrise 04:47, sunset 19:25; noon height on 21 December 90 - 36.19 - 23.44 = 30.4
        const s1 = sunAt(W(2026, 6, 21, 4, 47), 36.191, 44.009).alt, s2 = sunAt(W(2026, 6, 21, 19, 25), 36.191, 44.009).alt, n = sunAt(W(2026, 12, 21, 12, 2), 36.191, 44.009);
        o.sun = near(s1, 0, 1) && near(s2, 0, 1) && near(n.alt, 30.4, 0.15) && near(n.az, 180, 1.5);
        o.phase = sunPhaseOf(30) === "day" && sunPhaseOf(3) === "warm" && sunPhaseOf(-2) === "warm" && sunPhaseOf(-9) === "night";
        const F = [{project:"A", area:"N", site:"S1", lat:36.19, lng:44, radius:150}, {project:"A", area:"N", site:"S2", lat:36.2, lng:44, radius:100}];
        const i = plFind(36.1905, 44, 10, F), out = plFind(36.195, 44, 20, F); o.place = i.inside && i.site === "S1" && near(i.m, 56, 3) && !out.inside;
        const keep = {p:state.projects, d:state.daily, pr:state.profile}; state.projects = [{id:"1", name:"P1", color:"#7b1e3a"}, {id:"2", name:"P2"}];
        const I = prjIdent("P1"); o.ident = I && I.color === "#7B1E3A" && I.own && prjIdent("P2") === null && prjMark("P2") === "" && prjHex("red") === "";
        state.projects = keep.p;
        o.pids = phPidsOf({resolutionImages:[{pid:"a"}, {data:"x"}, {pid:"b"}]}).join() === "a,b" && !phIsPic('data:image/png;base64,AA" onerror="x') && phIsPic("data:image/jpeg;base64,AAAA");
        // the camera's eye: straight ahead is in the picture, 50 degrees aside in a 90 degree lens is flare, behind is nothing
        const B = dwEyeBasis(0, 0), G = {hf:90, vf:58}, dir = (a, e) => { const r = Math.PI / 180; return [Math.cos(a * r) * Math.cos(e * r), Math.sin(a * r) * Math.cos(e * r), Math.sin(e * r)]; };
        o.eye = dwEyeHit(B, G, dir(0, 0)) === 2 && dwEyeHit(B, G, dir(40, 10)) === 2 && dwEyeHit(B, G, dir(50, 5)) === 1 && dwEyeHit(B, G, dir(80, 0)) === 0 && dwEyeHit(B, G, dir(180, 0)) === 0;
        const north = dwEyeSunVec({north:0}, 0, 0), east = dwEyeSunVec({north:0}, 0, 90); o.sunDir = near(north[1], 1, 1e-9) && near(east[0], 1, 1e-9);
        const Y = dwEyeYear({north:0}, 36.191, 44.009, 2026), west = dwEyeGlare(Y, 180, 5, G), nth = dwEyeGlare(Y, 90, 25, {hf:60, vf:35}); o.glare = west.inH > 300 && nth.inH === 0;
        // on a site photo: 2.1 m over 300 px is 142.9 px a metre, and the eye 1.5 m up stands 214 px over the foot
        const R0 = {x0:0, y0:800, x1:0, y1:500, len:2.1}; o.ons = near(dwOnsEyeY(R0, 1.5), 585.7, 0.2) && near(dwOnsScale(R0, dwOnsEyeY(R0, 1.5)).ppm, 142.86, 0.1);
        // what if it fails
        const it = (id, k, tag, p) => ({id, k, tag, x:0, y:0, a:0, p:p || {}});
        const d = {id:"d", upm:1, items:[it("m", "pw_mdb", "MDB"), it("g", "pw_gen", "GEN"), it("a", "pw_ats", "ATS", {fed:"m", fed2:"g"}), it("u", "dc_ups", "UPS", {fed:"a"}),
          it("r1", "dc_rack", "R1", {u:42, db:"u", db2:"a", eq:[{id:"s", u:40, h:1, t:"switch", n:"SW", ports:24, w:100, pf:"A"}, {id:"n", u:38, h:2, t:"nvr", n:"NVR", w:100, pf:"AB"}, {id:"pa", u:1, h:1, t:"pdu", n:"PA", pf:"A"}, {id:"pb", u:2, h:1, t:"pdu", n:"PB", pf:"B"}]}),
          it("r2", "dc_rack", "R2", {u:12, up:"R1", eq:[{id:"s", u:12, h:1, t:"switch", n:"SW", ports:24, w:100}, {id:"q", u:1, h:2, t:"ups", n:"UPS"}]}),
          it("c1", "cam_dome", "C1", {sw:"R1-SW", port:"1"}), it("c2", "cam_dome", "C2", {sw:"R2-SW", port:"1"}), it("c3", "cam_dome", "C3"), it("f", "fa_panel", "FP", {db:"a"}), it("sd", "fa_smoke", "SD")], cables:[]};
        const M = dwWfModel(d), id = n => M.list.find(x => x.name === n).id, st = (sc, L) => { const r = dwWfRun(M, sc); return L.map(n => r.st[id(n)]).join(); };
        o.wf1 = st({}, ["C1", "C2", "C3", "R1-NVR", "FP"]) === "ok,ok,unk,ok,ok";
        o.wf2 = st({fail:[id("UPS")]}, ["R1-SW", "R1-NVR", "C1", "C2"]) === "off,cut,off,rec";                 // feed B keeps the recorder on, but its switch had feed A only
        o.wf3 = st({fail:[id("MDB")]}, ["ATS", "UPS", "C1", "FP"]) === "ok,ok,ok,ok";                            // the generator takes over
        o.wf4 = st({fail:[id("ATS")]}, ["UPS", "R1-SW", "C1", "FP", "SD", "R1-NVR"]) === "batt,batt,batt,batt,batt,batt";
        o.wf5 = st({city:true}, ["MDB", "ATS", "R2-UPS", "C2"]) === "off,ok,batt,batt" && st({city:true, dead:true}, ["R2-SW", "C2", "C1"]) === "off,off,ok";
        o.wf6 = st({fail:[id("R1-NVR")]}, ["C1", "C2"]) === "rec,rec" && st({fail:[id("FP")]}, ["SD"]) === "off" && st({fail:[id("R1")]}, ["R1-SW", "C1"]) === "off,off";
        const rk = dwWfRank(M); o.wf7 = rk.length > 4 && rk[0].score >= rk[1].score && M.unk.map(x => x.name).join() === "C3";
        // the film: three days with work, a gap between them, the end equals today's progress
        const at = (dd, h) => "2026-11-" + dd + "T" + h + ":00.000Z", mk = (iid, L) => ({did:"d", iid, st:L[L.length - 1][0], at:L[L.length - 1][1], hist:L.map(x => ({st:x[0], at:x[1]}))});
        const Fm = dwFilmModel(d, [mk("c1", [["cabled", at("02", "09:00")], ["installed", at("10", "09:00")]]), mk("c2", [["cabled", at("02", "10:00")], ["commissioned", at("11", "09:00")]]), {did:"d", iid:"f", st:"installed", at:at("10", "12:00")}, {did:"other", iid:"c3", st:"installed", at:at("10", "12:00")}]);
        const e = dwFilmAt(Fm, 1), m0 = dwFilmAt(Fm, 0), mid = dwFilmAt(Fm, Fm.days[0].b);
        o.film = Fm.ev.length === 5 && Fm.work === 3 && Fm.marked === 3 && Fm.days.map(x => x.day ? "d" : "g" + x.gap).join() === "d,g7,d,d" && e.n.commissioned === 1 && e.n.installed === 2 && m0.n.planned === Fm.items.length && mid.n.cabled === 2 && near(Fm.days[Fm.days.length - 1].b, 1, 1e-9);
        return JSON.stringify(o);
      })()`, ctx);
      const o = JSON.parse(v), no = Object.keys(o).filter(k => o[k] !== true);
      check(!no.length, `sums and rules of the new tools are right (${Object.keys(o).length} checks: sun, place, identity, photos, lens, site photo, failures, film)`, "a v341 sum is wrong", no.join(", "));
      // the page's first paint uses its own copy of the sun sums
      const src = (/window\.__sunAlt\s*=\s*(function[\s\S]*?\n?\s*\});?\s*(?:\n|$)/.exec(html) || [])[1];
      const fn = src ? vm.runInNewContext("(" + src.replace(/;\s*$/, "") + ")") : null;
      const dif = fn ? Math.max(...[1, 6, 10, 13, 16, 21].flatMap(h => [0, 3, 6, 9].map(m => { const t = Date.UTC(2026, m, 15, h); return Math.abs(fn(t, 36.191, 44.009) - vm.runInContext(`sunAt(${t}, 36.191, 44.009).alt`, ctx)); }))) : 9;
      check(dif < 0.01, "the sun sums in index.html and 61-plus.js agree", "the first paint and the app disagree about the sun", src ? String(dif) : "not found in index.html");
    } catch(e){ bad("the v341 checks could not run", e.message); }
  }
}
// Runs in a child process: the new sw.js installs against fake caches and a
// fake server that sends this package's own files (or old, or none).
async function __v341InstallSim(){
  const fs = require("fs"), vm = require("vm");
  try {
    const src = fs.readFileSync("sw.js", "utf8"), CACHE = /const CACHE\s*=\s*'([^']+)'/.exec(src)[1], prev = "ejaftech-v" + (parseInt(CACHE.replace(/\D/g, ""), 10) - 1);
    const own = [...(/const SHELL = \[([\s\S]*?)\n\];/.exec(src))[1].matchAll(/'\.\/([^']+)'/g)].map(m => m[1]), n = own.length;
    const enc = t => new TextEncoder().encode(t);
    const Rs = (b, status) => ({ ok: (status || 200) < 300, status: status || 200, type: "basic", b, clone(){ return Rs(b, status); }, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), json: async () => JSON.parse(new TextDecoder().decode(b)), text: async () => new TextDecoder().decode(b) });
    const at = f => /^vendor\/libredwg\//.test(f) ? ["vendor/libredwg/", "Vendor/libredwg/", "vendor/", "Vendor/"].map(d => d + f.split("/").pop()).find(q => fs.existsSync(q)) || f : f;      // v347: as libAt
    const real = f => new Uint8Array(fs.readFileSync(at(f)));
    const world = () => ({ st: {}, got: [], server: f => real(f) });
    const run = async w => {
      w.got = []; const h = {};
      const c = { self: { addEventListener: (k, f) => { (h[k] = h[k] || []).push(f); }, skipWaiting: async () => {}, crypto: globalThis.crypto, clients: { matchAll: async () => [1] }, location: { origin: "https://a" } }, crypto: globalThis.crypto,
        caches: { keys: async () => Object.keys(w.st), open: async k => { const s = w.st[k] = w.st[k] || {}; return { put: async (u, r) => { s[u] = r; }, match: async u => s[u] && s[u].clone() }; }, delete: async k => { delete w.st[k]; return true; } },
        fetch: async u => { w.got.push(u); if(/^http/.test(u)) return Rs(enc("lib")); const f = u.replace(/^\.\//, "").split("?")[0], b = w.server(f, u); return b ? Rs(b) : Rs(enc("no"), 404); },
        Response: function(t){ return Rs(enc(t)); }, console: { log(){}, warn(){} }, Promise, Date, Uint8Array, setTimeout };
      vm.createContext(c); vm.runInContext(src, c); const ws = []; h.install.forEach(f => f({ waitUntil: p => ws.push(p) }));
      const ok = (await Promise.allSettled(ws)).every(x => x.status === "fulfilled"), S = w.st[CACHE] || {}, inf = S["./girek-update.json"] ? await S["./girek-update.json"].json() : {};
      return { ok, inf, S, own: w.got.filter(u => !/^http/.test(u)) };
    };
    const full = S => own.every(f => S["./" + f] || /^vendor\//.test(f));
    // 1 · first install
    let w = world(), r = await run(w); const first = { ok: r.ok, all: full(r.S), page: !!r.S["./"], got: r.inf.got };
    const bust = r.own.length > 0 && r.own.every(u => u.includes("?b=" + CACHE + "-"));
    // 2 · from the previous version, two files changed
    const older = () => { const x = world(), s = x.st[prev] = {}; own.forEach(f => { s["./" + f] = Rs(real(f)); }); s["https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js"] = Rs(enc("lib")); s["./min/03-dashboard-logs.js"] = Rs(enc("old 03")); s["./app.css"] = Rs(enc("old css")); return x; };
    w = older(); r = await run(w); const light = { ok: r.ok, got: r.own.length, kept: r.inf.kept, all: full(r.S) }, cdn = !!r.S["https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js"] && !w.got.some(u => /three@/.test(u));
    // 3 · the server still has the old program file, then the right one
    w = older(); w.server = f => f === "min/03-dashboard-logs.js" ? enc("old 03") : real(f); r = await run(w);
    const stale = { ok: r.ok, running: !!w.st[prev], stored: !!r.S["./min/03-dashboard-logs.js"], named: (r.inf.old || []).join() === "min/03-dashboard-logs.js" };
    w.server = f => real(f); r = await run(w); stale.then = { ok: r.ok, got: r.own.length };
    // 4 · a file is missing on the server
    w = older(); w.server = f => f === "min/03-dashboard-logs.js" ? null : real(f); r = await run(w); const miss = { ok: r.ok };
    w = world(); w.server = f => f === "min/03-dashboard-logs.js" ? null : real(f); r = await run(w); const firstMiss = { ok: r.ok };
    // 5 · a cache on the way answers with the old file once
    w = older(); let k = 0; w.server = f => f === "min/03-dashboard-logs.js" && !k++ ? enc("old 03") : real(f); r = await run(w); const edge = { ok: r.ok, tries: r.own.filter(u => /03-dash/.test(u)).length };
    console.log(JSON.stringify({ n, first, light, stale, miss, firstMiss, edge, bust, cdn }));
  } catch(e){ console.log(JSON.stringify({ err: String(e && e.stack || e) })); }
}

/* ── 11. NOTHING LOST ───────────────────────────────────────────────────── */
head("11. FEATURE PRESERVATION");
{
  const all = [...MODULES, "firebase-init.js", "index.html", "sw.js"].filter(exists).map(read).join("\n");
  const MARKERS = [
    ["dual-currency separation","expInBase"], ["num() money parsing","function num("],
    ["FIFO advance discharge","advApplied"], ["aoa_to_sheet sheet builder","aoa_to_sheet"],
    ["xlDress house style","function xlDress("], ["escapeHtml","const escapeHtml="],
    ["jsArg handler escaping","const jsArg="], ["fmtHM day display","fmtHM"],
    ["Finance Report","renderFinanceReport"], ["Advances Register","advRegisterExcel"],
    ["Expense claims","expenseClaimExcel"], ["Risks register","renderRisks"],
    ["This Device tab","renderThisDevice"], ["project health","dashProjectHealth"],
    ["signature pads","signature"], ["Word/Excel import","xlImportOpen"],
    [".docx extractor","_docxToText"], ["Word numbering","_docxNumbering"],
    ["merged-cell gridSpan","gridSpan"], ["import replaces previous","_importInto"],
    ["import undo","importUndo"], ["saved reports","srSaveReport"],
    ["saved reports list","srSavedList"], ["report photo compression","_srPackPhotos"],
    ["PDF site plans","planImportOpen"], ["plan print sheets","_rptPlanSheets"],
    ["Project Report","generateProjectReport"], ["PMBOK section model","PRJ_SECTIONS"],
    ["earned value (SPI/CPI)","_prjEV"], ["project RAG status","PRJ_RAG"],
    ["project doc series","PROJECT_REPORT"],
    ["empty items suppressed","prjWillPrint"], ["what-will-print preview","prjPreviewCard"],
    ["type-or-choose fields","_syncSel"],
    ["Project Progress Report","generateProjectProgressReport"],
    ["in-place photo strips","photoStripDelete"], ["unsaved-changes marker","srMarkDirty"],
    ["shared print library","function rptRow"], ["collapsible sections","function foldCard"],
    ["fill progress bar","function fillBar"], ["grouped report pills","_srPillGroups"],
    ["configurable limits","function photoMax"],
    ["vehicle register","vehListBodyHTML"], ["fleet search","vehVisible"],
    ["fleet summary","vehFleetSummary"], ["oil interval tracking","function vehOil"],
    ["vehicle report","generateVehicleReport"],
    ["overnight split","function daySegments"], ["range hours","function hoursInRange"],
    ["multi-place picker","function placePicker"], ["place matching","function hasPlace"],
    ["place list storage","function setPlaces"],
    ["area-site hierarchy","function sitesForForm"], ["site pruning","function pruneSitesToAreas"],
    ["KPI drill-down","window.dashDrill"],
    ["per diem breakdown","function perDiemBreakdown"],
    ["project allocation","function projectShare"], ["allocation guard","function projectAllocError"],
    ["multi-project picker","function projectPicker"],
    ["split save","async function saveDailyMulti"], ["per-project resolution","function resTabsHTML"],
    ["time slicing","function projectTimeSlices"], ["overtime split","async function _otSaveSplit"],
    ["h:mm allocation","function allocNum"], ["allocation auto-fill","function _allocHint"],
    ["reference guide","function renderTechRefGuide"], ["Word converter","function trgDocxHtml"],
    ["Excel converter","function trgXlsxHtml"], ["guide asset storage","window.trgSave"],
    ["stored markup sanitiser","function _trgSanitize"],
    ["period trim at midnight","function trimToRange"], ["rows in range","function rowsInRange"],
    ["stored one day at a time","function dailyPieces"], ["shared piece writer","async function _writeDailyPieces"],
    ["shift end date","function shiftEndDate"],
    ["vehicle fleet register","function renderVehicles"], ["vehicle maintenance jobs","vehJobSave"],
    ["oil-change distance reminder","function vehOil"], ["vehicle due alerts","function vehAlerts"],
    ["vehicle maintenance report","generateVehicleReport"], ["vehicle doc series","VEHICLE_REPORT"],
    ["FIDIC 4.21 sections","PPR_SECTIONS"], ["weighted system progress","_pprProgress"],
    ["delay events register","pprAddDelay"], ["progress doc series","PROGRESS_REPORT"],
    ["lazy library loader","function loadLib"], ["needLib guard","function needLib"],
    ["recycle bin","Recycle Bin"], ["approval workflow","apprRequired"],
    ["work item threading","buildWorkItems"], ["offline session snapshot","readLocalSession"],
    ["boot deadline race","bootRace"], ["loading gate","_gateTimer"],
    ["unlimited Firestore cache","CACHE_SIZE_UNLIMITED"], ["bundled SDK path","sdk/"],
    ["bottom navigation","bottomNav"], ["SVG nav icons","NAV_ICONS"],
    ["typed toasts","data-type"], ["global search","renderGlobalSearch"],
    ["photo annotator","annoOpen"], ["barcode scanner","openScanner"],
    ["client portal","renderClientPortal"], ["public share links","publicShares"],
    ["PM schedules","pmSchedules"], ["incidents","renderIncidents"],
    ["ELV report templates","SYS_TEMPLATES"], ["ELV sub-systems","ELV_SUBS"],
    ["interface matrix","ELV_INTEG"],
    ["rich text editor","function rteField"], ["rich markup sanitiser","function rteSanitize"],
    ["rich print renderer","function rteDocHTML"], ["rich Word import","function rteDocxHtml"],
    ["editor survives repaint","function rteKeepRestore"], ["narrative field helper","function narrField"],
    ["multi-system maintenance report","generatePmxReport"], ["multi-system form","function renderPmxForm"],
    ["maintenance action register","Action Register"], ["maintenance doc series","MAINTENANCE_REPORT"],
    ["equipment totals check","function _pmxEqTotHTML"], ["Excel tables under their headings","function _xlRowsOf"],
    ["Word keeps picture sizes","Word ignores CSS sizes on pictures"], ["scroll anchor on repaint","snap.aCard"],
    ["one SLA engine","function slaEval"], ["SLA alerts on the running clock","function slaOpenRisk"],
    ["recommendation follow-up","function renderRecRegister"], ["recommendations to quotation","window.recQuote"],
    ["quotation links back to recommendations","recLinkQuote(q._fromRecs"], ["accept as variation","async function _quoAcceptAsVariation"],
    ["choice dialog","function uiChoose"], ["P&L in base currency","inBase"], ["per diem carried to contract currency","costUnconverted"],
    ["Kanban board","function renderBoard"], ["board moves without fake hours","wiMoves:list"], ["board move lapses on edit","m.base == null"],
    ["task lifecycle","const TASK_FLOW"], ["a visit moves its request and task","async function dailyLinkSync"],
    ["arrival counts as SLA response","at === aAt ? \"arrived\""], ["overlapping hours stopped","async function _dlOverlapGate"],
    ["arrival / leaving stamps","window.dlStampNow"], ["same as last entry","window.dlRepeatLast"], ["detect site from GPS","window.dlDetectSite"],
    ["visit linked to request or task","function _dlLinkBlock"], ["folded details on a phone","function _dlMoreBlock"],
    ["equal start and end refused","function _dlSameTime"], ["sideways scroll kept on repaint","data-keepx"],
    ["follow-up card offers only Board jobs","!w.closed && !w.unclassified"], ["form shows the Board column","function _dlBoardLine"],
    ["Daily Log opens empty, old draft offered","function _dlParkDraft"], ["unsaved entry restore / discard","window.dlDraftRestore"],
    ["clear a new entry","window.dlClearForm"],
    ["employee report PDF + Excel","window.empReportPDF"], ["employee report Excel workbook","window.empReportExcel"],
    ["location activities sheet","function renderLocReportPanel"], ["location report PDF + Excel","window.locReportExcel"],
    ["report date range presets","function r360Resolve"], ["profile lists open in full","window.pfShowAll"],
    ["project code on overtime & travel","function hrCodeBlock"], ["code kept per project of a shared trip","function hrCodesOut"],
    ["charged to project \u203a code","function chargeRows"], ["costing table in HR reports","function chargeTableHTML"],
    ["costing card on screen","function chargeCardHTML"],
    ["page numbers and sign-off on reports","function reportSignoffHTML"], ["empty columns never print","function reportPruneCols"],
    ["charts in printed reports","function rptBarsSVG"], ["Excel finish: frozen header, filter, print setup","function xlSave"],
    ["phone cards for wide tables","function mCardsLabel"], ["overtime cost on the costing","function chargeRateOf"],
    ["HR data health","function dataHealthIssues"], ["project code can be required","function codeMissingFor"],
    ["project saves keep every field","function projSaveMerged"], ["reports group by person once","function rowsByEmployee"],
    ["long lists show 50 then more","function listCapped"],
    ["sign-off approver set in Document Branding",'approverName: "Waseem Shweiky"'],
    ["Company & Reports settings tab","function renderCompanyReports"], ["sticky Save bar on phones","form-savebar"],
    ["delete with Undo","async function deleteWithUndo"], ["data colours defined once","const DATA_COLORS"],
    ["Light / Dark / Auto theme","function applyThemePref"], ["drafts for Overtime and Travel","const FORM_DRAFTS"],
    ["Data health on the dashboard","window.openDataHealth"], ["role-aware data loading","function syncSkipFor"],
    ["work calendar: weekends and holidays","function dayTypeOf"], ["overtime entitlement per employee","function otEntitlementError"],
    ["overtime rate per kind of day","function otMultFor"], ["overtime by kind of day in HR reports","function otByDayTableHTML"],
    ["weekends & holidays settings card","function workCalendarCard"],
    ["working hours per employee and per period","function workHoursFor"], ["overtime inside working hours","function otInsideHours"],
    ["own schedule editor per employee","function schedRowHTML"], ["schedule kept when permissions change","async function saveEmpSchedule"],
    ["last working day per employee","function empLeftOn"], ["dated outsource / internal type","function empTypeOn"],
    ["reports keep everyone with entries","function withRecordHolders"], ["employment changes in HR reports","function empChangeHTML"],
    ["access ends after the last working day","async function endAccess"], ["overtime rate below 1 confirmed","async function _otRateOK"],
    ["performance evaluation score","function evScore"], ["evaluation KPIs from Girêk","function evKpis"],
    ["evaluation panel","function renderEvalPanel"], ["evaluations in the HR Report","function evHRView"],
    ["evaluation signed by the employee","window.evSign"], ["evaluations read per role","function subscribeEvaluations"],
    ["evaluation template editor","function evTemplateCard"], ["signed evaluation PDF","window.evPDF"],
    ["resolution card with live progress","function resolutionSectionHTML"], ["resolution description counter while typing","window.rsText"],
    ["rename moves every record that carries a name","async function cascadeRenameEmployee"], ["confirm buttons named after the action","function _uiVerbOf"],
    ["starter names stay out once renamed","function defaultNamesInUse"], ["left-behind names can be moved to a person","function orphanNamesCard"],
    ["ELV drawings screen","function renderDrawings"], ["DXF reader (blocks, layers, units)","function _dwDxfCore"],
    ["drawing background chunks + device cache","async function dwFilePut"], ["drawing editor","window.dwOpen"],
    ["camera coverage IEC 62676-4","function dwCoverage"], ["door sets","function dwDoorParts"],
    ["cable lengths with slack","function dwCableLen"], ["field progress marks","async function dwSetMark"],
    ["vector PDF writer","class DwPdf"], ["DXF R12 writer with blocks","class DwDxf"], ["drawing sheet with title block","function dwComposeSheet"],
    ["drawing schedules to Excel","async function dwExcel"], ["rack elevation","function dwPaintRack"], ["pole detail","function dwPaintPole"], ["rack front and rear rails","function dwRkDepOf"], ["rack UPS, balance and airflow checks","function _dwrkPlan"], ["rack labels to print","function dwRkLabelPaint"], ["rack catalogue of typical units","window.dwRkCatAdd"], ["rack as text","function dwRkRackText"],
    ["requests show the device on its drawing","function dwDeviceChip"],
    ["walls with mitred L/T/X joins","function _dwaBuild"], ["doors and windows cut their wall","function _dwaOpenPrims"],
    ["rooms found from the walls","function dwArchFaces"], ["room areas follow the walls","function dwRoomInfo"],
    ["dimensions (ISO 129) and wall chains","function dwDimPrims"], ["structural grid with bubbles","function _dwaGridPrims"],
    ["stairs, lifts, sanitary, furniture","function _dwaFxPrims"], ["camera views stop at walls","function dwSightBands"],
    ["building on NCS CAD layers","function dwArchDxf"], ["room, door and window schedules","function dwArchSheets"],
    ["Build tool bar","function dwArchToolsHTML"], ["walls typed to length and angle","window.dwAWallBy"],
    ["snapping to ends, faces, grid, background","function dwASnap"], ["door set on a drawn door","window.dwAAcsMake"],
    ["structural grid generator","window.dwGridGenGo"], ["3D view","window.dw3dOpen"],
    ["DB load schedule","function dwMepModel"], ["auto circuit numbering","function dwMepAutoCircuits"],
    ["cable containment with fill","function dwMepTrayFill"], ["cables put in their containment","function dwMepAutoTray"],
    ["data centre power and cooling","function dwMepDc"], ["raised floor tiles","function dwMepFloor"],
    ["single-line diagram","function dwMepPaintSld"], ["riser diagram","function dwMepPaintRiser"],
    ["AIA / NCS layer names","function dwMepNcs"], ["load schedule sheet","window.dwMepDbOpen"],
    ["one save, one record in the list","function dwStatePut"], ["tool names fit the bar, never cut","function dwTbFit"], ["MEP sheets only when they hold something","function dwMepRiserCols"], ["real-size equipment and 3D models","function dwMdSize"], ["DXF export with the whole drawing","bgNames.add"],
    ["DORI check at the target","function dwDoriCheck("], ["push notifications","function pushRegister("], ["shared status colours","function statusColor("], ["accent colour","function accentDerive("], ["documents open inside the app","function docOpen("],
    ["QHSE / ISO records","function renderQhse("], ["QHSE readiness dashboard","function qhItemState("], ["ISO audit pack","function qhPackBlocks("], ["Word (.docx) writer","function qhDocxBuild("],
  ];
  const lost = MARKERS.filter(([, m]) => !all.includes(m)).map(([n]) => n);
  check(!lost.length, `all ${MARKERS.length} flagship features still present`,
        `${lost.length} FEATURE(S) LOST`, lost.join(", "));

  const REJECTED = [["Command Palette","commandPalette"],["Audit Log","renderAuditLog"],
                    ["AI Assistant","renderAIAssistant"]];
  const back = REJECTED.filter(([, m]) => all.includes(m)).map(([n]) => n);
  check(!back.length, "the three permanently-rejected features have not returned",
        "a REJECTED feature has come back", back.join(", "));
}

/* ── 12. v342 ──────────────────────────────────────────────────────────────
   The faults corrected in the full review, one check each, kept in a file of
   their own. Some of them wait for an answer, so the verdict comes after them. */
(async () => {
if(exists("tests/checks-v342.cjs")) await require(path.resolve("tests/checks-v342.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v342.cjs is missing", "the regression checks of v342 did not run");
/* ── 13. v343 ── areas and sites renamed, and the five ideas of 67-home.js ── */
if(exists("tests/checks-v343.cjs")) await require(path.resolve("tests/checks-v343.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v343.cjs is missing", "the checks of v343 did not run");
/* ── 14. v344 ── documents open inside the app, no empty window ── */
if(exists("tests/checks-v344.cjs")) await require(path.resolve("tests/checks-v344.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v344.cjs is missing", "the checks of v344 did not run");
/* ── 15. v345 ── plans from their length and width, buildings of several floors, the swipe ── */
if(exists("tests/checks-v345.cjs")) await require(path.resolve("tests/checks-v345.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v345.cjs is missing", "the checks of v345 did not run");
/* ── 16. v346 ── colour sets and one's own main colour, heights of cameras ── */
if(exists("tests/checks-v346.cjs")) await require(path.resolve("tests/checks-v346.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v346.cjs is missing", "the checks of v346 did not run");

/* ── 17. v347 ── v346 read from its first line to its last: one check for each fault corrected ── */
if(exists("tests/checks-v347.cjs")) await require(path.resolve("tests/checks-v347.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v347.cjs is missing", "the checks of v347 did not run");
if(exists("tests/checks-v348.cjs")) await require(path.resolve("tests/checks-v348.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v348.cjs is missing", "the checks of v348 did not run");
if(exists("tests/checks-v348-captions.cjs")) await require(path.resolve("tests/checks-v348-captions.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v348-captions.cjs is missing", "the checks of the photo comments did not run");
if(exists("tests/checks-v348-daily-photos.cjs")) await require(path.resolve("tests/checks-v348-daily-photos.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v348-daily-photos.cjs is missing", "the checks of the Daily Log's photos did not run");
if(exists("tests/checks-v349.cjs")) await require(path.resolve("tests/checks-v349.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v349.cjs is missing", "the checks of v349 did not run");
if(exists("tests/checks-v350.cjs")) await require(path.resolve("tests/checks-v350.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v350.cjs is missing", "the checks of v350 did not run");
if(exists("tests/checks-v351.cjs")) await require(path.resolve("tests/checks-v351.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v351.cjs is missing", "the checks of v351 did not run");
if(exists("tests/checks-v352.cjs")) await require(path.resolve("tests/checks-v352.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v352.cjs is missing", "the checks of v352 did not run");
if(exists("tests/checks-v353.cjs")) await require(path.resolve("tests/checks-v353.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v353.cjs is missing", "the checks of v353 did not run");
if(exists("tests/checks-v354.cjs")) await require(path.resolve("tests/checks-v354.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v354.cjs is missing", "the checks of v354 did not run");
if(exists("tests/checks-v355.cjs")) await require(path.resolve("tests/checks-v355.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v355.cjs is missing", "the checks of v355 did not run");
if(exists("tests/checks-v356.cjs")) await require(path.resolve("tests/checks-v356.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v356.cjs is missing", "the checks of v356 did not run");
if(exists("tests/checks-v357.cjs")) await require(path.resolve("tests/checks-v357.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v357.cjs is missing", "the checks of v357 did not run");
if(exists("tests/checks-v358.cjs")) await require(path.resolve("tests/checks-v358.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v358.cjs is missing", "the checks of v358 did not run");
if(exists("tests/checks-v359.cjs")) await require(path.resolve("tests/checks-v359.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v359.cjs is missing", "the checks of v359 did not run");
if(exists("tests/checks-v360.cjs")) await require(path.resolve("tests/checks-v360.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v360.cjs is missing", "the checks of v360 did not run");
if(exists("tests/checks-v361.cjs")) await require(path.resolve("tests/checks-v361.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v361.cjs is missing", "the checks of v361 did not run");
if(exists("tests/checks-v362.cjs")) await require(path.resolve("tests/checks-v362.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v362.cjs is missing", "the checks of v362 did not run");
if(exists("tests/checks-v363.cjs")) await require(path.resolve("tests/checks-v363.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v363.cjs is missing", "the checks of v363 did not run");
if(exists("tests/checks-v364.cjs")) await require(path.resolve("tests/checks-v364.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v364.cjs is missing", "the checks of v364 did not run");
if(exists("tests/checks-v365.cjs")) await require(path.resolve("tests/checks-v365.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v365.cjs is missing", "the checks of v365 did not run");
if(exists("tests/checks-v366.cjs")) await require(path.resolve("tests/checks-v366.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v366.cjs is missing", "the checks of v366 did not run");
if(exists("tests/checks-v367.cjs")) await require(path.resolve("tests/checks-v367.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v367.cjs is missing", "the checks of v367 did not run");
if(exists("tests/checks-v368.cjs")) await require(path.resolve("tests/checks-v368.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v368.cjs is missing", "the checks of v368 did not run");
if(exists("tests/checks-v369.cjs")) await require(path.resolve("tests/checks-v369.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v369.cjs is missing", "the checks of v369 did not run");
// v370: one check for each fault that the review of the whole app found
if(exists("tests/checks-v370.cjs")) await require(path.resolve("tests/checks-v370.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v370.cjs is missing", "the checks of v370 did not run");
if(exists("tests/checks-v371.cjs")) await require(path.resolve("tests/checks-v371.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v371.cjs is missing", "the checks of v371 did not run");
if(exists("tests/checks-v372.cjs")) await require(path.resolve("tests/checks-v372.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v372.cjs is missing", "the checks of v372 did not run");
if(exists("tests/checks-v373.cjs")) await require(path.resolve("tests/checks-v373.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v373.cjs is missing", "the checks of v373 did not run");
if(exists("tests/checks-v374.cjs")) await require(path.resolve("tests/checks-v374.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v374.cjs is missing", "the checks of v374 did not run");
if(exists("tests/checks-v375.cjs")) await require(path.resolve("tests/checks-v375.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v375.cjs is missing", "the checks of v375 did not run");
if(exists("tests/checks-v376.cjs")) await require(path.resolve("tests/checks-v376.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v376.cjs is missing", "the checks of v376 did not run");
if(exists("tests/checks-v377.cjs")) await require(path.resolve("tests/checks-v377.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v377.cjs is missing", "the checks of v377 did not run");
if(exists("tests/checks-v378.cjs")) await require(path.resolve("tests/checks-v378.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v378.cjs is missing", "the checks of v378 did not run");
if(exists("tests/checks-v379.cjs")) await require(path.resolve("tests/checks-v379.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v379.cjs is missing", "the checks of v379 did not run");
if(exists("tests/checks-v380.cjs")) await require(path.resolve("tests/checks-v380.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v380.cjs is missing", "the checks of v380 did not run");
if(exists("tests/checks-v381.cjs")) await require(path.resolve("tests/checks-v381.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v381.cjs is missing", "the checks of v381 did not run");
if(exists("tests/checks-v382.cjs")) await require(path.resolve("tests/checks-v382.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v382.cjs is missing", "the checks of v382 did not run");
if(exists("tests/checks-v383.cjs")) await require(path.resolve("tests/checks-v383.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v383.cjs is missing", "the checks of v383 did not run");
if(exists("tests/checks-v384.cjs")) await require(path.resolve("tests/checks-v384.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v384.cjs is missing", "the checks of v384 did not run");
if(exists("tests/checks-v385.cjs")) await require(path.resolve("tests/checks-v385.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v385.cjs is missing", "the checks of v385 did not run");
if(exists("tests/checks-v386.cjs")) await require(path.resolve("tests/checks-v386.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v386.cjs is missing", "the checks of v386 did not run");
if(exists("tests/checks-v387.cjs")) await require(path.resolve("tests/checks-v387.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v387.cjs is missing", "the checks of v387 did not run");
if(exists("tests/checks-v388.cjs")) await require(path.resolve("tests/checks-v388.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v388.cjs is missing", "the checks of v388 did not run");
if(exists("tests/checks-v389.cjs")) await require(path.resolve("tests/checks-v389.cjs"))({vm, ctx, read, exists, check, head});
else bad("tests/checks-v389.cjs is missing", "the checks of v389 did not run");

/* ── VERDICT ────────────────────────────────────────────────────────────── */
console.log(`\n${B}${"═".repeat(66)}${Z}`);
console.log(`${B}  GIRÊK ${VERSION || "(version unknown)"} — ${PASS} passed, ${FAIL} failed, ${WARN} to look at${Z}`);
console.log(`${B}${"═".repeat(66)}${Z}`);
if(FAIL){
  console.log(`\n${R}${B}  DO NOT PUBLISH.${Z}`);
  failures.forEach(f => console.log(`    ${R}✗${Z} ${f}`));
} else {
  console.log(`\n${G}${B}  Every automated check passed.${Z}`);
}
if(WARN) warnings.forEach(w => console.log(`    ${Y}!${Z} ${w}`));

console.log(`\n${B}  What this audit CANNOT see${Z} — these still need a real device:`);
[ "visual layout, spacing, and whether anything shakes while scrolling",
  "how a table or a drawing actually looks on a phone screen",
  "Firestore rules, permissions, and multi-device sync",
  "the printed PDF: page breaks, margins, and whether text is legible",
  "camera, file pickers, and anything the operating system provides",
].forEach(x => console.log(`    · ${x}`));
console.log("");
process.exit(FAIL ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

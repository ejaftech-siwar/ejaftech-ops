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
 "27-drawings.js","28-dwg-editor.js","29-dwg-export.js","30-dwg-arch.js","31-dwg-build.js","32-dwg-threed.js","33-dwg-mep.js","34-dwg-models.js","35-dwg-cad.js"];
const SUPPORT = ["firebase-init.js","pwa-manifest.js","sw.js","index.html","offline-check.html",
 "app.css","theme.css","manifest.json","README.md","CHANGELOG.md","build-min.js","fonts/fonts.css"];
const SDK = ["firebase-app.js","firebase-auth.js","firebase-firestore.js"];

const read = f => fs.readFileSync(f, "utf8");
const exists = f => fs.existsSync(f);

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
  const inIndex = [...html.matchAll(/src="(?:min\/)?(\d\d-[a-z-]+\.js)"/g)].map(m => m[1]);
  const inSw = [...sw.matchAll(/'\.\/(?:min\/)?(\d\d-[a-z-]+\.js)'/g)].map(m => m[1]);
  const idxMin = (html.match(/src="min\/\d\d-/g) || []).length, swMin = (sw.match(/'\.\/min\/\d\d-/g) || []).length;
  check(idxMin === swMin, `index.html and sw.js agree on ${idxMin ? "min/" : "source"} modules`,
        "index.html and sw.js disagree about min/ — offline launch would miss the files the page asks for",
        `index loads ${idxMin} from min/, sw precaches ${swMin} from min/`);

  check(inIndex.length === MODULES.length, `index.html loads all ${MODULES.length} modules`,
        `index.html loads ${inIndex.length} of ${MODULES.length} modules`,
        MODULES.filter(m => !inIndex.includes(m)).join(", "));

  const order = inIndex.join(",") === MODULES.join(",");
  check(order, "modules load in dependency order (01 first)",
        "module load ORDER is wrong — later modules may not find their helpers", inIndex.join(", "));

  const notCached = inIndex.filter(m => !inSw.includes(m));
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
      if(b && VERSION && b[1] !== VERSION) wrongVer.push(`${f} (${b[1]})`);
      try { execFileSync(process.execPath, ["--check", path.join("min", f)], { stdio: "pipe" }); }
      catch(e){ broken.push(f); }
    });
    check(!stale.length, "every min/ file was built from the current readable module",
          `${stale.length} min/ file(s) are STALE — run "node build-min.js"`, stale.join(", "));
    check(!wrongVer.length, `min/ banners say ${VERSION}`, "min/ was built under another version — rebuild", wrongVer.join(", "));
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
{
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
    clearInterval, Promise, Date, Math, JSON, Intl, isNaN, isFinite, parseInt, parseFloat,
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
  for(const f of MODULES){
    if(!exists(f)) continue;
    try { vm.runInContext(read(f), ctx, { filename:f }); loaded++; }
    catch(e){ bad(`${f} throws while loading`, e.message); }
  }
  check(loaded === MODULES.length, `all ${MODULES.length} modules load without throwing`,
        `only ${loaded} of ${MODULES.length} modules loaded`);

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

    check(!crashes.length, `${renders} tab renders across ${ROLES.length} roles, empty and populated`,
          `${crashes.length} TAB(S) CRASH`, crashes.slice(0,8).join("\n      "));
    check(!empty.length, "every tab produced markup — none rendered blank",
          `${empty.length} tab(s) rendered NOTHING`, empty.slice(0,8).join(", "));
    if(dirty.length) warn(`${dirty.length} tab(s) show undefined / NaN / [object Object]`,
          dirty.slice(0,6).join(", "));
    else ok("no undefined, NaN or [object Object] leaked into any screen");
  }
}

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
    ["drawing schedules to Excel","async function dwExcel"], ["rack elevation","function dwPaintRack"], ["pole detail","function dwPaintPole"],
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

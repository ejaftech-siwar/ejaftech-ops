/* ══════════════════════════════════════════════════════════════════════════
   GIRÊK v344 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after tests/checks-v343.cjs.
   Reports, QHSE documents and labels open inside the app. An empty window
   (about:blank) is what brought Chrome's address bar over the Android app.
   ══════════════════════════════════════════════════════════════════════════ */
"use strict";
const fs = require("fs"), path = require("path");
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v344)", title + " — not so", ok ? "" : String(why || ""));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
const code = t => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");     // comments may speak of it
const files = fs.readdirSync(".").filter(f => /^\d{2,3}-.*\.js$|^(index|report)\.html$|^(sw|pwa-manifest|firebase-init)\.js$/.test(f)).concat(fs.readdirSync("min").map(f => path.posix.join("min", f)));
const rpt = src("02-report-engine.js"), qh = src("48-qhse.js"), as = src("05-assets.js"), core = src("01-core.js"), css = src("app.css"), sw = src("sw.js"), pg = src("report.html");
const fn = (t, a) => { const i = t.indexOf(a); if(i < 0) return ""; const e = t.indexOf("\n}", i); return t.slice(i, e < 0 ? undefined : e + 2); };

head("v344 · DOCUMENTS OPEN INSIDE THE APP");
{
  // window.open() · window.open("") · window.open('about:blank') · open("", …): in the source and in min/
  const bad = [], blob = [];
  files.forEach(f => { const t = code(src(f));
    if(/\bwindow\.open\(\s*(\)|(""|''|``|"about:blank"|'about:blank'|null|undefined|void 0)\s*[,)])/.test(t)) bad.push(f);
    (t.match(/\bwindow\.open\([^)]*\)/g) || []).forEach(x => { if(/blob|createObjectURL|data:/i.test(x)) blob.push(f + ": " + x); }); });
  W("no file opens an empty window (about:blank), in the source or in min/", !bad.length, bad.join(", "));
  W("no file opens a blob or data address in a window", !blob.length, blob.join(", "));
  const opens = files.filter(f => !f.startsWith("min/")).flatMap(f => (code(src(f)).match(/\bwindow\.open\([^,)]*/g) || []).map(x => f + " " + x));
  W("the windows still opened are WhatsApp, a link of the document, and report.html on our own address", opens.length === 4 && opens.filter(x => /^10-integrations/.test(x)).length === 2 && opens.some(x => /report\.html#/.test(x)) && opens.some(x => /window\.open\(h$/.test(x)), opens.join(" | "));
}
W("reports, QHSE documents and labels all go to the viewer", /docOpen\([\s\S]*docShow\(/.test(fn(rpt, "async function openReportPDF(")) && /docShow\(docOpen\(/.test(fn(qh, "async function qhExportDoc(")) && /docOpen\([\s\S]*docShow\(/.test(fn(as, "window.printDeviceLabels =")));
{
  const o = fn(rpt, "async function openReportPDF(");
  W("the viewer is open before a number is taken, and an error on the way closes it", o.indexOf("docOpen(") > 0 && o.indexOf("docOpen(") < o.indexOf("await generateRefNo(") && /catch\(e\)\{ if\(dv && dv === _dv\) docClose\(\); throw e; \}/.test(o));
  const bk = src("165-back.js");      // v386: what Back closes stands in one file, and no window speaks to the history by itself
  W("the phone's Back closes the document and nothing under it", /\{s:"\.dv", back:\(\) => docClose\(\)\}/.test(bk) && /S\[0\]\.back\(\)/.test(bk) && !/popstate|history\./.test(code(rpt)));
  const idx = src("index.html"), at = n => idx.indexOf(n);
  W("it hears Back before the sheets and the drawing editor do", at("min/02-report-engine.js") > 0 && at("min/02-report-engine.js") < at("min/67-home.js") && !/addEventListener\(["']popstate/.test(core) && !/<script[^>]*28-dwg-editor/.test(idx));
}
W("printing is asked once by itself, of the frame alone", (rpt.match(/V\.asked = true/g) || []).length === 1 && /V\.print = w\.print\.bind\(w\)/.test(rpt) && /\bV\.print\(\)/.test(rpt) && !/[^.\w](win|window)\.print\(\)/.test(code(fn(rpt, "function docPrint("))));
W("what the viewer adds to the document is for the screen only", /s\.media = "screen"/.test(rpt) && (rpt.match(/d\.head\.appendChild/g) || []).length === 1);
W("the viewer is above every window of the app and below a message", /\.dv\{[^}]*z-index:100000\b/.test(css) && /\.toast\{[^}]*z-index:100001/.test(css));
W("a sign-in screen closes a document left open", /docClose\(\)/.test(fn(core, "function _outsideOff(")));
W("report.html is Gir\u00eak's own page, kept offline, and opens the app when it has nothing to show", /'\.\/report\.html'/.test(sw) && /location\.replace\("\.\/"\)/.test(pg) && /docPageHTML/.test(pg) && /"report\.html":\["[0-9a-f]{32}",\d+\]/.test(sw));
W("the page is looked up by its exact address first when the app starts", /const find = async \(q\) => \(await c\.match\(q\)\) \|\| \(await c\.match\(q, \{ignoreSearch:true\}\)\);/.test(sw) && /find\('\.\/index\.html'\)/.test(sw));
W("a link to another site in a note opens beside the app, not in its place", /a\.origin !== location\.origin\)\{ a\.target = "_blank"; a\.rel = "noopener"; \}/.test(rpt));
{
  // "Update now" on a slow phone: the new version's files stay, and a copy that was emptied is filled again with this build's own files only
  const x = src("12-exports.js"), li = fn(sw, "async function lightInstall("), fa = fn(sw, "function fillAgain(");
  W("Update now does not empty the copy of a version that has already taken over", /versionOf\(reg\.active\)\.then\(function\(v\)\{\s*if\(fired\)return;\s*if\(buildNo\(v\)>buildNo\(myCache\)\)\{ go\(\); return; \}/.test(x));
  W("a copy emptied by Update now or Force update is filled again after the start", /e\.waitUntil\(fillAgain\(\)\)/.test(sw) && /match\(UPD_INFO\)\) return/.test(fa) && /lightInstall\(true\)/.test(fa));
  W("and never with a file of another build", /if \(refill \|\| prog \|\|/.test(li) && /if \(refill && \(info\.old\.length \|\| info\.miss\.length\)\) return;/.test(li) && li.indexOf("if (refill && (info.old") < li.indexOf("c.put(UPD_INFO"));
}
{
  // the Daily Log entry window: its × looked for the window by its style text, which the browser rewrites, so nothing closed
  const dl = src("03-dashboard-logs.js"), v = fn(dl, "function viewResolution("), del = fn(dl, "async function deleteResolutionImageFromRecord(");
  W("the \u00d7 of the Daily Log entry window closes it", /overlay\.className = "res-ov"/.test(v) && /onclick="this\.closest\('\.res-ov'\)\.remove\(\)"/.test(v));
  W("deleting a photo there asks once, and Cancel keeps the window", (del.match(/uiConfirm\(/g) || []).length === 1 && !/uiConfirm/.test(v) && /\.then\(ok=>\{ if\(ok\) this\.closest\('\.res-ov'\)\.remove\(\); \}\)/.test(v) && /return true;/.test(del));
  W("no button looks for its window by the text of its style", !files.some(f => /closest\(\s*\\?["'`][^"'`)]*\[style/.test(src(f))), files.filter(f => /closest\(\s*\\?["'`][^"'`)]*\[style/.test(src(f))).join(", "));
}
head("v344 · LAYOUT ON A PHONE");
{
  // a column written 1fr is never narrower than what stands in it: a date box pushed the right-hand column past the card
  const grids = (css.match(/\.form-grid(\.full)?\{[^}]*\}/g) || []).filter(x => /grid-template-columns/.test(x));
  W("the columns of every form can be as narrow as the phone asks", grids.length >= 5 && grids.every(x => !/grid-template-columns:[^;}]*\b1fr/.test(x.replace(/minmax\(0,\s*1fr\)/g, ""))) && /\.form-grid>\*\{min-width:0\}/.test(css), grids.join(" "));
  W("a QHSE date with its time takes the whole row on a phone", /F\.t === "dt" \? " dt-w" : ""/.test(qh) && /\.form-grid>\.field\.dt-w\{grid-column:1\/-1\}/.test(css));
  W("the calculators' results have a style: the name on one side, the number on the other", /\.dw-calc-r>div:not\(\.dw-warn\)\{[^}]*justify-content:space-between/.test(css) && /\.dw-calc-r>div>b\{[^}]*text-align:right/.test(css));
  W("so do the clash list and the top performers", /\.dw-ckrow\{/.test(css) && /\.ai-r\{[^}]*justify-content:space-between/.test(css));
  W("a box to type in gives way to the button beside it, and the wide rows stay in their card", /\.card input,\.card select,\.card textarea\{min-width:0/.test(css) && /\.an-grid\{[^}]*minmax\(0,1fr\)/.test(css) && /grid-template-columns:minmax\(0,1fr\);gap:7px/.test(fn(src("03-dashboard-logs.js"), "function dashStalledPanel(")));
  // every class written on a screen has a style, is found by code, or is on this list of names that need none
  const none = new Set("dl-code-add dtl-body dw-aim dw-calc-t dw-gridlbl dw-head dw-paper emp-leave-f ev-hr ev-list ev-tpl hr-code hz-card hz-grid hz-ic hz-l hz-note hz-s hz-v hz-wrap ksub nt-from nt-hist nb-off part-wait prj-id pu-name pu-sel rte-doc rte-t sgn-t".split(" "));
  const js = files.filter(f => /^\d{2,3}-/.test(f)).map(src), all = js.join("\n"), known = new Set();
  let m; const inCss = /\.([a-zA-Z][\w-]*)/g, inJs = /\.([a-zA-Z][\w-]+)[^{}`"'\n]{0,80}\{[^}\n]*:/g;
  const cssOnly = (css + src("theme.css") + (src("index.html").match(/<style[\s\S]*?<\/style>/g) || []).join("")).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{[^{}]*\}/g, "{}");
  while((m = inCss.exec(cssOnly))) known.add(m[1]); while((m = inJs.exec(all))) known.add(m[1]);
  const bare = new Set(), used = /class=\\?"([^"$`<>]*)/g;
  while((m = used.exec(all))) m[1].split(/\s+/).forEach(c => { if(!/^[a-zA-Z][\w-]*[a-zA-Z0-9]$/.test(c) || known.has(c) || none.has(c)) return;
    if(!new RegExp("[\"'` ]\\." + c + "\\b|(classList|className)[^;\\n]*[\"' ]" + c + "[\"' ]").test(all)) bare.add(c); });
  W("no screen uses a class that has no style", !bare.size, [...bare].join(", "));
}
{
  // the number a browser's own app is known by, and what a frame can print
  let r; try{ r = vm.runInContext(`(function(){ const ua = navigator.userAgent, set = v => Object.defineProperty(navigator, "userAgent", {value:v, configurable:true}); const nat = (function(){}).bind(null), own = function(){ return 1; };
    try{ const out = []; set("Mozilla/5.0 (Linux; Android 13) Chrome/160.0 Mobile Safari/537.36"); out.push(docFramePrints({print:nat}), docFramePrints({print:own}), docFramePrints({}));
      set("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1"); out.push(docFramePrints({print:nat})); set("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) CriOS/160.0 Mobile Safari/604.1"); out.push(docFramePrints({print:nat})); return out.join(); }
    finally{ try{ set(ua); }catch(e){} } })()`, ctx); }catch(e){ r = "ERR " + e.message; }
  W("a frame prints in Chrome and Safari; elsewhere on an iPhone the document takes its own page", r === "true,false,false,true,false", r);
}
};

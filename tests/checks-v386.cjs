/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v386 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   Back, one step at a time (165-back.js): the entries of the history under the
   rule of Chromium, played here with a history that follows that rule; the order
   in which things close; the pages one came through; what is asked before it is
   lost; and that no window of the app was forgotten. The browser's own Back is
   pressed in tests/back-test.mjs, in every place of tests/tools/back-tour.js.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
const fs = require("fs");
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v386)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 1600));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "", bk = src("165-back.js"), bare = t => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
const ROOT = fs.readdirSync(".").filter(f => /^\d+-.*\.js$/.test(f));

// A history as Chromium keeps it. touch(): the person touches the page. press(): the browser's own Back: it passes over the entries
// marked as skipped. An entry is marked when the page adds one on top of it without a touch since the last Back or go(), and with it all
// of the page; a touch takes the mark from all of them (docs/history_manipulation_intervention.md of Chromium)
ctx.__hist = () => {
  const E = [{st:null}], H = {out:false, n:0, pushed:0, bare:0}; let i = 0, on = false; const due = [];
  const fire = () => { ctx.gbPop(E[i].st); };
  H.api = {get state(){ return E[i].st; }, pushState(s){ if(!on){ H.bare++; E.forEach(e => { e.skip = true; }); } E.length = i + 1; E.push({st:s, skip:!on && E.some(e => e.skip)}); i++; H.pushed++; }, replaceState(s){ E[i].st = s; }, go(d){ due.push(d); }, back(){ due.push(-1); }};
  H.run = () => { while(due.length){ const d = due.shift(); if(i + d < 0) continue; i += d; on = false; fire(); } };
  H.touch = () => { on = true; E.forEach(e => { e.skip = false; }); ctx.__touch(); H.run(); };
  H.press = () => { let j = i - 1; while(j >= 0 && E[j].skip) j--; if(j < 0){ H.out = true; return; } i = j; on = false; fire(); };
  H.at = () => i; H.due = due; return H;
};
const PRE = `const J = x => JSON.stringify(x), zz = ms => new Promise(r => setTimeout(r, ms));
  const H = __hist(), k0 = {h:history, s:gbSteps, t:toast, u:state.user, p:state.profile, i:state.initialized, tab:state.tab, g:getTabs, sw:switchTab, n:navigator.userAgent, rt:renderTab}; let open = [], said = [], log = [];
  history = window.history = H.api; H.api.replaceState({gb:0}); gbSteps = () => open.map(o => ({id:o.id, back:() => { log.push(o.id); return o.back ? o.back() : void open.splice(open.indexOf(o), 1); }}));
  toast = t => { said.push(t); }; navigator.userAgent = X && X.desk ? "Mozilla/5.0 (Windows NT 10.0)" : "Mozilla/5.0 (Linux; Android 16)"; state.user = {uid:"t"}; state.profile = {uid:"t", role:"admin"}; state.initialized = true; state.tab = "Dashboard";
  getTabs = () => ["Dashboard", "Projects", "Assets", "Finance"]; switchTab = t => { state.tab = t; gbPlace(); }; renderTab = () => { gbPlace(); };
  Object.assign(_gb, {h:0, url:location.href, tap:false, said:false, own:null, trail:[], uid:"", form:null, down:0}); clearTimeout(_gb.tm); _gb.tm = 0; __touch = () => { _gb.tap = true; _gb.said = false; gbSync(); }; gbPlace();
  const rest = async () => { await zz(5); gbSync(); await zz(300); H.run(); await zz(5); }, put = (...ids) => { ids.forEach(id => open.unshift(typeof id === "string" ? {id} : id)); gbSync(); };`;
const POST = ` } finally { clearTimeout(_gb.tm); clearTimeout(_gb.q); clearTimeout(_gb.q2); _gb.tm = _gb.q = 0; history = window.history = k0.h; gbSteps = k0.s; toast = k0.t; navigator.userAgent = k0.n; state.user = k0.u; state.profile = k0.p; state.initialized = k0.i; state.tab = k0.tab; getTabs = k0.g; switchTab = k0.sw; renderTab = k0.rt; Object.assign(_gb, {h:0, trail:[], uid:"", own:null}); }`;
const T = async (title, code, x) => { ctx.__x = x || null; let r; try{ r = await vm.runInContext(`(async function(){ const X = __x; ${PRE} try{ ${code} ${POST} })()`, ctx); }catch(e){ r = "ERR " + (e && e.stack || e); } W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };

head("v386 · BACK AND THE HISTORY OF THE BROWSER");
W("no other file of the app speaks to the history, so that one place alone decides", !ROOT.filter(f => f !== "165-back.js").filter(f => /popstate|history\.(pushState|back|go|forward)\b/.test(bare(src(f)))).length, ROOT.filter(f => f !== "165-back.js" && /popstate|history\.(pushState|back|go|forward)\b/.test(bare(src(f)))).join());
await T("the way it was until v385 leaves the app at the second Back under Chromium's rule: an entry put back from inside the Back is passed over", `
  let n = 3; const was = gbPop; try{ gbPop = window.gbPop = () => { if(n-- > 0) H.api.pushState({dwEd:1}); }; H.touch(); H.api.pushState({dwEd:1}); H.press(); const a = H.out; H.press(); return a === false && H.out === true && H.bare === 1 || J([a, H.out, H.bare]); } finally { gbPop = window.gbPop = was; }`);
await T("a window, a list and a question over each other close one by one, with no touch in between, then the message, then out", `
  H.touch(); put("window"); H.touch(); put("list"); H.touch(); put("question"); H.touch(); const s = [];
  for(let k = 0; k < 6 && !H.out; k++){ H.press(); await zz(2); s.push(H.out ? "out" : open.length + (said.length ? "!" : "")); await rest(); }
  return J(s) === '["2","1","0","0!","out"]' && J(log) === '["question","list","window"]' && said.length === 1 && /once more/.test(said[0]) && H.bare === 0 || J([s, log, said, H.bare]);`);
await T("closed by its own button, a window leaves no Back behind that does nothing: on the first page the next one speaks, on another it goes a page back", `
  H.touch(); for(let k = 0; k < 4; k++){ put("w" + k); H.touch(); open = []; H.touch(); await rest(); } const at = H.at(); H.press(); await zz(2); const a = said.length; await rest(); H.touch(); switchTab("Projects"); H.touch(); put("x"); H.touch(); open = []; H.touch(); await rest(); H.press(); await zz(2);
  return at === 1 && a === 1 && state.tab === "Dashboard" && !H.out && H.bare === 0 || J([at, a, state.tab, H.out, H.bare]);`);
await T("a question that Back opens (not saved) can be refused by Back again and again, and the drawing is still there", `
  H.touch(); const ask = {id:"question"}, ed = {id:"drawing", back:() => { open.unshift(ask); }}; put(ed); H.touch(); const s = [];
  for(let k = 0; k < 6; k++){ H.press(); await zz(2); s.push(H.out ? "out" : open[0] && open[0].id); gbSync(); } return J(s) === J(["question", "drawing", "question", "drawing", "question", "drawing"]) && H.bare === 0 || J([s, H.bare]);`);
await T("something that opens by itself, with no touch since the last Back, never makes the entries that are there worthless", `
  H.touch(); switchTab("Projects"); H.touch(); switchTab("Assets"); H.touch(); H.press(); await zz(2); put("news"); const n = H.bare; H.press(); await zz(2); const a = log.join(); H.press(); await zz(2); return n === 0 && a === "news" && state.tab === "Dashboard" && !H.out || J([n, a, state.tab, H.out]);`);
await T("on a computer the first page has no message: one Back goes to the site before", `
  H.touch(); put("w"); H.touch(); H.press(); await zz(2); const a = open.length; await rest(); H.press(); return a === 0 && H.out && !said.length || J([a, H.out, said]);`, {desk:1});
for(const how of ["follow it", "are dropped for it", "and it become one way"]) await T("a Back in the very moment the app takes its spare entries away is not lost, when these " + how + ": the message comes, and the next Back leaves", `
  H.touch(); put("w"); H.touch(); open = []; H.touch(); await zz(260); const d = H.due.length, h0 = H.at();
  if(X === "follow it"){ H.press(); H.run(); } else if(X === "are dropped for it"){ H.due.length = 0; H.press(); } else { const k = H.due[0]; H.due[0] = k - 1; H.run(); }
  await zz(2); const a = said.length; await zz(700); await rest(); const at = H.at(); H.touch(); put("again"); H.touch(); await zz(5); H.press(); await zz(2); const b = open.length; await rest(); const n = said.length; H.press(); await zz(2); await rest(); const c = said.length; H.press();
  return d === 1 && h0 > 3 && a === 1 && at === 0 && b === 0 && n === 1 && c === 2 && H.out && H.bare === 0 || J([d, h0, a, at, b, n, c, H.out, H.bare]);`, how);
await T("the app's own steps back that arrive late, because the phone was busy opening a drawing, are not taken for a Back: the drawing stays", `
  H.touch(); put("w"); H.touch(); open = []; H.touch(); await zz(260); const d = H.due.length; const t = Date.now(); while(Date.now() - t < 1400); put("drawing"); gbSync(); gbSync(); await zz(20); gbSync(); const g = H.due.length; H.run(); await zz(5);
  const a = open.length, b = log.length, h = H.at(); H.touch(); H.press(); await zz(2); return d === 1 && g === 1 && a === 1 && b === 0 && h === 1 && !open.length && !H.out || J([d, g, a, b, h, open, H.out]);`);
await T("a window that a touch opened has its entries at once (v388): a Back before the clock comes closes it, and the next one speaks instead of leaving the app", `
  const way = async now => { Object.assign(_gb, {h:0, tap:false, said:false, own:null}); const h = __hist(); history = window.history = h.api; h.api.replaceState({gb:0}); __touch = () => { _gb.tap = true; _gb.said = false; gbSync(); }; h.touch(); await zz(2); __touch = () => { _gb.tap = true; _gb.said = false; }; open = []; said = [];
    h.touch(); open.unshift({id:"quick"}); if(now) gbNow(); const at = h.at(); h.press(); await zz(2); const a = open.length; await zz(2); h.run(); h.press(); await zz(2); clearTimeout(_gb.q); clearTimeout(_gb.q2); clearTimeout(_gb.tm); _gb.q = _gb.tm = 0; return [at, a, h.out, said.length, h.bare].join(); };
  const a = await way(true), b = await way(false); return a === "8,0,false,1,0" && b === "1,0,true,0,0" || J([a, b]);`);
await T("the app started anew on an entry of a window that is gone goes back to its first entry by itself", `
  H.touch(); put("a", "b"); H.touch(); open = []; _gb.trail.length = 1; await rest(); return H.at() === 1 && _gb.h === 1 || J([H.at(), _gb.h]);`);
await T("on the sign-in screen nothing of the person before is gone back to", `
  ["Projects", "Assets"].forEach(t => { H.touch(); switchTab(t); }); H.touch(); state.user = null; state.profile = null; await rest(); const at = H.at(); H.press(); return at === 0 && H.out && state.tab === "Assets" || J([at, H.out, state.tab]);`);
W("the page under a window stays where it was scrolled when Back closes the window", /history\.scrollRestoration = "manual"/.test(bk));
W("only what Chrome itself takes for a touch counts as one: a key, a press, a lifted finger, not a scroll and not Shift", /\["pointerup", "mousedown", "click", "keydown"\]\.forEach/.test(bk) && /\^\(Escape\|Shift\|Control\|Alt/.test(bk) && /!e\.isTrusted/.test(bk) && !/"touchend"/.test(bare(bk)));
W("the address is cleaned after a scanned code without losing the place in the history", /history\.replaceState\(history\.state,"",u\.pathname/.test(src("01-core.js")));

head("v386 · THE PAGES ONE CAME THROUGH");
await T("the pages are gone back through in the order they were seen, one at a time, and the first page is the last of them", `
  ["Projects", "Assets", "Finance"].forEach(t => { H.touch(); switchTab(t); }); H.touch(); const s = []; for(let k = 0; k < 3; k++){ H.press(); await zz(2); s.push(state.tab); } return J(s) === '["Assets","Projects","Dashboard"]' || J(s);`);
await T("to and fro between two pages is no long way back: each page stands once, and the one seen last before this one comes first", `
  ["Projects", "Assets", "Projects", "Assets", "Projects"].forEach(t => { H.touch(); switchTab(t); }); H.touch(); const n = _gb.trail.map(p => p.t); H.press(); await zz(2); const a = state.tab; H.press(); await zz(2); return J(n) === '["Dashboard","Assets","Projects"]' && a === "Assets" && state.tab === "Dashboard" || J([n, a, state.tab]);`);
await T("a part of a page chosen by its buttons is a step of its own, and a list one returns to after saving is not a second one", `
  const v = window._finView; try{ H.touch(); window._finView = "pl"; switchTab("Finance"); H.touch(); window._finView = "quotes"; renderTab(); H.touch(); const a = _gb.trail.length; window._finView = "pl"; renderTab(); const b = _gb.trail.length; window._finView = "invoices"; renderTab(); H.touch(); H.press(); await zz(2); return a === 3 && b === 2 && window._finView === "pl" && state.tab === "Finance" || J([a, b, window._finView, state.tab]); } finally { window._finView = v; }`);
await T("the way back is never longer than twelve pages, and another person on the same phone begins a new one", `
  const k = getTabs; getTabs = () => ["Dashboard"].concat(Array.from({length:20}, (_, i) => "P" + i)); for(let i = 0; i < 20; i++){ state.tab = "P" + i; gbPlace(); } const a = _gb.trail.length, f = _gb.trail[0].t, l = _gb.trail[11].t; state.profile = {uid:"other", role:"admin"}; state.tab = "P3"; gbPlace(); return a === 12 && f === "Dashboard" && l === "P19" && J(_gb.trail.map(p => p.t)) === '["Dashboard","P3"]' || J([a, f, l, _gb.trail.map(p => p.t)]);`);
await T("a page that is no longer open to the person is passed over", `
  ["Projects", "Assets", "Finance"].forEach(t => { H.touch(); switchTab(t); }); H.touch(); getTabs = () => ["Dashboard", "Projects", "Finance"]; H.press(); await zz(2); return state.tab === "Projects" || state.tab;`);
{
  const P = [...new Set(ROOT.flatMap(f => [...src(f).matchAll(/_pills\('(_[A-Za-z]+)'/g)].map(m => m[1])))], known = [...bk.matchAll(/\["(_[A-Za-z]+)", "/g)].map(m => m[1]);
  W("every row of buttons that changes a part of a page is known to Back", P.length > 9 && P.every(v => known.includes(v)) && ["_usersView", "_emailView", "_apprView", "_pmRptMode", "_srTpl", "_fmView"].every(v => known.includes(v)), P.filter(v => !known.includes(v)).join());
  const D = vm.runInContext(`JSON.stringify(GB_VIEWS)`, ctx), first = Object.fromEntries(ROOT.flatMap(f => [...src(f).matchAll(/_pills\('(_[A-Za-z]+)',\s*\[\{id:"([a-z0-9]+)"/g)].map(m => [m[1], m[2]])));
  const say = Object.fromEntries(Object.values(JSON.parse(D)).flat().map(q => [q[0], q[1]])), wrong = Object.keys(first).filter(v => say[v] !== first[v]);
  W("and the part that is shown when nothing was chosen is the same here and there", !wrong.length || wrong.every(v => new RegExp(`window\\.${v}\\s*\\|\\|\\s*"${say[v]}"`).test(ROOT.map(src).join("\n"))), wrong.map(v => v + ": " + say[v] + " / " + first[v]).join());
}

head("v386 · NOTHING IS FORGOTTEN, NOTHING IS LOST");
{
  // every element the app lays over the page: known to Back, or named here with the reason why it is no step
  const no = [[/01-core\.js/, /el\.id='bottomNav'|fab=document|sc\.id='moreScrim'|bar\b|el\.id = "swPeek"|\bta\b/], [/0[25]-|07-|12-exports|27-drawings|29-|48-|61-|67-|11-|153-/, /\ba\); a\.click|\ba\);|input\)|\bbar\)|dwQrB|box\)/], [/21-rte/, /document\.body\.insertAdjacentHTML\("beforeend",$/]];
  const sites = ROOT.flatMap(f => src(f).split("\n").map((l, i, L) => ({f, n:i + 1, l, near:L.slice(Math.max(0, i - 75), i + 1).join("\n")})).filter(q => /document\.body\.(appendChild|append|insertAdjacentHTML)\(/.test(q.l)));
  const keys = [...vm.runInContext(`JSON.stringify(GB_WIN.map(w => w.s))`, ctx).matchAll(/[#.]([A-Za-z0-9-]+)/g)].map(m => m[1]).filter(k => k !== "content"), lost = [];
  sites.forEach(q => { if(no.some(([f, x]) => f.test(q.f) && x.test(q.l))) return; const v = (/appendChild\((\w+)\)/.exec(q.l) || [])[1] || ""; const ids = [...q.near.matchAll(/(?:\.id\s*=\s*|class(?:Name)?\s*=\s*|id=)["'`]([^"'`]+)["'`]/g)].map(m => m[1].split(" ")[0]); if(!ids.some(x => keys.includes(x)) && !/homeLayer|dwLayOpen/.test(q.near)) lost.push(`${q.f}:${q.n} ${v}`); });
  W("every window, sheet and question that is laid over the app is known to Back", sites.length > 35 && !lost.length, lost.join(" | "));
  const cancels = [...new Set(ROOT.filter(f => !/dwg|27-drawings/.test(f)).flatMap(f => [...src(f).matchAll(/onclick="(cancel[A-Z]\w*|\w+Cancel(?:Edit)?)\(\)"/g)].map(m => m[1])))], miss = cancels.filter(c => !new RegExp("\\b" + c + "\\(\\)").test(bk));
  W("every form with a Cancel of its own goes back to its list by the same Cancel", cancels.length > 24 && !miss.length, miss.join());
  const ask = ["cancelDaily", "cancelProj", "invCancelEdit", "quoCancel", "vehCancel", "riskCancel", "exrCancel"].every(c => new RegExp("f:\\(\\) => [^}]*x:\\(\\) => " + c).test(bk));
  W("and what was written in it and not saved is asked about first", ask && /back:\(\) => gbAsk\(_gbFormWas\(q\)/.test(bk) && /okText:"Leave", cancelText:"Stay"/.test(bk));
}
await T("a form opened and only looked at closes without a question; one letter changed in it, and it asks; the same letter put back, and it does not", `
  const o = {a:"x", ph:["data:" + "A".repeat(5000)]}, a = gbSig(o); o.a = "y"; const b = gbSig(o); o.a = "x"; const c = gbSig(o); o.ph[0] = "data:" + "A".repeat(2000) + "B" + "A".repeat(2999); const d = gbSig(o); return a === c && a !== b && a !== d || J([a, b, c, d]);`);
await T("Leave leaves, Stay stays, and nothing changed means no question", `
  const u = uiConfirm; let n = 0, g = 0, yes = true; try{ uiConfirm = async () => { n++; return yes; }; await gbAsk(false, () => { g++; }); await gbAsk(true, () => { g++; }); yes = false; const r = await gbAsk(true, () => { g++; }); return n === 2 && g === 2 && r === false || J([n, g, r]); } finally { uiConfirm = u; }`);
W("in a drawing Back first lets go of the line being drawn, the pick and the tool, and asks for the drawing itself as its own arrow does", /put\(E\.tmp, "ed\.line"[\s\S]*put\(E\.sel \|\| E\.mode !== home, "ed\.tool"/.test(bk) && /\{s:"#dwEd", back:\(\) => dwClose\(\), in:\(\) => gbEd\(\)\}/.test(bk) && /if\(!await dwCloseAsk\(\) \|\| _dwE !== E\) return;/.test(src("28-dwg-editor.js")) && /dwEdCommit\(\); return back\(\)/.test(bk));
W("in 3D it puts away the card, the list and the strip, then ends the walk, then the view; a film not saved is asked about", ["3d.video", "3d.card", "3d.strip", "3d.drive", "3d.walk", "3d.try"].every((k, i, L) => bk.indexOf(`"${k}"`) > 0 && (!i || bk.indexOf(`"${k}"`) > bk.indexOf(`"${L[i - 1]}"`))) && /gbAsk\(!!V\.out, \(\) => dvOutShut\(\)/.test(bk));
W("a floor that was opened from its building goes back to the building", /const via = _dwE \? "" : _dwB && _dwB\.id; dwLayClose\(\);/.test(src("69-dwg-building.js")) && /dwOpen\(did, \{via\}\)/.test(src("69-dwg-building.js")) && /E\.d\.bld\.id === via/.test(src("28-dwg-editor.js")));
W("a window that came from a list leads back to that list", ["41-dwg-racks-elv.js", "60-dwg-tools.js", "80-dwg-sheets.js", "86-dwg-cords.js"].every(f => /data-gb onclick=/.test(src(f))) && /_gbPress\(el, "\[data-gb\]"\)/.test(bk));
W("the finger that swipes from the edge turns no page: near the edges the turn to the next tab does not begin", /t\.clientX < SWIPE_EDGE \|\| t\.clientX > \(window\.innerWidth \|\| 360\) - SWIPE_EDGE\)\{ _sw = null; return; \}/.test(src("01-core.js")) && /if\(_sw\)\s*\{ _sw = null;/.test(bk));
W("Back is there from the first moment: its file loads with the app, after the windows it closes", /67-home\.js"><\/script>\s*<script src="min\/165-back\.js">/.test(src("index.html")) && /'\.\/min\/165-back\.js'/.test(src("sw.js")) && /gbPlace\(\)/.test(src("01-core.js")));
W("every place is tried with the browser's own Back button on GitHub", /xdotool/.test(src("tests/back-test.mjs")) && /xvfb-run[^\n]*back-test\.mjs/.test(src(".github/workflows/girek-check.yml")) && (src("tests/tools/back-tour.js").match(/\{n:"/g) || []).length >= 80);
};

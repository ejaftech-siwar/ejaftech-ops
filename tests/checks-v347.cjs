/* ══════════════════════════════════════════════════════════════════════════
   GIRÊK v347 · CHECKS OF THE FAULTS CORRECTED
   audit-package.js runs this file, after tests/checks-v346.cjs.
   v347 is a full read of v346, every line of every module. Each check here
   fails on v346 and passes on v347: one for each fault that could be shown (and
   one guard: a phone that never had the app still starts at once).
   ══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(function(){ ${code} })()`, ctx); }catch(e){ r = "ERR " + e.message; } check(r === true, title + " (v347)", title + " — not so", r === true ? "" : String(typeof r === "string" ? r : JSON.stringify(r)).slice(0, 400)); };
const W = (title, ok, why) => check(!!ok, title + " (v347)", title + " — not so", ok ? "" : String(why || "").slice(0, 400));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
const fs = require("fs");
head("v347 · WITHOUT A SIGNAL, UPDATES, RULES, STYLES");
{
  // the service worker, with a server that cannot be reached
  const sw = src("sw.js"), H = {}, kept = [], page = {ok:true, status:200, type:"basic", page:1, clone(){ return this; }, arrayBuffer:async () => new ArrayBuffer(0)};
  const box = {match:async u => /^\.\/(index\.html)?$/.test(typeof u === "string" ? u : "") ? page : undefined, put:async (u, r) => { kept.push([u.url || u, r.status]); }, keys:async () => []};
  let net = async () => { throw new TypeError("Failed to fetch"); }, skipped = 0;
  const c = {self:{addEventListener:(k, f) => { (H[k] = H[k] || []).push(f); }, skipWaiting:async () => { skipped++; }, location:{origin:"https://a.co", href:"https://a.co/sw.js"}, clients:{matchAll:async () => [], claim:async () => {}}, registration:{active:{}}, crypto:globalThis.crypto},
    caches:{open:async () => box, match:box.match, keys:async () => [], delete:async () => true}, fetch:(...a) => net(...a), URL, console:{log(){}, warn(){}, error(){}}, Promise, Date, Uint8Array, setTimeout, clearTimeout, crypto:globalThis.crypto,
    Response:Object.assign(function(b, o){ return {ok:!o || !o.status || o.status < 300, status:(o && o.status) || 200, clone(){ return this; }}; }, {error:() => ({ok:false, status:0, type:"error"})})};
  vm.createContext(c); let bad = ""; try{ vm.runInContext(sw, c); }catch(e){ bad = e.message; }
  const ask = async (url, o) => { let a; H.fetch.forEach(f => f({request:Object.assign({url, method:"GET", mode:"cors", destination:""}, o), respondWith:p => { a = p; }, waitUntil(){}})); if(!a) return "the browser's own"; try{ const r = await a; return r ? (r.ok ? "answered 200" : "error " + r.status) : "nothing"; }catch(e){ return "failed"; } };
  let mail = "", other = "", home = ""; if(!bad){ mail = await ask("https://api.emailjs.com/api/v1.0/email/send", {method:"POST"}); other = await ask("https://api.example.org/data"); home = await ask("https://a.co/", {mode:"navigate", destination:"document"}); }
  W("with no signal an e-mail is not answered in the server's place: it said sent and had never left", !bad && !/200/.test(mail) && !/200/.test(other) && home === "answered 200", bad || [mail, other, home].join(" | "));
  net = async () => ({ok:false, status:404, type:"basic", clone(){ return this; }});
  if(!bad){ await ask("https://a.co/icons/none.png"); await new Promise(r => setTimeout(r, 5)); }
  W("a file the server does not have is not kept as if it were the file", !kept.some(k => k[1] !== 200), JSON.stringify(kept));
  const inst = () => { H.install.forEach(f => { try{ f({waitUntil:p => { Promise.resolve(p).catch(() => {}); }}); }catch(e){} }); };
  net = async () => { throw new TypeError("off"); };
  if(!bad){ skipped = 0; inst(); await new Promise(r => setTimeout(r, 5)); }
  W("a new version waits for Update now while an older one is in charge", !bad && skipped === 0, "took over by itself");
  if(!bad){ skipped = 0; c.self.registration.active = null; inst(); await new Promise(r => setTimeout(r, 5)); }
  W("on a phone that never had the app it starts at once", !bad && skipped >= 1, skipped);
}
{
  const css = src("app.css"), rule = (/:is\(([^)]*)\):not\(\.dw-ed \*\)\{position:relative\}[^\n]*\n\s*:is\(\.pmx-x/.exec(css) || [])[1] || "";
  W("the × on a Resolution photo keeps its corner on a touch screen (it dropped out of the picture, and the photo could not be removed)", /\.pmx-x/.test(rule) && !/\.rs-th-x/.test(rule), rule);
  W("the list of AutoCAD layers has the card's own ground in Dark, not white under light words", /\.dw-clay\{[^}]*background:var\(--card\)/.test(css) && /\.dw-cnm:disabled\{background:var\(--surface-2\)/.test(css));
}
{
  const r = src("firestore-rules-v73.rules"), old = src("firestore-rules-v72.rules"), part = (r.match(/match \/publicShares\/\{token\} \{[\s\S]*?\n    \}/) || [""])[0];
  W("rules v73: a client's live page opens with its own link, and the list of all of them is for admins", /allow get: if true;/.test(part) && /allow list: if isAdmin\(\);/.test(part) && !/allow read/.test(part), part);
  const strip = t => t.replace(/\/\/[^\n]*/g, "").replace(/match \/publicShares\/\{token\} \{[\s\S]*?\n    \}/, "").replace(/\s+/g, " ");
  W("rules v73 change nothing else of v72, which stays as the rollback", r.length > 1000 && strip(r) === strip(old));
}
{
  const c = src("01-core.js");
  W("what a button has saved shows at once and its box is empty, while words of other boxes are kept", /_typedEls\.clear\(\); _typedAt = 0;/.test(c) && /_heldPaint=setTimeout\(_paintData, 700\)/.test(c));
}

head("v347 · START, ACCOUNT, SWIPE AND SCREEN");
{
await T("a swipe goes on to its end when fresh data draws the screen again under the finger", `
  const mk = () => { const L = {}; return {L, addEventListener(n, f){ (L[n] = L[n] || []).includes(f) || L[n].push(f); }, removeEventListener(n, f){ L[n] = (L[n] || []).filter(x => x !== f); }}; };
  let inside = true;
  const el = {...mk(), nodeType:1, tagName:"DIV", classList:{contains:() => false}, scrollWidth:0, clientWidth:0, parentNode:null};
  const cl = new Set(), content = {...mk(), style:{}, contains:x => x === el && inside, querySelector:() => null, classList:{add:c => cl.add(c), remove:c => cl.delete(c), contains:c => cl.has(c)}};
  const keep = {g:document.getElementById, b:document.body, s:window.getSelection, c:typeof getComputedStyle === "function" ? getComputedStyle : undefined, r:globalThis.requestAnimationFrame, n:_swNext, go:_swGo, p:_swPeek, d:document.documentElement};
  let went = ""; const at = (x, t, touch) => ({currentTarget:el, target:el, timeStamp:t, touches:touch === false ? [] : [{clientX:x, clientY:300}]});
  try{
    document.getElementById = id => id === "content" ? content : null; document.body = {classList:{contains:() => false}}; window.getSelection = () => null;
    document.documentElement = {classList:{add(){}, remove(){}}}; globalThis.getComputedStyle = () => ({position:"", touchAction:"", overflowX:""}); globalThis.requestAnimationFrame = () => 1; if(typeof cancelAnimationFrame !== "function") globalThis.cancelAnimationFrame = () => {};
    _swNext = () => "Next"; _swGo = (c, dir, t) => { went = t; }; _swPeek = () => {}; _sw = null;
    setupSwipeNavigation();
    const send = (n, e) => { (el.L[n] || []).slice().forEach(f => f(e)); if(inside) (content.L[n] || []).slice().forEach(f => f(e)); };
    send("touchstart", at(330, 0)); send("touchmove", at(310, 16)); send("touchmove", at(280, 32));
    inside = false;                                             // the list was drawn again: the element is out of the page
    send("touchmove", at(200, 60)); send("touchmove", at(150, 80)); send("touchend", at(150, 90, false));
    return went === "Next" && _sw === null ? true : "went to " + JSON.stringify(went) + ", the gesture is " + (_sw ? "still open" : "closed");
  } finally { document.getElementById = keep.g; document.body = keep.b; window.getSelection = keep.s; if(keep.c) globalThis.getComputedStyle = keep.c; globalThis.requestAnimationFrame = keep.r; _swNext = keep.n; _swGo = keep.go; _swPeek = keep.p; document.documentElement = keep.d; _sw = null; }
`);
await T("Enter on the Cancel button of a question cancels it", `
  const b = () => ({focus(){ }}), cancel = b(), ok = b(), bd = b(); let key = null;
  const wrap = {classList:{add(){}, remove(){}}, remove(){}, querySelector:s => s === ".cancel" ? cancel : s === ".ok" ? ok : s === ".ui-dlg-bd" ? bd : null};
  const keep = {c:document.createElement, a:document.addEventListener, r:document.removeEventListener, e:document.activeElement, b:document.body, raf:globalThis.requestAnimationFrame};
  try{
    document.createElement = () => wrap; document.addEventListener = (n, f) => { if(n === "keydown") key = f; }; document.removeEventListener = () => {}; document.body = {appendChild(){}}; globalThis.requestAnimationFrame = () => 1;
    const ask = on => { let r = "nothing"; _uiSheet({title:"Delete?"}).then(v => { r = v; }); document.activeElement = on; key({key:"Enter", preventDefault(){}}); return () => r; };
    const no = ask(cancel), yes = ask(ok);
    return Promise.resolve().then(() => Promise.resolve()).then(() => no() === false && yes() === true ? true : "Cancel gave " + no() + ", OK gave " + yes());
  } finally { document.createElement = keep.c; document.addEventListener = keep.a; document.removeEventListener = keep.r; document.activeElement = keep.e; document.body = keep.b; globalThis.requestAnimationFrame = keep.raf; }
`);
await T("an evening's entry still on the form after midnight keeps its day; an empty form moves to the new one", `
  const real = Date.now, out = [];
  try{ Date.now = () => Date.parse("2027-01-01T00:05:00+03:00"); _tdSec = -1;
    [["16:00", "23:50"], ["23:00", "05:00"], ["", ""]].forEach(x => { const f = {date:"2026-12-31", dateAuto:true, start:x[0], end:x[1]}; rollAutoDate(f); out.push(f.date); });
    Date.now = () => Date.parse("2027-01-01T18:00:00+03:00"); _tdSec = -1; const g = {date:"2026-12-31", dateAuto:true, start:"08:00", end:"17:00"}; rollAutoDate(g); out.push(g.date);
  } finally { Date.now = real; _tdSec = -1; }
  return out.join() === "2026-12-31,2026-12-31,2027-01-01,2026-12-31" ? true : out.join();
`);
W("a new day is announced as such offline too, not as something saved", !/saveToast\("\u{1F4C5} New day/u.test(src("01-core.js")) && !/saveToast\(`\u{1F4C5} Draft was from/u.test(src("03-dashboard-logs.js")), "saveToast adds 'saved on this device'");
await T("a trip shared between projects of two departments counts in each of them with its share", `
  const keep = [state.travel, state.projects, state.users]; const out = [];
  state.projects = [{id:"x", name:"X", dept:"Security"}, {id:"y", name:"Y", dept:"Enterprise"}, {id:"z", name:"Z", dept:"Security"}]; state.users = [];
  state.travel = [{id:"t", date:"2026-12-10", employee:"A", projects:["X","Y"], project:"X, Y", projectAlloc:{X:3,Y:1}, days:4, perDiem:80000, dept:"Security, Enterprise"}, {id:"u", date:"2026-12-11", employee:"A", project:"X", days:3, dept:"Security"},
    {id:"v", date:"2026-12-12", employee:"A", projects:["X","Y","Z"], project:"X, Y, Z", projectAlloc:{X:1,Y:1,Z:2}, days:4, dept:"Security, Enterprise"}];
  try{ ["Security", "Enterprise", "Ejaf"].forEach(d => { state.globalTaskDeptFilter = d; out.push(applyReportFilters(state.travel).map(r => r.id + r.days + "/" + (r.perDiem || 0)).join(" ")); });
    state.globalTaskDeptFilter = "Security"; state.globalProjectFilter = "Y"; out.push(applyReportFilters(state.travel).length);
    state.globalProjectFilter = ""; out.push(_reportRowOK(state.travel[0]));
  } finally { state.globalTaskDeptFilter = ""; state.globalProjectFilter = ""; [state.travel, state.projects, state.users] = keep; }
  const want = "t3/60000 u3/0 v3/0|t1/20000 v1/0||0|true"; return out.join("|") === want ? true : out.join("|");
`);
await T("the employees window closed without Apply leaves the filter as it was", `
  const keep = document.getElementById, was = state.globalEmployeeFilter;
  try{ document.getElementById = () => ({remove(){}, textContent:""}); state.globalEmployeeFilter = ["Nawar"]; _empFilterWas = ["Nawar"];
    toggleEmployeeFilter("Luay", true); toggleEmployeeFilter("Nawar", true); closeEmployeeFilterModal();
    return state.globalEmployeeFilter.join() === "Nawar" && /_empFilterWas = sel\\.slice\\(\\)/.test(String(openEmployeeFilterModal)) && !/getElementById\\('empFilterOverlay'\\)\\.remove\\(\\)/.test(String(openEmployeeFilterModal)) ? true : state.globalEmployeeFilter.join();
  } finally { document.getElementById = keep; state.globalEmployeeFilter = was; }
`);
await T("a status that says a job is not finished keeps it open", `
  const open = ["Incomplete", "Not completed", "Unresolved", "Partially done", "Not yet closed", "Unfinished"].filter(isClosedStatus), closed = ["Closed", "Resolved", "Done", "Completed", "Cancelled", "Finished"].filter(s => !isClosedStatus(s));
  return !open.length && !closed.length ? true : "closed: " + open + "; open: " + closed;
`);
await T("a photo taken on a drawing at 01:30 stands on its own day, and pictures are counted without reading each to its end", `
  const keep = {p:state.profile, u:state.user, pr:state.projects, d:state.drawings, m:state.drawingMarks, dl:state.daily, t:state.tab, i:state.incidents, s:phIsPic};
  try{ state.profile = {uid:"a", role:"Admin", name:"A"}; state.user = {uid:"a"}; state.projects = [{id:"p", name:"P", areas:[]}]; state.incidents = [];
    state.daily = [{id:"d1", date:"2026-12-20", project:"P", site:"S", employee:"A", resolutionImages:[{data:"data:image/jpeg;base64,AAAA"}, {data:"data:text/html;base64,AAAA"}]}];
    state.drawings = [{id:"w", title:"Plan", project:"P", items:[{id:"i1", tag:"CAM-1"}]}]; state.drawingMarks = [{id:"m", did:"w", iid:"i1", ph:[{fid:"f", parts:1, at:"2026-12-22T22:30:00.000Z", by:"A"}]}];
    let read = 0; phIsPic = s => { read++; return keep.s(s); }; const r = galRows();
    return r.filter(x => x.k === "drawings")[0].date === "2026-12-23" && r.filter(x => x.k === "daily").length === 1 && read === 0 ? true : JSON.stringify([r.map(x => x.k + x.date), read]);
  } finally { phIsPic = keep.s; state.profile = keep.p; state.user = keep.u; state.projects = keep.pr; state.drawings = keep.d; state.drawingMarks = keep.m; state.daily = keep.dl; state.tab = keep.t; state.incidents = keep.i; }
`);
await T("two sites of one name in two areas are two sites: the distance of an entry, the requests and the photos of the place", `
  const keep = {p:state.profile, u:state.user, pr:state.projects, dl:state.daily, r:state.clientRequests, t:state.tab, h:_pl.here, a:_pl.at};
  const S = (lat, lng) => [{name:"Server Room", active:true, lat, lng, radius:100}], img = [{data:"data:image/jpeg;base64,AAAA"}];
  try{ state.profile = {uid:"a", role:"Admin", name:"A"}; state.user = {uid:"a"}; state.tab = "Dashboard";
    state.projects = [{id:"p", name:"P", areas:[{name:"Tower A", active:true, sites:S(36.19, 44.01)}, {name:"Tower B", active:true, sites:S(36.20, 44.05)}]}];
    state.daily = [{id:"d1", date:"2026-12-20", project:"P", area:"Tower A", site:"Server Room", employee:"A", resolutionImages:img}, {id:"d2", date:"2026-12-20", project:"P", area:"Tower B", site:"Server Room", employee:"A", resolutionImages:img.concat(img)}];
    state.clientRequests = [["r1", "Tower B", "Server Room"], ["r2", "Tower A", "Server Room"], ["r3", "", "Server Room"], ["r4", "Tower A", "Server Room 10"]].map(x => ({id:x[0], title:x[0], project:"P", area:x[1], site:x[2], status:"New"}));
    _pl.here = {project:"P", area:"Tower A", site:"Server Room", m:2}; _pl.at = Date.now();
    const o = [plGather(_pl.here).reqs.map(r => r.id).join(), (placeCardHTML().match(/(\\d+) photos? of this site/) || [])[1], geoCheck({project:"P", area:"Tower B", site:"Server Room", gpsLat:36.2, gpsLng:44.05}).state, geoCheck({project:"P", area:"Tower A", site:"Server Room", gpsLat:36.2, gpsLng:44.05}).state].join("|");
    return o === "r2,r3|1|inside|outside" ? true : o;
  } finally { state.profile = keep.p; state.user = keep.u; state.projects = keep.pr; state.daily = keep.dl; state.clientRequests = keep.r; state.tab = keep.t; _pl.here = keep.h; _pl.at = keep.a; }
`);
await T("an alert put away by one person still shows to the next one on the same phone", `
  const keep = [state.profile, localStorage.getItem, localStorage.setItem], box = {};
  try{ localStorage.getItem = k => k in box ? box[k] : null; localStorage.setItem = (k, v) => { box[k] = String(v); };
    state.profile = {uid:"hr1", role:"hr"}; snoozeAlert("x"); const mine = isSnoozed("x"); state.profile = {uid:"adm", role:"admin"}; const next = isSnoozed("x");
    return mine === true && next === false ? true : JSON.stringify([mine, next]);
  } finally { [state.profile, localStorage.getItem, localStorage.setItem] = keep; }
`);
await T("a department's name is text in its badge", `const h = deptBadge('R<b>D'); return h.includes("R&lt;b&gt;D") ? true : h;`);
W("the photo that was tapped opens, also when an unreadable one stands before it", /i = Math\.max\(0, list\.indexOf\(all\[Number\(i\) \|\| 0\]\)\)/.test(src("61-plus.js")), "phOpen counts in the shortened list");
}

head("v347 · TYPING, DIALOGS AND THE TEXT EDITOR");
{
// r2 — 01-core.js 3900–7867, 21-rte.js, 23-recs.js (v347)
const r2_page = `const _g = document.getElementById; document.getElementById = id => id === "content" ? r2c : _g.call(document, id); const _a = document.activeElement;`;
await T("a signature between two strokes holds the redraw", `const o = window._sigLastDraw; window._sigLastDraw = Date.now() - 1000; const a = _halfEntered(); window._sigLastDraw = 0; _typedAt = 0; const b = _halfEntered(); window._sigLastDraw = o; return a === true && b === false;`);
await T("a word left open by a phone's keyboard holds the redraw for longer than a finished one", `
  const act = {tagName:"TEXTAREA"}, r2c = {contains:x => x === act}; ${r2_page}
  try{ document.activeElement = act; window._sigLastDraw = 0; _typedAt = Date.now() - 5000; _wordOpen = true; const a = _halfEntered(); _wordOpen = false; const b = _halfEntered(); _typedAt = Date.now(); return a === true && b === false && _halfEntered() === true; }
  finally{ document.getElementById = _g; document.activeElement = _a; _typedAt = 0; _wordOpen = false; }`);
await T("a finger moving the screen holds the redraw, but never for good", `
  window._sigLastDraw = 0; _typedAt = 0; _sw = {on:true, at:Date.now()}; const a = _halfEntered(); _sw = {on:true, at:Date.now() - 9000}; const b = _halfEntered(); _sw = null; return a === true && b === false;`);
W("a new touch puts back a screen that a lost swipe left pushed aside", /if\(_sw && _sw\.on && e\.touches\.length === 1\)\{ _swPeek\(""\); _swRest\(content\); \}/.test(src("01-core.js")), "touchstart does not clean up");
await T("an alert snoozed for 7 days stays away when its figure moves the next day", `
  const keep = [state.profile, state.settingsDocs, state.projects, state.daily, localStorage.getItem, localStorage.setItem], S = {};
  try{ localStorage.getItem = k => k in S ? S[k] : null; localStorage.setItem = (k, v) => { S[k] = String(v); };
    state.profile = {uid:"u1", role:"admin"}; const bk = d => [{id:"backup", intervalDays:7, lastBackupAt:new Date(Date.now() - d*864e5).toISOString()}];
    state.settingsDocs = bk(9); state.projects = [{id:"p", name:"P1", estimatedHours:10}]; state.daily = [{id:"d1", date:"2026-12-01", project:"P1", employee:"x", duration:11}];
    const find = re => computeAlerts().find(a => re.test(a.title)), b = find(/Backup overdue/), o = find(/over budget/); if(!b || !o) return "the alerts were not raised";
    snoozeAlert(b.key); snoozeAlert(o.key); state.settingsDocs = bk(10); state.daily = state.daily.concat([{id:"d2", date:"2026-12-02", project:"P1", employee:"x", duration:2}]);
    return (!find(/Backup overdue/) && !find(/over budget/)) || "back after a day";
  }finally{ [state.profile, state.settingsDocs, state.projects, state.daily, localStorage.getItem, localStorage.setItem] = keep; }`);
await T("the bell counts notices and alerts together when a notice arrives", `
  const g = document.getElementById, keep = [state.profile, state.settingsDocs, state.notifications], b = {style:{}, textContent:""};
  try{ document.getElementById = id => id === "notifBellBadge" ? b : id === "notifBell" ? {classList:{toggle(){}}} : g.call(document, id);
    state.profile = {uid:"u1", role:"admin"}; state.settingsDocs = []; state.notifications = [{id:"n", toUid:"u1", read:false}]; updateNotifBell();
    const al = computeAlerts().length; return al > 0 && b.textContent === String(al + 1) || b.textContent + " with " + al + " alerts and 1 notice";
  }finally{ document.getElementById = g; [state.profile, state.settingsDocs, state.notifications] = keep; }`);
await T("Search finds a serial typed in Arabic digits", `
  const keep = [state.profile, state.devices]; try{ state.profile = {uid:"u1", role:"admin"}; state.devices = [{id:"d", deviceName:"Cam", serialNumber:"SN-4821"}]; return gsSearch("٤٨٢١").some(h => h.row.id === "d") && gsSearch("۴۸").length > 0; }finally{ [state.profile, state.devices] = keep; }`);
W("the number typed to confirm a deletion of devices counts in Arabic digits too", /_digitsAscii\(typed\)\.trim\(\) !== String\(ids\.length\)/.test(src("05-assets.js")), "bulk delete of devices");
// ── the editor
await T("table tools count a cell merged downwards: each place of the grid has its own cell", `
  const mk = (n, rs, cs) => ({n, rowSpan:rs||1, colSpan:cs||1}), rows = [[mk("SITE",2), mk("B1"), mk("C1")], [mk("B2"), mk("C2")], [mk("S3"), mk("BC3",1,2)]].map(cells => ({cells})), sec = {rows}; rows.forEach(r => { r.parentNode = sec; r.cells.forEach(c => c.parentNode = r); });
  const G = _rteGrid({rows}).map(r => r.map(c => c.n).join()).join("|"); return G === "SITE,B1,C1|SITE,B2,C2|S3,BC3,BC3" || G;`);
W("deleting a column or a row of a table goes by that grid, and a merged cell's text moves on to the next row", /G\.forEach\(row => \{\s*const x = row\[gi\];/.test(src("21-rte.js")) && /all\[ri \+ 1\]\.insertBefore\(x, _rteRefAt/.test(src("21-rte.js")), "_rteTableOp");
await T("line breaks of a pasted WhatsApp or <pre> text are kept", `
  const txt = v => ({nodeType:3, nodeValue:v}), el = (t, st, kids) => { const e = {nodeType:1, tagName:t, getAttribute:k => k === "style" ? st : null}; e.kids = kids; kids.forEach((k, i) => { k.nextSibling = kids[i+1] || null; k.previousSibling = kids[i-1] || null; }); e.firstChild = kids[0] || null; return e; };
  const node = tag => ({nodeType:1, tag, k:[], attributes:[], appendChild(x){ this.k.push(x); }, setAttribute(){ this.attributes.push(1); }, hasAttribute:() => false, querySelector:() => null, get textContent(){ return this.k.map(x => x.t || x.textContent || "").join(""); }, get firstChild(){ const s = this; return s.k.length ? s.k[0] : null; }});
  const od = {createElement:node, createTextNode:t => ({nodeType:3, t})}, show = o => o.k.map(x => x.t != null ? x.t : x.tag === "br" ? "/" : show(x)).join("");
  const run = root => { const o = node("div"); _rteWalk(root, o, od, "div"); return show(o); };
  const a = run(el("BODY", "", [el("P", "white-space: pre-wrap", [txt("one\\ntwo\\n\\nfour")])])), b = run(el("BODY", "", [el("PRE", "", [txt("x\\ny\\n")])])), c = run(el("BODY", "", [el("P", "", [txt("a\\nb")])]));
  return (a === "one/two//four" && b === "x/y" && c === "a\\nb") || JSON.stringify([a, b, c]);`);
W("a Word list pasted after a paragraph goes on counting, and 1.1 or a) keep their mark", /list\.setAttribute\("start", String\(n\)\)/.test(src("21-rte.js")) && /marker !== "o" && \/\[\\p\{L\}\\p\{N\}\]\/u\.test\(marker\)/.test(src("21-rte.js")), "_rteWordLists");
W("a picture pasted from a web page is answered, not ignored", /else if\(!text && typeof toast === "function"\) toast\("Pictures belong in the Photos section/.test(src("21-rte.js")), "_rteInsertFromTransfer");
await T("text moved with tracked changes in a Word file is imported", `
  const r = rteDocxHtml({document:'<w:document xmlns:w="x"><w:body><w:p><w:moveTo w:id="1"><w:r><w:t>Moved here</w:t></w:r></w:moveTo></w:p></w:body></w:document>'}); return /Moved here/.test(r.html) || JSON.stringify(r);`);
await T("Undo import belongs to the report it was made in", `
  const keep = window.incForm, rk = window.render; try{ window.render = () => {}; window.incForm = {description:""}; _importInto("incForm.description", "Text of client A"); const a = importCanUndo("incForm.description");
    window.incForm = {description:"New report"}; const b = importCanUndo("incForm.description"); importUndo("incForm.description"); const t = window.incForm.description;
    _importInto("incForm.description", "Second"); importUndo("incForm.description"); return (a && !b && t === "New report" && window.incForm.description === "New report") || JSON.stringify([a, b, t, window.incForm.description]); }finally{ window.incForm = keep; window.render = rk; }`);
// ── recommendations
const r2_recs = `const keep = [state.profile, state.savedReports, state.quotes, state.projects, window._recSel, window._recF];
  const rec = (id, pri) => ({id, d:"Do " + id, pri}); const back = () => { [state.profile, state.savedReports, state.quotes, state.projects, window._recSel, window._recF] = keep; };
  state.projects = []; state.quotes = [{id:"q1", ref:"QT-1", client:"A", total:12500, currency:"USD", status:"accepted"}];
  state.savedReports = [{id:"r1", kind:"pmx", state:{_pmx:{client:"A", date:"2026-12-20"}, _pmxSystems:[{id:"s", name:"CCTV", recs:[rec("a","High"), rec("b","Low"), rec("c","Low")]}]}}, {id:"rectrack", items:{kr1__c:{s:"quoted", q:"q1"}}}];`;
await T("the button for one quotation counts every ticked recommendation, also those a filter hides", `${r2_recs} try{ state.profile = {uid:"u", role:"admin"}; window._recSel = {kr1__a:true, kr1__b:true}; window._recF = {client:"", project:"", status:"active", pri:"High"}; const h = renderRecRegister(); return /One quotation for 2</.test(h) || (/One quotation for \\d+/.exec(h)||["no button"])[0]; }finally{ back(); }`);
await T("amounts of quotations in the follow-up list are shown only to those who see money elsewhere", `${r2_recs} try{ window._recSel = {}; window._recF = {client:"", project:"", status:"all", pri:""}; state.profile = {uid:"e", role:"employee", canExport:true, canViewReports:true}; const e = renderRecRegister(); state.profile = {uid:"u", role:"admin"}; const a = renderRecRegister(); return (!/12,500/.test(e) && !/recOpenQuote/.test(e) && /QT-1/.test(e) && /12,500/.test(a) && /recOpenQuote/.test(a)) || "employee sees " + (/.{0,3}12,500.{0,5}/.exec(e)||["—"])[0]; }finally{ back(); }`);
// ── update
{ const r2_run = active => { let n = 0; const h = {}, w = [], self_ = {addEventListener:(k, f) => { (h[k] = h[k] || []).push(f); }, skipWaiting:async () => { n++; }, clients:{matchAll:async () => []}, registration:{active}, location:{href:"https://a/sw.js", origin:"https://a"}};
    const c = {self:self_, clients:self_.clients, caches:{open:async () => { throw new Error("x"); }, keys:async () => []}, fetch:async () => { throw new Error("x"); }, Response:class{}, URL, console, setTimeout, Date, Promise, Math}; vm.createContext(c); vm.runInContext(src("sw.js"), c);
    h.install.forEach(f => f({waitUntil:p => { w.push(Promise.resolve(p).catch(() => {})); }})); return Promise.all(w).then(() => n); };
  const r2_upd = await r2_run({}), r2_first = await r2_run(null);
  W("a new version waits for Update now while an older one runs, and a first install starts at once", r2_upd === 0 && r2_first === 1, "skipWaiting called " + r2_upd + " time(s) over a running version, " + r2_first + " on a first install"); }
}

head("v347 · DAILY LOG, OVERTIME, TRAVEL");
{
// r3 — 03-dashboard-logs.js and 18-performance.js
const rN_ = `
  const _k = ["daily","travel","overtime","projects","users","departments","techStatuses","clientRequests","devices","settingsDocs","employeePermissions","incidents","pmSchedules","nametagEmployees"];
  const _s = {}; _k.forEach(k => _s[k] = state[k]); const _p = state.profile, _df = dailyForm, _de = dailyEditId, _of = otForm;
  const done = v => { _k.forEach(k => state[k] = _s[k]); state.profile = _p; dailyForm = _df; dailyEditId = _de; otForm = _of; return v; };
  const as = role => { state.profile = {uid:"r3", role, name:"R Three", employeeName:"R Three"}; };
`;
await T("A night shift started with Now keeps its day after midnight, and finished hours do too; an untouched form still moves to today", `
  const t = today(), y = _dateAdd(t, -1);
  const a = {date:y, dateAuto:true, start:"08:00", end:"16:00"}, b = {date:y, dateAuto:true, start:"", end:""},
        c = {date:_dateAdd(t, -3), dateAuto:true, start:"08:00", end:""}, d = {date:y, dateAuto:true, start:"23:59", end:""};
  [a,b,c,d].forEach(rollAutoDate);
  return a.date === y && b.date === t && c.date === t && (d.date === y || appNow().getHours() === 23) ? true : JSON.stringify([a.date,b.date,c.date,d.date]);`);
await T("The last project's hours fill themselves when the times are typed after them, and follow a corrected end time", rN_ + `
  dailyForm = {projects:["A","B"], project:"A, B", projectAlloc:{A:"4"}, _allocTyped:{A:true}};
  projectPicker("dailyForm", ["A","B"], 7.5, "hours"); const x = dailyForm.projectAlloc.B;
  projectPicker("dailyForm", ["A","B"], 9, "hours"); return done(x === 3.5 && dailyForm.projectAlloc.B === 5 ? true : [x, dailyForm.projectAlloc.B]);`);
await T("The same for the codes of one project, and of a project among several", rN_ + `
  as("admin"); state.projects = [{name:"A", codes:["C1","C2"]},{name:"B", codes:[]}];
  dailyForm = {projects:["A"], project:"A", projectCode:"C1", codeList:["C1","C2"], codeAlloc:{C1:"3:30"}, _codeTyped:{C1:true}, start:"08:00", end:"15:30"};
  _dlCodeBlock(); const x = dailyForm.codeAlloc.C2;
  dailyForm = {projects:["A","B"], project:"A, B", projectAlloc:{A:6,B:2}, employee:"X", projBlocks:{A:{areas:[],sites:[],codes:["C1","C2"],codeAlloc:{C1:"2"},codeTyped:{C1:true}},B:{areas:[],sites:[],codes:[],codeAlloc:{},codeTyped:{}}}};
  dlpBlocksHTML(); const z = dailyForm.projBlocks.A.codeAlloc.C2; return done(x === 4 && z === 4 ? true : [x, z]);`);
await T("Employee Hours: one person with all the hours is a full ring, not an empty one", `
  return /<circle[^>]*r="80"[^>]*fill="#123456"/.test(donutSVG([{label:"A", value:8, color:"#123456"},{label:"B", value:0, color:"#654321"}], 8));`);
await T("A department's name is shown as text, never as HTML", `return !/<b>/.test(deptBadge("R&D <b>x</b>")) && /&lt;b&gt;/.test(deptBadge("R&D <b>x</b>"));`);
W("The same in the Dept box of Daily Log, Overtime and Travel", (src("03-dashboard-logs.js").match(/\$\{dept\?escapeHtml\(dept\):"—"\}/g)||[]).length === 3 && !/\$\{dept\|\|"—"\}/.test(src("03-dashboard-logs.js")), "dept printed as it is");
W("The employee lists of Daily Log, Overtime and Travel carry the name as their value (a name with two spaces stays itself)", ["dailyForm","otForm","trForm"].every(f => src("03-dashboard-logs.js").includes('<option value="${escapeHtml(e)}" ${e===' + f + '.employee?"selected":""}>')), "an option without a value");
await T("Close job records Closed, not Cancelled, and closes a job that was reopened on the Board", rN_ + `
  as("admin"); const u = uiConfirm, f = fbSave, r = render; let w = null;
  uiConfirm = async () => true; fbSave = async (c, x) => { w = x; return "synced"; }; window.render = render = () => {};
  state.techStatuses = ["Assigned","Cancelled","Closed","In Progress","Resolved"].map((name,i) => ({name, order:[1,7,6,2,5][i]}));
  state.daily = [{id:"q1", date:"2026-01-02", employee:"A", project:"P", taskStatus:"Closed", taskCategory:"X", wiMoves:[{to:"In Progress", from:"Closed", base:"Closed", at:"2026-01-03T08:00:00.000Z"}]}];
  window._staleWI = buildWorkItems(state.daily); const open = !window._staleWI[0].closed;
  return closeWorkItem(window._staleWI[0].key).then(() => { uiConfirm = u; fbSave = f; window.render = render = r; window._staleWI = [];
    return done(open && w && w.taskStatus === "Closed" && wiEffStatus(w) === "Closed" ? true : JSON.stringify(w)); });`);
await T("Stalled work items lists the longest idle first, as it says", rN_ + `
  as("admin"); state.daily = []; for(let i = 0; i < 30; i++) state.daily.push({id:"z"+i, date:_dateAdd(today(), -20-i), employee:"A", project:"P", site:"S"+i, taskStatus:"In Progress", taskCategory:"X"});
  window._staleWI = buildWorkItems(state.daily).filter(w => !w.closed); window._showStalled = true; const h = dashStalledPanel(); window._showStalled = false; window._staleWI = [];
  return done((h.match(/idle \\d+d/g)||[])[0] === "idle 49d" ? true : (h.match(/idle \\d+d/g)||[]).slice(0,3));`);
await T("Travel Days on the Dashboard shows half days of a shared trip", `return _cntFmt({dataset:{v:"11.5", fmt:"days"}}) === "11.5" && _cntFmt({dataset:{v:"12", fmt:"days"}}) === "12";`);
await T("Cancel on an entry empties its device box, so nothing of it reaches another entry's device", rN_ + `
  const r = render; window.render = render = () => {}; window._devEdit = {status:"Faulty", _touched:{status:true}}; cancelDaily(); window.render = render = r; const x = window._devEdit; window._devEdit = null; return done(x === null);`);
await T("Earned value without planned hours or without an agreed value is not measured, never Off plan", rN_ + `
  as("admin"); state.settingsDocs = []; state.projects = [{name:"H0", contractValue:50000, hourlyCost:10, baseline:{hours:0, value:50000, currency:"IQD"}},{name:"V0", hourlyCost:10, baseline:{hours:100, value:0, currency:"IQD"}},{name:"OK", hourlyCost:10, contractValue:1000, baseline:{hours:10, value:1000, currency:"IQD"}}];
  state.daily = ["H0","V0","OK"].map((p,i) => ({id:"e"+i, date:"2026-01-02", employee:"A", project:p, start:"08:00", end:"13:00", duration:5}));
  const a = evmFor("H0"), b = evmFor("V0"), c = evmFor("OK"), h = evmCard("H0");
  return done(a.cpi === null && b.cpi === null && c.ev === 500 && c.cpi > 0 && !/Off plan|NaN|null|undefined/.test(h) ? true : JSON.stringify([a.cpi,b.cpi,c.ev,c.cpi]));`);
await T("Earned value compares cost in the baseline's own currency when the contract's currency changed since", rN_ + `
  as("admin"); state.settingsDocs = [{id:"currency", base:"IQD", secondary:"USD", rate:1500}]; state.projects = [{name:"M", hourlyCost:10, contractValue:1000, contractCurrency:"USD", baseline:{hours:10, value:1500000, currency:"IQD"}}];
  state.daily = [{id:"e", date:"2026-01-02", employee:"A", project:"M", start:"08:00", end:"13:00", duration:5}]; const v = evmFor("M"), f = projectFinance("M");
  return done(f.currency === "USD" && v.ac === Math.round(f.cost * 1500) ? true : JSON.stringify([f.currency, f.cost, v.ac]));`);
W("An emission factor is saved when its box is left, so 0.25 can be typed", /onchange="co2Set\(\$\{jsArg\(k\)\},this\.value\)"/.test(src("07-instructions.js")) && !/oninput="co2Set/.test(src("07-instructions.js")), "saved and redrawn at every key");
await T("Project health does not flag finished projects as quiet or over budget", rN_ + `
  as("admin"); state.incidents = []; state.pmSchedules = []; const d = _dateAdd(today(), -40);
  state.projects = [{name:"Fin", status:"Completed", estimatedHours:4},{name:"Run", status:"Active"}]; state.daily = [{id:"a", date:d, employee:"A", project:"Fin", duration:8},{id:"b", date:d, employee:"A", project:"Run", duration:8}];
  const h = dashProjectHealth(), c = h.split('class="dsh-proj"').slice(1); const g = n => c.find(x => x.includes(n + "</span>")) || "";
  return done(/border-left-color:#2E7D32/.test(g("Fin")) && /border-left-color:#E65100/.test(g("Run")));`);
await T("Save & next person asks for a resolution only where Add Entry does", rN_ + `
  as("hr"); const e = {}; const a = _dlResErr(e, {resolutionRequired:false}), b = _dlResErr({resolutionText:"long enough text", resolutionImages:[1]}, {resolutionRequired:true}); as("admin"); const c = _dlResErr(e, {resolutionRequired:true});
  return done(a === null && /Work Type/.test(b) && c === null);`);
W("and uses that one rule in both", (src("03-dashboard-logs.js").match(/_dlResErr\(/g)||[]).length === 3, "two rules");
await T("An entry with a start and no end is asked about before it is saved as 0:00 hours", rN_ + `
  const u = uiConfirm; let n = 0; uiConfirm = async () => { n++; return false; };
  return Promise.all([_dlTimeGate({start:"08:00", end:""}, null), _dlTimeGate({start:"08:00", end:"09:00"}, null), _dlTimeGate({start:"", end:""}, null)]).then(r => { uiConfirm = u; return done(n === 1 && r[0] === false && r[1] && r[2] ? true : JSON.stringify([n, r])); });`);
await T("Linking a request to an entry on two projects keeps the other project with its hours and text", rN_ + `
  as("admin"); state.projects = [{name:"A", areas:[{name:"Z", active:true, sites:[{name:"S", active:true}]}], codes:[]},{name:"B", areas:[], codes:[]}]; state.clientRequests = [{id:"q", title:"t", project:"A", area:"Z", site:"S", status:"New"}]; state.daily = [];
  const f = {projects:["B","A"], project:"B, A", projectAlloc:{A:1,B:2}, resProj:"A", resMode:"proj", projRes:{B:{resolutionText:"text of B"}}, resolutionText:"text of A", employee:"X"};
  dlpSync(f); dlLinkApply(f, "r", "q");
  return done(f.requestId === "q" && projectList(f).length === 2 && f.projectAlloc.B === 2 && (f.projRes.B||{}).resolutionText === "text of B" && f.projBlocks.A.sites[0] === "S" ? true : JSON.stringify(f));`);
W("Detect site and a scanned device do the same", (src("03-dashboard-logs.js").match(/if\(!_dlPlaceInBlock\(f, /g)||[]).length === 2, "they replace the projects");
}

head("v347 · REPORTS AND GUIDES");
{
await T("reports: inch marks in two rows of a typed table do not join the rows between them", `
  const t = textWithTablesHTML('Item | Qty\\nMonitor 22" | 4\\nMonitor 24" | 2');
  const rows = (t.split("<tbody>")[1].match(/<tr/g) || []).length;
  const q = textWithTablesHTML('Item\\tQty\\n"Dome 1/3"" CMOS\\nwhite"\\t4\\nBox\\t2');           // a cell Excel wrapped keeps its line break
  return rows === 2 && (q.split("<tbody>")[1].match(/<tr/g) || []).length === 2 && /CMOS<br>white/.test(q);`);
await T("reports: 'Undo import' belongs to the report that was imported into, not to the next one", `
  const keep = window._pmx, r0 = render; render = () => {};
  try{
    window._pmx = {summary:"A"}; _importInto("_pmx.summary", "imported table");
    const own = importCanUndo("_pmx.summary");
    window._pmx = {summary:"written for the next client"};
    const next = importCanUndo("_pmx.summary"); importUndo("_pmx.summary");
    return own === true && next === false && window._pmx.summary === "written for the next client";
  }finally{ window._pmx = keep; render = r0; }`);
W("reports: a CSV brought into a report is read as text (Arabic, dates and codes as typed)", /\.csv\$\/i\.test\(f\.name[^\n]*XLSX\.read\(\(await f\.text\(\)\)[^\n]*type:"string", raw:true/.test(src("02-report-engine.js")), "read as an array of bytes");
await T("report log: a document is listed with its own period, not the one of the app's header", `
  const fb = window.__fb, sent = [], o = isOffline; isOffline = () => true;
  window.__fb = {db:{}, collection:() => 0, addDoc:(c, d) => { sent.push(d); return {catch(){}}; }};
  try{ generateRefNo("PREVENTIVE_MAINTENANCE", {project:"P", period:"05 Dec 26 \\u00b7 A &amp; B"}); generateRefNo("QUOTATION", {project:"P"}); generateRefNo("HR_REPORT"); }
  finally{ window.__fb = fb; isOffline = o; }
  return sent.length === 3 && sent[0].period === "05 Dec 26 \\u00b7 A & B" && sent[1].period === "" && sent[2].period === getPeriod();`);
W("report log: openReportPDF hands over the period it prints", /generateRefNo\(reportType, Object\.assign\(\{\}, meta, \{period:periodLabel/.test(src("02-report-engine.js")), "not passed on");

  await T("reports: with no Excel library no number is taken and the screen does not say 'ready!'", `
  const f0 = window._rptFormat, n0 = needLib, g0 = generateRefNo; let took = 0, said = "";
  window._rptFormat = "excel"; needLib = async () => false; generateRefNo = async () => { took++; return "X-1"; };
  const back = () => { window._rptFormat = f0; needLib = n0; generateRefNo = g0; };
  return openReportPDF("PREVENTIVE_MAINTENANCE", "p", "<p>x</p>", {}).then(() => { said = "ready"; }, () => {}).then(() => { back(); return took === 0 && said === ""; }, e => { back(); throw e; });`);
await T("reports: a second tap on an export that is still preparing does not start another", `
  let n = 0, free; window._r4x = () => { n++; return new Promise(r => { free = r; }); };
  oneReportWrap(["_r4x"]); const a = window._r4x(); window._r4x(); const during = n; free();
  return a.then(() => { window._r4x(); return during === 1 && n === 2; });`);
W("reports: the exports that take a number are wrapped", /oneReportWrap\(\["exportDailyExcel"/.test(src("25-screen-reports.js")) && /oneReportWrap\(\["exportExcel"[\s\S]{0,300}"generatePMReport"/.test(src("44-exports-gen.js")), "not wrapped");
await T("HR report and Dashboard PDF: the period line names the filters they were narrowed by", `
  const p = state.globalProjectFilter; state.globalProjectFilter = "Asiacell HQ";
  try{ return rptPeriodLabel() === getPeriod() + " \\u00b7 Asiacell HQ"; }finally{ state.globalProjectFilter = p; }`);
W("HR report and Dashboard PDF: both print that line", /openReportPDF\("HR_REPORT", rptPeriodLabel\(\)/.test(src("02-report-engine.js")) && /openReportPDF\("DASHBOARD", rptPeriodLabel\(\)/.test(src("44-exports-gen.js")) && /Period: \$\{rptPeriodLabel\(\)\}/.test(src("44-exports-gen.js")), "period only");
await T("Daily Log report: hours of a deleted department, or of none, are in the breakdown", `
  const d = state.departments; state.departments = [{id:"a", name:"Security"}];
  try{ const x = dailyByDept([{dept:"Security", duration:3}, {dept:"Fire", duration:7}, {dept:"", duration:5}]);
    return JSON.stringify(x) === JSON.stringify([["Security",3,1],["Fire",7,1],["No department",5,1]]); }finally{ state.departments = d; }`);
await T("HR report: the department columns add up to the total", `
  const d = state.departments; state.departments = [{id:"a", name:"Security"}];
  try{ const s = [{emp:"A", byDept:{Security:3}, noDept:5, total:8}], c = hrDeptCols(s);
    return c.length === 2 && c.reduce((a, x) => a + (s[0].byDept[x.name] || 0), 0) === 8 && hrDeptCols([{byDept:{Security:3}, noDept:0}]).length === 1; }finally{ state.departments = d; }`);
W("Daily Log report: a filter's name is escaped in the heading", /'\+escapeHtml\(reportFilterLabel\(\)\)|' — '\+escapeHtml\(reportFilterLabel/.test(src("02-report-engine.js")), "printed as markup");
await T("HR report: travel days divided between projects print as days, not 0.8999999999999999", `
  const k = ["daily","overtime","travel","leaves","users","departments","nametagEmployees"], o = {}, pr = state.profile, pf = state.globalProjectFilter; k.forEach(x => { o[x] = state[x]; state[x] = []; });
  state.profile = {role:"admin", name:"A", employeeName:"A"}; state.globalProjectFilter = "P";
  state.travel = [1,2,3].map(i => ({id:"t"+i, date:"2026-12-0"+i, dateTo:"2026-12-0"+i, employee:"Zed", days:1, projects:["P","Q"], project:"P, Q", projectAlloc:{P:0.3,Q:0.7}, perDiem:0}));
  window._hrView = "travel";
  try{ const h = renderHRReport(); return /Zed/.test(h) && !/0\\.8999/.test(h); }finally{ k.forEach(x => { state[x] = o[x]; }); state.profile = pr; state.globalProjectFilter = pf; window._hrView = "summary"; }`);
await T("HR report: an older leave saved without its days is not listed as 0 days", `
  const k = ["daily","overtime","travel","leaves","users","departments","nametagEmployees"], o = {}, pr = state.profile; k.forEach(x => { o[x] = state[x]; state[x] = []; });
  state.profile = {role:"admin", name:"A", employeeName:"A"};
  state.leaves = [{id:"l1", employee:"Zed", type:"annual", kind:"full", from:"2026-12-01", to:"2026-12-02"}]; window._hrView = "leaves";
  try{ const h = renderHRReport().replace(/<[^>]+>/g, "|"); return /Zed/.test(h) && !/\\|0 days\\|/.test(h) && empReportData("Zed", {}).lvDays > 0; }finally{ k.forEach(x => { state[x] = o[x]; }); state.profile = pr; window._hrView = "summary"; }`);
await T("reports: part of a day is not followed by the word days ('3h days')", `return daysWord(1/3) === "3h" && daysWord(0.5) === "\\u00bd day" && daysWord(2.5) === "2\\u00bd days" && daysWord(1) === "1 day" && daysWord(4) === "4 days";`);
W("HR PDF: a trip without per diem is not marked Received", /Number\(r\.perDiem\)>0\)\?'':pdIsReceived\(r\)/.test(src("02-report-engine.js")), "Received for every trip");
await T("Daily Log Report: with only the To date set it does not say 'All time'", `
  const f = getPeriodFrom(), t = getPeriodTo(), pr = state.profile, d = state.daily; state.profile = {role:"admin", name:"A"}; state.daily = []; 
  const gf = getPeriodFrom, gt = getPeriodTo; getPeriodFrom = () => ""; getPeriodTo = () => "2026-10-01";
  try{ const h = renderDailyLogReport(); return !/no period set/.test(h) && /Until 01 Oct 2026/.test(h); }finally{ getPeriodFrom = gf; getPeriodTo = gt; state.profile = pr; state.daily = d; }`);
await T("Analytics: warranty counted through its last day, and devices of an earlier import too", `
  const k = ["daily","devices","projects","clientRequests"], o = {}, pr = state.profile; k.forEach(x => { o[x] = state[x]; state[x] = []; }); state.profile = {role:"admin", name:"A"};
  state.devices = [{id:"1", deviceName:"T", warrantyExp:today()}, {id:"2", deviceName:"I", warrantyEnd:_dateAdd(today(), 10)}];
  try{ const h = renderAnalytics().replace(/<[^>]+>/g, "|").replace(/[|\\s]+/g, "|"); const w = h.slice(h.indexOf("Forecast"));
    return /^Forecast\\|0\\|expired\\|2\\|/.test(w) && /\\|2\\|tracked/.test(w); }finally{ k.forEach(x => { state[x] = o[x]; }); state.profile = pr; }`);
await T("Technical report: vendor and warranty of a device from an earlier import are filled", `
  const d = state.devices; state.devices = [{id:"2", serialNumber:"S9", warrantyEnd:"2027-01-05", brand:"Axis"}];
  try{ return techDeviceValue({deviceSerial:"S9"}, "dev_vendor") === "Axis" && techDeviceValue({deviceSerial:"S9"}, "dev_warrantyExp") === "2027-01-05"; }finally{ state.devices = d; }`);
W("Word: an Arabic or Kurdish paragraph is written right to left, typed line breaks are kept", /setAttribute\("dir","rtl"\)/.test(src("02-report-engine.js")) && /\[style\*='pre-wrap'\]/.test(src("02-report-engine.js")), "left to right, in one paragraph");
await T("maintenance report: a photo still being prepared does not land in the next report", `
  const c0 = compressImage, r0 = render, X = window._pmx, S = window._pmxSystems, P = window._pmxPhotos; let free; render = () => {};
  compressImage = () => new Promise(r => { free = () => r("data:image/jpeg;base64," + "A".repeat(80)); });
  window._pmx = Object.assign({}, X); window._pmxSystems = [{id:"s1"}]; window._pmxPhotos = [];
  const back = () => { compressImage = c0; render = r0; window._pmx = X; window._pmxSystems = S; window._pmxPhotos = P; };
  const p = pmxAddPhotos({files:[{}], value:""}, "s1");
  window._pmx = Object.assign({}, X); window._pmxSystems = []; window._pmxPhotos = []; free();
  return p.then(() => { const n = window._pmxPhotos.length; back(); return n === 0; }, e => { back(); throw e; });`);
await T("maintenance report: counts in Arabic digits are in the equipment totals", `return _pmxNum("\\u0664\\u0668") === 48 && _pmxNum("\\u06f1\\u06f2") === 12 && _pmxNum("1,200") === 1200 && _pmxNum("") === 0;`);
}

head("v347 · DEVICES, INCIDENTS, MAINTENANCE");
{
// r5 — 05-assets, 06-database, 07-instructions, 24-board (v347)
await T("Maintenance: Done with an entry open for editing asks first and never writes over that entry", `
  const keep = {uc:uiConfirm, fs:fbSave, sw:switchTab, pm:state.pmSchedules, role:state.profile, dl:state.daily};
  return (async () => {
    const asked = [];
    uiConfirm = window.uiConfirm = async m => { asked.push(m); return !/^Leave the entry/.test(m); };
    fbSave = window.fbSave = async () => "synced"; switchTab = window.switchTab = () => {};
    state.profile = {uid:"a", role:"admin", name:"A"};
    state.pmSchedules = [{id:"p", title:"Round", project:"P", freqDays:30, history:[]}];
    dailyEditId = "old1"; dailyForm = {id:"old1", employee:"X", project:"P", resolutionText:"old text"};
    try{ await markPMDone("p"); return (asked.some(m => /^Leave the entry/.test(m)) && dailyEditId === "old1" && dailyForm.resolutionText === "old text") || JSON.stringify([asked, dailyEditId, dailyForm]); }
    finally{ uiConfirm = window.uiConfirm = keep.uc; fbSave = window.fbSave = keep.fs; switchTab = window.switchTab = keep.sw; state.pmSchedules = keep.pm; state.profile = keep.role; dailyEditId = null; dailyForm = null; window._draftSuspend = false; }
  })();`);
await T("Maintenance: Done, then Leave it: the new entry is a new one, not the old one", `
  const keep = {uc:uiConfirm, fs:fbSave, sw:switchTab, pm:state.pmSchedules, role:state.profile};
  return (async () => {
    uiConfirm = window.uiConfirm = async () => true; fbSave = window.fbSave = async () => "synced"; switchTab = window.switchTab = () => {};
    state.profile = {uid:"a", role:"admin", name:"A"}; state.pmSchedules = [{id:"p", title:"Round", project:"P", freqDays:30, history:[]}];
    dailyEditId = "old1"; dailyForm = {id:"old1", employee:"X", resolutionText:"old text"};
    try{ await markPMDone("p"); return (dailyEditId === null && /Round/.test(dailyForm.resolutionText) && !dailyForm.id) || JSON.stringify([dailyEditId, dailyForm]); }
    finally{ uiConfirm = window.uiConfirm = keep.uc; fbSave = window.fbSave = keep.fs; switchTab = window.switchTab = keep.sw; state.pmSchedules = keep.pm; state.profile = keep.role; dailyEditId = null; dailyForm = null; window._draftSuspend = false; }
  })();`);
await T("Users: a space after the tracked name is not saved (the person saw none of their entries)", `
  const keep = {fb:window.__fb, u:state.users, p:state.profile, r:render};
  return (async () => {
    let sent = null; window.__fb = {db:{}, doc:(d, c, i) => c + "/" + i, setDoc:async (r, v) => { sent = v; }};
    render = window.render = () => {}; state.profile = {uid:"a", role:"admin"};
    state.users = [{id:"u1", name:"Nawar Raffo", email:"n@x.co", role:"employee", employeeName:"Nawar Raffo"}];
    userEditId = "u1"; userForm = {name:"Nawar Raffo ", email:"n@x.co", role:"employee", employeeName:"Nawar Raffo ", jobTitle:"Tech "};
    try{ await saveUser(); return (sent && sent.employeeName === "Nawar Raffo" && sent.name === "Nawar Raffo" && sent.jobTitle === "Tech") || JSON.stringify(sent); }
    finally{ window.__fb = keep.fb; state.users = keep.u; state.profile = keep.p; render = window.render = keep.r; userEditId = null; userForm = null; }
  })();`);
await T("An employee whose tracked name was stored with a space after it still sees their own entries", `
  const p = state.profile; state.profile = {uid:"e", role:"employee", employeeName:"Nawar Raffo "};
  try{ return visibleRows([{employee:"Nawar Raffo"}, {employee:"Nawar Raffo "}, {employee:"Luay"}]).length === 2 || "sees " + visibleRows([{employee:"Nawar Raffo"}]).length; } finally{ state.profile = p; }`);
await T("Users: an account with the role Manager is shown as Manager, not as Admin", `
  const p = state.profile; state.profile = {uid:"a", role:"admin"}; window._usersView = "add"; userEditId = "m"; userForm = {name:"M", email:"m@x.co", role:"manager", employeeName:""};
  try{ return /<option value="manager" selected>/.test(renderUsers()); } finally{ state.profile = p; window._usersView = "team"; userEditId = null; userForm = null; }`);
await T("Two admins on one nametag: the last working day set meanwhile is kept", `
  const keep = {n:state.nametagEmployees, u:state.users, p:state.profile, f:fbSave, r:render};
  return (async () => {
    let sent = null; fbSave = window.fbSave = async (c, x) => { sent = x; return "synced"; }; render = window.render = () => {};
    state.profile = {uid:"a", role:"admin"}; state.users = [];
    state.nametagEmployees = [{id:"n", name:"Ahmad Khalil", type:"internal", branch:"Erbil", dept:"", isTrackedEmployee:true}];
    try{ editNametagEmp("n"); state.nametagEmployees = [{...state.nametagEmployees[0], leftOn:"2026-12-20"}]; nametagForm.branch = "Duhok"; await saveNametagEmp();
      return (sent && sent.leftOn === "2026-12-20" && sent.branch === "Duhok") || JSON.stringify(sent); }
    finally{ state.nametagEmployees = keep.n; state.users = keep.u; state.profile = keep.p; fbSave = window.fbSave = keep.f; render = window.render = keep.r; }
  })();`);
await T("Departments: the pencil opens the form, also for a department with no colour", `
  const keep = {d:state.departments, r:render, v:window._deptView}; render = window.render = () => {}; const st = window.scrollTo; window.scrollTo = () => {};
  state.departments = [{id:"d", name:"Old"}]; window._deptView = "list";
  try{ editDept("d"); return (window._deptView === "add" && /^#[0-9a-f]{6}$/i.test(deptForm.color)) || JSON.stringify([window._deptView, deptForm]); }
  finally{ state.departments = keep.d; render = window.render = keep.r; window._deptView = keep.v; window.scrollTo = st; deptForm = null; deptEditId = null; }`);
await T("Project import: a file with no Status, or an empty cell, leaves an inactive site inactive", `
  const a = buildImportMap([["P","A","S"],["Imp","North","S1"]], {project:0, area:1, site:2, status:-1}), b = buildImportMap([["P","A","S","T"],["Imp","North","S1",""],["Imp","North","S2","Inactive"],["Imp","North","S3","Active"]], {project:0, area:1, site:2, status:3});
  const k = {p:state.projects, f:fbSave, o:window.openSitesModal};
  return (async () => { const out = []; fbSave = window.fbSave = async (c, x) => { out.push(x); return "synced"; }; window.openSitesModal = () => {};
    const P = () => [{id:"p", name:"Imp", dept:"D", areas:[{name:"North", active:true, sites:[{name:"S1", active:false, lat:36}, {name:"S3", active:false}]}]}];
    try{ state.projects = P(); await mergeImport(a, "D"); state.projects = P(); await mergeImport(b, "D");
      const s = out.map(x => x.areas[0].sites.map(y => y.name + ":" + (y.active !== false ? 1 : 0)).join(" "));
      return JSON.stringify(s) === JSON.stringify(["S1:0 S3:0", "S1:0 S3:1 S2:0"]) || JSON.stringify(s); }
    finally{ state.projects = k.p; fbSave = window.fbSave = k.f; window.openSitesModal = k.o; } })();`);
await T("Project import: Site Status is not taken for the site, nor Project Code for the project", `
  const k = {s:_sheetRows, f:finishImport, n:needLib};
  return (async () => { let m = null; needLib = window.needLib = async () => true; finishImport = async x => { m = x; };
    _sheetRows = async () => [["Project Code","Project","Area Name","Site Status","Site Name"],["C1","Neu","Ar","Active","Tower-1"]];
    try{ await parseImportFile({name:"a.csv"}, "D"); return JSON.stringify(m) === JSON.stringify({Neu:{Ar:{active:true, sites:{"Tower-1":true}}}}) || JSON.stringify(m); }
    finally{ _sheetRows = k.s; finishImport = k.f; needLib = window.needLib = k.n; } })();`);
await T("Asset import: a cell that holds only a year is not turned into a day of 1905", `
  return (toDateStr(2027) === "2027" && !csvNormDate(toDateStr("2027")).ok && toDateStr(46387) === "2026-12-31") || [toDateStr(2027), toDateStr(46387)].join();`);
await T("Maintenance: a site name with quotes does not break the progress badge", `
  const d = state.daily; state.daily = []; try{ const h = _pmProgBadge({project:"P", sites:['Gate "A" <b>', "B"], roundDone:['Gate "A" <b>']}); return (/Gate &quot;A&quot; &lt;b&gt; complete/.test(h) && !/title="Gate "/.test(h)) || h; } finally{ state.daily = d; }`);
await T("A device with no serial does not list the general maintenance of the company as its own", `
  const k = {d:state.devices, l:state.daily, m:state.pmSchedules, s:state.deviceEditSuggestions, g:document.getElementById}; let html = "";
  const ov = {classList:{add(){}, remove(){}}, addEventListener(){}, set innerHTML(v){ html = v; }, get innerHTML(){ return html; }};
  document.getElementById = id => id === "dtlOv" ? ov : k.g.call(document, id);
  state.devices = [{id:"x", serialNumber:"", deviceName:"Cam"}]; state.daily = []; state.deviceEditSuggestions = [];
  state.pmSchedules = [{id:"m", title:"Office check", deviceSerial:"", freqDays:30, lastDone:"2026-12-01", history:[{date:"2026-12-01"}]}];
  try{ openDeviceTimeline("x"); return (/No history for this device yet/.test(html) && !/Office check/.test(html)) || html.slice(0, 300); }
  finally{ document.getElementById = k.g; state.devices = k.d; state.daily = k.l; state.pmSchedules = k.m; state.deviceEditSuggestions = k.s; }`);
await T("Maintenance and Incidents: a device with no serial cannot stand as the chosen device", `
  const k = {d:state.devices, p:state.profile, pr:state.projects}; state.profile = {uid:"a", role:"admin"}; state.projects = [{id:"p", name:"P", areas:[]}];
  state.devices = [{id:"x", serialNumber:"", deviceName:"Cam one", project:"P"}]; pmForm = null; window.incForm = null;
  try{ renderMaintenance(); pmForm.project = "P"; const a = renderMaintenance(); renderIncidents(); window.incForm.project = "P"; const b = renderIncidents();
    const o = h => (h.match(/<option[^>]*>[^<]*Cam one[^<]*</) || [""])[0]; return (/disabled/.test(o(a)) && /disabled/.test(o(b)) && !/selected/.test(o(a) + o(b))) || o(a) + o(b); }
  finally{ state.devices = k.d; state.profile = k.p; state.projects = k.pr; pmForm = null; window.incForm = null; }`);
await T("Bulk delete of devices accepts the number typed in Arabic digits", `
  const k = {p:uiPrompt, b:runBulk, r:state.profile}; let n = 0;
  return (async () => { uiPrompt = window.uiPrompt = async () => "\\u0662"; runBulk = window.runBulk = async (a, ids) => { n = ids.length; return {done:ids.length, failed:0}; }; state.profile = {uid:"a", role:"admin"};
    try{ await _bulkDeleteDevices(["a", "b"], "two"); return n === 2 || "deleted " + n; } finally{ uiPrompt = window.uiPrompt = k.p; runBulk = window.runBulk = k.b; state.profile = k.r; } })();`);
await T("Incidents: Save waits for photos still being prepared; none goes to the next incident", `
  const k = {c:compressImage, f:fbSave, p:state.profile, r:render};
  return (async () => { let sent = null; compressImage = window.compressImage = () => new Promise(r => setTimeout(() => r("data:image/jpeg;base64,AAAA"), 30)); fbSave = window.fbSave = async (c, x) => { sent = x; return "synced"; }; render = window.render = () => {};
    const st = window.scrollTo; window.scrollTo = () => {}; const B = globalThis.Blob; if(typeof B === "undefined") globalThis.Blob = function(a){ this.size = String(a[0]).length; };
    state.profile = {uid:"a", role:"admin"}; window.incForm = {..._blankIncident(), title:"Leak", project:"P"}; window.incEditId = null;
    try{ const job = incAddPhotos({files:[{name:"1"}, {name:"2"}, {name:"3"}], value:""}); await new Promise(r => setTimeout(r, 40)); await saveIncident(); window.incForm = window.incForm || _blankIncident(); await job; await new Promise(r => setTimeout(r, 80));
      return (sent && sent.photos.length === 3 && !(window.incForm.photos || []).length) || JSON.stringify([sent && sent.photos.length, (window.incForm.photos || []).length]); }
    finally{ compressImage = window.compressImage = k.c; fbSave = window.fbSave = k.f; render = window.render = k.r; state.profile = k.p; window.incForm = null; window.scrollTo = st; if(typeof B === "undefined") delete globalThis.Blob; } })();`);
await T("Check Lists: Edit defaults copies the list on screen (UPS), not the CCTV one", `
  const k = {u:uiConfirm, f:fbSave, r:render}; const got = [];
  return (async () => { uiConfirm = window.uiConfirm = async () => true; fbSave = window.fbSave = async (c, x) => { got.push(x.name); return "synced"; }; render = window.render = () => {};
    try{ await window.cloneSysDefaults("ups"); return JSON.stringify(got) === JSON.stringify(chkGroup("ups").checks) || got[0]; } finally{ uiConfirm = window.uiConfirm = k.u; fbSave = window.fbSave = k.f; render = window.render = k.r; } })();`);
await T("Check Lists: an own item can be reworded, as the text beside it says", `
  const k = {p:state.profile, s:state.systemChecks}; state.profile = {uid:"a", role:"admin"}; state.systemChecks = [{id:"i1", template:"cctv", name:"One", order:0}]; window._techView = "checks"; window._chkTpl = "cctv";
  try{ return /renameTechItem\\('systemChecks','i1'\\)/.test(renderTechClassifications()); } finally{ state.profile = k.p; state.systemChecks = k.s; window._techView = "types"; }`);
await T("Sustainability factors are saved when the box is left, not at each key (3.15 became 315)", `
  const k = {p:state.profile}; state.profile = {uid:"a", role:"admin"}; window._techView = "green";
  try{ const h = renderTechClassifications(); return (/onchange="co2Set\\([^"]*dieselPerLitre/.test(h) && !/oninput="co2Set/.test(h)); } finally{ state.profile = k.p; window._techView = "types"; }`);
await T("Company & Reports: typing a new wording brings up Save", `
  const k = {p:state.profile, q:document.querySelector}; state.profile = {uid:"a", role:"admin"}; window._brandDraft = null; let html = null;
  document.querySelector = s => /brand-save/.test(s) ? {classList:{contains:c => false}, set outerHTML(v){ html = v; }} : k.q.call(document, s);
  try{ brandSet("footerLeft", "Quite another footer"); return (!!html && /Save changes/.test(html)) || "card not redrawn"; } finally{ document.querySelector = k.q; state.profile = k.p; window._brandDraft = null; }`);
await T("Projects: HR reads the form, and is not offered an Add, an Update or an Import that would be refused", `
  const k = {p:state.profile, d:state.departments, r:state.projects}; state.profile = {uid:"h", role:"hr"}; state.departments = [{id:"d", name:"D"}, {id:"e", name:"E"}]; state.projects = [{id:"p", name:"P", dept:"D", areas:[]}];
  try{ window._projView = "list"; projForm = null; projEditId = null; const a = renderProjects(); projForm = {...state.projects[0]}; projEditId = "p"; window._projView = "add"; const b = renderProjects();
    state.profile = {uid:"a", role:"admin"}; const c = renderProjects();
    return (!/Add Project|importProjectsForDept|projNew/.test(a) && !/saveProj\\(\\)/.test(b) && /Only an admin can change/.test(b) && /saveProj\\(\\)/.test(c)) || a.slice(0, 200); }
  finally{ state.profile = k.p; state.departments = k.d; state.projects = k.r; window._projView = "list"; projForm = null; projEditId = null; }`);
await T("Board: a card dragged while the board is redrawn stays the card that moves", `
  const k = {m:bdMove}; let moved = null;
  return (async () => { window._bdColIdx = [{key:"New"}, {key:"Closed"}]; window._bdIdx = [{id:"mine", col:"New", src:"work", raw:{employees:[], entries:[]}}]; bdMove = window.bdMove = async c => { moved = c.id; };
    try{ bdDrag({dataTransfer:{setData(){}}}, 0); window._bdIdx = [{id:"another", col:"New", src:"work", raw:{employees:[], entries:[]}}, window._bdIdx[0]];
      await bdDrop({preventDefault(){}, currentTarget:{classList:{remove(){}}}}, 1); return moved === "mine" || String(moved); } finally{ bdMove = window.bdMove = k.m; window._bdIdx = []; window._bdColIdx = []; } })();`);
await T("QR labels of the selected devices: as many as the button says, not those ticked under another filter", `
  const k = {d:state.devices, o:docOpen, s:docShow, q:_qrDataURL}; let html = "";
  return (async () => { state.devices = [{id:"a", deviceName:"A"}, {id:"b", deviceName:"B"}]; selectedDevices.clear(); selectedDevices.add("a"); selectedDevices.add("b"); window._assetShown = ["a"];
    docOpen = window.docOpen = () => (_dv = {}); docShow = window.docShow = (dv, h) => { html = h; }; _qrDataURL = async () => "data:,";
    try{ await window.printDeviceLabels("selected"); return (html.match(/class="lb"/g) || []).length === 1 || (html.match(/class="lb"/g) || []).length + " labels"; }
    finally{ state.devices = k.d; docOpen = window.docOpen = k.o; docShow = window.docShow = k.s; _qrDataURL = k.q; selectedDevices.clear(); _dv = null; } })();`);
await T("Areas & Sites: a refused save does not say the code rule is on", `
  const k = {f:fbSave, t:toast, p:state.projects, r:state.profile, n:render}; const said = [];
  return (async () => { fbSave = window.fbSave = async () => undefined; toast = window.toast = m => said.push(m); render = window.render = () => {}; state.profile = {uid:"a", role:"admin"}; state.projects = [{id:"p", name:"P", codes:["x"], areas:[]}]; sitesModalProjId = "p";
    try{ await window.setProjCodeRequired(true); return (!said.some(m => /now required/.test(m)) && !state.projects[0].codeRequired) || said.join(); } finally{ fbSave = window.fbSave = k.f; toast = window.toast = k.t; state.projects = k.p; state.profile = k.r; render = window.render = k.n; sitesModalProjId = null; } })();`);
{ const a = src("05-assets.js"), d = src("06-database.js");
  W("After a save with no signal the device, location and nametag forms are redrawn empty", /deviceEditId = null; render\(\);/.test(a) && /locForm="";locEditId=null; render\(\);/.test(d) && /nametagEditId = null; render\(\);/.test(d), "one of the three has no render()");
  W("The scanner closed while the camera opens stops that camera", /if\(gone\(\)\)\{ stream\.getTracks\(\)\.forEach\(t=>t\.stop\(\)\); return; \}/.test(a) && /closeScanner=function\(\)\{\s*_scanRun\+\+/.test(a), "the opening camera is not stopped"); }
}

head("v347 · SETTINGS, PROJECTS, CLIENTS AND QHSE LISTS");
{
// r6 — finance, invoicing, advances, risks, clients (v347)
await T("an amount typed with the comma of an Arabic keyboard, with spaces or with dots between the thousands is read whole",
  `return num("1\\u060C500\\u060C000")===1500000 && num("\\u0661\\u060C\\u0665\\u0660\\u0660\\u060C\\u0660\\u0660\\u0660")===1500000 && num("1 500 000")===1500000 && num("1.500.000")===1500000 && num("12,50")===12.5 && num("12,500")===12500 && num("1.5")===1.5 && num("-3")===-3 && num("abc")===0;`);
await T("on a phone in Arabic a loss keeps its minus sign and money is written in the same digits as on any other phone",
  `const P=Number.prototype, o=P.toLocaleString; P.toLocaleString=function(l,x){ return o.call(this, l===undefined?"ar-IQ":l, x); };
   try{ const r=[curFmt(-1000,"USD"), curFmt(-250000,"IQD"), _usd(1234.5), _iqd(90000), fmtMoney(1500)].join("|"); return r==="-$1,000.00|-250,000 IQD|$1,234.50|90,000 IQD|1,500" || r; } finally{ P.toLocaleString=o; }`);
await T("an invoice in dinars is counted in whole dinars: paying the amount on the screen closes it, neither overpaid nor overdue",
  `const v=(x)=>({currency:"IQD",rate:1500,status:"issued",date:"2020-01-01",termDays:0,payments:[],...x});
   const a=v({retentionPct:5,lines:[{qty:1,unitPrice:1234567}]}), t=invTotals(a), a2=invTotals({...a,payments:[{amount:1172839}]});
   const b=v({taxPct:7.5,lines:[{qty:1,unitPrice:333337}],payments:[{amount:358337}]});
   const c=invTotals(v({retentionPct:5,lines:[{qty:1,unitPrice:1234567}],payments:[{amount:1172838.65}]}));      // a receipt entered by v346
   const u=invTotals({currency:"USD",taxPct:5,lines:[{qty:3,unitPrice:33.33}],payments:[]});
   return (t.outstanding===1172839 && a2.outstanding===0 && a2.overpaid===0 && invStatus(b)==="paid" && c.outstanding===0 && c.overpaid===0 && u.total===104.99 && t.total-t.retention===t.claimable) || JSON.stringify([t,a2,c,u]);`);
await T("accepting a quotation, approving a variation or a claim never writes over what another phone saved while the question was open",
  `const K={uiConfirm,fbSave,toast,state:{...state}}, W=[]; 
   return (async()=>{ try{
     state.profile={role:"admin",name:"A"}; toast=()=>{}; saveToast=()=>{}; fbSave=async(c,x)=>{ W.push([c,x]); return "synced"; };
     state.projects=[{id:"p",name:"P",areas:[]}]; state.quotes=[{id:"q",title:"T",project:"P",client:"C",status:"sent",currency:"IQD",rate:1500,lines:[{desc:"a",qty:1,unitPrice:1000}]}];
     uiConfirm=async()=>{ state.projects=[{id:"p",name:"P",areas:[{name:"North"}]}]; return true; };
     await quoAccept("q"); const p=(W.find(x=>x[0]==="projects")||[])[1]; const one=p && p.contractValue===1000 && p.areas.length===1;
     W.length=0; state.expenseReports=[{id:"x",employee:"E",status:"submitted",lines:[{desc:"Taxi",taxiIQD:50000}],advanceIds:[]}];
     uiConfirm=async()=>{ state.expenseReports=[{...state.expenseReports[0],lines:[{desc:"Taxi",taxiIQD:50000},{desc:"Hotel",otherIQD:120000}]}]; return true; };
     await exrStatus("x","approved"); const two=!W.length;
     state.variations=[{id:"v",title:"V",project:"P",status:"submitted",currency:"IQD",rate:1500,lines:[{desc:"a",qty:1,unitPrice:5}]}];
     uiConfirm=async()=>{ state.variations=[{...state.variations[0],lines:[{desc:"a",qty:1,unitPrice:9}]}]; return true; };
     await varStatus("v","approved"); const three=!W.length;
     return (one&&two&&three) || JSON.stringify([one,two,three]);
   } finally{ uiConfirm=K.uiConfirm; fbSave=K.fbSave; toast=K.toast; Object.assign(state,K.state); } })();`);
await T("a second Accept while the first is still writing does not add the quotation to the contract twice",
  `const K={uiChoose:typeof uiChoose==="function"?uiChoose:null,fbSave,toast,gen:generateRefNo,state:{...state}}, W=[];
   return (async()=>{ try{
     state.profile={role:"admin",name:"A"}; toast=()=>{}; fbSave=async(c,x)=>{ W.push(c); return "synced"; }; uiChoose=async()=>"var"; generateRefNo=()=>new Promise(r=>setTimeout(()=>r("VAR-1"),60));
     state.projects=[{id:"p",name:"P",contractValue:5000,contractCurrency:"IQD"}]; state.quotes=[{id:"q",title:"T",project:"P",client:"C",status:"sent",currency:"IQD",rate:1500,lines:[{desc:"a",qty:1,unitPrice:1000}]}];
     const one=quoAccept("q"); await new Promise(r=>setTimeout(r,10)); await Promise.all([one, quoAccept("q")]);
     return W.filter(c=>c==="variations").length===1 || JSON.stringify(W);
   } finally{ if(K.uiChoose) uiChoose=K.uiChoose; fbSave=K.fbSave; toast=K.toast; generateRefNo=K.gen; Object.assign(state,K.state); } })();`);
await T("a client's public page is refreshed without touching whether its link was revoked",
  `const K={state:{...state},fb:window.__fb,fbSave}, W=[]; 
   return (async()=>{ try{
     state.profile={role:"admin"}; state.clients=[{id:"c",name:"C",projects:["P"]}]; state.projects=[{id:"p",name:"P"}]; state.devices=[]; state.pmSchedules=[]; state.clientRequests=[];
     state.daily=[{id:"d",date:"2026-12-01",project:"P",duration:8,taskStatus:"Closed",taskCategory:"CCTV"}]; state.publicSharesMeta=[{id:"t",clientId:"c",revoked:false,projects:[]}];
     window.__fb={...(K.fb||{}),db:{},doc:(d,c,i)=>c+"/"+i,updateDoc:async(r,x)=>{W.push(["update",r,x])},setDoc:async(r,x)=>{W.push(["set",r,x])}}; fbSave=async(c,x)=>{ W.push(["set",c,x]); return "synced"; };
     await _refreshAllShares(true); const w=W[0]; return (W.length===1 && w[0]==="update" && !("revoked" in w[2]) && w[2].projects.length===1) || JSON.stringify(W).slice(0,300);
   } finally{ window.__fb=K.fb; fbSave=K.fbSave; Object.assign(state,K.state); } })();`);
await T("a phone that has not received all its records does not rewrite the clients' public pages",
  `const K={state:{...state},fb:window.__fb,fbSave,all:winAllLoaded}, W=[]; 
   return (async()=>{ try{
     state.profile={role:"admin"}; state.clients=[{id:"c",name:"C",projects:["P"]}]; state.projects=[{id:"p",name:"P"}]; state.daily=[]; state.publicSharesMeta=[{id:"t",clientId:"c",revoked:false,projects:[{name:"P",hours:222}]}];
     winAllLoaded=()=>false; fbSave=async()=>{ W.push(1); return "synced"; }; window.__fb={...(K.fb||{}),db:{},doc:()=>"",updateDoc:async()=>{W.push(1)},setDoc:async()=>{W.push(1)}};
     await _refreshAllShares(false); return W.length===0;
   } finally{ window.__fb=K.fb; fbSave=K.fbSave; winAllLoaded=K.all; Object.assign(state,K.state); } })();`);
await T("the client's public page leaves out old entries without a status, as the Board does",
  `const K={...state}; try{ state.projects=[{id:"p",name:"P"}]; state.devices=[]; state.pmSchedules=[]; state.clientRequests=[];
     state.daily=[{id:"a",date:"2026-10-01",project:"P",duration:8,taskStatus:""},{id:"b",date:"2026-10-02",project:"P",duration:8,taskStatus:"Pending",taskCategory:"CCTV"}];
     const p=_buildSharePayload({id:"c",name:"C",projects:["P"]}).projects[0]; return (p.openJobs===1 && p.workItems.length===1 && p.hours===16) || JSON.stringify(p.workItems); } finally{ Object.assign(state,K); }`);
await T("only an admin's phone loads the clients' live pages",
  `return syncSkipFor("client").includes("publicShares") && syncSkipFor("employee").includes("publicShares") && !syncSkipFor("admin").includes("publicShares");`);
await T("the month by month of a cost report covers the days of the report, not whole months",
  `const K={...state}, cr=window._cr; try{ state.settingsDocs=[{id:"currency",base:"IQD",secondary:"USD",rate:1500}]; state.projects=[{id:"p",name:"P",hourlyCost:1000,contractCurrency:"IQD",contractValue:1}];
     state.daily=[{id:"a",date:"2026-12-05",project:"P",duration:8,start:"08:00",end:"16:00"},{id:"b",date:"2026-12-25",project:"P",duration:8,start:"08:00",end:"16:00"}]; state.overtime=[]; state.travel=[]; state.expenses=[{id:"e",date:"2026-12-28",project:"P",amount:500,currency:"IQD"}]; state.expenseReports=[]; state.variations=[]; state.quotes=[];
     window._cr={project:"P",from:"2026-12-01",to:"2026-12-15",overrides:{},extra:[]}; const c=crTotals().cost, m=projectMonthly("P","2026-12-01","2026-12-15").rows.reduce((s,b)=>s+b.cost,0), all=projectMonthly("P").rows[0].cost;
     return (c===8000 && m===8000 && all===16500) || JSON.stringify([c,m,all]); } finally{ window._cr=cr; Object.assign(state,K); }`);
W("the cost report asks for the months of its own days", /projectMonthly\(p\.name, m\.from/.test(src("14-finance.js")));
await T("the P&L says when a claim was left out for want of an exchange rate",
  `const K={...state}; try{ state.settingsDocs=[{id:"currency",base:"IQD",secondary:"USD",rate:0}]; state.projects=[{id:"p",name:"P",contractValue:1000,contractCurrency:"IQD"}]; state.daily=[]; state.overtime=[]; state.travel=[]; state.expenses=[]; state.variations=[]; state.quotes=[];
     state.expenseReports=[{id:"x",status:"approved",rate:0,date:"2026-12-01",lines:[{desc:"Flight",project:"P",taxiUSD:100}]}]; return /1 line\\(s\\) of approved employee claims/.test(projectFinanceCard("P")); } finally{ Object.assign(state,K); }`);
await T("the edit forms of a quotation, an invoice, an advance and a risk show the saved name although it has left the list",
  `const K={...state}, w={q:window._quo,qv:window._quoView,i:window._inv,iv:window._invView,a:window._adv,av:window._advView,r:window._risk,rv:window._riskView}; try{ state.profile={role:"admin"}; state.projects=[{id:"p",name:"P"}]; state.clients=[{id:"c",name:"New"}];
     window._quo={...quoteBlank(),client:"Old Co",project:"Gone"}; window._quoView="edit"; const q=renderQuotes();
     window._inv={...invBlank(),client:"Old Co",project:"Gone"}; window._invView="edit"; const i=renderInvoices();
     window._adv={...advBlank(),employee:"Former Man"}; window._advView="edit"; const a=renderAdvances();
     window._risk={...riskBlank(),project:"Gone",owner:"Former Man"}; window._riskView="edit"; const r=renderRisks();
     const on=(h,n)=>h.includes("<option selected>"+n+"</option>"); return on(q,"Old Co")&&on(q,"Gone")&&on(i,"Old Co")&&on(i,"Gone")&&on(a,"Former Man")&&on(r,"Gone")&&on(r,"Former Man");
   } finally{ window._quo=w.q;window._quoView=w.qv;window._inv=w.i;window._invView=w.iv;window._adv=w.a;window._advView=w.av;window._risk=w.r;window._riskView=w.rv; Object.assign(state,K); }`);
await T("a login already linked to one client cannot be linked to a second",
  `const K={state:{...state},fbSave,toast}, W=[]; return (async()=>{ try{ state.profile={role:"admin"}; state.users=[{id:"u",name:"U",email:"u@x.co",role:"client"}]; state.clients=[{id:"c1",name:"One",linkedUserUid:"u",linkedUserEmail:"u@x.co",projects:["P"]}];
     toast=()=>{}; fbSave=async(c,x)=>{ W.push(x.name); return "synced"; }; window.clientForm={name:"Two",linkedUserUid:"u",projects:["Q"]}; await saveClient(); const none=!W.length;
     editClient("c1"); window.clientForm.notes="n"; await saveClient(); return (none && W.join()==="One") || JSON.stringify(W); } finally{ fbSave=K.fbSave; toast=K.toast; window.clientForm=null; Object.assign(state,K.state); } })();`);
await T("a deleted project still on a client has a box to untick, and ticking does not draw the screen again",
  `const K={state:{...state},render}; let n=0; try{ state.profile={role:"admin"}; state.users=[]; state.projects=[{id:"p",name:"P"}]; state.clients=[]; state.daily=[]; window.clientForm={name:"C",projects:["P","Gone"]};
     const h=renderClients(); render=()=>{n++}; toggleClientProject("Gone"); return (/Gone[\\s\\S]{0,80}no longer in Projects/.test(h) && n===0 && window.clientForm.projects.join()==="P") || String(n); } finally{ render=K.render; window.clientForm=null; Object.assign(state,K.state); }`);
await T("a client given a new name keeps its invoices and quotations on its page",
  `const K={...state}; try{ state.profile={role:"admin"}; state.projects=[]; state.clientRequests=[]; state.clients=[{id:"c1",name:"New name",projects:[]}]; state.quotes=[{id:"q",title:"Offer",client:"Old name",clientId:"c1",date:"2026-12-01"}];
     state.invoices=[{id:"i",ref:"INV-9",client:"Old name",clientId:"c1",currency:"IQD",status:"issued",date:"2026-12-01",lines:[{qty:1,unitPrice:5000}],payments:[]}]; const h=profileClient("New name"); return h.includes("INV-9") && h.includes("Offer"); } finally{ Object.assign(state,K); }`);
await T("settling a claim asks only about money of the advance that is still held",
  `const K={state:{...state},fbSave,toast,uiChoose}, W=[]; let asked=0; return (async()=>{ try{ state.profile={role:"admin",name:"A"}; toast=()=>{}; fbSave=async(c,x)=>{ W.push(x); return "synced"; }; uiChoose=async()=>{ asked++; return "back"; }; state.users=[]; state.notifications=[];
     state.advances=[{id:"a",employee:"E",usd:500,iqd:0,date:"2026-12-01"},{id:"b",employee:"F",usd:400,iqd:0,date:"2026-12-01"}];
     state.expenseReports=[{id:"x1",employee:"E",status:"approved",lines:[{desc:"h",otherUSD:300}],advanceIds:[{id:"a",usd:500,iqd:0}]},{id:"x2",employee:"E",status:"approved",lines:[{desc:"h",otherUSD:200}],advanceIds:[{id:"a",usd:200,iqd:0}]},{id:"x3",employee:"F",status:"approved",lines:[{desc:"h",otherUSD:100}],advanceIds:[{id:"b",usd:400,iqd:0}]}];
     await exrStatus("x1","paid"); const first=asked===0 && W.length===1 && !W[0].returnedUSD; await exrStatus("x3","paid"); return (first && asked===1 && W[1].returnedUSD===300) || JSON.stringify([asked,W.map(x=>x.returnedUSD)]);
   } finally{ fbSave=K.fbSave; toast=K.toast; uiChoose=K.uiChoose; Object.assign(state,K.state); } })();`);
await T("the advances register can be narrowed to someone who has left and still holds an advance",
  `const K={...state}; try{ state.profile={role:"admin"}; state.users=[]; state.nametagEmployees=[]; state.expenseReports=[]; state.advances=[{id:"a",employee:"Former Man",usd:0,iqd:50000,date:"2026-12-01"}]; return /<option [^>]*>Former Man<\\/option>/.test(renderAdvancesRegister()); } finally{ Object.assign(state,K); }`);
W("a quotation or an invoice without an exchange rate does not speak of one", /Prices are stated in \$\{[^}]*\}\$\{num\(q\.rate\)\?/.test(src("14-finance.js")) && /Amounts are stated in \$\{[^}]*\}\$\{num\(v\.rate\)\?/.test(src("15-invoicing.js")), "the sentence is printed always");
await T("a declined quotation and a rejected variation can be opened again",
  `const K={...state}, w=[window._quoView,window._varView]; try{ state.profile={role:"admin"}; window._quoView="list"; window._varView="list"; state.clients=[]; state.projects=[];
     state.quotes=[{id:"q",title:"T",status:"declined",lines:[]}]; state.variations=[{id:"v",title:"V",status:"rejected",lines:[]}];
     return renderQuotes().includes("quoStatus('q','draft')") && renderVariations().includes("varStatus('v','draft')"); } finally{ [window._quoView,window._varView]=w; Object.assign(state,K); }`);
}

head("v347 · FIELD WORK, GPS, MONEY");
{
// r7 · v347 — tasks, requests, integrations, settings, field operations, vehicles
await T("A request still called \"new\" waits for its first answer when the company has its own status list", `
  const keep = [state.requestStatuses, state.clientRequests, state.tasks, state.projects, state.settingsDocs];
  try{
    state.settingsDocs = []; state.projects = []; state.tasks = [];
    state.requestStatuses = [{name:"Open",order:0},{name:"Working",order:1},{name:"Closed",order:2}];
    const at = new Date(Date.now() - 50*36e5).toISOString();
    const old = slaEval({id:"r",status:"new",createdAt:at}), cap = slaEval({id:"r",status:"New",createdAt:at}), mv = slaEval({id:"r",status:"Working",respondedAt:at,createdAt:at});
    return (old.response.done === false && old.level === "breached" && cap.response.done === false && mv.response.done === true) || JSON.stringify([old.response, cap.response, mv.response]);
  }finally{ [state.requestStatuses, state.clientRequests, state.tasks, state.projects, state.settingsDocs] = keep; }`);
await T("Moving a \"new\" request by hand or by a visit records the time of the answer", `
  const keep = [state.requestStatuses, state.clientRequests, state.profile, window.__fb], sent = [];
  state.requestStatuses = [{name:"Open",order:0},{name:"Working",order:1},{name:"Closed",order:2}];
  state.profile = {uid:"u", role:"admin", name:"A"};
  state.clientRequests = [{id:"r1",status:"new",createdAt:"2026-12-01T06:00:00.000Z"},{id:"r2",status:"new",createdAt:"2026-12-01T06:00:00.000Z"}];
  window.__fb = {db:{}, doc:(d,c,i)=>c+"/"+i, updateDoc:async(p,x)=>{ sent.push([p,x]); }, setDoc:async(p,x)=>{ sent.push([p,x]); }};
  const v = {date:"2026-12-01",start:"10:00",end:"11:00",taskStatus:"In Progress"};
  return (async()=>{ try{
    await updateRequestStatus("r1","Working"); await reqSyncFromVisits("r2", v, v);
    const a = sent.find(x=>x[0]==="clientRequests/r1"), b = sent.find(x=>x[0]==="clientRequests/r2");
    return !!(a && a[1].respondedAt && b && b[1].status === "Working" && b[1].respondedAt) || JSON.stringify(sent);
  }finally{ [state.requestStatuses, state.clientRequests, state.profile, window.__fb] = keep; } })();`);
await T("Deleting a finished task leaves the SLA answer of its request as it was", `
  const keep = [state.clientRequests, state.tasks, state.profile, state.users, state.projects, state.settingsDocs, window.__fb, uiConfirm];
  state.settingsDocs = []; state.projects = []; state.users = []; state.profile = {uid:"adm", role:"admin"};
  state.clientRequests = [{id:"rq",status:"completed",createdAt:"2026-12-10T06:00:00.000Z",respondedAt:"2026-12-12T18:00:00.000Z",completedAt:"2026-12-12T20:00:00.000Z"}];
  state.tasks = [{id:"tk",requestId:"rq",title:"x",status:"done",assignedToUid:"adm",assignedByUid:"adm",createdAt:"2026-12-10T07:00:00.000Z"}];
  const before = slaEval(state.clientRequests[0]).level;
  window.__fb = {db:{}, doc:(d,c,i)=>c+"/"+i, getDoc:async()=>({exists:()=>false}), setDoc:async()=>{},
    updateDoc:async(p,x)=>{ if(p==="clientRequests/rq") Object.assign(state.clientRequests[0], x); }, deleteDoc:async p=>{ if(p==="tasks/tk") state.tasks = []; }};
  uiConfirm = async()=>true;
  return (async()=>{ try{ await deleteTask("tk"); return (before === "met" && state.tasks.length === 0 && slaEval(state.clientRequests[0]).level === "met") || before + " → " + slaEval(state.clientRequests[0]).level; }
  finally{ [state.clientRequests, state.tasks, state.profile, state.users, state.projects, state.settingsDocs, window.__fb, uiConfirm] = keep; } })();`);
await T("A task is offered to nobody who has left the company", `
  const keep = [state.users, state.nametagEmployees];
  try{ state.users = [{id:"a",role:"employee",employeeName:"Old Hand",name:"Old Hand"},{id:"b",role:"employee",employeeName:"New Hand",name:"New Hand"}];
    state.nametagEmployees = [{id:"n",name:"Old Hand",leftOn:"2020-01-31"}];
    const l = _empDirectory().map(x=>x.name).join(); return l === "New Hand" || l; }
  finally{ [state.users, state.nametagEmployees] = keep; }`);
await T("The visits of a task are the same with the index: by task, and by its request for the person it was given to", `
  const keep = state.daily;
  try{ state.daily = [{id:1,taskId:"t"},{id:2,requestId:"q",employee:"N"},{id:3,requestId:"q",employee:"M"},{id:4,taskId:"t",requestId:"q",employee:"N"},{id:5,taskId:"u"}];
    const a = taskVisits({id:"t",requestId:"q",assignedTo:"N"}).map(x=>x.id).sort().join(), b = taskVisits({id:"u"}).map(x=>x.id).join();
    return (a === "1,2,4" && b === "5" && typeof _visitIdx === "function") || a + " / " + b; }
  finally{ state.daily = keep; }`);
await T("The WhatsApp and e-mail text of a client's request names a client, not an employee", `
  const keep = [state.waSettings, state.emailSettings];
  try{ state.waSettings = {enabledFields:["employee","location"]}; state.emailSettings = {enabledFields:["employee","location"]};
    const r = {client:"Asiacell", site:"Tower A › Lobby"}, w = buildWaMessage(r), e = buildEmailBody(r);
    return (w.includes("Client: Asiacell") && w.includes("Site: Tower A › Lobby") && e.includes("Client: Asiacell") && !/Employee/.test(w + e)) || w + "|" + e; }
  finally{ [state.waSettings, state.emailSettings] = keep; }`);
W("The share buttons of a request send its client and place", (src("09-tasks-requests.js").match(/JSON\.stringify\(\{client:r\.clientName,site:/g)||[]).length === 2, "still employee:r.clientName");
await T("A WhatsApp number written +964 0770… opens the right chat", `
  const f = typeof waPhone === "function" ? waPhone : v => v;
  const l = ["+964 0770 123 4567","00964 770 123 4567","0770 123 4567","٠٧٧٠١٢٣٤٥٦٧","9647701234567"].map(f);
  return l.every(x => x === "9647701234567") && f("+44 20 7946 0958") === "442079460958" || l.join();`);
await T("A WhatsApp group link is taken out of the sentence it was shared in", `
  if(typeof waGroupLink !== "function") return "no waGroupLink";
  const a = waGroupLink("Open this link to join my group: https://chat.whatsapp.com/AbC123xyz"), b = waGroupLink("chat.whatsapp.com/AbC123xyz");
  return (a === "https://chat.whatsapp.com/AbC123xyz" && b === a && waGroupLink("hello") === "") || a + " " + b;`);
await T("A second tap does not send the summary or a shared e-mail twice", `
  return [sendScheduledReportsNow, sendEmailToAll, sendEmailToOne, sendTestEmail].every(f => f._oneSave === true) || "not guarded";`);
await T("\"All staff\" mails managers too, and nobody who has left", `
  const keep = [state.users, state.nametagEmployees, state.emailContacts, state.emailSettings];
  try{ state.emailContacts = []; state.emailSettings = {includeEmployees:true};
    state.users = [{id:"m",role:"manager",name:"Boss",email:"boss@x.co"},{id:"o",role:"employee",name:"Old Hand",employeeName:"Old Hand",email:"old@x.co"},{id:"e",role:"employee",name:"E",employeeName:"E",email:"e@x.co"}];
    state.nametagEmployees = [{id:"n",name:"Old Hand",leftOn:"2020-01-31"}];
    const l = resolveEmailRecipients().map(x=>x.email).sort().join(); return l === "boss@x.co,e@x.co" || l; }
  finally{ [state.users, state.nametagEmployees, state.emailContacts, state.emailSettings] = keep; }`);
await T("The Recycle Bin names a deleted expense, vehicle and piece of vehicle work", `
  const t = [{origCol:"expenses",origId:"x1",data:{date:"2026-12-01",desc:"Taxi to Duhok"}},{origCol:"vehicles",origId:"x2",data:{plate:"21 A 777"}},{origCol:"vehicleJobs",origId:"x3",data:{date:"2026-12-01",jobType:"Brake service"}},{origCol:"daily",origId:"x4",data:{date:"2026-12-01",employee:"N"}}].map(_trTitle);
  return (t[0] === "Taxi to Duhok · 2026-12-01" && t[1] === "21 A 777" && /^Brake service/.test(t[2]) && t[3] === "N · 2026-12-01") || t.join(" | ");`);
await T("The report log and the counters are not called empty without a connection", `
  if(typeof _emDocs !== "function") return "reads the phone's copy";
  const keep = [window.__fb, isOffline];
  return (async()=>{ let a = "", b = "";
    try{ window.__fb = {db:{}, collection:()=>1, getDocs:async()=>({docs:[], metadata:{fromCache:true}, forEach(){}})};
      isOffline = () => true;  try{ await _emDocs("reportLog"); }catch(e){ a = e.message; }
      isOffline = () => false; try{ await _emDocs("reportLog"); }catch(e){ b = e.message; }
      return (/internet/.test(a) && /server/.test(b)) || a + "|" + b; }
    finally{ [window.__fb, isOffline] = keep; } })();`);
W("Words typed and sections opened on the screen survive a redraw caused by another phone",
  /_dataPaint/.test(src("01-core.js")) && /snap\.typed = Array\.from\(_typedEls\)/.test(src("01-core.js")) && /requestAnimationFrame\(\(\)=>\{ _renderQueued=false; _paintData\(\); \}\)/.test(src("01-core.js")), "scheduleRender rebuilds without them");
W("The report log stays open when the screen is drawn again", /_emBoxHTML\("reportLogBox"\)/.test(src("11-settings.js")), "drawn closed each time");
W("A filled-in period goes with Save schedule", /schedSave = async[\s\S]{0,700}schedDraftAddPeriod\(\)/.test(src("11-settings.js")), "left out");
W("Arabic digits go into type=number boxes as 0-9", /addEventListener\("beforeinput"/.test(src("01-core.js")), "dropped by the browser");
await T("An entry is measured from the site of its own area, and a day at two sites from the nearer one", `
  const keep = state.projects;
  try{ state.projects = [{id:"p",name:"P",areas:[{name:"Tower A",sites:[{name:"Server Room",lat:36.19,lng:44.01}]},{name:"Tower B",sites:[{name:"Server Room",lat:36.21,lng:44.03},{name:"Roof",lat:36.21,lng:44.03},{name:"Yard"}]}]}];
    const e = {project:"P",area:"Tower B",areas:["Tower B"],gpsLat:36.21,gpsLng:44.03}, g = s => geoCheck({...e, site:s.join(", "), sites:s}).state;
    const l = [g(["Server Room"]), g(["Server Room","Roof"]), g(["Yard"]), geoCheck({project:"P",site:"Tower A › Server Room",gpsLat:36.19,gpsLng:44.01}).state, geoCheck({project:"P",site:"Roof",gpsLat:36.19,gpsLng:44.01}).state];
    return l.join() === "inside,inside,no-fence,inside,outside" || l.join(); }
  finally{ state.projects = keep; }`);
await T("A CSV date that is no day is refused", `
  const l = ["2026-13-05","31/02/2026","2026-02-30","2026-25-12"].map(csvNormDate), ok = csvNormDate("2026-2-5"), eu = csvNormDate("25/12/2026"), us = csvNormDate("12/25/2026");
  return (l.every(x => !x.ok) && ok.value === "2026-02-05" && eu.value === "2026-12-25" && !us.ok && csvNormDate("٢٠٢٦-١٢-٢٥").value === "2026-12-25") || JSON.stringify([l, ok, eu, us]);`);
await T("A CSV price of 12,50 is twelve and a half", `
  return (csvNormNum("12,50").value === 12.5 && csvNormNum("12,500").value === 12500 && csvNormNum("1,250,000").value === 1250000) || JSON.stringify([csvNormNum("12,50"), csvNormNum("12,500")]);`);
await T("Exact CSV headings are matched before similar ones", `
  const m = csvAutoMap(["Project code","Device name","Project","Device"], "devices"); return (m[2] === "project" && m[1] === "deviceName" && !m[0] && !m[3]) || JSON.stringify(m);`);
await T("A CSV status keeps the app's spelling", `
  const keep = [state.projects, state.devices, window._csv];
  try{ state.projects = [{id:"p",name:"P"}]; state.devices = [];
    window._csv = {target:"devices", rows:[["Device name","Project","Status"],["Cam","P","under repair"]], header:[], map:{0:"deviceName",1:"project",2:"status"}};
    const s = csvDryRun().ok[0].rec.status; return s === "Under Repair" || s; }
  finally{ [state.projects, state.devices, window._csv] = keep; }`);
await T("The week board: one line per person, no one who left, a project's share of the hours, no paused schedule", `
  const keep = [state.users, state.nametagEmployees, state.daily, state.tasks, state.leaves, state.pmSchedules, state.settingsDocs, state.profile, window._dsp];
  try{ state.profile = {uid:"a",role:"admin"}; state.tasks = []; state.leaves = []; state.settingsDocs = [];
    window._dsp = {weekStart:"2026-12-20", project:"P", cell:null};
    state.users = [{id:"1",role:"employee",name:"William",employeeName:"Karwan"},{id:"2",role:"employee",name:"Old",employeeName:"Old"}];
    state.nametagEmployees = [{id:"n",name:"Old",leftOn:"2020-01-31"}];
    state.daily = [{id:"d",employee:"Karwan",date:"2026-12-22",project:"P, Q",projects:["P","Q"],projectAlloc:{P:2,Q:6},duration:8}];
    state.pmSchedules = [{id:"s1",title:"Off",project:"P",startDate:"2026-12-22",active:false},{id:"s2",title:"On",project:"P",startDate:"2026-12-22"}];
    const p = dspPeople().join(), L = dspLoad(), h = L.cells["Karwan|2026-12-22"].logged[0].duration, m = L.pmDue.map(x=>x.title).join();
    return (p === "Karwan" && h === 2 && m === "On") || [p,h,m].join(" / "); }
  finally{ [state.users, state.nametagEmployees, state.daily, state.tasks, state.leaves, state.pmSchedules, state.settingsDocs, state.profile, window._dsp] = keep; }`);
await T("A price another admin changed stays when the stock of the part is corrected", `
  const keep = [state.parts, state.profile, window._partForm, window._partEdit, fbSave]; let out = null;
  state.profile = {uid:"a",role:"admin"}; state.parts = [{id:"p1",code:"C6",name:"Cable",unit:"m",unitCost:250,stock:10}];
  return (async()=>{ try{ fbSave = async (c, x) => { out = x; return "synced"; };
      partEditStart("p1"); state.parts = [{id:"p1",code:"C6",name:"Cable",unit:"m",unitCost:300,stock:10}]; partSet("stock","8"); await partSave();
      return (out && out.unitCost === 300 && out.stock === 8) || JSON.stringify(out); }
    finally{ [state.parts, state.profile, window._partForm, window._partEdit, fbSave] = keep; } })();`);
await T("In vehicle work 3,5 is three and a half and 85,000 is eighty-five thousand", `
  const l = [vehNum("3,5"), vehNum("12,50"), vehNum("85,000"), vehNum("1,250,000"), vehNum("٨٥٠٠٠"), vehJobCost({parts:[{name:"Oil",qty:"3,5",unitPrice:"10"}]}).usd];
  return l.join() === "3.5,12.5,85000,1250000,85000,35" || l.join();`);
await T("Work recorded on another vehicle after an edit does not come back to the first one's page", `
  const keep = [state.vehicles, state.vehicleJobs, window._vehFocus, window._vehView, fbSave, state.profile]; state.profile = {uid:"a",role:"admin",name:"A"};
  return (async()=>{ try{ fbSave = async () => "synced"; state.vehicleJobs = [];
      state.vehicles = [{id:"a",name:"A",odometer:"80000"},{id:"b",name:"B",odometer:"40000"}];
      vehOpenJobs("a"); vehEdit("a"); await vehSave(); vehJobNew("b"); window._vehJob.jobType = "Brake service"; await vehJobSave();
      return (window._vehView === "list" && !window._vehFocus) || window._vehView + " " + window._vehFocus; }
    finally{ [state.vehicles, state.vehicleJobs, window._vehFocus, window._vehView, fbSave, state.profile] = keep; } })();`);
await T("An odometer of 85,000 on a job reaches the vehicle as a plain number, and deleting the job takes it back", `
  const keep = [state.vehicles, state.vehicleJobs, window._vehFocus, window._vehView, fbSave, fbDelete, window.confirm, state.profile]; state.profile = {uid:"a",role:"admin",name:"A"};
  return (async()=>{ try{ state.vehicleJobs = [{id:"j0",vehicleId:"b",date:"2026-11-01",jobType:"Oil & filter change",odometer:"39000",parts:[]}];
      state.vehicles = [{id:"b",name:"B",odometer:"40000",odometerDate:"2026-12-01",oilLastKm:"39000",oilLastDate:"2026-11-01"}];
      fbSave = async (c, x) => { const id = x.id || "j1", l = state[c]; const i = l.findIndex(y => y.id === id); if(i < 0) l.push({...x, id}); else l[i] = {...x, id}; return "synced"; };
      fbDelete = async (c, id) => { state[c] = state[c].filter(y => y.id !== id); return "synced"; }; window.confirm = () => true;
      vehJobNew("b"); Object.assign(window._vehJob, {date:"2026-12-20", jobType:"Oil & filter change", odometer:"85,000"}); await vehJobSave();
      const a = {...state.vehicles[0]}; await vehJobDelete("j1"); const b = state.vehicles[0];
      return (a.odometer === "85000" && a.oilLastKm === "85000" && b.oilLastKm === "39000" && b.oilLastDate === "2026-11-01" && b.odometer === "39000") || JSON.stringify([a, b]); }
    finally{ [state.vehicles, state.vehicleJobs, window._vehFocus, window._vehView, fbSave, fbDelete, window.confirm, state.profile] = keep; } })();`);
await T("Someone on leave all week is not counted as idle on the week board", `
  const keep = [state.users, state.nametagEmployees, state.daily, state.tasks, state.leaves, state.pmSchedules, state.settingsDocs, state.profile, window._dsp];
  try{ state.profile = {uid:"a",role:"admin"}; state.tasks = []; state.daily = []; state.pmSchedules = []; state.settingsDocs = []; state.nametagEmployees = [];
    window._dsp = {weekStart:"2026-12-20", project:"", cell:null};
    state.users = [{id:"1",role:"employee",employeeName:"Away"},{id:"2",role:"employee",employeeName:"Free"}];
    state.leaves = [{id:"l",employee:"Away",from:"2026-12-20",to:"2026-12-24",type:"annual"}];
    const m = /font-weight:700;color:var\\(--t03308B,#03308B\\)">(\\d+)<\\/div>\\s*<div[^>]*>Idle all week/.exec(renderDispatch()); return (m && m[1] === "1") || (m ? m[1] : "tile not found"); }
  finally{ [state.users, state.nametagEmployees, state.daily, state.tasks, state.leaves, state.pmSchedules, state.settingsDocs, state.profile, window._dsp] = keep; }`);
W("A client is not offered an area that was switched off", /proj\.areas\|\|\[\]\)\.filter\(a=>a\.active!==false\)/.test(src("09-tasks-requests.js")), "all areas offered");
W("The photo marker counts its marks as they are drawn", /getElementById\("annoCount"\)/.test(src("13-fieldops.js")), "stays at 0");
}

head("v347 · PERIOD REPORTS, EVALUATIONS, UPDATE");
{
await T("Force update with no connection deletes nothing: the app still opens afterwards", `
  const N = navigator, was = Object.getOwnPropertyDescriptor(N, "onLine"); let gone = 0; const c0 = globalThis.caches, u0 = uiConfirm;
  Object.defineProperty(N, "onLine", {value:false, configurable:true, writable:true});
  globalThis.caches = {keys:async()=>["ejaftech-v346"], delete:async()=>{ gone++; return true; }};
  uiConfirm = async()=>true;
  return Promise.race([window.forceUpdate(), new Promise(r=>setTimeout(r,300))]).then(()=>new Promise(r=>setTimeout(r,100))).then(()=>{
    globalThis.caches = c0; uiConfirm = u0; if(was) Object.defineProperty(N, "onLine", was); else delete N.onLine;
    return gone === 0 || "caches deleted: " + gone; });`);
await T("a figure in a report typed 45,5 or 45% is read as it was meant, and a million keeps its commas", `
  const keep = window._pprSystems; window._pprSystems = [{system:"CCTV", scope:"1,500,000", planned:"45,5", actual:"40%"}];
  try{ const p = _pprProgress(); return (Math.abs(p.planned - 45.5) < 1e-9 && Math.abs(p.actual - 40) < 1e-9) || JSON.stringify(p); } finally { window._pprSystems = keep; }`);
await T("an earned value of 0 that was typed gives SPI 0.00, a blank one gives none", `
  const keep = window._prj; const ev = v => { window._prj = {plannedValue:"10,000", earnedValue:v, actualCost:"500"}; return _prjEV(); };
  try{ const a = ev("0"), b = ev(""); return (a.spi === 0 && a.sv === -10000 && b.spi === null) || JSON.stringify([a, b]); } finally { window._prj = keep; }`);
await T("the weekly variance on screen is rounded", `
  const el = {className:"", textContent:""}, g = document.getElementById, keep = window._pr; document.getElementById = id => id === "pr_var" ? el : g.call(document, id);
  window._pr = {plannedPct:"45.3", actualPct:"40.1"};
  try{ prVarCalc(); return el.textContent === "-5.2%" || el.textContent; } finally { document.getElementById = g; window._pr = keep; }`);
await T("opening a saved report over a half-written one asks first, and keeps the form on Cancel", `
  const S0 = state.savedReports, u0 = uiConfirm, p0 = window._ppr, r0 = render; let asked = 0; render = () => {};
  state.savedReports = [{id:"zz1", kind:"ppr", title:"A", savedAt:"1", state:{_ppr:{client:"Old"}}}];
  uiConfirm = async () => { asked++; return false; };
  try{ srNewReport("ppr"); srSaveBar("ppr"); } catch(e){}
  window._ppr.client = "Typed";
  return Promise.resolve(srOpenReport("zz1")).then(() => new Promise(r => setTimeout(r, 30))).then(() => {
    const ok = asked === 1 && window._ppr.client === "Typed"; state.savedReports = S0; uiConfirm = u0; render = r0; window._ppr = p0; window._srEditId = null; try{ srNewReport("ppr"); }catch(e){}
    return ok || JSON.stringify([asked, window._ppr.client]); });`);
await T("a dossier for one month lists the requests of that month", `
  const h0 = window._hd, c0 = state.clientRequests, p0 = state.projects;
  window._hd = {project:"P", from:"2026-12-01", to:"2026-12-31"}; state.projects = [{name:"P"}];
  state.clientRequests = [{id:"1", project:"P", title:"in", createdAt:"2026-12-05T08:00:00.000Z"}, {id:"2", project:"P", title:"old", createdAt:"2025-02-05T08:00:00.000Z"}];
  try{ const D = hdCollect(); return (D.requests.length === 1 && D.requests[0].title === "in" && (!D.sla || D.sla.measured === 1)) || JSON.stringify([D.requests.length, D.sla]); }
  finally { window._hd = h0; state.clientRequests = c0; state.projects = p0; }`);
await T("a cylinder with only a weight or a pressure is printed, and the manufacturing date too", `
  const k = window._fmCyls; window._fmCyls = [{serial:"C1", gross:"140", tare:"60", mfg:"2018-05-01", result:"Refilled"}, {tare:"10", press:"20", result:"Refilled"}];
  try{ const h = _fmCylsTable(); return ((h.match(/<tr>/g) || []).length === 3 && /May 18/.test(h)) || h.slice(0, 300); } finally { window._fmCyls = k; }`);
W("a project name with two spaces is chosen as it is in the PM, incident, FM-200 and dossier lists", ["window._pmRptProj", "window._incRptProj", "window._pmRptSys===s.name", "window._incRptSys", "m.client===n", "m.project===p"].every(x => src("12-exports.js").split("\n").some(l => l.includes('<option value="${escapeHtml(') && l.includes(x))), "option without value");
W("choosing another project in the PM report asks about the text and photos of the last one", /pmRptPickProject\(this\.value\)/.test(src("12-exports.js")) && /_rptLeftOver\(was, v, what\)/.test(src("12-exports.js")), "no question");
W("Save waits for photos still being prepared, and does not empty what was typed meanwhile", /await _srPhotosReady\(\);\s*\n\s*let editing/.test(src("12-exports.js")) && /typed on while it was saving/.test(src("12-exports.js")), "no wait");
W("two people with one saved report: the second save asks", /const c = await _srClash\(editing\)/.test(src("12-exports.js")), "no question");
await T("ticking a development action writes the plan alone, not the whole evaluation", `
  const F = window.__fb, u0 = F && F.updateDoc, s0 = F && F.setDoc, L0 = state.evaluations, p0 = state.profile, r0 = render, o0 = window._evOpen; let up = null, set = 0; render = () => {};
  window.__fb = Object.assign({}, F, {db:{}, doc:(d, c, i) => ({c, i}), updateDoc:async (r, v) => { up = v; }, setDoc:async () => { set++; }});
  state.profile = {uid:"h", name:"H", employeeName:"H", role:"hr"};
  state.evaluations = [{id:"e1", employee:"N", evaluator:"L", status:"approved", updatedAt:"1", plan:[{id:"p", need:"x", done:false}], comp:{}, comps:[], goals:[]}];
  window._evOpen = "e1"; window._evForm = null;
  return Promise.resolve(evPlanDone(0)).then(() => { const ok = set === 0 && up && up.plan[0].done === true && !("status" in up);
    window.__fb = F; state.evaluations = L0; state.profile = p0; render = r0; window._evOpen = o0; window._evForm = null; return ok || JSON.stringify([set, up]); });`);
await T("in the morning today is not a missing working day in an evaluation", `
  const d0 = state.daily, l0 = state.leaves, y0 = dayTypeOf, t = today(); dayTypeOf = () => ({type:"work", name:""});
  state.daily = []; for(let i = 1; i < 12; i++) state.daily.push({id:"z" + i, employee:"Zed", date:_dateAdd(t, -i), duration:8}); state.leaves = [];
  try{ const r = evKpis({employee:"Zed", from:_dateAdd(t, -11), to:t, kpis:["logging"]}, true).logging; return r.pct === 100 || JSON.stringify(r); } finally { state.daily = d0; state.leaves = l0; dayTypeOf = y0; }`);
await T("a task given at 01:00 in Iraq on the 1st counts in that month's evaluation", `return _evIn("2026-12-31T22:30:00.000Z", "2027-01-01", "2027-01-31") === true && _evIn("2026-12-31T22:30:00.000Z", "2026-12-01", "2026-12-31") === false;`);
await T("the evaluations listed follow the employees chosen in the HR report", `
  const L0 = state.evaluations, p0 = state.profile, g0 = state.globalEmployeeFilter, u0 = state.users; const t = today();
  state.profile = {uid:"h", name:"H", role:"hr"}; state.users = [{id:"1", employeeName:"A", name:"A", isTrackedEmployee:true}, {id:"2", employeeName:"B", name:"B", isTrackedEmployee:true}];
  state.evaluations = ["A", "B"].map(n => ({id:n, employee:n, evaluator:"H2", status:"approved", from:"2000-01-01", to:"2099-12-31", comps:[], comp:{}, goals:[], score:{total:3}}));
  try{ state.globalEmployeeFilter = []; const a = evPeriodData().list.length; state.globalEmployeeFilter = ["B"]; const b = evPeriodData(); return (a === 2 && b.list.length === 1 && b.list[0].employee === "B") || JSON.stringify([a, b.list.length]); }
  finally { state.evaluations = L0; state.profile = p0; state.globalEmployeeFilter = g0; state.users = u0; }`);
W("an evaluation is not submitted on the last 120 days of a longer period", /winAllLoaded\(\) && String\(f\.from\) < winCutoff\(\)/.test(src("26-evaluations.js")), "no test before the KPIs are frozen");
await T("Excel cells in a guide read as in Excel: hours past a day, fractions, leading zeros, units, accounting, thousands", `
  const f = (v, c) => _trgFmtNum(v, c), A = '_(* #,##0.00_);_(* \\\\(#,##0.00\\\\);_(* "-"??_);_(@_)';
  const got = [f(1.5, "[h]:mm"), f(1.25, "# ?/?"), f(125, "00000"), f(5, '0 "days"'), f(0, A), f(-1234.5, A), f(1500000, '0.0,,"M"'), f(0, '0;-0;"none"'), f(2.5, 'General" m"'), f(-5, '"$"#,##0'), f(1234.5, "#,##0.00"), f(46379, "dd/mm/yyyy")].join(" | ");
  return got === "36:00 | 1 1/4 | 00125 | 5 days | - | (1,234.50) | 1.5M | none | 2.5 m | -$5 | 1,234.50 | 23/12/2026" || got;`);
const r8_xl = (rows, cols, merge, styles) => { ctx.__p = {workbook:`<workbook><sheets><sheet name="S" r:id="r1"/></sheets></workbook>`, workbookRels:`<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/></Relationships>`, sharedStrings:"", styles:styles || "", theme:"",
  sheets:{"xl/worksheets/sheet1.xml":`<worksheet>${cols || ""}<sheetData>${rows}</sheetData>${merge ? `<mergeCells>${merge.map(m => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : ""}</worksheet>`}}; };
const r8_c = (r, v) => `<c r="${r}" t="inlineStr"><is><t>${v}</t></is></c>`;
r8_xl(`<row r="1">${r8_c("A1", "Title")}${r8_c("D1", "X")}</row><row r="2">${r8_c("A2", "T")}${r8_c("C2", "1")}${r8_c("D2", "2")}</row><row r="3" hidden="1">${r8_c("C3", "h")}</row><row r="4">${r8_c("A4", "next")}${r8_c("C4", "3")}${r8_c("D4", "4")}</row>`, `<cols><col min="2" max="2" hidden="1"/></cols>`, ["A1:C1", "A2:A3"]);
await T("a merged cell over a hidden column or row does not push the others aside", `const h = trgXlsxHtml(__p)[0].html.replace(/ style="[^"]*"/g, ""); return (/<tr><td colspan="2">Title<\\/td><td>X<\\/td><\\/tr><tr><td>T<\\/td>/.test(h) && !/rowspan/.test(h)) || h;`);
r8_xl(`<row r="1"><c r="A1" s="0"><v>1234567.5</v></c></row>`, "", null, `<styleSheet><cellXfs><xf numFmtId="43"/></cellXfs></styleSheet>`);
await T("Excel's comma style keeps its commas in a guide", `const h = trgXlsxHtml(__p)[0].html; return /1,234,567\\.50/.test(h) || h.replace(/<[^>]+>/g, "");`);
await T("a CSV separated by ; has its columns, and says when rows are left out", `const a = trgCsvHtml("n;q\\nCam;4"), b = trgCsvHtml(Array.from({length:450}, (_, i) => i + ",1").join("\\n")); return (a.split("<td").length === 5 && /first 400 rows/.test(b)) || a.replace(/ style="[^"]*"/g, "");`);
await T("the words of a Word text box are in the guide", `const p = t => "<w:p><w:r><w:t>" + t + "</w:t></w:r></w:p>";
  const h = trgDocxHtml({document:"<w:document><w:body><w:p><w:r><mc:AlternateContent><mc:Choice><w:drawing><wps:txbx><w:txbxContent>" + p("In the box") + "</w:txbxContent></wps:txbx></w:drawing></mc:Choice><mc:Fallback><w:pict><v:textbox><w:txbxContent>" + p("In the box") + "</w:txbxContent></v:textbox></w:pict></mc:Fallback></mc:AlternateContent></w:r></w:p></w:body></w:document>"});
  return h.split("In the box").length === 2 || h;`);
W("a guide opened without all its pages is not saved over the whole one", /open && m\._short\) return toast/.test(src("20-refguide.js")) && /if\(broken\) window\._trg\._short = true/.test(src("20-refguide.js")), "saved as it is");
W("a sheet wider than the page is fitted to it on paper", /_trgFitSheets\(_trgSanitize\(s\.html\)\)/.test(src("20-refguide.js")), "cut at the margin");
}

head("v347 · PRINTED REPORTS AND QHSE RECORDS");
{
const r9_QH = `const keepQ = state.qhse, keepV = window._qh, keepP = window._qhPack; const R0 = {site:"", date:"2026-12-20", status:"submitted", f:{}, rows:{}, photos:[], files:[], sigs:{}, upd:"1"};
  const back = () => { state.qhse = keepQ; window._qh = keepV; window._qhPack = keepP; }; window._qh = {view:"home", kind:"", id:null, rec:null, filter:{project:"", status:"", kind:"", q:""}}; window._qhPack = {project:"", from:"", to:"", drafts:false, photos:true};
  try{ `, r9_END = ` } finally { back(); }`;
await T("the time a QHSE record was approved or signed is printed in the app's own time zone, with its own day after midnight", `const a = qhFmtDT("2026-12-22T21:40:03.562Z"), b = qhFmtDT("2026-12-23T22:15"); return /^23 Dec/.test(a) && /00:40$/.test(a) && /22:15$/.test(b) ? true : a + " | " + b;`);
await T("lighting under its least value reads Below limit, noise over its limit Over limit", r9_QH + `
  const lux = {...R0, kind:"mon", f:{param:"lux", limit:"300"}, rows:{read:[{val:"150"}, {val:"320"}]}}, db = {...R0, kind:"mon", f:{param:"noise", limit:"85"}, rows:{read:[{val:"90"}]}};
  const s = lux.rows.read.map(x => qhMonEval(x, lux)).join() + "|" + qhIssuesOf(lux).join() + "|" + qhMonEval(db.rows.read[0], db) + "|" + qhIssuesOf(db).join(); return s === "Below limit,Within limit|A reading is below the limit|Over limit|A reading is over the limit" || s;` + r9_END);
await T("Audit readiness opens the very records it counted for a project, the company-wide ones too, and a filter shows the rest again", r9_QH + `
  state.qhse = [{...R0, id:"a", kind:"erp", project:"", title:"Office plan"}, {...R0, id:"b", kind:"erp", project:"P1"}, {...R0, id:"c", kind:"erp", project:"P2"}, {...R0, id:"d", kind:"drl", project:"P1"}];
  const kr = render; render = () => {}; window._qhPack.project = "P1"; qhDashOpen("H2"); const l = qhFiltered().map(r => r.id).sort().join(); qhFilter("kind", ""); const m = qhFiltered().map(r => r.id).sort().join(); render = kr; return l === "a,b" && m === "b,d" ? true : l + " / " + m;` + r9_END);
await T("a line added to the actions or the punch list and left empty does not stop a record from being closed", r9_QH + `
  const d = qhBlank("drl"); Object.assign(d, {title:"D"}); Object.assign(d.f, {dtype:"fire", scen:"s", obs:"o"}); d.rows.acts = [{act:"a", st:"done"}, {}]; const s = qhBlank("snag"); Object.assign(s, {title:"S", project:"P1"}); s.rows.items = [{item:"a", st:"done"}, {}];
  const x = [qhCheck(d, "approved"), qhCheck(s, "approved")]; d.rows.acts[1] = {act:"open one"}; return x.join("") === "" && /Every action/.test(qhCheck(d, "approved")) ? true : x.join(" | ");` + r9_END);
await T("approving a record that somebody saved while the question was open does not take their change back", r9_QH + `
  const r = {...R0, id:"a", kind:"ncr", project:"P1", ref:"NCR-1", title:"T", f:{desc:"d", disp:"repair", corr:"c"}}; state.qhse = [r]; const k = [fbSave, uiConfirm, qhCanApprove, render, toast]; const w = []; 
  fbSave = async (c, x) => { w.push(x); return "saved"; }; qhCanApprove = () => true; render = () => {}; toast = window.toast = () => {}; uiConfirm = window.uiConfirm = async () => { state.qhse = [{...r, upd:"2", updBy:"B", f:{...r.f, corr:"new"}}]; return true; };
  const done = () => { [fbSave, uiConfirm, qhCanApprove, render, toast] = k; window.uiConfirm = k[1]; window.toast = k[4]; back(); };
  return window.qhApprove("a").then(() => { done(); return w.length === 0 || "wrote " + JSON.stringify(w[0].f); }, e => { done(); return "ERR " + e.message; });` + ` } catch(e) { back(); return e.message; }`);
W("a QHSE record waits for photos still being prepared, as for a file", /window\.qhPhotoAdd[\s\S]{0,400}window\._qhUploading = \(window\._qhUploading \|\| 0\) \+ 1/.test(src("48-qhse.js")), "qhPhotoAdd does not count");
W("the number of a QHSE record is waited for only some seconds on a weak link", /bootRace\(runTransaction\(db/.test(src("48-qhse.js")), "no time limit");
W("a QHSE form with something typed is not left for another record without a question", /window\.qhOpen = async function[\s\S]{0,700}uiConfirm/.test(src("48-qhse.js")), "no question");
W("the project lists of QHSE keep a name exactly as it is written", !/<option \$\{(rec|p)\.project === /.test(src("48-qhse.js") + src("49-qhse-pack.js")), "option without value");
W("two taps on Export register make one", /oneSaveWrap\(\["qhExportRegister"\]\)/.test(src("48-qhse.js")), "no guard");
await T("the legend of a sheet lists only what is on it: no camera coverage on the fire alarm sheet, and each cable type with the systems it serves there", `
  const d = {id:"x", upm:1, scale:-1, paper:"A3", sym:6, txt:2, items:[{id:"c", k:"cam_dome", x:0, y:0, a:0, p:{}}, {id:"n", k:"net_data", x:5, y:0, a:0, p:{}}, {id:"s", k:"fa_smoke", x:9, y:0, a:0, p:{}}], cables:[{id:"1", t:"cat6a", pts:[0,0,3,0], from:"c", to:""}, {id:"2", t:"cat6a", pts:[5,0,9,0], from:"n", to:""}], zones:[]};
  const only = s => { const v = {}; DW_SYS_ORDER.forEach(k => { v[k] = k === s; }); return dwLegendRows(d, {view:{sys:v}}).map(r => r.lb).join("|"); }, sysOf = k => dwKind(k) && dwKind(k).sys, all = dwLegendRows(d, {view:{}}).map(r => r.lb).join("|");
  const nk = Object.keys(DW_KINDS).find(k => DW_KINDS[k].sys === "net" && !DW_KINDS[k].rack), fk = Object.keys(DW_KINDS).find(k => DW_KINDS[k].sys === "fa"); d.items[1].k = nk; d.items[2].k = fk;
  const f = only("fa"), n = only("net"), a = dwLegendRows(d, {view:{}}).map(r => r.lb).join("|"), C = DW_SYS.cctv.lb, N = DW_SYS.net.lb;
  return !/Coverage/.test(f) && !/Coverage/.test(n) && n.includes(" · " + N) && !n.includes(" · " + C) && /Coverage/.test(a) && a.includes(C + ", " + N) ? true : JSON.stringify([f, n, a]);`);
W("a drawing exported without its background plan asks or says so", /could not be (read|loaded)/.test(src("29-dwg-export.js").slice(src("29-dwg-export.js").indexOf("dwExportRun = "))) && /noBg\.push|dwBgOr/.test(src("60-dwg-tools.js")) && /dwBgOr/.test(src("71-dwg-stack-out.js")), "silent");
await T("the Excel cable schedule lists the cables of a drawing with no scale, with metres only where a length was typed", `
  const k = [needLib, xlSave, window.XLSX, toast], out = {}; needLib = async () => true; toast = () => {}; XLSX = window.XLSX = {utils:{book_new:() => ({}), aoa_to_sheet:a => ({a}), book_append_sheet:(w, s, n) => { out[n] = s.a; }, encode_col:() => "A", encode_cell:() => "A1", decode_range:() => ({s:{r:0,c:0}, e:{r:0,c:0}})}}; xlSave = () => {};
  const d = {id:"x", title:"T", upm:0, items:[{id:"r", k:"dc_rack", x:0, y:0, tag:"RK-1", p:{}}, {id:"i", k:"cam_dome", x:5, y:0, tag:"C-1", p:{}}], cables:[{id:"1", t:"cat6", pts:[0,0,5,0], from:"r", to:"i", tag:"CB-1", lm:42}, {id:"2", t:"cat6", pts:[0,0,5,0], from:"r", to:"i", tag:"CB-2", vert:3}], zones:[], notes:[], revs:[]};
  const back = () => { needLib = k[0]; xlSave = k[1]; window.XLSX = k[2]; toast = k[3]; };
  return dwExcel(d, "x").then(() => { back(); const r = (out.Cables || []).slice(5); return r.length === 3 && r[1][0] === "CB-1" && r[1].includes(47) && r[2][0] === "CB-2" && r[2].slice(4).every(v => v === "") ? true : JSON.stringify(r); }, e => { back(); return "ERR " + e.message; });`);
await T("an Arabic or Kurdish line on a sheet keeps its order when it holds an English word, on paper, in the picture and on the screen", `
  const S = new DwSvg(); S.page(100, 100); S.text("جميع الكابلات Cat6A", 5, 5, {}); S.text("Cable Cat6A أ", 5, 9, {}); const o = S.out.join(""), P = new DwPdf(); P.page(100, 100); P.text("١- كابل Cat6A", 5, 5, {});
  return o.includes("\\u202Bجميع الكابلات Cat6A\\u202C") && !o.includes("\\u202BCable") && P.txi[0].s[0] === "\\u202B" && _dwTextSVG("كابل Cat6A", 0, 0, 1, 0, "l", "b").includes("\\u202B") ? true : o;`);
const r9_PER = `const kS = Object.assign({}, state), kF = [openReportPDF, toast, summary]; let cap = ""; openReportPDF = async (t, p, b) => { cap = b; }; toast = () => {}; const txt = h => h.replace(/<[^>]+>/g, " ").replace(/\\s+/g, " "), back = () => { Object.keys(state).forEach(k => { if(!(k in kS)) delete state[k]; }); Object.assign(state, kS); openReportPDF = kF[0]; toast = kF[1]; summary = kF[2]; };
  Object.assign(state, {profile:{uid:"a", role:"admin", name:"A", employeeName:"Nawar", email:"a@x"}, departments:[{name:"Security"}], projects:[], incidents:[], pmSchedules:[], employees:["Nawar"], reportFilter:{from:"2026-12-01", to:"2026-12-31", project:""}, globalEmployeeFilter:[], daily:[{id:"1", date:"2026-12-03", employee:"Nawar", project:"P", dept:"Security", duration:8, approval:"approved"}, {id:"2", date:"2026-12-04", employee:"Nawar", project:"P", dept:"Old one", duration:5, approval:"approved"}, {id:"3", date:"2026-12-05", employee:"Nawar", project:"P", dept:"", duration:4, approval:"approved"}], overtime:[], travel:[], leaves:[{id:"l", employee:"Nawar", type:"annual", from:"2026-12-10", to:"2026-12-12", status:"approved"}]}); `;
await T("the departments of the period report add up to its total: a deleted department and hours with none are listed, an old leave without its days is counted", r9_PER + `
  return exportFilteredPDF().then(() => { const t = txt(cap); back(); return /Total Hours 17:00/.test(t) && /Old one 5:00/.test(t) && /No dept\\. 4:00/.test(t) && /Leave Days 3 /.test(t) ? true : t.slice(0, 500); }, e => { back(); return "ERR " + e.message; });`);
await T("in the Dashboard PDF one person with all the hours gives a full ring, and a slice keeps the colour of its line in the list", r9_PER + `
  const s = (a, b) => { summary = () => [{emp:"Zero", total:a, ot:0, tDays:0, pd:0, leaveDays:0, byDept:{}}, {emp:"Nawar", total:b, ot:0, tDays:0, pd:0, leaveDays:0, byDept:{}}]; return exportDashboardPDF().then(() => { const g = cap.match(/<svg width="200"[\\s\\S]*?<\\/svg>/); return g ? g[0] : ""; }); };
  return s(0, 8).then(g => { back(); return /r="80" fill="#C9A84C"/.test(g) ? true : g.slice(0, 300); }, e => { back(); return "ERR " + e.message; });`);
await T("the day equivalent of a handover dossier reads as days once", `const a = _hdDays(24.67), b = _hdDays(1), c = _hdDays(44); return !/d.*days/.test(a) && b === "1 day" && c === "44 days" ? true : [a, b, c].join(" | ");`);
W("the handover dossier waits for its list of issued documents", /generateHandoverDossier = async function\(\)\{[\s\S]{0,140}await _hdDocsWait\(\)/.test(src("44-exports-gen.js")), "not awaited");
W("the money and the variance of progress reports are written the same on every phone", !/toLocaleString\(\)/.test(src("44-exports-gen.js").replace(/\/\/.*$/gm, "")) && /Math\.round\(\(\(Number\(m\.actualPct\)/.test(src("44-exports-gen.js")), "language or rounding missing");
await T("in the Word file of a QHSE record a line keeps the direction of its first letter, and the date after an Arabic name stays whole", `
  const J = JSON.stringify, x = qhDirRuns("REQ-1 · Delivery (أحمد)", qhIsRtl("REQ-1 · Delivery (أحمد)")), rec = {kind:"ncr", ref:"NCR-1", title:"T", project:"P", date:"2026-12-20", status:"approved", apprBy:"أحمد", apprAt:"2026-12-22T21:45:00.000Z", f:{}, rows:{}}, kv = qhRecordBlocks(rec)[0].rows.find(r => /by$/.test(r[0]) && /أحمد/.test(r[1]))[1], y = qhDirRuns(kv, qhIsRtl(kv));
  return !qhIsRtl("REQ-1 · Delivery (أحمد)") && x[0][0] === "REQ-1 · Delivery (" && x[0][1] === false && x[1][1] === true && y.length === 2 && /23 Dec 26 00:45/.test(y[1][0]) && y[1][1] === false ? true : J([x, y]);`);
await T("a record's note in two languages is written in Word as one paragraph for each", `
  let zip = null; const k = qhZip; qhZip = f => { zip = f; return new Uint8Array(0); }; const kB = globalThis.Blob, kT = globalThis.TextEncoder; globalThis.Blob = globalThis.Blob || function(){}; globalThis.TextEncoder = globalThis.TextEncoder || function(){ this.encode = s => s; };
  try{ qhDocxBuild({refNo:"X", title:"T", blocks:[{t:"kv", rows:[["Work", "نظف الكاميرا\\nThen test it"]]}]}); }finally{ qhZip = k; if(!kB) delete globalThis.Blob; if(!kT) delete globalThis.TextEncoder; }
  const d = zip.find(f => f.name === "word/document.xml").data, s = typeof d === "string" ? d : Array.from(d).map(c => String.fromCharCode(c)).join(""), p = s.split("<w:p>").find(q => q.includes("Then test it")); return p && !p.includes("<w:bidi/>") && !p.includes("<w:rtl/>") && /<w:bidi\\/>/.test(s) ? true : String(p).slice(0, 300);`);
await T("the activities of an approved inspection & test plan are not open actions: they are in no list of actions and Testing and commissioning can read Ready", r9_QH + `
  const itp = {...R0, id:"i", kind:"itp", project:"P1", status:"approved", rows:{acts:[{act:"Cable testing", pt:"W"}, {act:"SAT", pt:"H"}]}}, d = {...R0, id:"d", kind:"drl", status:"approved", rows:{acts:[{act:"Buy signs", st:"open"}]}};
  state.qhse = [itp, d, {...R0, id:"s", kind:"sat", project:"P1", status:"approved"}, {...R0, id:"c", kind:"cal", project:"", status:"approved", f:{due:"2099-01-01", serial:"1"}}];
  const a = qhActions().map(x => x.what).join(), s = qhItemState(QH_ITEMS.find(x => x.k === "Q3"), qhRecords()); return a === "Buy signs" && s.k === "green" && /1 open action/.test(qhIssuesOf(d).join()) ? true : a + " | " + s.lb + " " + s.issues.join();` + r9_END);
await T("the department blocks of the Dashboard PDF add up to its total: hours with no department have their own", r9_PER + `
  summary = () => [{emp:"Nawar", total:12, ot:0, tDays:0, pd:0, leaveDays:0, byDept:{Security:8}, noDept:4}];
  return exportDashboardPDF().then(() => { const t = txt(cap); back(); return /No department 4:00/.test(t) ? true : t.slice(0, 400); }, e => { back(); return "ERR " + e.message; });`);
await T("the legend counts the clouds and areas that are on the sheet, not those left out of it", `
  const Z = (id, t, rv) => ({id, t, lb:rv, pts:[0,0,5,0,5,5,0,5]}), d = {id:"x", rev:"B", upm:1, scale:-1, paper:"A3", items:[], cables:[], zones:[Z("1","rcl","A"), Z("2","rcl","A"), Z("3","rcl","B"), Z("4","area","")]}, was = window._dwRclLast;
  const n = o => dwLegendRows(d, o).filter(r => r.t === "zone").map(r => r.z + r.n).join(); let a, b, c; try{ window._dwRclLast = false; a = n({view:{}}); c = n({view:{zones:false}}); window._dwRclLast = true; b = n({view:{}}); }finally{ window._dwRclLast = was; } return a === "rcl3,area1" && b === "rcl1,area1" && c === "" ? true : [a, b, c].join(" | ");`);
await T("a record started from Audit readiness carries the project chosen there, not the last filter of the list", r9_QH + `
  const k = [render, qhCanEdit]; render = () => {}; qhCanEdit = () => true; window._qh.filter.project = "Old one"; window._qhPack.project = "P1"; window._qh.view = "dash"; qhNew("ptw"); const a = window._qh.rec.project; window._qhPack.project = ""; window._qh.view = "dash"; qhNew("ptw"); const b = window._qh.rec.project; window._qh.view = "list"; qhNew("ptw"); const c = window._qh.rec.project;
  [render, qhCanEdit] = k; return a === "P1" && b === "" && c === "Old one" ? true : [a, b, c].join(" | ");` + r9_END);
}

head("v347 · DRAWINGS: THE EDITOR AND AUTOCAD FILES");
{
const r10_ED = `const kE = _dwE, kS = state.drawings, stub = {}, off = ["dwEdRenderContent", "dwEdRenderAll", "dwEdRenderBg", "dwEdPanel", "dwEdPanelSoon", "dwEdTools", "dwEdTitle", "dwEdSaveState", "dwEdHint", "dwEdModeHint", "dwEdApplyView", "dwEdRenderSel", "dwEdRenderTmp", "dwEdFit", "dwEdBuild", "dwEdLoadBg", "dwEdKeepView", "dwSheetClose", "dwEdBgSwap", "toast", "saveToast"];
  off.forEach(k => { stub[k] = globalThis[k]; globalThis[k] = () => {}; }); const calls = []; toast = m => { calls.push(m); };
  const mkE = (d, x) => { _dwDefaults(d); state.drawings = [dwClone(d)]; _dwE = Object.assign({id:d.id, d, baseAt:d.updatedAt || "", baseBg:(d.bg && d.bg.fid) || "", undo:[], redo:[], view:{sys:{}, lay:{}}, sel:null, mode:"select", tb:"elv", canEdit:true, s:10, tx:0, ty:0, ptr:new Map()}, x || {}); return _dwE; };
  const cam = (id, x, y, p, k) => ({id, k:k || "cam_dome", x, y, a:0, tag:id.toUpperCase(), p:p || {}}), D = x => Object.assign({id:"dq", title:"T", updatedAt:"2026-12-20T08:00:00.000Z", updatedBy:"Sara", upm:1, scale:-1, items:[], cables:[]}, x || {}), back = () => { off.forEach(k => { globalThis[k] = stub[k]; }); _dwE = kE; state.drawings = kS; };
  try{ `, r10_END = ` } finally { back(); }`;
await T("new drawing: a project written with two spaces is kept as it is written, with its areas", `
  const kP = state.projects, kV = dwSheet, kC = isAdmin; let h = ""; try{ isAdmin = () => true; state.projects = [{name:"North  Mall", areas:[{name:"Area  1"}]}]; dwSheet = x => { h = x; }; dwNewOpen(); }finally{ state.projects = kP; dwSheet = kV; isAdmin = kC; } return /<option value="North  Mall"/.test(h) || h.slice(0, 80);`);
await T("a plan's file is not deleted by an editor who cannot see the Recycle Bin, where another drawing may still need it", `
  const k = [isAdmin, state.trash, state.drawings]; try{ state.trash = []; state.drawings = []; isAdmin = () => false; const a = dwFileInUse("f1", "x"); isAdmin = () => true; const b = dwFileInUse("f1", "x"); return a === true && b === false || JSON.stringify([a, b]); }finally{ [isAdmin, state.trash, state.drawings] = k; }`);
await T("unsaved work brought back after someone replaced the plan takes the new plan, not the one whose file is gone", r10_ED + `
  const bg = (f, at) => ({fid:f, kind:"img", at, ext:{minX:0, minY:-9, maxX:9, maxY:0}}), old = D({bg:bg("f1", "2026-12-20"), upm:5, notes:[{id:"n", x:1, y:1, s:"mine"}]}), cur = D({bg:bg("f2", "2026-12-21"), upm:7, updatedAt:"2026-12-21T08:00:00.000Z", updatedBy:"Omar"});
  state.drawings = [cur]; const LS = {["girek-dw-draft-dq"]:JSON.stringify({at:1, baseAt:old.updatedAt, doc:old})}, kL = localStorage, kU = uiChoose, kA = isAdmin; let r;
  Object.defineProperty(globalThis, "localStorage", {configurable:true, writable:true, value:{getItem:q => LS[q] || null, setItem(){}, removeItem(){}}}); uiChoose = async () => "yes"; isAdmin = () => true; _dwE = null;
  const fin = () => { Object.defineProperty(globalThis, "localStorage", {configurable:true, writable:true, value:kL}); uiChoose = kU; isAdmin = kA; back(); }, keep = back;
  return dwOpen("dq").then(() => { r = [_dwE.d.bg.fid, _dwE.d.upm, _dwE.d.notes.length]; fin(); return r.join() === "f2,7,1" || r.join(); }, e => { fin(); return "ERR " + e.message; });
  } catch(e){ back(); throw e; } finally { }`);
await T("after Undo the plan is drawn again in the colours it goes back to, and the scale bar with its scale", r10_ED + `
  const n = {bg:0, view:0}; dwEdRenderBg = () => { n.bg++; }; dwEdApplyView = () => { n.view++; }; const d = D({bg:{fid:"f1", kind:"img"}, bgMode:"gray", scale:200, paper:"A4"}), E = mkE(d, {els:{}}); E.undo = [JSON.stringify(Object.assign({}, d, {bgMode:"color", scale:-1, paper:"A1"}))]; dwUndo(); return E.d.scale === -1 && n.bg === 1 && n.view >= 1 || JSON.stringify([E.d.scale, n]);` + r10_END);
await T("Save and close, pressed while a save is still running, waits for it and closes", `
  const kE = _dwE, kU = uiChoose, E = _dwE = {id:"dq", d:{}, dirty:true, saving:true, canEdit:true}; uiChoose = async () => "save"; setTimeout(() => { E.saving = false; E.dirty = false; }, 60);
  return dwCloseAsk().then(r => { _dwE = kE; uiChoose = kU; return r === true || String(r); });`);
W("with a window over the plan (rack elevation, settings, 3D), Delete, R and Enter do not reach the plan", /document\.getElementById\("dwSheet"\) \|\| document\.getElementById\("dw3d"\)\)\{ if\(ev\.key === "Escape"/.test(src("28-dwg-editor.js")));
await T("a camera or a box put on a pole from its panel takes the ends of its cables with it", r10_ED + `
  const E = mkE(D({items:[cam("c1", 2, 2), cam("p1", 30, 3, {ph:4}, "pole")], cables:[{id:"k", t:"cat6", from:"c1", to:"", pts:[2, 2, 9, 9]}]})); E.sel = {t:"item", id:"c1"}; dwSetP("p.pole", "p1", 0, 1); const a = E.d.cables[0].pts.join(); E.d.items.push(cam("b1", 5, 5, {}, "dc_rack")); E.d.cables.push({id:"q", t:"cat6", from:"", to:"b1", pts:[1, 1, 5, 5]}); E.sel = {t:"item", id:"b1"}; dwSetP("p.onpole", "p1", 0, 1); const b = E.d.cables[1].pts.join(); return a === "30,3,9,9" && b === "1,1,30.8,3" || a + " / " + b;` + r10_END);
await T("a drawing moved to a project without a client does not keep the client of the project before", r10_ED + `
  const E = mkE(D({project:"A", client:"Client A"})), kV = _dwVal, kP = state.projects, V = {dwSTitle:"T", dwSProj:"B"}, kA = typeof dwArchSettingsApply === "function" ? dwArchSettingsApply : null; state.projects = [{name:"A", client:"Client A"}, {name:"B"}]; let a, b;
  const inp = {value:"", checked:false}, kG = document.getElementById, kQ = document.querySelectorAll; document.querySelectorAll = () => []; document.getElementById = id => id in V ? {value:V[id]} : null;
  try{ dwSettingsApply(); a = E.d.client; E.d.client = "By hand"; dwSettingsApply(); b = E.d.client; }finally{ document.getElementById = kG; document.querySelectorAll = kQ; state.projects = kP; } return E.d.project === "B" && a === "" && b === "By hand" || JSON.stringify([E.d.project, a, b]);` + r10_END);
await T("a cable tapped in the device schedule opens its panel also when the CAD bar was on", r10_ED + `
  const E = mkE(D({cables:[{id:"k", t:"cat6", pts:[1, 1, 5, 5]}]}), {tb:"cad", mode:"cselect", cs:["x"]}); dwSchedCable("k"); return E.tb === "elv" && E.mode === "select" && E.sel.id === "k" || JSON.stringify([E.tb, E.mode]);` + r10_END);
await T("a rack given its room and position keeps the devices patched to its switches", r10_ED + `
  const E = mkE(D({items:[cam("c1", 2, 2, {sw:"RK-01-SW1"}), Object.assign(cam("r1", 4, 4, {}, "dc_rack"), {tag:"RK-01"})]}), {rackId:"r1"}), kV = document.getElementById; document.getElementById = id => ({dwRkRoom:{value:"dc1"}, dwRkPos:{value:"a01"}})[id] || null; const kR = dwRackOpen; dwRackOpen = () => {}; try{ dwRackTag(); }finally{ document.getElementById = kV; dwRackOpen = kR; } return E.d.items[0].p.sw === "DC1.A01-SW1" || E.d.items[0].p.sw + " " + E.d.items[1].tag;` + r10_END);
await T("a duplicated device keeps its settings but not the IP, MAC, switch port and serial number of the first", r10_ED + `
  const E = mkE(D({items:[cam("c1", 2, 2, {fov:80, h:2.7, ip:"10.0.0.5", mac:"aa", sn:"S1", sw:"SW-01", port:"4"})]})); E.sel = {t:"item", id:"c1"}; dwDupSel(); const p = E.d.items[1].p; return p.fov === 80 && p.h === 2.7 && p.sw === "SW-01" && !("ip" in p) && !("mac" in p) && !("sn" in p) && !("port" in p) || JSON.stringify(p);` + r10_END);
await T("while Drawing settings is open, what someone else saves waits: Apply no longer writes the old title over theirs without a question", r10_ED + `
  const E = mkE(D()), kG = document.querySelector; state.drawings = [D({title:"Theirs", updatedAt:"2026-12-21T08:00:00.000Z"})]; let open = true; document.querySelector = q => /dwSTitle/.test(q) && open ? {} : null; let a, b; try{ dwOnData("drawings"); a = [E.d.title, E.baseAt]; open = false; dwOnData("drawings"); b = E.d.title; }finally{ document.querySelector = kG; } return a[0] === "T" && a[1] === "2026-12-20T08:00:00.000Z" && b === "Theirs" || JSON.stringify([a, b]);` + r10_END);
await T("a vertical length of 0 typed on a cable counts, also with the automatic rise on", `
  const d = {upm:1, slack:0, autoRise:true, items:[{id:"a", k:"cam_dome", x:0, y:0, p:{h:2}}], cables:[]}, L = v => dwCableLen(Object.assign({t:"cat6", pts:[0, 0, 10, 0], from:"a", to:"", vert:3}, v), d).total; const r = [L({}), L({vert:0, vt:1}), L({vert:5, vt:1})]; return r.join() === "11,10,15" || r.join();`);
await T("a DXF with Arabic layer names written as codes shows the names, as lines or as objects", `
  const h = s => [...s].map(c => c.charCodeAt(0) < 128 ? c : "\\\\U+" + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")).join(""), nm = h("كهرباء"), bk = h("مكتب");
  const dx = ["0","SECTION","2","TABLES","0","TABLE","2","LAYER","0","LAYER","2",nm,"70","0","62","1","0","ENDTAB","0","ENDSEC","0","SECTION","2","BLOCKS","0","BLOCK","2",bk,"10","0","20","0","0","LINE","8","0","10","0","20","0","11","1","21","1","0","ENDBLK","0","ENDSEC","0","SECTION","2","ENTITIES","0","INSERT","8",nm,"2",bk,"10","3","20","3","0","LINE","8",nm,"10","0","20","0","11","5","21","5","0","ENDSEC","0","EOF"].join("\\n");
  const a = _dwDxfCore(dx, {}), b = _dwCadCore(dx, {}); return a.layers[0].n === "كهرباء" && a.layers[0].c === 1 && a.P.length === 2 && (b.lays || b.layers)[0].n === "كهرباء" && b.ents[1].l === "كهرباء" || JSON.stringify([a.layers, a.P.length, b.lays || b.layers]);`);
await T("a 180° panoramic camera reaches as far as its pixels allow (8 MP: about 15 m at 80 px/m), not 0.1 m; ordinary lenses are as before", `
  const d = {upm:1, covTh:1.6, items:[]}, c = (fov, hpx) => ({id:"c", k:"cam_dome", x:0, y:0, p:{fov, hpx, h:3}}), a = dwCovDist(c(180, 3840), 80, d).slant, b = dwCovDist(c(90, 2560), 80, d).slant, e = dwDoriAt(c(180, 3840), d, 15).ppm; return Math.abs(a - 15.28) < 0.05 && Math.abs(b - 16) < 0.01 && e > 78 && e < 82 || [a, b, e].join();`);
const r10_MR = `const k = [state.matReqs, uiPrompt, uiConfirm, fbSave, mrDetail, mrCanApprove, window._mrOpenId, toast, saveToast, state.profile, typeof pushNotification === "function" ? pushNotification : null], end = () => { document.getElementById = kG; [state.matReqs, uiPrompt, uiConfirm, fbSave, mrDetail, mrCanApprove, window._mrOpenId, toast, saveToast, state.profile] = k; if(k[10]) pushNotification = k[10]; };
  const kG = document.getElementById; document.getElementById = () => null; const R = x => Object.assign({id:"m1", no:"MR-1", createdAt:"2026-12-23T08:00:00.000Z", status:"requested", src:"store", byUid:"u9", by:"Omar", lines:[{desc:"Camera", unit:"pcs", qty:7, rec:0}], hist:[{act:"requested"}]}, x || {}), W0 = []; state.matReqs = [R()]; window._mrOpenId = "m1"; fbSave = async (c, r) => { W0.push(r); return "synced"; }; mrDetail = () => {}; mrCanApprove = () => true; toast = saveToast = () => {}; state.profile = {name:"M", role:"manager"}; let tells = 0; if(k[10]) pushNotification = () => { tells++; }; `;
await T("a material request that arrived while its cancelling was being asked about is not written back as it was", r10_MR + `
  uiPrompt = async () => { state.matReqs = [R({status:"received", lines:[{desc:"Camera", unit:"pcs", qty:7, appr:7, rec:7}], hist:[{act:"requested"}, {act:"approved"}, {act:"received"}]})]; return "late"; };
  return mrAct("cancelled").then(() => { const n = W0.length; end(); return n === 0 || JSON.stringify(W0[0]); });`);
await T("a material request approved meanwhile keeps the approved quantities when a manager then cancels it", r10_MR + `
  uiPrompt = async () => { state.matReqs = [R({status:"approved", lines:[{desc:"Camera", unit:"pcs", qty:7, appr:5, rec:0}], hist:[{act:"requested"}, {act:"approved"}]})]; return "no need"; };
  return mrAct("cancelled").then(() => { const r = W0[0]; end(); return r && r.status === "cancelled" && r.lines[0].appr === 5 && r.hist.length === 3 || JSON.stringify(r); });`);
await T("Approve tapped twice writes the approval, and tells the requester, once", r10_MR + `
  fbSave = async (c, r) => { W0.push(r); await new Promise(q => setTimeout(q, 30)); return "synced"; }; return Promise.all([mrAct("approved"), mrAct("approved")]).then(() => { const n = W0.length, t = tells; end(); return n === 1 && t === 1 || n + " writes, " + t + " told"; });`);
await T("the PDF of a material request prints no empty line for a date, a PO or a supplier nobody gave", r10_MR + `
  const P = DwPdf.prototype, kT = P.text, kE = P.end, S = [], kD = dwDownload; P.text = function(s){ S.push(String(s)); return kT.apply(this, arguments); }; P.end = async () => new Uint8Array(3); dwDownload = () => {}; const fin = () => { P.text = kT; P.end = kE; dwDownload = kD; end(); };
  return mrPdf("m1").then(() => { fin(); return S.includes("Requested by") && !S.includes("—") && !S.includes("Supplier") && !S.includes("Needed by") || S.join("|").slice(0, 200); });`);
await T("the project lists of the material requests and of the sites map hold the exact names", `
  const kD = dwSheet, kP = state.projects; let h = ""; try{ dwSheet = x => { h = x; }; state.projects = [{name:"North  Mall", areas:[{name:"A", sites:[{name:"S", lat:36.1, lng:44}]}]}]; sitesMapOpen(); }finally{ dwSheet = kD; state.projects = kP; } return /<option value="North  Mall"/.test(h) || h.slice(0, 200);`);
W("the drawing set says which building plans could not be loaded and asks before it leaves them out", /if\(!bg\) noBg\.push\(d\.sheetNo/.test(src("60-dwg-tools.js")) && /Make it without/.test(src("60-dwg-tools.js")));
await T("a drawing exported while its building plan cannot be loaded asks first, instead of a sheet without the building and a tick", r10_ED + `
  mkE(D({bg:{fid:"gone", kind:"img", parts:1, ext:{minX:0, minY:-9, maxX:9, maxY:0}}}), {bg:null}); const kL = dwBgLoad, kB = dwBuildExport, kC = uiConfirm, kX = window._dwEx, kZ = dwBusy, kW = dwDownload; let asked = 0, built = 0; dwBusy = () => {}; dwDownload = () => {}; dwBgLoad = async () => { throw new Error("part of the file is missing"); }; dwBuildExport = async () => { built++; return {data:"", name:"a.pdf", mime:"", pages:1}; }; uiConfirm = async () => { asked++; return false; }; window._dwEx = {f:"pdf", bg:true};
  const fin = back; return dwExportRun().then(() => { dwBgLoad = kL; dwBuildExport = kB; uiConfirm = kC; window._dwEx = kX; dwBusy = kZ; dwDownload = kW; fin(); return asked === 1 && built === 0 || asked + " asked, " + built + " built"; });
  } catch(e){ back(); throw e; } finally { }`);
await T("a cable's end dragged off its device is untied from it also when the phone cuts the drag short", r10_ED + `
  const E = mkE(D({items:[cam("c1", 2, 2), cam("c2", 9, 9)], cables:[{id:"k", t:"cat6", from:"c1", to:"c2", pts:[2, 2, 9, 9]}]})); E.sel = {t:"cable", id:"k"}; E.els = {root:{contains:() => false}}; const c = E.d.cables[0]; c.pts[0] = 40; c.pts[1] = 40; E.boost = 1;
  E.g = {k:"vtx", h:{k:"vtx", i:0}, began:true, moved:true}; _dwUp({type:"pointercancel", pointerId:1}); return c.from === "" && c.to === "c2" || JSON.stringify([c.from, c.to]);` + r10_END);
await T("Link to an asset finds a device by its serial number among more than 400 in Assets", r10_ED + `
  const E = mkE(D({items:[cam("c1", 2, 2)]})), kD = state.devices, kS2 = dwSheet, kG = document.getElementById; let h = ""; const el = {innerHTML:""}; E.sel = {t:"item", id:"c1"}; state.devices = Array.from({length:650}, (_, i) => ({id:"d" + i, deviceName:"Camera " + String(i).padStart(4, "0"), serialNumber:"SN-X" + i}));
  try{ dwSheet = x => { h = x; }; dwLinkOpen(); const n0 = (h.match(/class="dw-li"/g) || []).length; document.getElementById = id => id === "dwLinkList" ? el : null; if(!("innerHTML" in el)) return "no"; const rows = document.querySelectorAll; document.querySelectorAll = () => []; dwLinkFilter("sn-x٦٤٩"); document.querySelectorAll = rows; return n0 === 400 && /dwLinkPick\\((&quot;|")d649/.test(el.innerHTML) && (el.innerHTML.match(/class="dw-li"/g) || []).length === 1 || n0 + " " + el.innerHTML.slice(0, 200); }finally{ state.devices = kD; dwSheet = kS2; document.getElementById = kG; }` + r10_END);
W("the phone's Back closes the profile of an asset that lies over a drawing, not the drawing under it", /if\(window\._profile && typeof closeProfile === "function"\)\{ closeProfile\(\)/.test(src("28-dwg-editor.js").slice(src("28-dwg-editor.js").indexOf('window.addEventListener("popstate"'))));
}

head("v347 · DRAWINGS: WALLS, STAIRS, 3D AND CAD TOOLS");
{
// r11: 30, 31, 32, 35, 36 (building, 3D, CAD). Editor hooks are replaced while a check runs and put back after it.
const r11_wrap = body => `
 const NM = ["dwEdChanged","dwEdPanel","dwEdPanelSoon","dwEdHint","dwEdRenderContent","dwEdRenderTmp","dwEdRenderSel","dwEdModeHint","dwEdTools","dwEdRenderBg","toast","saveToast","dwCadLayersOpen","uiPrompt","dwFilePut","dwFileDel","dwGzip"];
 const old = {}; NM.forEach(n => { old[n] = globalThis[n]; }); const oldE = _dwE;
 const said = []; NM.slice(0, 13).forEach(n => { globalThis[n] = function(){}; });
 toast = s => { said.push(String(s)); };
 dwEdChanged = function(){ const E = _dwE; E.dirty = true; if(E.bg && E.bg.cad) E.bg = dwCadViewOf(E.bg.cad.base, E.d); };
 const back = () => { NM.forEach(n => { globalThis[n] = old[n]; }); _dwE = oldE; };
 const near = (a, b, t) => Math.abs(a - b) <= (t || 1e-6);
 const mk = d => { d = Object.assign({upm:1, units:"m", items:[], cables:[], zones:[], notes:[], walls:[], opens:[], rooms:[], dims:[], grids:[], cols:[], fx:[], trays:[], scale:100, sym:6, txt:2.2}, d);
   _dwE = {d, undo:[], redo:[], s:50, tx:0, ty:0, view:{arch:{}, lay:{}}, canEdit:true, sel:null, mode:"select", tb:"arch", ot:{door:{st:"single",wd:0.9},win:{st:"fixed",wd:1.2,sill:0.9}}, wt:{ty:"int",t:0.2,h:3,j:"c"}, cs:[], ptr:new Map()}; return _dwE; };
 const dxf = (ents, blocks, extra) => ["0","SECTION","2","HEADER","9","$ACADVER","1","AC1032","9","$INSUNITS","70","6","0","ENDSEC", ...(extra||[]), "0","SECTION","2","BLOCKS",...(blocks||[]),"0","ENDSEC","0","SECTION","2","ENTITIES",...ents,"0","ENDSEC","0","EOF",""].map(String).join("\\n");
 const cad = (ents, blocks, extra) => { const m = _dwCadCore(dxf(ents, blocks, extra), {}); if(!m.ok) throw new Error(m.err);
   const enc = dwCadEncode(m, null, [0,0], {minX:0,minY:0,maxX:100,maxY:100}), base = dwCadBaseOf(_dwCadJson(enc));
   const E = mk({bg:{kind:"dxf",cad:2,fid:"f"}}); E.tb = "cad"; E.mode = "cselect"; E.bg = dwCadViewOf(base, E.d); return E; };
 const L = (x1,y1,x2,y2,l) => ["0","LINE","8",l||"0","10",x1,"20",y1,"11",x2,"21",y2], C = (x,y,r) => ["0","CIRCLE","8","0","10",x,"20",y,"40",r];
 const all = E => E.bg.cad.ents;
 const again = E => { const W = new DwDxf(); dwCadDxfInto(W, E.bg, {}, new Set()); return _dwCadCore(W.toString(), {}); };
 let r; try{ r = (() => { ${body} })(); }catch(e){ back(); throw e; }
 if(r && typeof r.then === "function") return r.then(v => { back(); return v; }, e => { back(); throw e; });
 back(); return r;`;
await T("CAD: a note written by AutoCAD 2018 or later (with its Embedded Object) stands straight", r11_wrap(`
 const E = cad(["0","MTEXT","5","2A","100","AcDbEntity","8","0","100","AcDbMText","10","12.5","20","30","30","0","40","0.25","41","5","46","0","71","1","72","5","1","GENERAL NOTES","73","1","44","1","101","Embedded Object","70","1","10","1","20","0","30","0","11","12.5","21","30","31","0","40","5","41","0","42","4.1","43","0.25","71","2","72","1","44","5","45","1.25","73","0","74","0","46","0"]);
 const e = all(E)[0]; return e.r === 0 && e.at === 1 && e.wd === 5 || JSON.stringify(e);`));
await T("Plan import: a note written by AutoCAD 2018 or later stands straight too", r11_wrap(`
 const m = _dwDxfCore(dxf([...L(0,0,1,1),"0","MTEXT","8","0","10","12.5","20","30","40","0.25","41","5","71","1","1","GENERAL NOTES","101","Embedded Object","10","1","20","0","11","12.5","21","30","40","5"]), {});
 const s = JSON.stringify(m); return /GENERAL NOTES/.test(s) && !/67\\.38/.test(s) || s.slice(0, 600);`));
await T("CAD: AutoCAD's tab (^I) shows as a space and an empty line in a note keeps its place", r11_wrap(`
 const E = cad(["0","MTEXT","8","0","10","0","20","0","40","1","71","1","1","1.^ICABLES IN TRAY\\\\P\\\\P2.^ILABEL ALL","50","0"]);
 const X = dwCadTess(all(E)[0], E.bg.cad.base).X; return X.length === 2 && X[0].s === "1. CABLES IN TRAY" && near(X[0].y - X[1].y, 3.32) || JSON.stringify(X);`));
await T("CAD to DXF: what AutoCAD hides in a dynamic block stays out of the file", r11_wrap(`
 const E = cad(["0","INSERT","8","0","2","*U1","10","0","20","0","0","LINE","8","0","60","1","10","0","20","9","11","1","21","9"], ["0","BLOCK","8","0","2","*U1","70","1","10","0","20","0","0","LINE","8","0","10","0","20","0","11","1","21","0","0","LINE","8","0","60","1","10","0","20","5","11","1","21","5","0","ENDBLK"]);
 const m = again(E); return m.ents.length === 1 && Object.values(m.blocks)[0].e.length === 1 || JSON.stringify(m.ents);`));
await T("CAD to DXF: dashes keep the size they had with the original's line type scale", r11_wrap(`
 const E = cad([...L(0,0,100,0,"H")], [], ["0","SECTION","2","HEADER","9","$LTSCALE","40","50","0","ENDSEC","0","SECTION","2","TABLES","0","TABLE","2","LTYPE","70","1","0","LTYPE","2","HIDDEN","70","0","3","__ __","72","65","73","2","40","0.375","49","0.25","49","-0.125","0","ENDTAB","0","TABLE","2","LAYER","70","1","0","LAYER","2","H","70","0","62","1","6","HIDDEN","0","ENDTAB","0","ENDSEC"]);
 const m = again(E), p = (m.ltypes.HIDDEN || {}).p || []; return near(p[0] * m.hdr.lts, 12.5) && near(p[1] * m.hdr.lts, -6.25) || JSON.stringify([m.hdr, m.ltypes]);`));
await T("CAD: a deleted layer of the file can be made again under its name", r11_wrap(`
 const E = cad([...L(0,0,1,1,"A"), ...L(0,0,1,1,"B")]); dwCadEraseIds([all(E)[1].id]); dwEdChanged(); dwCadLayDel("B");
 uiPrompt = async () => "B"; return dwCadLayNew().then(() => E.bg.cad.lays.some(l => l.n === "B") || JSON.stringify([E.bg.cad.lays, said]));`));
await T("CAD: what is drawn while the changes are folded into the file is kept", r11_wrap(`
 return (async () => { const E = cad([...L(0,0,1,1)]); E.id = "x";
 const c = dwCadOf(E.d); for(let i = 0; i < 2500; i++) c.add.push({t:"L",id:"q"+i,l:"0",p:[i,0,i,1.2345678]}); dwCadTouch(c); dwEdChanged();
 dwFilePut = async () => { await new Promise(r => setTimeout(r, 30)); return {fid:"f2",parts:1,enc:"txt",bytes:10}; }; dwGzip = async () => null; dwFileDel = async () => {};
 const P = dwCadBeforeSave(E); await new Promise(r => setTimeout(r, 10));
 _dwKAdd(_dwKNew("L", {p:[7,7,8,8]})); _dwKCommit(); await P;
 return all(E).length === 2502 || String(all(E).length); })();`));
await T("CAD Trim and Extend: a line stops on the circle itself, not on a chord of it", r11_wrap(`
 let E = cad([...L(-10,1.2,10,1.2), ...C(0,0,5)]); _dwKTrim(all(E)[0].id, [0,1.2]);
 const a = all(E).filter(x => x.t === "L").map(x => Math.min(Math.hypot(x.p[0],x.p[1]), Math.hypot(x.p[2],x.p[3])));
 E = cad([...L(0,0,1,0.3), ...C(0,0,5)]); _dwKExtend(all(E)[0].id, [1,0.3]); const p = all(E)[0].p;
 return a.length === 2 && a.every(v => near(v, 5, 1e-7)) && near(Math.hypot(p[2],p[3]), 5, 1e-7) || JSON.stringify([a, p]);`));
await T("CAD Trim: a slanted line that ends on another one is seen as a cut on a site grid too", r11_wrap(`
 let seen = 0; for(let i = 0; i < 20; i++){ const ox = 512345.678, oy = 4012345.678, a = i*0.27+0.03, dx = Math.cos(a), dy = Math.sin(a), P = (t,s) => [ox+dx*t-dy*s, oy+dy*t+dx*s];
  const E = cad([...L(...P(0,0),...P(10,0)), ...L(...P(4,0),...P(4,3))]); if(_dwKCuts(_dwKS(), all(E)[0], all(E)[0].id).length === 1) seen++; }
 return seen === 20 || seen + " of 20";`));
await T("Walls: partitions on both sides that end at one point of a wall join it like one crossing wall", r11_wrap(`
 const W = (id,a,b,ty,t) => ({id,a,b,ty,t,h:3}), M = walls => dwArchModel({upm:1,items:[],opens:[],rooms:[],walls});
 const key = m => { const o = []; for(let i = 0; i < m.lines.length; i += 4) o.push(m.lines.slice(i, i + 4).map(v => (dwRound(v, 3) + 0).toFixed(3)).join(" ")); return o.sort().join("|"); };
 const one = M([W("m",[0,0],[10,0],"ext",0.25), W("n",[5,-4],[5,4],"int",0.2)]), two = M([W("m",[0,0],[10,0],"ext",0.25), W("n",[5,0],[5,4],"int",0.2), W("s",[5,-4],[5,0],"int",0.2)]);
 return key(one) === key(two) && two.recs[0].edges.length === 2 || key(two);`));
await T("Walls: Split keeps a door in the middle whole and on its wall", r11_wrap(`
 const E = mk({walls:[{id:"m",a:[0,0],b:[6,0],ty:"int",t:0.2,h:3}], opens:[{id:"o",w:"m",at:3,k:"door",st:"single",wd:0.9,tag:"D-01"}]});
 E.sel = {t:"wall", id:"m"}; dwAWallSplit(); const m = dwArchModel(E.d), oi = m.O.get("o"), P = _dwaPt(oi.r, (oi.s0+oi.s1)/2, 0);
 return E.d.walls.length === 2 && oi.ok && near(oi.s1 - oi.s0, 0.9) && near(P[0], 3, 1e-3) || JSON.stringify([E.d.walls, E.d.opens]);`));
await T("Walls: a dimension set on the faces or corners of a wall follows the wall when it moves", r11_wrap(`
 const E = mk({walls:[{id:"b",a:[0,0],b:[4,0],ty:"ext",t:0.25,h:3},{id:"r",a:[4,0],b:[4,3],ty:"ext",t:0.25,h:3},{id:"t",a:[4,3],b:[0,3],ty:"ext",t:0.25,h:3},{id:"l",a:[0,3],b:[0,0],ty:"ext",t:0.25,h:3}],
  dims:[{id:"out",a:[-0.125,-0.125],b:[4.125,-0.125],o:-1,ty:"al"},{id:"in",a:[0.125,1.5],b:[3.875,1.5],o:0,ty:"al"},{id:"ax",a:[0,0],b:[4,0],o:-2,ty:"al"}]});
 const len = () => E.d.dims.map(x => dwRound(Math.hypot(x.b[0]-x.a[0], x.b[1]-x.a[1]), 3)).join();
 E.sel = {t:"wall", id:"r"}; const g = {w:[4,1.5]}; dwArchDragStart(g); dwArchDragTo(g, [5,1.5]); const a = len();
 dwASet("tcm", "35", 1); const b = len();
 return a === "5.25,4.75,5" && b === "5.3,4.7,5" || a + " then " + b;`));
await T("Building: a dimension between grid lines and columns follows them", r11_wrap(`
 const E = mk({grids:[{id:"g1",a:[0,0],b:[0,10],lb:"1"},{id:"g2",a:[6,0],b:[6,10],lb:"2"}], cols:[{id:"c",x:3,y:5,w:0.4,dp:0.4,a:0}], dims:[{id:"d",a:[0,0],b:[6,0],o:-1,ty:"al"},{id:"e",a:[0,5],b:[3,5],o:1,ty:"al"}]});
 let g = {w:[6,5]}; E.sel = {t:"grid", id:"g2"}; dwArchDragStart(g); dwArchDragTo(g, [7,5]);
 g = {w:[3,5]}; E.sel = {t:"col", id:"c"}; dwArchDragStart(g); dwArchDragTo(g, [4,5]);
 return near(E.d.dims[0].b[0], E.d.grids[1].a[0]) && E.d.grids[1].a[0] > 6.5 && near(E.d.dims[1].b[0], E.d.cols[0].x) && E.d.cols[0].x > 3.5 || JSON.stringify(E.d.dims);`));
await T("Walls: a typed length or angle keeps the door of the next wall on that wall", r11_wrap(`
 const E = mk({walls:[{id:"m",a:[0,0],b:[6,0],ty:"int",t:0.2,h:3},{id:"n",a:[6,0],b:[6,5],ty:"int",t:0.2,h:3}], opens:[{id:"o",w:"n",at:4,k:"door",st:"single",wd:0.9,tag:"D-01"}], dims:[{id:"d",a:[0,0],b:[6,0],o:1,ty:"al"}]});
 E.sel = {t:"wall", id:"m"}; dwASet("ang", "30", 1); const n = E.d.walls[1], L = Math.hypot(n.b[0]-n.a[0], n.b[1]-n.a[1]);
 return near(L - E.d.opens[0].at, 1, 1e-3) && near(E.d.dims[0].b[0], n.a[0], 1e-3) || JSON.stringify([L, E.d.opens, E.d.dims]);`));
await T("Rooms and stairs: a ceiling height, treads or a rise can be emptied again", r11_wrap(`
 const E = mk({rooms:[{id:"r",x:1,y:1,nm:"A",h:4}], fx:[{id:"s",k:"stair",x:0,y:0,w:1.2,dp:3.6,p:{n:12}}]});
 E.sel = {t:"room", id:"r"}; dwASet("h", "", 1); E.sel = {t:"fx", id:"s"}; dwASet("p.n", "", 1); dwASet("w", "", 1);
 return E.d.rooms[0].h === undefined && !E.d.fx[0].p && E.d.fx[0].w === 1.2 || JSON.stringify([E.d.rooms, E.d.fx]);`));
await T("Doors: a door turned into a window lets go of its access-control set", r11_wrap(`
 const E = mk({walls:[{id:"m",a:[0,0],b:[6,0],ty:"int",t:0.2,h:3}], opens:[{id:"o",w:"m",at:3,k:"door",st:"single",wd:0.9,tag:"D-01",acs:"i1"}], items:[{id:"i1",k:"acs_door",x:3,y:0,a:0,tag:"DR-1",p:{host:"o"}}]});
 E.sel = {t:"open", id:"o"}; dwASet("k", "win", 0); dwArchSync(E.d); return !E.d.opens[0].acs && !E.d.items[0].p.host && dwOpenRows(E.d, "win")[0].acs === "" || JSON.stringify([E.d.opens, E.d.items]);`));
await T("CAD Offset: a polyline whose arc meets a line at an angle keeps the distance all round", r11_wrap(`
 const D = ["0","LWPOLYLINE","8","0","90","2","70","1","10","0","20","0","10","10","20","0","42","1"], bad = [];
 [[[5,-0.5],1,6],[[5,0.5],1,4]].forEach(([w,d,r]) => { const E = cad(D); _dwKOffset(all(E)[0].id, w, d); const e = all(E)[1], a = e && _dwKPSeg(e, 1); if(!a || !near(a.r, r) || !near(a.cx, 5) || !near(a.cy, 0) || !near(e.v[1], r === 6 ? -1 : 1)) bad.push(e || said); });
 const E = cad(["0","LWPOLYLINE","8","0","90","3","70","0","10","0","20","0","42","0.6","10","4","20","0","42","0.6","10","8","20","0"]); _dwKOffset(all(E)[0].id, [2,-0.5], 0.3); if(all(E).length !== 2) bad.push(said);
 return !bad.length || JSON.stringify(bad);`));
await T("CAD Mirror: texts stay readable and stand in the mirrored place (left justified becomes right justified)", r11_wrap(`
 const E = cad([...L(0,0,1,1),"0","TEXT","8","0","10","1","20","2","40","0.3","1","ABCD","0","TEXT","8","0","10","1","20","2","40","0.3","50","30","1","ABCD","0","MTEXT","8","0","10","1","20","2","40","0.3","71","1","1","ABCD"]);
 const [a, b, c] = all(E).slice(1).map(e => _dwKMirrorEnt(e, [10,0], [10,1])), h = _dwKMirrorEnt(all(E)[1], [0,5], [1,5]);
 return a.al === 2 && a.ax === 19 && !a.r && b.al === 2 && near(b.r, 330) && c.at === 3 && near(c.x, 19) && h.va === 3 && near(h.ay, 8) && !h.al || JSON.stringify([a, b, c, h]);`));
await T("CAD: words of a block turned by 180° or mirrored stand in their place and read from the top down", r11_wrap(`
 const blk = ["0","BLOCK","8","0","2","B","70","0","10","0","20","0","0","MTEXT","8","0","10","1","20","5","40","0.5","71","1","1","ONE\\\\PTWO","0","ENDBLK"];
 const go = (sx, sy, r) => { const e = ["0","INSERT","8","0","2","B","10","0","20","0","41",sx,"42",sy,"50",r]; const E = cad([...L(0,0,1,1), ...e], blk), X = dwCadTess(all(E)[1], E.bg.cad.base).X, Y = _dwDxfCore(dxf([...L(0,0,1,1), ...e], blk), {}).T; return [X, Y].map(q => q.map(t => t.s + " " + dwRound(t.x,2) + "," + dwRound(t.y,2) + " " + dwRound(t.r,0) + t.al + t.va).join("; ")); };
 const a = go(1, 1, 180), b = go(1, -1, 0), c = go(-1, 1, 0);
 return a[0] === "TWO -1,-4.5 0rt; ONE -1,-3.67 0rt" && a[1] === a[0] && b[0] === "TWO 1,-4.5 0lt; ONE 1,-3.67 0lt" && b[1] === b[0] && c[0] === "ONE -1,4.5 0rb; TWO -1,3.67 0rb" && c[1] === c[0] || JSON.stringify([a, b, c]);`));
await T("CAD: an AutoCAD table stands at its own place, on the screen and in the DXF", r11_wrap(`
 const E = cad([...L(0,0,1,1),"0","ACAD_TABLE","8","0","100","AcDbBlockReference","2","*T1","10","50","20","40","30","0","100","AcDbTable","11","1","21","0","31","0","90","22"],["0","BLOCK","8","0","2","*T1","70","1","10","0","20","0","0","LINE","8","0","10","0","20","0","11","6","21","0","0","ENDBLK"]);
 const p = dwCadTess(all(E)[1], E.bg.cad.base).P[0].p, i = again(E).ents[1];
 const m = _dwDxfCore(dxf([...L(0,0,1,1),"0","ACAD_TABLE","8","0","2","*T1","10","50","20","40","11","1","21","0"],["0","BLOCK","8","0","2","*T1","70","1","10","0","20","0","0","LINE","8","0","10","0","20","0","11","6","21","0","0","ENDBLK"]), {});
 return p.join() === "50,40,56,40" && i.x === 50 && i.y === 40 && m.ext.maxX === 56 && m.ext.maxY === 40 || JSON.stringify([p, i, m.ext]);`));
W("3D view: drawn again when Android gives the picture's memory back (it stayed empty until touched)", /addEventListener\("webglcontextrestored", \(\) => _dw3Need\(\)\)/.test(src("32-dwg-threed.js")), "no webglcontextrestored handler");
await T("Drawings: a device drawn on the wall that carries it has its room in the schedules", r11_wrap(`
 const W = (id,a,b) => ({id,a,b,ty:"ext",t:0.25,h:3});
 const E = mk({walls:[W("b",[0,0],[8,0]),W("r",[8,0],[8,4]),W("t",[8,4],[0,4]),W("l",[0,4],[0,0]),W("m",[4,0],[4,4])], rooms:[{id:"A",x:1,y:1,nm:"Office",no:"01"},{id:"B",x:6,y:1,nm:"Store",no:"02"}],
  items:[{id:"c1",k:"cam_dome",x:4,y:2,a:180,tag:"C1",p:{}},{id:"c2",k:"cam_dome",x:4,y:2,a:0,tag:"C2",p:{}},{id:"c3",k:"cam_bullet",x:3,y:0,a:-90,tag:"C3",p:{}},{id:"r1",k:"acs_reader",x:6,y:4,a:0,tag:"R1",p:{}},{id:"s",k:"fa_smoke",x:2,y:2,a:0,tag:"S",p:{}}]});
 const n = dwRoomRows(E.d).map(r => r.r.nm + " " + r.devN).join(), l = E.d.items.map(i => _dwrkRoom(E.d, i)).join("|");
 return n === "Office 2,Store 2" && l === "01 Office|02 Store||02 Store|01 Office" || n + " / " + l;`));
await T("CAD to DXF: an arrow drawn as a polyline with a changing width keeps its head", r11_wrap(`
 const E = cad(["0","LWPOLYLINE","8","0","90","3","70","0","10","0","20","0","40","0","41","0","10","5","20","0","40","1","41","0","10","7","20","0","0","LWPOLYLINE","8","0","90","2","70","0","43","0.2","10","0","20","3","10","5","20","3",
  "0","POLYLINE","8","0","66","1","70","0","40","0.4","41","0.4","0","VERTEX","8","0","10","0","20","6","0","VERTEX","8","0","10","3","20","6","0","SEQEND"]);
 const m = again(E).ents, w = e => (e.ww || []).join(), k = dwCadXform(all(E)[0], _dwCMS(0, 0, 2));
 return w(m[0]) === "0,0,1,0,0,0" && m[1].w === 0.2 && m[2].w === 0.4 && k.ww[2] === 2 || JSON.stringify([m, k]);`));
await T("Walls: partitions stay on a wall that is made thinner (the rooms on both sides do not run into one)", r11_wrap(`
 const W = (id,a,b,ty,t) => ({id,a,b,ty,t,h:3}), bad = [];
 [["tcm","10",1,"21.99,33.64"],["ty","part",0,"21.99,33.64"],["j","l",0,"22.18,33.93"],["tcm","40",1,"21.42,32.77"]].forEach(([f, v, k, want]) => {
  const E = mk({walls:[W("b",[0,0],[10,0],"ext",0.25),W("r",[10,0],[10,6],"ext",0.25),W("t",[10,6],[0,6],"ext",0.25),W("l",[0,6],[0,0],"ext",0.25),W("n",[4,0.125],[4,5.875],"int",0.2)], opens:[{id:"o",w:"n",at:2,k:"door",st:"single",wd:0.9,tag:"D-01"}], rooms:[{id:"A",x:2,y:3,nm:"A"},{id:"B",x:7,y:3,nm:"B"}]});
  E.sel = {t:"wall", id:"b"}; dwASet(f, v, k); const a = [...dwRoomInfo(E.d).values()].map(i => (i.dup ? "dup " : "") + dwRound(i.area, 2)).join(), oi = dwArchModel(E.d).O.get("o");
  if(a !== want || !near(_dwaPt(oi.r, oi.at, 0)[1], 2.125, 1e-3)) bad.push([f, v, a, E.d.opens[0].at]); });
 return !bad.length || JSON.stringify(bad);`));
await T("CAD: a point taken in a large drawing does not list all its points again after each edit", r11_wrap(`
 const E = cad([...L(0,0,1,1), ...L(5,5,6,6)]); _dwKPoint([3,3], null, true); _dwCSnap([3,3]); return !E.bg._snapIdx;`));
await T("3D view: with Cut on, a stair is cut at that height and keeps the rise of its steps", r11_wrap(`
 const T0 = globalThis.THREE, S0 = _dw3, V = class { set(x, y, z){ this.z = z; } };
 THREE = {Group:class { constructor(){ this.c = []; this.position = new V(); this.rotation = {}; this.scale = {}; } add(x){ this.c.push(x); } }, BoxGeometry:class { constructor(a, b, h){ this.h = h; } }, Mesh:class { constructor(g){ this.geometry = g; this.position = new V(); this.rotation = {}; } }};
 let out; try{ _dw3 = {d:{upm:1}, opt:{}}; const go = (f, cut) => { const root = new THREE.Group(); _dw3Fx(f, root, x => x, y => y, () => ({}), cut); return root.c[0].c.map(m => dwRound(m.geometry.h, 3)); };
  const s = {k:"stair", x:0, y:0, w:1.2, dp:3, p:{n:10}}, a = go(s, Infinity), b = go(s, 1.2), u = go({k:"stairU", x:0, y:0, w:2.6, dp:3.6, p:{n:20}}, 1.2);
  out = a.length === 10 && a[9] === 3 && b.join() === "0.3,0.6,0.9,1.2" && Math.max(...u) <= 1.2 && near(u[1] - u[0], 0.15, 1e-3) || JSON.stringify([a, b, u]); } finally { THREE = T0; _dw3 = S0; }
 return out;`));
await T("CAD: the panel of what is picked makes way for a command and comes back after it", r11_wrap(`
 const E = cad([...L(0,0,1,1), ...L(5,5,6,6)]); let last = null; dwEdPanel = () => { last = dwCadPanelHTML(); };
 E.cs = [all(E)[0].id]; const a = !!dwCadPanelHTML(); E.mode = "cmove"; E.ct = {k:"cmove", stage:"to", base:[0,0]}; const b = dwCadPanelHTML();
 dwCadTap({w:[3,3]}); return a && b === "" && E.mode === "cselect" && !!last || JSON.stringify([a, b, E.mode, last && last.length]);`));
}

head("v347 · DRAWINGS: POWER, RACKS, BOXES AND CABLES");
{
// ── r12 (33, 34, 41, 42, 45) ──
await T("Power: the incomer of a 3-phase board is chosen for the phase that carries most, not for the average of the three", `
  const items = [{id:"db", k:"pw_db", tag:"DB", x:0, y:0, p:{ph:"3"}}]; for(let i = 0; i < 6; i++) items.push({id:"e" + i, k:"pw_mot", tag:"E" + i, x:i, y:1, p:{db:"db", cct:"E" + i, w:3000, ph:"L1"}});
  const B = dwMepModel({upm:1, items}).by.db, even = dwMepModel({upm:1, items:items.map((it, i) => i ? Object.assign({}, it, {p:Object.assign({}, it.p, {ph:"L" + (1 + i % 3)})}) : it)}).by.db;
  return B.I > 80 && B.inc >= 100 && Math.abs(even.I - 28.87) < 0.05 && even.inc === 40 ? true : [B.I, B.inc, even.I, even.inc];`);
await T("Power: a board shows the unbalance of the 3-phase boards it feeds, and the feeder carries that board's current", `
  const items = [{id:"m", k:"pw_mdb", tag:"MDB", x:0, y:0, p:{ph:"3"}}, {id:"db", k:"pw_db", tag:"DB", x:0, y:0, p:{ph:"3", fed:"m"}}]; for(let i = 0; i < 4; i++) items.push({id:"e" + i, k:"pw_mot", tag:"E" + i, x:i, y:1, p:{db:"db", cct:"E" + i, w:3000, ph:"L1"}});
  const M = dwMepModel({upm:1, items}), m = M.by.m; return Math.round(m.L[0]) === 12000 && Math.abs(m.L[1]) < 1 && Math.round(m.con) === 12000 && Math.abs(m.ccts[0].I - M.by.db.I) < 0.01 ? true : [m.L, m.ccts[0].I, M.by.db.I];`);
await T("Power: the PoE a rack's switches give counts in its circuit, its board and the data centre schedule, as in the rack budget", `
  const items = [{id:"db", k:"pw_db", tag:"DB-1", x:0, y:0, p:{ph:"3"}}, {id:"r", k:"dc_rack", tag:"RK-01", x:5, y:0, p:{u:42, db:"db", cct:"E1", eq:[{id:"s", t:"switch", u:40, h:1, ports:24, w:60, poe:370, n:"SW1"}]}}], plinks = [];
  for(let i = 1; i <= 20; i++){ items.push({id:"c" + i, k:"cam_dome", tag:"C" + i, x:i, y:9, p:{}}); plinks.push({id:"l" + i, a:"D:c" + i, b:"E:r:s:" + i}); }
  const d = {upm:1, items, plinks, cables:[]}, W = dwRkBudget(items[1], d).W, c = dwMepModel(d).by.db.ccts[0], R = dwMepDc(d).racks[0];
  const own = JSON.parse(JSON.stringify(d)); own.items[1].p.kw = 2;
  return W > 300 && Math.abs(c.w - W) < 1 && Math.abs(R.eqW - W) < 1 && dwMepModel(own).by.db.ccts[0].w === 2000 ? true : [W, c.w, R.eqW];`);
const rN_gen = `{upm:1, lvl:"GF", title:"P", paper:"A3", trays:[], zones:[], revs:[], cables:[], items:[{id:"tx", k:"pw_tx", tag:"TR-01", x:0, y:0, p:{ph:"3", kva:630}}, {id:"g", k:"pw_gen", tag:"GEN-01", x:0, y:5, p:{ph:"3", kva:20}}, {id:"ats", k:"pw_ats", tag:"ATS-01", x:5, y:0, p:{ph:"3", fed:"tx", fed2:"g"}}, {id:"m", k:"pw_mdb", tag:"MDB-01", x:9, y:0, p:{ph:"3", fed:"ats"}}, {id:"e", k:"pw_mot", tag:"EQ-1", x:12, y:0, p:{db:"m", w:60000, ph:"3", cct:"E1"}}]}`;
await T("Power: a standby generator is on the single-line diagram, beside what it backs up", `const d = ${rN_gen}; const pg = dwMepSheetPages(d, "sld", 40); return pg.length === 1 && pg[0].join() === "tx,g" ? true : pg;`);
await T("Power: a standby generator is checked against the load it takes over (20 kVA for 66.7 kVA)", `const d = ${rN_gen}; const r = dwMepDcRows(d).rows.find(x => x[0] === "GEN-01"), big = JSON.parse(JSON.stringify(d)); big.items[1].p.kva = 100; const r2 = dwMepDcRows(big).rows.find(x => x[0] === "GEN-01");
  return /66\\.7 kVA.*333%/.test(r[8]) && /ATS-01/.test(r[6]) && /66\\.7 kVA, 67%/.test(r2[8]) && !/keep under/.test(r2[8]) ? true : [r, r2];`);
await T("Schedules: a sheet of many short cables stays on the sheet (heading lines are taller than rows)", `
  const items = [{id:"f", k:"ftth_fat", tag:"FAT", x:0, y:0, p:{}}], cables = []; for(let i = 1; i <= 80; i++){ items.push({id:"n" + i, k:"ftth_ont", tag:"ONT-" + i, x:i, y:9, p:{}}); cables.push({id:"c" + i, t:"fdrop", from:"f", to:"n" + i, pts:[0, 0, i, 9], tag:"F-" + i}); }
  const d = {upm:1, items, cables, trays:[]}, low = ["A1", "A2", "A3", "A4"].map(p => { const G = dwSheetGeom(d, p), L = dwMepSheetPages(d, "fib", dwMepPer(d, p)); return Math.min(...L.map(c => { const S = new DwSvg(); S.page(G.W, G.H); return dwMepTable(S, dwCbCoreRows(d).w, c, G.area, G.f) - G.area.y; })); });
  const n = dwMepSheetPages(d, "fib", 60).flat().filter(r => Array.isArray(r)).length; return low.every(y => y > 5) && n === dwCbCoreRows(d).rows.filter(r => Array.isArray(r)).length ? true : [low, n];`);
await T("Riser: floors written GF, FF, SF, TF, RF and -1 stand in their order", `const k = ["-1", "GF", "FF", "SF", "TF", "RF"].map(dwMepLevelKey); return k.every((v, i) => !i || v > k[i - 1]) && dwMepLevelKey("B2") === -2 && dwMepLevelKey("3") === 3 ? true : k;`);
await T("Riser: the feeder of a board on the same floor does not run through the boxes between", `
  const d = {id:"p", title:"P", lvl:"GF", upm:1, paper:"A3", cables:[], trays:[], revs:[], zones:[], items:[{id:"m", k:"pw_mdb", tag:"MDB", x:0, y:0, p:{}}].concat([1, 2, 3].map(i => ({id:"b" + i, k:"pw_db", tag:"DB-" + i, x:i, y:0, p:{fed:"m"}})))};
  const L = [], P = {style(){}, text(){}, circle(){}, path(s, z){ L.push([s, z]); }}, was = state.drawings; state.drawings = [d];
  try{ dwMepPaintRiser(P, d, ["riser"], {x:22, y:12, w:270, h:273}, 0.66); }finally{ state.drawings = was; }
  const box = L.filter(x => x[1] && x[0][0].length === 8).map(x => x[0][0]), lines = L.filter(x => !x[1] && x[0][0].length >= 4).map(x => x[0][0]);
  const hit = lines.filter(p => { for(let i = 2; i < p.length; i += 2){ if(Math.abs(p[i + 1] - p[i - 1]) > 0.01) continue; if(box.filter(b => p[i + 1] > b[1] + 0.1 && p[i + 1] < b[5] - 0.1 && Math.max(p[i], p[i - 2]) > b[0] + 0.1 && Math.min(p[i], p[i - 2]) < b[2] - 0.1).length) return true; } return false; });
  return box.length === 4 && hit.length === 0 ? true : [box.length, hit.length];`);
await T("Riser: 60 racks on a floor are boxes wide enough to read", `
  const items = []; for(let i = 1; i <= 60; i++) items.push({id:"r" + i, k:"dc_rack", tag:"RK-" + i, x:i, y:3, p:{kw:6}}); items.push({id:"u", k:"dc_ups", tag:"UPS", x:0, y:0, p:{}});
  const d = {id:"q", title:"DC", lvl:"GF", upm:1, paper:"A3", items, cables:[], trays:[], revs:[], zones:[]}, B = [], P = {style(){}, text(){}, circle(){}, path(s, z){ if(z && s[0].length === 8) B.push(s[0]); }}, was = state.drawings; state.drawings = [d];
  try{ dwMepPaintRiser(P, d, ["riser"], {x:22, y:12, w:270, h:273}, 0.66); }finally{ state.drawings = was; }
  const over = B.some((a, i) => B.some((b, j) => j > i && a[0] < b[2] - 0.01 && b[0] < a[2] - 0.01 && a[1] < b[5] - 0.01 && b[1] < a[5] - 0.01)); return B.length === 61 && B.every(b => b[2] - b[0] >= 9 && b[5] - b[1] >= 4 && b[1] > 12) && !over ? true : [B.length, Math.min(...B.map(b => b[2] - b[0])), over];`);
await T("Renaming a board keeps the breaker, cable and words typed for its feeder; renaming a rack keeps the racks fed from it (two tags swapped too)", `
  const d = {items:[{id:"m", k:"pw_mdb", tag:"MDB", x:0, y:0, p:{cc:{"DB-1":{cb:80}, "DB-2":{d:"Pumps"}}}}, {id:"a", k:"pw_db", tag:"DB-1", x:0, y:0, p:{fed:"m"}}, {id:"b", k:"pw_db", tag:"DB-2", x:0, y:0, p:{fed:"m"}},
    {id:"r", k:"dc_rack", tag:"RK-01", x:0, y:0, p:{eq:[]}}, {id:"s", k:"dc_rack", tag:"RK-02", x:0, y:0, p:{eq:[], up:"RK-01"}}]};
  d.items[1].tag = "DB-2"; d.items[2].tag = "DB-1"; d.items[3].tag = "MDF"; dwTagsMoved(d, [["MDB", "MDB"], ["DB-1", "DB-2"], ["DB-2", "DB-1"], ["RK-01", "MDF"], ["RK-02", "RK-02"]]);
  const c = dwMepModel(d).by.m.ccts, f = k => c.find(x => x.kid.id === k); return f("a").cb === 80 && f("b").d === "Pumps" && f("b").cb !== 80 && d.items[4].p.up === "MDF" ? true : [JSON.stringify(d.items[0].p.cc), d.items[4].p.up];`);
await T("Racks: a switch renamed, or numbered anew by a unit added above it, keeps its devices", `
  const d = {upm:1, items:[{id:"r", k:"dc_rack", tag:"RK-01", x:0, y:0, p:{u:42, eq:[{id:"s1", t:"switch", u:20, h:1, ports:24}, {id:"s2", t:"switch", u:10, h:1, ports:24, n:"SW-B"}]}}, {id:"c1", k:"cam_dome", tag:"C1", x:1, y:1, p:{sw:"RK-01-SW1", port:"1", swa:1}}, {id:"c2", k:"cam_dome", tag:"C2", x:1, y:1, p:{sw:"RK-01-SW-B", port:"2"}}], cables:[], undo:[]};
  const was = _dwE, on = dwEdChanged, pa = dwRackPaint; _dwE = {d, id:"d", canEdit:true, undo:[], redo:[], rackId:"r", view:{}}; let e = "";
  try{ dwEdChanged = () => {}; dwRackPaint = () => {}; window.dwRackSet(1, "n", "CORE"); window.dwRackSet(1, "u", "30", 1); window.dwRackAdd(); window.dwRackSet(2, "t", "switch", 0, 1); }catch(x){ e = x.message; } finally { dwEdChanged = on; dwRackPaint = pa; _dwE = was; }
  const M = dwRkModel(d), s1 = M.eqs["r:s1"].name; return !e && s1 !== "RK-01-SW1" && d.items[1].p.sw === s1 && d.items[2].p.sw === "RK-01-CORE" ? true : [e, s1, d.items[1].p.sw, d.items[2].p.sw];`);
await T("ELV diagram: cameras whose switch is typed by its short name stand under that switch, with its ports and PoE", `
  const d = {upm:1, cables:[], items:[{id:"a", k:"dc_rack", tag:"RK-01", x:0, y:0, p:{eq:[{id:"s", t:"switch", u:1, n:"SW-01", ports:8, poe:20}]}}, {id:"c1", k:"cam_dome", tag:"C1", x:0, y:0, p:{sw:"SW-01", port:"1"}}, {id:"c2", k:"cam_dome", tag:"C2", x:0, y:0, p:{sw:"RK-01-SW-01", port:"2"}}, {id:"c3", k:"cam_dome", tag:"C3", x:0, y:0, p:{sw:"ELSEWHERE"}}]};
  const g = dwElvTrees(d)[0].groups; return g.length === 2 && g.some(x => x.lb === "RK-01-SW-01" && x.leaves.length === 2 && /PoE/.test(x.sub)) && g.some(x => x.lb === "ELSEWHERE") ? true : g.map(x => [x.lb, x.sub]);`);
await T("ELV diagram: the line from a head end to its only group is not broken", `
  const d = {upm:1, cables:[], trays:[], items:[{id:"n", k:"nvr", tag:"NVR", x:0, y:0, p:{}}, {id:"c1", k:"cam_dome", tag:"C1", x:0, y:0, p:{}}]}, L = [], P = {style(){}, text(){}, circle(){}, path(s, z){ if(!z) L.push(s[0]); }};
  dwElvPaint(P, d, dwElvPages(d, 60)[0], {x:22, y:12, w:270, h:273}, 0.66); const v = L.filter(p => p[0] === p[2]).slice(0, 2), h = L.find(p => p[1] === p[3] && Math.abs(p[1] - v[0][3]) < 1e-6);
  return v.length === 2 && (Math.abs(v[0][0] - v[1][0]) < 1e-6 || (h && Math.min(h[0], h[2]) <= Math.min(v[0][0], v[1][0]) + 1e-6 && Math.max(h[0], h[2]) >= Math.max(v[0][0], v[1][0]) - 1e-6)) ? true : [v, h];`);
await T("ELV diagram: two racks that name each other as uplink are still on it", `
  const d = {upm:1, cables:[], items:["1", "2"].map(n => ({id:"r" + n, k:"dc_rack", tag:"R" + n, x:0, y:0, p:{up:n === "1" ? "R2" : "R1", eq:[{id:"s", t:"switch", u:1}]}}))}; const t = dwElvTrees(d).filter(x => x.sys === "net"); return t.length === 1 && t[0].groups.length === 2 ? true : t.length;`);
await T("Power: a UPS takes its load evenly from the three phases of the board that feeds it", `
  const M = dwMepModel({upm:1, items:[{id:"m", k:"pw_mdb", tag:"MDB", x:0, y:0, p:{ph:"3"}}, {id:"u", k:"dc_ups", tag:"UPS", x:0, y:0, p:{ph:"3", fed:"m"}}, {id:"r", k:"dc_rack", tag:"R", x:0, y:0, p:{kw:9, db:"u", cct:"1"}}]}), m = M.by.m;
  return Math.round(m.L[0]) === 3000 && Math.round(m.L[2]) === 3000 && Math.abs(m.ccts[0].I - 14.43) < 0.05 && M.by.u.I > 40 ? true : [m.L, m.ccts[0].I, M.by.u.I];`);
await T("BOQ: rack units of different heights are separate lines, and an ordinary rack's fans and air conditioner are in it", `
  const d = {upm:1, cables:[], items:[{id:"r", k:"dc_rack", tag:"RK-01", x:0, y:0, p:{u:42, w:600, d:1000, fans:4, fanm3:160, ac:800, eq:[{t:"blank", u:1, h:5}, {t:"blank", u:10, h:1}, {t:"blank", u:12, h:5}, {t:"server", u:20, h:1}, {t:"server", u:22, h:2}]}}]};
  const q = n => (dwBoqRows(d).find(r => r[1] === n) || [])[5]; return q("Blanking panel (5 U)") === 2 && q("Blanking panel") === 1 && q("Server") === 1 && q("Server (2 U)") === 1 && q("Cooling fan 160 m³/h") === 4 && q("Enclosure air conditioner 800 W") === 1 ? true : dwBoqRows(d).map(r => r[1] + "=" + r[5]);`);
await T("Racks: the panel counts a U with a unit in front and one behind once, as the rack sheet does", `
  const it = {id:"r", k:"dc_rack", tag:"R", x:0, y:0, p:{u:42, d:1000, eq:[{t:"switch", u:40, h:1}, {t:"patch", u:40, h:1, sd:"r"}]}}, was = _dwE; let h = ""; try{ _dwE = {d:{items:[it], upm:1}, canEdit:true}; h = dwEnRackSecHTML(it); } finally { _dwE = was; } return /[^0-9]1 of 42 U used/.test(h) ? true : h.match(/\\d+ of \\d+ U used/);`);
await T("Racks: a rack made an outdoor box leaves no units on the load schedule, the budget and the labels, and gets them back", `
  const it = {id:"r", k:"dc_rack", tag:"BX", x:0, y:0, p:{u:42, w:600, d:1000, eq:[{id:"q", t:"server", u:1, h:2, w:500, n:"SRV"}]}}, d = {upm:1, items:[it], cables:[]};
  it.p.rt = "box"; dwEnOnSet("p.rt", it, "box"); const a = [dwMepLoadW(it), dwRkBudgetRows(d).rows.length, dwRkLabelList(d).length]; it.p.rt = "floor"; dwEnOnSet("p.rt", it, "floor");
  return a.join() === "0,0,0" && it.p.eq.length === 1 && it.p.eq[0].n === "SRV" && !("eqx" in it.p) ? true : [a, it.p.eq];`);
await T("Voltage drop is worked out also for a cable drawn from the device to its board", `
  const mk = (a, b) => ({upm:1, items:[{id:"db", k:"pw_db", tag:"DB-1", x:0, y:0, p:{ph:"3"}}, {id:"e", k:"pw_mot", tag:"EQ-1", x:80, y:0, p:{w:5000, db:"db"}}], cables:[{id:"c", t:"pwr25", from:a, to:b, pts:[0, 0, 80, 0], vert:0}]});
  const f = d => dwCbVd(d.cables[0], d).pct, a = f(mk("db", "e")), b = f(mk("e", "db")); return a > 13 && Math.abs(a - b) < 1e-9 ? true : [a, b];`);
await T("Voltage drop: the power cable of a camera into a rack is not worked out for the whole rack", `
  const d = {upm:1, items:[{id:"r", k:"dc_rack", tag:"R", x:0, y:0, p:{eq:[{t:"server", u:1, h:2, w:4000}]}}, {id:"c", k:"cam_ptz", tag:"C", x:50, y:0, p:{w:30}}, {id:"i", k:"pw_iso", tag:"I", x:50, y:0, p:{}}], cables:[{id:"p", t:"pwr15", from:"c", to:"r", pts:[0, 0, 50, 0]}, {id:"q", t:"pwr25", from:"r", to:"i", pts:[0, 0, 5, 0]}]};
  const a = dwCbVd(d.cables[0], d), b = dwCbVd(d.cables[1], d); return a.W === 30 && a.src === "C" && b.W === 4000 ? true : [a.W, a.src, b.W];`);
await T("Fibre: cables joined in a splice closure need sleeves there, not pigtails, adapters and patch cords", `
  const d = {upm:1, items:[{id:"a", k:"net_odf", tag:"A", x:0, y:0, p:{}}, {id:"j", k:"ftth_clo", tag:"JC", x:50, y:0, p:{}}, {id:"b", k:"net_odf", tag:"B", x:90, y:0, p:{}}], cables:[{id:"1", t:"fsm", fc:24, sys:"net", from:"a", to:"j", pts:[0, 0, 50, 0]}, {id:"2", t:"fsm", fc:24, sys:"net", from:"j", to:"b", pts:[50, 0, 90, 0]}]};
  const S = dwCbAccAll(d), n = p => S.keys.filter(k => k.indexOf(p + "|") === 0 || k === p).reduce((a, k) => a + S.tot[k], 0); return n("pig") === 48 && n("slv") === 72 && n("tray") === 4 ? true : S.keys.map(k => k + "=" + S.tot[k]);`);
await T("Fibre cores: one spare core reads 24, Aqua (not 24–24, Aqua–Aqua)", `const d = {upm:1, items:[], cables:[{id:"c2", t:"fos2o", fc:24, fu:23, pts:[0, 0, 9, 0], tag:"F2"}]}; const r = dwCbCoreRows(d).rows.filter(x => Array.isArray(x)).pop(); return String(r[1]) === "24" && r[3] === "Aqua" && r[8] === "Spare" ? true : r;`);
await T("Cable accessories: the note on a rack's patch panels is printed once", `
  const d = {upm:1, items:[{id:"r", k:"dc_rack", tag:"RK-01", x:0, y:0, p:{eq:[{t:"patch", u:1, h:1}]}}, {id:"a", k:"cam_dome", tag:"C1", x:5, y:0, p:{}}, {id:"b", k:"net_ap", tag:"A1", x:5, y:5, p:{}}], cables:[{id:"1", t:"cat6", from:"a", to:"r", pts:[0, 0, 5, 0]}, {id:"2", t:"cat6a", from:"b", to:"r", pts:[0, 0, 5, 0]}]}; const n = dwCbAccAll(d).note; return n.length === 1 ? true : n;`);
await T("Cables: the list of all cables offers this drawing's own types, not those of another drawing", `
  dwCbReg({cbX:[{id:"r12o", lb:"Special of another", fam:"cu"}]}); const d = {items:[], cables:[], upm:1, cbX:[{id:"r12m", lb:"Mine", fam:"cu", sys:"net"}]}; dwCbReg(d); const was = _dwE; let h = ""; try{ _dwE = {d, cbAll:true, canEdit:true, view:{}}; h = dwCbHintSel(); } finally { _dwE = was; delete DW_CABLES.x_r12o; delete DW_CABLES.x_r12m; } return h.indexOf("Special of another") < 0 && h.indexOf(">Mine<") > 0 ? true : "offered";`);
await T("My own items: removing one takes it off the links and out of the bill of quantities", `
  const d = {catX:[{id:"q", lb:"Bracket", u:"No."}], items:[], cables:[{id:"1", t:"cat6", pts:[0, 0, 5, 0], acc:{"x|q":2}}], upm:1}, was = _dwE, on = dwEdChanged, op = window.dwCbCatOpen; try{ _dwE = {d, canEdit:true, undo:[], redo:[], view:{}}; dwEdChanged = () => {}; dwCbCatOpen = () => {}; window.dwCbCatDel("x", "q"); } finally { dwEdChanged = on; dwCbCatOpen = op; _dwE = was; }
  const b = dwBoqRows(d).map(r => r[1]); return !b.some(x => /My item|Bracket/.test(x)) && !d.catX ? true : b;`);
await T("Power: a circuit typed l1 is circuit L1; choosing a board here drops the board on another floor", `
  const it = {id:"e", k:"lt_pan", tag:"L", x:0, y:0, p:{db:"b", cct:"l1"}}, B = {id:"b", k:"pw_db", tag:"M", x:0, y:0, p:{fedTag:"SMDB-B1", fed:"m"}}; dwCbOnSet("p.cct", it, "l1"); dwCbOnSet("p.fed", B, "m");
  const M = dwMepModel({items:[{id:"m", k:"pw_mdb", tag:"MDB", x:0, y:0, p:{}}, B, it, {id:"e2", k:"lt_pan", tag:"L2", x:0, y:0, p:{db:"b", cct:"L1"}}]}).by.b; return M.ccts.length === 1 && !M.warn.some(x => /another floor/.test(x)) ? true : [M.ccts.length, M.warn];`);
await T("Containment: a tray made a conduit takes a conduit size, and back", `
  const t = {id:"t", t:"conduit", w:150, h:50, pts:[0, 0, 9, 0]}; dwCbOnSet("t", t, "conduit"); const a = [t.w, "h" in t]; t.t = "ladder"; dwCbOnSet("t", t, "ladder"); return a.join() === "25,false" && t.w === 300 && t.h === 100 ? true : [a, t.w, t.h];`);
await T("3D: a wall board with its own size typed hangs on the wall", `
  const V = [], G = function(){ return {position:{set(x, y, z){ V.push(z); }}, rotation:{}, add(){}}; }, was = globalThis.THREE; const kit = _dw3MdKit, db = _dw3MdDb, cab = _dw3MdCab; let r;
  try{ _dw3MdKit = () => ({}); _dw3MdDb = _dw3MdCab = G; const f = p => { V.length = 0; dw3MdItem({add(){}, children:[]}, {id:"b", k:"pw_db", x:0, y:0, a:0, p}, x => x, y => y, () => ({})); return V[0]; };
    r = [f({sz:"c", szo:"w24", mw:500, mh:700, md:150}), f({sz:"c", szo:"f48", mw:700, mh:1600, md:300}), f({sz:"w24"}), f({sz:"c", szo:"w24", mw:800, mh:2000, md:600})]; }finally{ _dw3MdKit = kit; _dw3MdDb = db; _dw3MdCab = cab; }
  return r[0] > 1 && r[1] === 0 && r[2] > 1 && r[3] === 0 ? true : r;`);
await T("Power: boards that share racks as feeds A and B are sized for the whole load when the other feed fails, and the board above both is not counted twice", `
  const d = {upm:1, items:[{id:"m", k:"pw_mdb", tag:"MDB", x:0, y:0, p:{ph:"3"}}].concat(["a", "b"].map(k => ({id:k, k:"dc_pdu", tag:"PDU-" + k.toUpperCase(), x:0, y:0, p:{ph:"3", kva:20, fed:"m"}})), [1, 2, 3, 4, 5, 6].map(i => ({id:"r" + i, k:"dc_rack", tag:"R" + i, x:i, y:0, p:{kw:5, db:"a", cct:String(i), db2:"b", cct2:String(i)}}))), cables:[]};
  const M = dwMepModel(d), A = M.by.a, m = M.by.m; return Math.round(A.dem) === 15000 && A.inc === 63 && A.warn.some(w => /33\\.3 kVA when the other feed fails: 167%/.test(w)) && m.ccts.every(c => c.cb === 63 && c.cab === "16 mm²") && Math.round(m.dem) === 30000 && !m.sb ? true : [A.dem, A.inc, A.warn, m.ccts.map(c => c.cb), m.dem, m.sb];`);
await T("Power: numbering the loads gives a 3-phase motor and each rack a circuit of its own", `
  const d = {upm:1, items:[{id:"b", k:"pw_db", tag:"DB", x:0, y:0, p:{}}].concat([1, 2, 3].map(i => ({id:"r" + i, k:"dc_rack", tag:"R" + i, x:i, y:0, p:{db:"b", eq:[{t:"switch", u:1, w:60}]}})), [{id:"m", k:"pw_mot", tag:"M", x:9, y:0, p:{db:"b", ph:"3", w:900}}, {id:"m2", k:"pw_mot", tag:"M2", x:9.5, y:0, p:{db:"b", w:500}}, {id:"m3", k:"pw_mot", tag:"M3", x:9.7, y:0, p:{db:"b", w:500}}], [1, 2, 3].map(i => ({id:"l" + i, k:"lt_pan", tag:"L" + i, x:i, y:4, p:{db:"b"}}))), cables:[]};
  const n = dwMepAutoCircuits(d, "b"), g = {}; d.items.slice(1).forEach(it => { (g[it.p.cct] = g[it.p.cct] || []).push(it.id); }); const s = Object.values(g).map(x => x.join("+")).sort().join(" "); return n === 9 && s === "l1+l2+l3 m m2+m3 r1 r2 r3" ? true : [n, s];`);
await T("Racks: in a rack from before v307 the recorder of a camera and its patching stay with their unit when one above is removed", `
  const d = {upm:1, cables:[], plinks:[{id:"p", a:"D:c", b:"E:r:#3:5"}], items:[{id:"r", k:"dc_rack", tag:"R", x:0, y:0, p:{eq:[{t:"patch", u:40}, {t:"nvr", u:30, n:"NVR-A"}, {t:"nvr", u:20, n:"NVR-B"}, {t:"switch", u:10, n:"SW-X"}]}}, {id:"c", k:"cam_dome", tag:"C", x:0, y:0, p:{nvr:"Q:r:#1"}}]};
  const was = _dwE, on = dwEdChanged, pa = dwRackPaint; try{ _dwE = {d, id:"d", canEdit:true, undo:[], redo:[], rackId:"r", view:{}}; dwEdChanged = () => {}; dwRackPaint = () => {}; window.dwRackDel(0); } finally { dwEdChanged = on; dwRackPaint = pa; _dwE = was; }
  const M = dwRkModel(d), N = dwRkNvrOf(M, d.items[1]).N, S = dwRkDevSw(M, d.items[1]); return N && N.name === "R-NVR-A" && S.name === "R-SW-X" ? true : [N && N.name, S.name];`);
}

head("v347 · PLANS FROM LENGTH AND WIDTH, BUILDINGS");
{
const rN = 13, rN_MK = `const keep = state.drawings, keepE = _dwE, mk = (o, n) => { const R = dwTplFloors(dwTplOpts(o)), D = _dwTpDocs(R, {nm:n || "Tower", no:"DWG-1", paper:"A1", project:"P"}); D.forEach(d => { _dwDefaults(d); delete d._ok; }); state.drawings = D; return D; }, back = () => { state.drawings = keep; _dwE = keepE; };
  try{ `, rN_END = ` } finally { back(); }`;
const rN_RISER = `const D = mk({ty:"off", L:30, W:18, nf:3, nb:0, rf:false}), g = D[0], a = D[2], rk = (d, x) => { const it = {id:"rk", k:"dc_rack", x, y:3, a:0, tag:"RK-" + d.bld.lb, p:{}}; d.items.push(it); return it; }; rk(a, 3); rk(g, 9);
  const c = {id:"c1", t:"cat6a", pts:[3, 3, 5, 3], from:"rk", to:"", tag:"CB", vert:3, xf:{d:g.id, it:"rk"}}; a.cables.push(c); `;
await T("a concrete roof beside a hall of 8 m sits on the room's own walls, not at the hall's height", rN_MK + `
  const bad = []; [["fact", 60, 36], ["fact", 24, 16], ["wh", 48, 24]].forEach(([ty, L, W]) => mk({ty, L, W, nf:1}).forEach(d => d.rooms.forEach(r => { if(r.rf !== "slab") return; const R = dwhRoof(d, r); if(!R || R.eh > 4.2) bad.push(ty + " " + r.nm + " " + (R && R.eh)); })));
  const d = mk({ty:"fact", L:60, W:36, nf:1})[0], h = dwhRoof(d, d.rooms.find(r => r.nm === "Production hall")); return bad.length ? bad.join() : h.eh === 8 || h.eh;` + rN_END);
await T("the stairs of a ready-made plan have treads one can climb (20 cm and more), also beside a cross corridor and in a narrow building", rN_MK + `
  const bad = []; [["hosp", 54, 40], ["tel", 48, 40], ["off", 36, 12], ["bank", 30, 10], ["dc", 48, 18], ["dc", 48, 24], ["fact", 40, 16], ["fact", 60, 20], ["apt", 40, 34]].forEach(([ty, L, W]) => mk({ty, L, W, nf:3, nb:0}).forEach(d => { if(d.bld.rf) return; d.fx.filter(f => f.k === "stairU").forEach(f => { const g = (f.dp - 1.3) / (f.p.n / 2); if(g < 0.2) bad.push(ty + " " + L + "x" + W + " " + d.bld.lb + " " + g.toFixed(2)); }); }));
  return bad.length ? bad.slice(0, 8).join("; ") : true;` + rN_END);
await T("a data centre of any size has a data hall with racks, a bank its banking hall and a telecom company its customer hall", `
  const bad = [], need = {dc:/Data hall/, bank:/Banking hall/, tel:/Customer service hall/}; [["dc", 24, 14], ["dc", 30, 15], ["dc", 36, 18], ["dc", 48, 18], ["dc", 20, 26], ["bank", 15, 25], ["bank", 12, 20], ["bank", 22, 40], ["tel", 14, 24], ["tel", 12, 18]].forEach(([ty, L, W]) => { const f = dwTplFloors(dwTplOpts({ty, L, W, nf:1}), 0).floors[0]; if(!f.rooms.some(r => need[ty].test(r.nm))) bad.push(ty + " " + L + "x" + W); if(ty === "dc" && !f.items.some(i => i.k === "dc_rack")) bad.push(ty + " " + L + "x" + W + " no racks"); });
  return bad.length ? bad.join("; ") : true;`);
await T("a telecom company with one row of rooms has its hall and a way in from the street", rN_MK + `
  const d = mk({ty:"tel", L:31, W:8.6, nf:4, nb:0})[0], out = dwOpenRows(d, "door").filter(x => !/\\//.test(x.rooms)); return d.rooms.some(r => /Customer service hall/.test(r.nm)) && out.length > 0 ? true : out.length + " doors to the street; " + d.rooms.map(r => r.nm).join();` + rN_END);
await T("asked for three light wells, a building keeps its second stair", `
  return [["off", 36, 18], ["apt", 28, 22], ["shell", 36, 20]].every(([ty, L, W]) => _tpCtx(dwTplOpts({ty, L, W, nf:4, nb:1, wells:3})).core.filter(q => q.k === "stair").length === 2) || "a stair is missing";`);
await T("the head of the car ramp does not close the end of a corridor", `
  const c = _tpCtx(dwTplOpts({ty:"off", L:76.7, W:26.4, nf:4, nb:1})), e = c.ramp.r[3]; return !c.cors.some(q => e > q[0] + 0.01 && e < q[1] && q[1] - e < 1.4) || JSON.stringify([c.ramp, c.cors]);`);
await T("a floor of a very large building fits one record", rN_MK + `
  const m = Math.max(...mk({ty:"hosp", L:300, W:200, nf:2, nb:0, rf:false}).map(d => dwDocBytes(d))); return m <= 1000000 ? true : m + " bytes";` + rN_END);
await T("a cable to another floor has its To in the cable schedule and the core table, and both its ends in the accessories", rN_MK + rN_RISER + `
  const s = dwCbSchedRows(a), row = (s.rows || s).find(r => Array.isArray(r) && r[0] === "CB"), n = dwCbAcc(c, a).rows.filter(r => /^pc\\|/.test(r.k)).reduce((t, r) => t + r.q, 0);
  c.t = Object.keys(DW_CABLES).find(k => dwCbFam(k) === "fib"); a.updatedAt += "x"; const core = JSON.stringify(dwCbCoreRows(a).rows);
  const pan = d => Object.entries(dwCbAccAll(d).tot).filter(([k]) => /^odfp/.test(k)).reduce((t, [, v]) => t + v, 0); if(pan(g) !== 1 || pan(a) !== 1) return "fibre panels: " + pan(g) + " on the floor it goes to, " + pan(a) + " on its own";
  return row && /GF . RK-GF/.test(row[4]) && n === 2 && /GF . RK-GF/.test(core) ? true : JSON.stringify([row, n, core.slice(0, 120)]);` + rN_END);
await T("a cable that goes on to another floor is not turned round", rN_MK + rN_RISER + `
  const was = window.toast; _dwE = {id:a.id, d:a, sel:{t:"cable", id:"c1"}, undo:[], redo:[], view:{}}; const p0 = c.pts.join(), k = [dwEdBegin, dwEdChanged, dwEdPanel]; try{ dwEdBegin = dwEdChanged = dwEdPanel = () => {}; dwCableReverse(); }finally{ [dwEdBegin, dwEdChanged, dwEdPanel] = k; } return c.from === "rk" && c.pts.join() === p0 ? true : JSON.stringify(c);` + rN_END);
await T("the name, height or place of a floor changed from the building's window is not taken back by the drawing's Undo, and Save still asks when someone else saved the floor", rN_MK + `
  const D = mk({ty:"off", L:24, W:14, nf:2, nb:0, rf:false}), r0 = D[1]; r0.updatedAt = "2026-12-25T09:05:00.000Z"; r0.updatedBy = "Other";
  _dwE = {id:r0.id, d:dwClone(r0), baseAt:"2026-12-25T08:00:00.000Z", dirty:true, undo:[JSON.stringify(r0)], redo:[], view:{}, sel:null}; const E = _dwE, k = [fbSave, dwEdChanged, dwEdRenderContent, dwEdTitle];
  try{ fbSave = async () => "ok"; dwEdChanged = dwEdRenderContent = dwEdTitle = () => {}; return dwBldPatch([{id:r0.id, mut:q => { q.bld.h = 5; }}]).then(() => { [fbSave, dwEdChanged, dwEdRenderContent, dwEdTitle] = k; const u = JSON.parse(E.undo[0]).bld.h, cur = state.drawings.find(x => x.id === r0.id); const ok = u === 5 && E.d.bld.h === 5 && cur.updatedAt !== E.baseAt; back(); return ok ? true : JSON.stringify([u, E.d.bld.h, E.baseAt, cur.updatedAt]); }); }catch(e){ [fbSave, dwEdChanged, dwEdRenderContent, dwEdTitle] = k; throw e; }
  } finally { }`);
W("the building's window follows what others save and what Undo brings back", /dwBldOnData\(\);/.test(src("28-dwg-editor.js")) && /function dwBldOnData\(\)/.test(src("69-dwg-building.js")));
W("a duplicated building does not carry the addresses and serial numbers of the first", /delete it\.dev; if\(it\.p\)\{ delete it\.p\.ip; delete it\.p\.mac; delete it\.p\.sn; \}/.test(src("69-dwg-building.js").slice(src("69-dwg-building.js").indexOf("window.dwBldDup"), src("69-dwg-building.js").indexOf("// ── A new floor"))));
W("the cover of a building's set does not call the building's name what it is issued for, and prints no empty line", !/purpose:F\[0\]\.bld\.nm/.test(src("71-dwg-stack-out.js")) && /filter\(r => r\[1\] !== "—"\)/.test(src("60-dwg-tools.js")));
W("the 3D of an open floor is made again after any change on it, also past the 60 steps back that are kept", /_dwB3Hash\(JSON\.stringify\(\[d\.walls/.test(src("71-dwg-stack-out.js")));
await T("in 3D a column goes up to its own walls: those of a factory's office block do not come out of its roof", rN_MK + `
  const d = mk({ty:"fact", L:48, W:26, nf:1})[0], m = dwArchModel(d), top = 8, back = d.cols.filter(c => c.y > 25.5), all = d.cols.map(c => dw3ColH(d, m, c, top)); return back.length > 3 && back.every(c => dw3ColH(d, m, c, top) < 4) && all.some(h => h === 8) ? true : JSON.stringify(all);` + rN_END);
const rN_PASTE = `const D = mk({ty:"off", L:24, W:14, nf:2, nb:0, rf:false}), g = D[0], a = D[1], it = (d, id, x, tag) => { const o = {id, k:"cam_dome", x, y:3, a:0, tag, p:{}}; d.items.push(o); return o; };
  it(a, "c1", 3, "CAM-1F-01"); it(g, "c9", 9, "CAM-GF-01"); a.cables.push({id:"k1", t:"cat6a", pts:[3, 3, 6, 3], from:"c1", to:"", tag:"C-1F-01"}, {id:"k2", t:"cat6a", pts:[3, 3, 7, 5], from:"c1", to:"", tag:"R-1F-01", xf:{d:g.id, it:"c9"}});
  g.cables.push({id:"k9", t:"cat6a", pts:[9, 3, 12, 3], from:"c9", to:"", tag:"C-GF-01"}); a.zones.push({id:"z1", t:"rf", pts:[1, 1, 4, 1, 4, 4], lb:"RF"});
  const A = {pick:new Set(["s:cctv", "cables", "zones"]), to:new Set([g.id])}; `;
await T("cables copied to a floor get free numbers, one that comes to that floor is not drawn on it again, and an area is not doubled", rN_MK + rN_PASTE + `
  dwBldPaste(g, _dwBcTake(a, A), a, false, A); dwBldPaste(g, _dwBcTake(a, A), a, false, A); const t = g.cables.map(c => c.tag); return new Set(t).size === t.length && !t.some(x => /^R-/.test(x)) && g.zones.length === 1 ? true : JSON.stringify([t, g.zones.length]);` + rN_END);
await T("Undo of a copy takes it out of the open floor too, and leaves the unsaved work on it", rN_MK + rN_PASTE + `
  it(g, "own", 5, "MINE"); _dwE = {id:g.id, d:dwClone(g), baseAt:g.updatedAt, dirty:true, undo:[], redo:[], view:{}, sel:null, els:null}; g.items = g.items.filter(x => x.id !== "own"); const E = _dwE, k = [fbSave, dwEdChanged, dwEdRenderContent, dwEdTitle, dwEdPanel, showUndoBar], buf = _undoBuf, n0 = E.d.items.length;
  fbSave = async () => "ok"; dwEdChanged = dwEdRenderContent = dwEdTitle = dwEdPanel = () => {}; showUndoBar = () => {}; const fin = () => { [fbSave, dwEdChanged, dwEdRenderContent, dwEdTitle, dwEdPanel, showUndoBar] = k; _undoBuf = buf; };
  return (async () => { try{ window._dwBc = Object.assign(A, {did:a.id, rep:false}); await dwBldCopyGo(); const n1 = E.d.items.length; await _undoBuf.onUndo(); return n1 === n0 + 1 && E.d.items.length === n0 && E.d.items.some(x => x.id === "own") ? true : JSON.stringify([n0, n1, E.d.items.length]); }finally{ fin(); back(); } })();
  } finally { }`);
await T("when a floor is made lower with its walls, the cameras hung from the walls come down with them", rN_MK + `
  const D = mk({ty:"off", L:24, W:14, nf:2, nb:0, rf:false}), g = D[1], w = g.walls.find(q => q.ty === "ext" && Math.abs(q.a[1] - q.b[1]) < 0.01), it = {id:"c1", k:"cam_dome", x:(w.a[0] + w.b[0]) / 2 + 0.7, y:w.a[1] + 0.3, a:90, tag:"C", p:dwDefaultProps("cam_dome")}; g.items.push(it); dwCamHNew(it, g); const h0 = Number(it.p.h);
  const k = [fbSave, window.document.getElementById, dwSheetClose], V = {bfH:"3", bfS:"0.25", bfX:"0", bfY:"0", bfT:"T", bfNo:"N", bfLb:"1F"};
  return (async () => { try{ fbSave = async () => "ok"; dwSheetClose = () => {}; document.getElementById = id => id === "bfW" ? {checked:true} : V[id] != null ? {value:V[id]} : null; window._dwBf = g.id; await dwBldFloorSave(); const d = state.drawings.find(x => x.id === g.id), h1 = Number(d.items.find(x => x.id === "c1").p.h), wh = Math.max(...d.walls.map(q => Number(q.h) || 0)); return wh <= 2.76 && h1 < h0 - 0.2 ? true : JSON.stringify([h0, h1, wh, it.p]); }finally{ [fbSave, document.getElementById, dwSheetClose] = [k[0], k[1], k[2]]; back(); } })();
  } finally { }`);
}

head("v347 · DRAWINGS: SITES, POLES, ROUTES AND GAS");
{
const rN_D = `const D = x => Object.assign({id:"t1",v:1,title:"T",sheetNo:"D-1",rev:"0",paper:"A1",scale:-1,sym:6,txt:2.2,upm:1,units:"m",org:[0,0],slack:10,items:[],cables:[],zones:[],notes:[],revs:[],walls:[],opens:[],rooms:[],dims:[],grids:[],cols:[],fx:[],trays:[]}, x),
  it = (id,k,x,y,a,p) => ({id,k,x,y,a:a||0,tag:id.toUpperCase(),p:p||{}}), W = (id,a,b) => ({id,a,b,ty:"int",t:0.2,h:4.5,j:"c"}), gz = (id,x) => ({id,t:"gas",lb:id,pts:[x,0,x+6,0,x+6,5,x,5]}),
  boq = d => dwBoqRows(d).map(r => r.slice(1)), q = (R, re) => R.filter(r => re.test(r[0])).reduce((a, r) => a + r[4], 0); `;
await T("A tower with 6 or 8 bolts per leg is drawn with 6 or 8 holes, as written and ordered", `${rN_D} return [4, 6, 8].every(n => { const G = dwPoGeo(it("p","pole",0,0,0,{pt:"lat4",bolts:n})); return _dwPoBolts(G).pts.length === n && new Set(_dwPoBolts(G).pts.map(String)).size === n; });`);
await T("A pole on a slab has chemical anchors of a length that a slab can take, not the 700 mm of a cast-in bolt", `${rN_D} const G = dwPoGeo(it("p","pole",0,0,0,{pt:"oct",ph:8,mount:"slab"})), F = dwPoGeo(it("p","pole",0,0,0,{pt:"oct",ph:8})), H = dwPoGeo(it("p","pole",0,0,0,{pt:"oct",ph:8,mount:"slab",bl:350})); return G.bl === 290 && F.bl === 700 && H.bl === 350 ? true : [G.bl, F.bl, H.bl].join();`);
await T("A pole on a slab or a wall is bonded to the building's earth in the specification and the materials, as on its elevation", `${rN_D} return [{pt:"wall"}, {pt:"oct", mount:"slab"}].every(p => { const x = it("p","pole",0,0,0,p), d = D({items:[x]}), B = dwPoBomRows(x, d).map(r => r[0]).join("|"), S = dwPoSpecRows(x, d).map(r => r.join(": ")).join("|"); return !/earth rod|inspection pit/i.test(B) && /building earth bar/.test(B) && /building earth bar/.test(S) && !/through the foundation/.test(S); }) && /earth rod/i.test(dwPoBomRows(it("p","pole",0,0,0,{pt:"oct"}), D({})).join("|"));`);
await T("The Excel sheet of poles gives the small moment of a wall mast, not 0", `${rN_D} const x = it("p","pole",0,0,0,{pt:"wall"}), d = D({items:[x]}); let v = null; dwPoXlsx(d, d.items, (n, t, c, r) => { v = r[0][c.indexOf("Base moment (kN·m)")]; }); return v > 0 && v < 0.1 ? true : String(v);`);
await T("Every warning of a pole is printed whole on its sheet", `${rN_D} const x = it("p","pole",0,0,0,{pt:"oct",ph:8,plate:200,fw:300,bl:1500}), c = it("c","cam_ptz",0,0,0,{pole:"p",h:8.4}), d = D({items:[x, c]}), out = [];
  const P = new Proxy({}, {get:(o, k) => k === "text" ? s => { out.push(s); } : () => {}}); dwPoPlan(d, [x], {f:1, area:{x:0, y:0, w:210, h:180}}).paint(P); const t = out.join(" "), w = dwPoMounts(x, d).G.warn; return w.length === 4 && w.every(s => t.includes(s)) ? true : t.slice(-300);`);
await T("The lines of bays under a carport are ordered once", `${rN_D} const a = q(boq(D({items:[it("pb","pk_bays",0,0,0,{n:10})]})), /line marking/), b = q(boq(D({items:[it("pb","pk_bays",0,0,0,{n:10}), it("cp","pk_cp",0,0,0,{n:10})]})), /line marking/), c = q(boq(D({items:[it("cp","pk_cp",0,0,0,{n:10})]})), /line marking/); return a === 55 && b === 55 && c === 55 ? true : [a, b, c].join();`);
await T("The Site sheet in Excel lists the shrubs, and trees with their own size", `${rN_D} let R = []; dwArchSheets(D({items:[it("s1","site_shrub",0,0), it("s2","site_shrub",3,0), it("t1","site_tree",9,0,0,{sz:"c",szo:"palm",mw:4000,md:4000,mh:5000}), it("t2","site_tree",30,0,0,{sz:"palm"})]}), (n, t, c, r) => { if(n === "Site & car park") R = r.map(x => x.join("|")); }); return R.includes("Shrubs||Medium, 1.2 m|2 No.||") && R.includes("Trees||Date palm|1 No.|about 5 m, 4 m crown|") && R.includes("Trees||Date palm|1 No.|about 8 m, 6 m crown|") ? true : R.join(" / ");`);
await T("In 3D what lies on asphalt is drawn on top of it: parking bays, a lawn, a manhole's cover", `${rN_D} if(typeof dwSiteGroundZ !== "function") return "no ground height"; const d = D({items:[it("a1","site_area",0,0,0,{ty:"asph",len:40,wd:40}), it("a2","site_area",0,-14,0,{ty:"grass",len:30,wd:4}), it("b1","pk_bays",-8,3,0,{n:6}), it("m1","ugr_mh",0,-14,0), it("b2","pk_bays",80,3,0,{n:6})]}), z = i => dwSiteGroundZ(d.items[i], d); return z(0) === 0 && z(1) > 0.06 && z(2) > 0.06 && z(3) > z(1) + 0.03 && z(4) === 0 ? true : [0,1,2,3,4].map(z).join();`);
await T("A camera taken off its carport column, or a copy of it, is free of the column", `${rN_D} if(typeof _dwsColFree !== "function") return "stays linked"; const d = D({items:[it("cp","pk_cp",0,0,0,{n:6}), it("c1","cam_bullet",0,0,0,{h:2.6,cpcol:"cp:0"}), it("c2","cam_bullet",5,20,0,{h:2.6,cpcol:"cp:0"})]}), Q = dwPkColPts(d.items[0], d)[0]; d.items[1].x = Q.x + 0.2; d.items[1].y = Q.y; _dwsColFree(d.items[1], d); _dwsColFree(d.items[2], d); return d.items[1].p.cpcol === "cp:0" && d.items[2].p.cpcol == null;`);
await T("The gas of a room is worked out with the height of the drawn room, less its raised floor", `${rN_D} const z = {id:"z",t:"gas",lb:"DC",pts:[0.1,0.1,9.9,0.1,9.9,7.9,0.1,7.9]}, d = D({zones:[z],walls:[W("w1",[0,0],[10,0]),W("w2",[10,0],[10,8]),W("w3",[10,8],[0,8]),W("w4",[0,8],[0,0])],rooms:[{id:"r",x:5,y:4,nm:"DC",no:"1",h:4.2}]}); const a = dwGsCalc(z, d).rh, b = dwGsCalc(Object.assign({}, z, {rf:0.6}), d), c = dwGsCalc(Object.assign({}, z, {rh:3}), d).rh, e = dwGsCalc(gz("x", 40), D({})).rh; return a === 4.2 && b.rh === 3.6 && Math.abs(b.V - b.area * 4.2) < 1e-6 && c === 3 && e === 3 ? true : [a, b.rh, c, e].join();`);
await T("Cylinders drawn in a bank outside the rooms are not ordered a second time for each room", `${rN_D} const Z = [gz("za", 0), gz("zb", 20)], n = I => q(boq(D({zones:Z, items:I})), /^(Gas|Agent) cylinder/); return n([it("c1","sup_cyl",10,9), it("c2","sup_cyl",11,9)]) === 2 && n([]) === 2 ? true : String(n([it("c1","sup_cyl",10,9), it("c2","sup_cyl",11,9)]));`);
await T("Two gas rooms with a cylinder each have no manifold and no check valves; a bank has its own", `${rN_D} const Z = [gz("za", 0), gz("zb", 20), gz("zc", 40)], s = (z, I) => { const S = dwGpSys(D({zones:z, items:I})); return [S.hose, S.cv, S.man, S.sel].join(); }; const a = s(Z.slice(0, 2), [it("c1","sup_cyl",1,1), it("c2","sup_cyl",21,1)]), b = s(Z, [it("c1","sup_cyl",1,1), it("c2","sup_cyl",2,1), it("c3","sup_cyl",10,9), it("c4","sup_cyl",11,9)]), c = s(Z.slice(0, 1), [it("c1","sup_cyl",1,1), it("c2","sup_cyl",2,1)]); return a === "2,0,0,0" && b === "4,4,2,2" && c === "2,2,1,0" ? true : [a, b, c].join(" / ");`);
await T("The riser from the gas cylinder up to its pipe is in the pipe's length", `${rN_D} const d = D({walls:[W("w1",[0,0],[10,0]),W("w2",[10,0],[10,8]),W("w3",[10,8],[0,8]),W("w4",[0,8],[0,0])],rooms:[{id:"r",x:5,y:4,nm:"DC",no:"1",h:4.2}],items:[it("cy","sup_cyl",1,1), it("n1","sup_noz",5,4)],cables:[{id:"p1",t:"gp50",from:"cy",to:"n1",pts:[1,1,1,4,5,4],tag:"GP-1"}]}), c = d.cables[0], L = x => dwCableLen(Object.assign({}, c, x), d); return Math.abs(L({}).vert - 2) < 0.01 && L({vert:1}).vert === 1 && L({lm:20}).total === 22 ? true : JSON.stringify(L({}));`);
await T("A manhole's ducts and cables are all in its schedule, however many", `${rN_D} const P = i => [30,0,45,i], d = D({items:[it("mh","ugr_mh",30,0)], trays:Array.from({length:16}, (_, i) => ({id:"t"+i,t:"conduit",mat:"hdpe",w:110,z:-0.6,pts:P(i),tag:"DUCT-GF-"+String(i+1).padStart(3,"0")})), cables:Array.from({length:16}, (_, i) => ({id:"k"+i,t:"fos2a",from:"mh",to:"",pts:P(i),tag:"CB-GF-"+String(i+1).padStart(3,"0")}))}), R = dwRtMhRows(d).rows.filter(r => Array.isArray(r) && r[0] !== "NOTE").map(r => r[5]); return R.every(t => t.length <= 60) && /DUCT-GF-016/.test(R.join(" ")) && /CB-GF-016/.test(R.join(" ")) ? true : R.join(" // ").slice(0, 200);`);
await T("Conduits: materials keep their capitals, couplers say their material, draw wire is one line", `${rN_D} const c = (id, mat, w, y) => ({id,t:"conduit",mat,w,pts:[0,y,40,y],tag:id}), R = boq(D({trays:[c("b","gi",110,5), c("c","pvc",25,9), c("e","emt",25,29)]})).map(r => r[0]), n = re => R.filter(t => re.test(t)).length; return n(/GI steel, threaded/) === 1 && n(/rigid PVC/) === 1 && n(/Draw wire/) === 1 && n(/coupler PVC/) === 1 && n(/coupler EMT/) === 1 && new Set(R).size === R.length ? true : R.join(" / ");`);
await T("A door between two gas-protected rooms is checked for both of them", `${rN_D} const d = D({walls:[W("w1",[0,0],[20,0]),W("w2",[20,0],[20,8]),W("w3",[20,8],[0,8]),W("w4",[0,8],[0,0]),W("w5",[10,0],[10,8])],opens:[{id:"o1",w:"w5",at:4,k:"door",st:"double",wd:1.8,ht:2.4,hg:"a",sw:1,tag:"D1"}],zones:[{id:"z1",t:"gas",lb:"A",pts:[0.1,0.1,9.9,0.1,9.9,7.9,0.1,7.9]},{id:"z2",t:"gas",lb:"B",pts:[10.1,0.1,19.9,0.1,19.9,7.9,10.1,7.9]}]}); const n = d.zones.map(z => dwGsCalc(z, d).warn.filter(t => /^D1 into this room/.test(t)).length); return n.join() === "1,1" ? true : n.join();`);
}

head("v347 · CALCULATORS, SOLAR, DRIVE-THRU, VIEWS");
{
// r15: 52, 54, 55, 56, 59, 62, 63, 64, 65, 37, 38
await T("Match properties leaves a device's note, loop number, box contents, feed from another floor, uplink and doors alone", `
  const keep = Object.keys(_dwMatchCopy({k:"dc_rack", p:{note:"n", loop:"1", pl:[1], fedTag:"MDB", fcab:"x", up:"RK-1", da:"d", hmm:800, w:600}}));
  return JSON.stringify(keep.sort()) === JSON.stringify(["hmm", "w"]) || keep.join();`);
await T("Match properties copies a pole's base diameter, and never a device's feeding board", `
  const a = _dwMatchCopy({k:"pole", p:{pt:"cone", ph:8, dt:76, db:180}}), b = _dwMatchCopy({k:"cam_dome", p:{db:"B1", h:3}});
  return a.db === 180 && b.db === undefined && b.h === 3 || JSON.stringify([a, b]);`);
await T("solar tables are spaced so that no row shades the next at noon on 21 December in Erbil", `
  const L = dwPvLay({id:"p", k:"pv_arr", x:0, y:0, a:0, p:{mo:"gnd", rw:3}}), s = sunAt(new Date("2026-12-21T12:02:00+03:00").getTime(), 36.19, 44.01);
  const shadow = L.rise / Math.tan(s.alt * Math.PI / 180), free = L.pitch - L.Dp;
  return free >= shadow - 0.02 && free <= shadow + 0.5 || JSON.stringify([free, shadow]);`);
await T("drive-thru: with the cars going left, a loop in its right place is OK however it is turned", `
  const I = (id, k, x, y, p, a) => ({id, k, x, y, a:a || 0, tag:id, p:p || {}}), c = 0.45 + 0.457 / 2;
  const run = (la, lx, a) => dwDtChecks(_dwDefaults({id:"d", title:"t", upm:1, walls:[], rooms:[], cables:[], trays:[], items:[I("L", "dt_lane", 0, -2.5, {}, la), I("SP", "dt_spk", 0, 0), I("VL", "dt_loop", lx, -1.5, {}, a)]}))[0].ok;
  const r = [run(0, c, 0), run(180, -c, 180), run(180, -c, 0), run(0, c, 180), run(180, c, 0)];
  return r.slice(0, 4).every(x => x === "OK") && r[4] !== "OK" || r.join(" | ");`);
await T("drive-thru: the queue of one order point is compared with that order point's own lane", `
  const one = dwDtCalc({cph:50, ot:40, pw:0, wt:50, ln:1, sp:6, av:60}), two = dwDtCalc({cph:100, ot:40, pw:0, wt:50, ln:2, sp:6, av:60});
  return one.stack === two.stack && one.fits === true && two.fits === false && dwDtCalc({cph:100, ot:40, pw:0, wt:50, ln:2, sp:6, av:120}).fits === true || JSON.stringify([one, two]);`);
await T("storage calculator: a camera with no width typed counts as in its coverage (4 MP), a fisheye by its circle", `
  const D = (k, p) => dwCalcDefaults(_dwDefaults({id:"d", title:"t", upm:1, walls:[], rooms:[], cables:[], trays:[], items:[{id:"c", k, x:0, y:0, a:0, tag:"C", p:p || {}}]})).nvr.mbps;
  const at = w => DW_CALC_MBPS.find(r => w <= r[0])[1];
  const r = [D("cam_dome", {fov:90, h:3}), D("cam_dome", {hpx:1920}), D("cam_dome", {hpx:3840}), D("cam_fish", {circ:2048})];
  return r[0] === at(dwCamParams({k:"cam_dome", p:{}}).hpx) && r[1] === 2 && r[2] === 6 && r[3] === 3 || r.join();`);
await T("storage calculator: RAID 10 is never fewer than four disks", `
  const f = (raid, cams) => dwCalcNvr({cams, mbps:2, hrs:24, days:7, act:100, raid, disk:8, spare:10}).disks;
  return f("r10", 2) === 4 && f("r1", 2) === 2 && f("r10", 200) === 2 * f("none", 200) && f("r10", 0) === 0 || [f("r10", 2), f("r1", 2), f("r10", 200)].join();`);
await T("the drawing register writes a title of 50 letters whole, and nothing that is not known", `
  const t = "Ground floor: CCTV, access control and fire alarm", old = state.drawings;
  const seen = [], was = DwPdf.prototype.text; DwPdf.prototype.text = function(s){ seen.push(String(s)); return was.apply(this, arguments); };
  try{
    state.drawings = [_dwDefaults({id:"r15d", title:t, sheetNo:"DWG-001", rev:"0", project:"P", updatedAt:"2026-12-20T08:00:00.000Z", upm:1, items:[], walls:[], rooms:[], cables:[], trays:[], revs:[]})];
    ["reg", "tr"].forEach(k => dwRegBuild(k, {project:"P", pick:new Set(["r15d"]), no:"TR-1", to:"", attn:"", purpose:"For approval", fmt:"PDF", copies:"1", notes:""}));
  } finally { DwPdf.prototype.text = was; state.drawings = old; }
  return seen.filter(s => s === t).length === 2 && !seen.includes("—") && !seen.includes("Attention") || JSON.stringify(seen);`);
await T("the drawing register: All projects can be chosen while the Drawings page is filtered, a drawing made since is ticked, the transmittal number is today's", `
  const old = state.drawings, F = window._dwF, R0 = window._dwReg, D = (id, p) => _dwDefaults({id, title:id, project:p, upm:1, items:[], walls:[], rooms:[], cables:[], trays:[], revs:[]});
  let html = ""; const sh = dwSheet; dwSheet = h => { html = h; };
  try{
    window._dwF = {q:"", project:"A", sys:"", st:""}; state.drawings = [D("d1", "A"), D("d2", "Zain  Tower")];
    window._dwReg = {project:"", pick:null, to:"", attn:"", purpose:"For approval", fmt:"PDF", copies:"1", no:"", notes:""}; dwRegOpen();
    const R = window._dwReg, a = R.project; const on = /<select onchange="([^"]*dwRegOpen\\(\\)[^"]*)"/.exec(html)[1].replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
    new Function(on).call({value:""}); const b = R.project, n = R.pick.size;
    state.drawings.push(D("d3", "B")); R.no = R.noA ? (R.noA = "TR-20200101") : "TR-20200101"; dwRegOpen();
    return a === "A" && b === "" && n === 2 && R.pick.has("d3") && R.no === "TR-" + dwToday().replace(/-/g, "") && /<option value="Zain  Tower"/.test(html) || JSON.stringify([a, b, n, [...R.pick], R.no]);
  } finally { dwSheet = sh; state.drawings = old; window._dwF = F; window._dwReg = R0; }`);
await T("What if it fails: another failure clears the line about the device tapped before", `
  const c0 = _wfCtl, r0 = dwWfRun, w0 = _wf; let r;
  try{ _wfCtl = () => {}; dwWfRun = () => ({}); _wf = {a:"I:x", b:"", W:{}, say:"DB-1 · Board · Failed", hit:"x", pv:{need(){}}}; dwWfSet("a", "I:y"); r = _wf.say; }
  finally { _wfCtl = c0; dwWfRun = r0; _wf = w0; }
  return !r || String(r);`);
W("Installation film: a device put back to Planned is drawn afresh, without its coloured ring", /V\.layK > A\.k \|\| V\.M\.ev\.slice\(V\.layK, A\.k\)\.some\(e => e\.st === "planned"\)/.test(src("65-dwg-replay.js")), "the layer of the devices is only added to");
await T("a Linear dimension on a CAD drawing: its line goes where the third tap is, not onto the measured wall", `
  const e0 = _dwE, a = dwCadSnapP, b = typeof dwASnap === "function" ? dwASnap : null, c = dwEdRenderTmp;
  try{
    dwCadSnapP = () => null; if(b) dwASnap = () => null; dwEdRenderTmp = () => {};
    _dwE = {s:50, kortho:true, mode:"cdim", tb:"cad", bgTxtH:0.2, d:{upm:1}, cot:{k:"cdim", pts:[[0, 0]]}};
    dwCadOHover([10, 0.4]); const second = _dwE.cot.hover.slice(); _dwE.cot.pts.push([10, 0]);
    dwCadOHover([5, -2]); const D = _dwONewDim(_dwE.cot, _dwE.cot.hover);
    return second[1] === 0 && D.p10[1] === -2 && D.k === 0 || JSON.stringify([second, D.p10]);
  } finally { _dwE = e0; dwCadSnapP = a; if(b) dwASnap = b; dwEdRenderTmp = c; }`);
await T("on a site photo a 6 m pole is said to be 6 m high, its air terminal apart", `
  const f = z => typeof _onsHigh === "function" ? _onsHigh(z) : dwRound(z.M.z1, 2) + " m high";
  const a = f({it:{k:"pole", tag:"Pole 6 m", p:{pt:"oct", ph:6}}, M:{z1:6.5}}), b = f({it:{k:"dc_rack", tag:"RK", p:{}}, M:{z1:2.07}});
  return /^6 m high/.test(a) && b === "2.07 m high" || a + " | " + b;`);
W("the picture of what a camera sees is drawn at the size it is saved in", /setSize\(W, H, false\); _eyeDraw\(V\);/.test(src("62-dwg-eye.js")), "a copy of the screen's canvas is enlarged");
await T("a full-screen drawing tool opened over another keeps one step in the phone's history", `
  const h = history, was = {p:h.pushState, r:h.replaceState, b:h.back, s:Object.getOwnPropertyDescriptor(h, "state")}, st = [{dwEd:"d"}], due = [];
  const l0 = _dwLay, k0 = _dwLaySkip;
  try{
    Object.defineProperty(h, "state", {configurable:true, get:() => st[st.length - 1]});
    h.pushState = s => { st.push(s); }; h.replaceState = s => { st[st.length - 1] = s; }; const back = () => { due.push(st.length - 1); }; h.back = back;      // as Chrome does it: later, to the entry before the one shown when it was asked
    _dwLay = null; dwLayOpen("dwEye", "A", "", {}); dwLayOpen("dwEye", "A", "", {}); due.forEach(i => { st.length = i; });
    const r = JSON.stringify(st); dwLayClose(true); return r === '[{"dwEd":"d"},{"dwx":"dwEye"}]' || r;
  } finally { h.pushState = was.p; h.replaceState = was.r; h.back = was.b; if(was.s) Object.defineProperty(h, "state", was.s); else delete h.state; _dwLay = l0; _dwLaySkip = k0; }`);
await T("What if it fails: a board fed from another floor is named, not silently taken as fed from the city power", `
  const I = (id, k, x, p) => ({id, k, x, y:0, a:0, tag:id, p:p || {}}), D = p => _dwDefaults({id:"d", title:"t", upm:1, walls:[], rooms:[], cables:[], trays:[], items:[I("DB-2F", "pw_smdb", 0, p), I("RK", "dc_rack", 5, {db:"DB-2F", u:42, eq:[{id:"a", t:"switch", n:"SW", u:1, h:1}]})]});
  const f = p => _wfNoteList({W:dwWfModel(D(p))}).join(" "); return /DB-2F is fed from UPS-B1 on another floor/.test(f({fedTag:"UPS-B1"})) && !/another floor/.test(f({})) || f({fedTag:"UPS-B1"});`);
await T("the 3D elevations sheet has no room names through its walls, and the front stands above the back", `
  return (async () => { const b = _dw3xBuild, s = _dw3xShot; const seen = [], y = {};
  try{
    _dw3xBuild = async (d, o) => { seen.push(o.lbl); return {root:null}; }; _dw3xShot = () => "data:x";
    const E4 = await dw3xImages({}, {views:DW3X_ELEV}); await dw3xImages({}, {}); await dw3xMake({title:"t"}, "png", {view:"front"}).catch(() => {}); await dw3xMake({title:"t"}, "png", {view:"iso"}).catch(() => {});
    dw3xPaint({image(){}, style(){}, path(){}, text(t, x, yy){ y[t] = yy; }}, E4, {x:0, y:0, w:400, h:280}, 1);
  } finally { _dw3xBuild = b; _dw3xShot = s; }
  return JSON.stringify(seen) === "[false,true,false,true]" && y["FRONT ELEVATION"] > y["BACK ELEVATION"] && y["RIGHT SIDE ELEVATION"] === y["FRONT ELEVATION"] || JSON.stringify([seen, y]);
  })();`);
}
};

/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v383 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   The window "Plan from photos" as somebody uses it on a phone for the first
   time (158, 161), and the tap after typing (01). Here is what can be seen
   without a browser; real fingers tap in tests/browser-test.mjs and in the
   places tap, tob and apt of tests/tools/tap-through.cjs.
   Every room and photo here is invented.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v383)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 1600));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
const PRE = `const J = x => JSON.stringify(x), text = h => String(h).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\\s+/g, " ");
  const D = o => _dwDefaults(Object.assign({id:"dw", title:"T", upm:1, scale:100, paper:"A3", sym:6, txt:2.2, org:[0, 0], units:"m", walls:[], opens:[], rooms:[], cols:[], fx:[], grids:[], dims:[], trays:[], zones:[], notes:[], cables:[], plinks:[], items:[]}, o));
  const edit = (d, can, f) => { const k = _dwE; _dwE = {d, id:d.id, canEdit:can, sel:null, view:{sys:{}}, undo:[], redo:[]}; try{ return f(_dwE); } finally { _dwE = k; } };
  const site = (rm, ph, f, can) => { const d = D({}), kS = _sv, kA = svAgain, kU = svAuto; d.svy = {v:1, t:0.2, te:0.25, H:null, ph, rm, rot:0}; return edit(d, can !== false, E => { _sv = {E, tab:"ph", mem:new Map(), wl:{}, alt:0, rm:"", ph:"", sel:"", md:"c", last:""}; svAgain = () => {}; svAuto = () => {}; try{ return f(d.svy, d, E); } finally { _sv = kS; svAgain = kA; svAuto = kU; } }); };
  const room = (id, nm, o) => Object.assign({id, nm, op:[], bk:{}, sr:{}}, o), pic = (id, r, s, o) => Object.assign({id, f:"f" + id, n:1, w:1200, h:1600, at:0}, r ? {r} : {}, s == null ? {} : {s}, o), Q = [0.18, 0.84, 0.82, 0.82, 0.82, 0.2, 0.18, 0.18];`;
const run = code => { try{ return vm.runInContext(`(function(){ ${PRE} ${code} })()`, ctx); }catch(x){ return "ERR " + (x && x.stack ? x.message + " " + x.stack.split("\n").filter(l => /evalmachine|\.js:/.test(l)).slice(0, 4).join(" ") : x); } };
const T = (title, code) => { const r = run(code); W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };

head("v383 · PLAN FROM PHOTOS, THE FIRST TIME ONE SEES IT");
T("figures typed in Arabic are read, with the Arabic decimal sign, the Arabic comma, a comma or a point", `
  const L = [["4.5", 4.5], ["4,5", 4.5], ["٤٫٥", 4.5], ["٤،٥", 4.5], ["٤,٥", 4.5], ["۴٫۵", 4.5], [" ٣ ", 3], ["12 م", 12], ["", null], ["abc", null], [null, null]], bad = L.filter(q => svN(q[0]) !== q[1]).map(q => [q[0], svN(q[0])]); return !bad.length || J(bad);`);
T("no button of the window is silent for whoever may change the drawing: not one is switched off, in any step, with or without names, walls and measures", `
  const bad = []; site([room("a", "Hall", {w:8, l:6}), room("b", "Store"), room("p", "Bay", {sh:"p", pl:[3, "r", 2, "r", 3, "r", null, "r"]})], [pic("p1"), pic("p2", "", 1), pic("p3", "a"), pic("p4", "a", 1), pic("p5", "b", 0, {q:Q, qa:2}), pic("p6", "b", 2, {q:Q}), pic("p7", "p", 1)], (s) => {
    const look = (n, h) => { const m = h.match(/<(?:button|select|input)[^>]*\\sdisabled[^>]*>/g); if(m) bad.push(n + ": " + m[0].slice(0, 120)); if(/undefined|NaN|\\[object/.test(text(h))) bad.push(n + ": " + text(h).match(/.{0,30}(undefined|NaN|\\[object).{0,20}/)[0]); [...h.matchAll(/on(?:click|change|input)="(?:this[^;"]*;)?([A-Za-z0-9_]+)\\(/g)].forEach(m => { if(typeof window[m[1]] !== "function") bad.push(n + ": " + m[1]); }); };
    look("photos", svPhotosHTML()); ["a", "b", "p"].forEach(id => { _sv.rm = id; look("rooms " + id, svRoomsHTML()); }); _sv.fit = null; look("plan, at work", svPlanHTML()); svWork(); look("plan", svPlanHTML()); s.ph.forEach(p => { _sv.ph = p.id; ["c", "m"].forEach(m => { _sv.md = m; look("photo " + p.id + m, svShotHTML()); }); }); }); return !bad.length || J(bad.slice(0, 4));`);
T("whoever may only look gets every field and choice switched off, and no button that changes something", `
  const h = site([room("a", "Hall", {w:8, l:6})], [pic("p1"), pic("p2", "a", 1)], () => { _sv.rm = "a"; return svPhotosHTML() + svRoomsHTML(); }, false), on = (h.match(/<(?:input|select)[^>]*>/g) || []).filter(q => !/disabled/.test(q)); return !on.length && !/svDel|svRoomAdd|svType\\(|data-n=/.test(h) || J([on.slice(0, 2), (h.match(/svDel|svRoomAdd|svType\\(|data-n=/) || [])[0]]);`);
T("a photo without a room offers names to tap, the rooms there are first, in any script and with quotes in them; one with a room offers them only when asked", `
  const nm = "غرفة \\"أ\\" & <ب>"; return site([room("a", nm)], [pic("p1"), pic("p2", "a")], () => { const A = svPhotoCard(_svPhoto("p1")), B = svPhotoCard(_svPhoto("p2")), names = h => [...h.matchAll(/data-n="([^"]*)"/g)].map(m => m[1]); const a = names(A); svOther("p2"); const C = names(svPhotoCard(_svPhoto("p2"))); return a[0] === _dwEsc(nm) && a.includes("Server room") && a.includes("Power room") && !names(B).length && C.length > 3 && !C.includes(_dwEsc(nm)) && /Which room is it/.test(A) || J([a, names(B), C]); });`);
T("the wall can be said before the room: it is kept, the card asks for the room, and the name then keeps the wall", `
  return site([], [pic("p1")], s => { svSide("p1", "2"); const p = s.ph[0], a = p.s === 2 && !p.r, say = /Now say which room/.test(text(svPhotoCard(p))); svLabel("p1", "Server room"); return a && say && p.s === 2 && s.rm.length === 1 && p.r === s.rm[0].id && s.rm[0].use === "dc" || J([a, say, p, s.rm]); });`);
T("a name typed over the old one renames the room of its only photo and keeps its measures; with other photos in it, or when another room is asked for, the photo moves", `
  const a = site([room("a", "Hal", {w:8, l:6, sr:{w:"t", l:"t"}})], [pic("p1", "a", 1)], s => { svLabel("p1", "Hall", 1); return s.rm.length === 1 && s.rm[0].nm === "Hall" && s.rm[0].w === 8 && s.ph[0].r === "a"; });
  const b = site([room("a", "Hall", {w:8, l:6})], [pic("p1", "a"), pic("p2", "a")], s => { svLabel("p1", "Store", 1); return s.rm.length === 2 && s.ph[1].r === "a" && s.rm[1].nm === "Store" && s.ph[0].r === s.rm[1].id; });
  const c = site([room("a", "Hall", {w:8, l:6})], [pic("p1", "a")], s => { svOther("p1"); svLabel("p1", "Store", 1); return s.rm.length === 2 && s.rm[0].nm === "Hall" && s.rm[0].w === 8 && s.ph[0].r === s.rm[1].id; });
  const e = site([room("a", "Hall"), room("b", "Store")], [pic("p1", "a")], s => { svLabel("p1", "store", 1); return s.rm.length === 1 && s.ph[0].r === "b"; }); return a && b && c && e || J([a, b, c, e]);`);
T("width, length and height of a room stand over its photos, on its card and where the plan misses them, as the same three fields; what is typed there is the room's", `
  return site([room("a", "Hall")], [pic("p1", "a", 1)], s => { const F = h => ["w", "l", "h"].every(k => new RegExp('data-m="' + k + '"').test(h)), A = F(svPhotosHTML()); _sv.rm = "a"; const B = F(svRoomsHTML()), C = F(svPlanHTML()), no = /Measures missing/.test(svPhotosHTML()); svR("a", "w", "٤٫٥"); svR("a", "l", "6,2"); const mid = /Height missing/.test(svPhotosHTML()); svRoomH("a", "٣٫١"); const r = s.rm[0]; svWork(); return A && B && C && no && mid && r.w === 4.5 && r.l === 6.2 && r.h === 3.1 && r.sr.w === "t" && /✓ Measured/.test(svPhotosHTML()) && /Next: the plan/.test(svPhotosHTML()) && !/is left out/.test(svPlanHTML()) || J([A, B, C, no, mid, r]); });`);
T("a picture without a whole wall says so and leads to typing; its made-up corners give no length, and the way on to the doors asks for the corners first", `
  return site([room("a", "Hall", {h:3})], [pic("p1", "a", 1, {q:Q, qa:2, l:26}), pic("p2", "a", 1, {q:Q, qa:1, l:26})], s => { const card = svPhotoCard(s.ph[0]); _sv.ph = "p1"; const a = svShotHTML(); svOn(); const stay = _sv.md === "c" && /corners of this wall/.test(_sv.msg); _sv.ph = "p2"; _sv.msg = ""; const b = svShotHTML(); return /No whole wall was found/.test(card) && /svType\\('a'\\)/.test(card) && /No whole wall was found/.test(a) && /svType\\('a'\\)/.test(a) && !/svUse\\(/.test(a) && stay && /svUse\\(\\)/.test(b) && !/No whole wall/.test(b) || J([stay, _sv.msg, text(a).slice(0, 300)]); });`);
T("the length a photo gives is worked out when it is taken over, by the height that was typed last", `
  return site([room("a", "Hall", {h:3, sr:{h:"t"}})], [pic("p1", "a", 1, {q:Q, l:26})], s => { _sv.ph = "p1"; const w3 = svMeas(s.ph[0], {own:1}).W; svRoomH("a", "3.3"); svUse(); const r = s.rm[0]; return Math.abs(r.w - w3 * 1.1) < 0.02 && r.sr.w === "p" || J([w3, r]); });`);
T("the corners of a photo are proposed as soon as its room and its wall are both known, in whichever order they are said", `
  return site([], [pic("p1"), pic("p2")], s => { const L = []; svAuto = id => { const p = _svPhoto(id); L.push(id + (p.r && p.s != null ? 1 : 0)); }; _sv.ph = "p1"; svSide("p1", "1"); svLabel("p1", "Hall"); _sv.ph = "p2"; svLabel("p2", "Hall"); svSide("p2", "0"); return L.join() === "p10,p11,p20,p21" || J(L); });`);

head("v383 · THE TAP AFTER TYPING");
T("a window is not drawn anew while a button is pressed, but once, straight after", `
  let n = 0; const f = () => { n++; }, k = _uiPr.on; try{ _uiPr.on = false; const a = uiHeld(f); _uiPr.on = true; const b = uiHeld(f), c = uiHeld(f), m = n; _uiGo(); const e = n; _uiGo(); return a === false && b === true && c === true && m === 0 && e === 1 && n === 1 && _uiPr.on === false || J([a, b, c, m, e, n]); } finally { clearTimeout(_uiPr.t); _uiPr.on = k; }`);
W("the plan from photos is drawn by what has changed, never under a finger, and keeps what is typed when one leaves by Back", /uiHeld\(svAgain\)\) return/.test(src("158-dwg-sitephoto.js")) && /uiPatch\(c, html\)/.test(src("158-dwg-sitephoto.js")) && /dwLayPop = function\(\)\{ if\(!_dwLaySkip\) svKeep\(\)/.test(src("158-dwg-sitephoto.js")) && /window\.svBack = function\(\)\{ svKeep\(\)/.test(src("158-dwg-sitephoto.js")));
W("a button that takes something away is never tapped for somebody: it waits for a tap of its own", /delete\|remove\|clear/.test(src("01-core.js")));
{ const t = src("tests/tools/tap-through.cjs"), r = src("tests/tools/run-in-app.cjs"), b = src("tests/browser-test.mjs"); W("real fingers look for lost taps after typing in the windows, the panels and the other tabs, in the tour on GitHub", /tap: \d+, tob: \d+, apt: \d+/.test(t) && /window\.typeThenTap/.test(r) && /touchscreen\.tap/.test(r) && /touchscreen\.tap/.test(b)); }

head("v383 · FILES");
{
  const fs = require("fs"), all = fs.readdirSync("tests").filter(f => /^checks-v\d+[\w-]*\.cjs$/.test(f)), au = src("audit-package.js"), out = all.filter(f => !au.includes(`tests/${f}`));
  W("every file of checks is run by the audit: that of v382 was not", !out.length, out.join());
  const rd = src("README.md"), en = src("CHANGELOG.md").split(/^## /m).find(s => s.startsWith("v383 ")) || ""; W("the README and the release notes say what is new, what was found, and what was not tried", rd.includes("tests/checks-v383.cjs") && /uiPatch/.test(rd) && /Known limits/.test(en) && /223 of 349/.test(en) && /real phone/.test(en));
}
};

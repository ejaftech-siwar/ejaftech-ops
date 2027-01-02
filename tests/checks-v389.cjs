/* ═══════════════════════════════════════════════════════════════════════════
   GIRÊK v389 · CHECKS OF WHAT IS NEW
   audit-package.js runs this file, after the checks before it.
   Several drawings at once (27-drawings.js, 69): what is ticked, what the question
   says before they go, the Recycle Bin with one Undo for all, and what happens when
   one of them cannot be moved. The taps themselves are in tests/browser-test.mjs.
   ═══════════════════════════════════════════════════════════════════════════ */
"use strict";
module.exports = async function({vm, ctx, read, exists, check, head}){
const W = (title, ok, why) => check(!!ok, title + " (v389)", title + " — not so", ok ? "" : String(why == null ? "" : why).slice(0, 1600));
const src = f => exists(f) ? read(f).replace(/\r\n/g, "\n") : "";
// five drawings that exist nowhere, two of them the floors of one building
const PRE = `const J = x => JSON.stringify(x), mk = (id, o) => Object.assign({id, title:"Sample " + id, sheetNo:"T-" + id, status:"draft", items:[], walls:[], rooms:[], updatedAt:"2026-01-01"}, o), b = (i, lb) => ({bld:{id:"bb", nm:"Test block", i, lb, h:3.5, dx:0, dy:0}, lvl:lb});
  const it = n => Array.from({length:n}, (_, i) => ({id:"i" + i, k:"cam_dome", x:i, y:0, a:0, p:{}})), k0 = {d:state.drawings, t:state.tab, e:dwCanEdit, c:_dwSlCards, q:uiConfirm, f:fbDelete, r:render, s:showUndoBar, o:toast, g:_binTooBig, p:uiPatch, fb:window.__fb, u:_undoBuf, sel:_dwSl};
  const asked = [], said = [], went = [], bar = [], sets = [], dels = []; let shown = null, edit = true, yes = true, fail = new Set(), html = "";
  state.drawings = [mk("1", {items:it(2)}), mk("2", {status:"approved"}), mk("3"), mk("4", b(0, "GF")), mk("5", b(1, "1F"))]; state.tab = "Drawings"; _dwSl = null;
  const el = k => { const at = {}; return {dataset:{k}, classList:{toggle(c, on){ at.on = on; }}, setAttribute(n, v){ at[n] = v; }, removeAttribute(n){ delete at[n]; }, hasAttribute:n => n in at, at}; }, E = {}; ["d:1", "d:2", "d:3", "b:bb"].forEach(k => { E[k] = el(k); });
  dwCanEdit = () => edit; _dwSlCards = () => (shown || ["d:1", "d:2", "d:3", "b:bb"]).map(k => E[k]); uiConfirm = window.uiConfirm = async t => { asked.push(t); return yes; }; toast = t => { said.push(t); }; render = () => {}; showUndoBar = (m, ms) => { bar.push([m, ms]); }; uiPatch = (e, h) => { html = h; };
  let tick = 0; fbDelete = async (c, id, out) => { const n = ++tick; await new Promise(r => setTimeout(r, (n * 7) % 11)); window._lastTrashId = "trash-" + id; if(fail.has(id)) return; if(out) out.tid = "trash-" + id; went.push(id); return "server"; };
  window.__fb = {db:0, doc:(d, c, id) => c + "/" + id, setDoc:async (r, v) => { sets.push([r, v.title, "id" in v]); }, deleteDoc:async r => { dels.push(r); }};`;
const POST = ` } finally { state.drawings = k0.d; state.tab = k0.t; dwCanEdit = k0.e; _dwSlCards = k0.c; uiConfirm = window.uiConfirm = k0.q; fbDelete = k0.f; render = k0.r; showUndoBar = k0.s; toast = k0.o; _binTooBig = k0.g; uiPatch = k0.p; window.__fb = k0.fb; _undoBuf = k0.u; _dwSl = k0.sel; }`;
const T = async (title, code) => { let r; try{ r = await vm.runInContext(`(async function(){ ${PRE} try{ ${code} ${POST} })()`, ctx); }catch(e){ r = "ERR " + (e && e.stack || e); } W(title, r === true, typeof r === "string" ? r : JSON.stringify(r)); };

head("v389 · SEVERAL DRAWINGS AT ONCE");
await T("three cards are ticked, one of them a building: the question names each, says that the building goes with all its floors, and all four drawings move to the bin in one go", `
  dwSlStart(); dwSlTap("d:1"); dwSlTap("d:2"); dwSlTap("b:bb"); const a = html; await dwSlDel(); const q = asked[0] || "";
  return /3 selected/.test(a) && /4 drawings with the floors/.test(a) && E["d:1"].at.on === false && /Move 4 drawings to the Recycle Bin\\?/.test(q) && /T-1 Sample 1/.test(q) && /Test block, the building with all 2 floors/.test(q) && /2 devices, and the cables/.test(q) && /Not drafts: 1 /.test(q) && /restored for 30 days/.test(q) && asked.length === 1 && went.slice().sort().join() === "1,2,4,5" && J(bar) === '[["4 drawings moved to the Recycle Bin",10000]]' && _dwSl === null || J([a, q, went, bar, E["d:1"].at]);`);
await T("one Undo brings all of them back as they were, and takes their own copies out of the bin, though they were moved side by side", `
  dwSlStart("d:1"); dwSlTap("d:3"); dwSlTap("b:bb"); await dwSlDel(); const u = _undoBuf, first = [u.id, u.trashId, u.data.title, "id" in u.data]; const note = await u.onUndo(); const all = sets.map(s => s[0]).concat("drawings/" + u.id).sort().join(), bin = dels.concat("trash/" + u.trashId).sort().join();
  return first[1] === "trash-" + first[0] && first[2] === "Sample " + first[0] && first[3] === false && all === "drawings/1,drawings/3,drawings/4,drawings/5" && bin === "trash/trash-1,trash/trash-3,trash/trash-4,trash/trash-5" && sets.every(s => s[1] === "Sample " + s[0].split("/")[1] && !s[2]) && note === " 4 drawings" || J([first, all, bin, sets, note]);`);
await T("a No to the question, no right to edit, or nothing ticked: nothing goes", `
  yes = false; dwSlStart("d:1"); await dwSlDel(); const a = [went.length, _dwSl && _dwSl.S.size]; yes = true; edit = false; await dwSlDel(); const c = [went.length, said.slice(-1)[0]]; edit = true; _dwSl = null; dwSlStart(); await dwSlDel(); const d = [went.length, asked.length, said.slice(-1)[0]]; _dwSl = null; edit = false; dwSlStart("d:1");
  return J(a) === "[0,1]" && c[0] === 0 && /edit rights/.test(c[1]) && d[0] === 0 && d[1] === 1 && /Tap the drawings/.test(d[2]) && _dwSl === null || J([a, c, d, _dwSl]);`);
await T("All takes what the search and the filters show, and gives it back at the second press; what was ticked before stays, and the bar and the question say that it is out of sight", `
  dwSlStart("d:1"); shown = ["d:2", "d:3"]; dwSlAll(); const a = [[..._dwSl.S].sort().join(), html]; yes = false; await dwSlDel(); const q = asked[0]; dwSlAll(); const c = [..._dwSl.S].join();
  return a[0] === "d:1,d:2,d:3" && /1 not shown now/.test(a[1]) && />None</.test(a[1]) && /T-1 Sample 1 \\(not shown now\\)/.test(q) && !/T-2 Sample 2 \\(/.test(q) && c === "d:1" && />All 2</.test(html) || J([a, q, c, html]);`);
await T("one that could not be moved stays ticked and is named as left; the others are gone and can be undone", `
  fail.add("2"); dwSlStart("d:1"); dwSlTap("d:2"); dwSlTap("d:3"); await dwSlDel(); return went.slice().sort().join() === "1,3" && _dwSl && [..._dwSl.S].join() === "d:2" && !_dwSl.busy && /2 of 3 moved/.test(bar[0][0]) && /1 drawing could not be moved and is still here/.test(said.slice(-1)[0]) || J([went, _dwSl && [..._dwSl.S], bar, said]);`);
await T("a drawing that is too large for the bin is never deleted for good in passing: it stays, and the question says so", `
  _binTooBig = d => d.title === "Sample 3"; dwSlStart("d:1"); dwSlTap("d:3"); await dwSlDel(); return went.join() === "1" && /Move 1 drawing to/.test(asked[0]) && /1 too large for the bin stays/.test(asked[0]) && _dwSl && [..._dwSl.S].join() === "d:3" || J([went, asked, _dwSl && [..._dwSl.S]]);`);
await T("a drawing that somebody else deleted meanwhile is no longer ticked, and leaving the page ends it", `
  dwSlStart("d:1"); dwSlTap("d:3"); state.drawings = state.drawings.filter(d => d.id !== "3"); dwSlSee(); const a = [..._dwSl.S].join(); state.tab = "Projects"; dwSlSee(); return a === "d:1" && _dwSl === null || J([a, _dwSl]);`);
await T("the card of a drawing and the card of a building say which they are, and the button stands there only with the right to edit", `
  const a = dwCardHTML(state.drawings[0]), c = dwBldCardHTML("bb"), F = window._dwF, k = Object.assign({}, F); Object.assign(F, {q:"", project:"", sys:"", st:""}); const p = typeof partReady === "function" ? partReady : null; if(p) partReady = () => true; let l1, l2; try{ l1 = renderDrawings(); edit = false; dwCanView = dwCanView; l2 = renderDrawings(); } finally { if(p) partReady = p; Object.assign(F, k); }
  return /data-k="d:1"/.test(a) && /data-k="b:bb"/.test(c) && /id="dwSlOn"/.test(l1) && !/id="dwSlOn"/.test(l2) || J([a.slice(0, 200), c.slice(0, 200), l1.length, l2.slice(0, 300)]);`);
W("Back ends the ticking first, before it leaves the page", /\{s:"#dwSlBar", back:\(\) => dwSlEnd\(\)\}/.test(src("165-back.js")));
W("while drawings are ticked, a tap anywhere on a card ticks it: its menu and its floors open nothing", /document\.addEventListener\("click", e => \{[^\n]*if\(!_dwSl\) return; const c = card\(e\.target\); if\(!c\) return; e\.preventDefault\(\); e\.stopPropagation\(\); dwSlTap\(c\.dataset\.k\); \}, true\)/.test(src("27-drawings.js")));
};

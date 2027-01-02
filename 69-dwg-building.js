// ═══════════════════════════════════════════════════════════════════════════
//  69-dwg-building.js — a building of several floors (v345)
//
//  Every floor stays what it always was: one drawing of its own, with its own
//  plan, devices, revision and sheet. A building only ties them together by a
//  small note on each floor:
//      d.bld = {id, nm, no, i, lb, h, st, rf, ox, oy}
//  id  the building · nm, no  its name and number (the same on every floor)
//  i   the order: … -2, -1 basements · 0 ground · 1, 2 … upper floors
//  lb  the floor's short code (B1, GF, 1F, RF) — the drawing's own Level too
//  h   floor to floor height in metres · st  slab thickness · rf  a roof plan
//  ox, oy  metres added to line the floor up with the others
//  A drawing without `bld` is not touched by anything here.
//
//  This file: the building's floors and heights, its card in the list, its
//  window (floors: add, copy, order, heights), and the floor switch, the plan
//  of the floor below and "Copy to other floors" in the drawing itself.
//  70-dwg-stack.js draws the building as a whole.
// ═══════════════════════════════════════════════════════════════════════════
const DW_BLD_H = 3.5, DW_BLD_ST = 0.25;

// ── The model ───────────────────────────────────────────────────────────────
function dwBldOf(d){ return d && d.bld && d.bld.id ? d.bld : null; }
const _dwBDoc = new WeakMap();
// A floor ready to be painted. The one open in the editor is taken as it stands
// on the screen, unsaved changes included.
function dwBldDoc(x){
  if(!x) return null;
  const E = typeof _dwE !== "undefined" ? _dwE : null;
  if(E && E.id === x.id && E.d) return E.d;
  const c = _dwBDoc.get(x);
  if(c && c.at === x.updatedAt) return c.d;
  const d = _dwDefaults(dwClone(x));
  if(typeof dwPvBind === "function") dwPvBind(d);
  _dwBDoc.set(x, {at:x.updatedAt, d});
  return d;
}
function _dwBSort(a, b){ return (Number(a.bld.i) || 0) - (Number(b.bld.i) || 0) || String(a.sheetNo || "").localeCompare(String(b.sheetNo || ""), undefined, {numeric:true}) || String(a.id).localeCompare(String(b.id)); }
// The saved records of a building's floors, lowest first.
function dwBldRaw(id){ return (state.drawings || []).filter(d => d.bld && d.bld.id === id).sort(_dwBSort); }
function dwBldFloors(id){ return dwBldRaw(id).map(dwBldDoc).sort(_dwBSort); }
// Every building with its floors: [{id, nm, no, project, floors:[records]}]
function dwBldAll(){
  const M = new Map();
  (state.drawings || []).forEach(d => { const b = dwBldOf(d); if(!b) return; let q = M.get(b.id); if(!q) M.set(b.id, q = {id:b.id, nm:b.nm || dwTitleOf(d), no:b.no || "", project:d.project || "", floors:[]}); q.floors.push(d); });
  M.forEach(q => q.floors.sort(_dwBSort));
  return [...M.values()].sort((a, b) => String(a.nm).localeCompare(String(b.nm)));
}
function dwBldLb(d){ const b = dwBldOf(d); return (b && b.lb) || (d && d.lvl) || dwTitleOf(d); }
// "Al Noor Hospital — 2nd floor" is "2nd floor" where the building's name already stands above it.
function _dwBShort(d){ const t = dwTitleOf(d), n = (d.bld && d.bld.nm) || ""; return n && t.startsWith(n) ? t.slice(n.length).replace(/^[\s\u2014\u2013:\u00B7-]+/, "") || t : t; }
function dwBldHt(d){ const h = Number(d && d.bld && d.bld.h); return h > 0.5 ? h : DW_BLD_H; }
function dwBldSlab(d){ const s = Number(d && d.bld && d.bld.st); return s >= 0.05 ? Math.min(1.5, s) : DW_BLD_ST; }
// The finished floor level of each floor in metres: ground floor ±0.00.
// Some floors of a building keep the levels they have in it.
function dwBldLevels(F){
  const id = F[0] && F[0].bld && F[0].bld.id, all = id ? dwBldFloors(id) : [];
  if(all.length > F.length && F.every(d => all.some(x => x.id === d.id))){ const A = all.map(x => F.find(d => d.id === x.id) || x), y = _dwBLv(A); return F.map(d => y[A.indexOf(d)]); }
  return _dwBLv(F);
}
function _dwBLv(F){
  const z = []; let g = F.findIndex(d => (Number(d.bld && d.bld.i) || 0) >= 0); if(g < 0) g = F.length;
  let a = 0; for(let k = g; k < F.length; k++){ z[k] = dwRound(a, 3); a += dwBldHt(F[k]); }
  a = 0; for(let k = g - 1; k >= 0; k--){ a -= dwBldHt(F[k]); z[k] = dwRound(a, 3); }
  return z;
}
function dwLvTxt(z){ const v = dwRound(Number(z) || 0, 2); return (v > 0 ? "+" : v < 0 ? "\u2212" : "\u00B1") + Math.abs(v).toFixed(2); }
// Drawing units → the building's metres. Floors line up in these.
function dwBldXf(d){
  const u = dwUpm(d) || 1, b = (d && d.bld) || {}, ox = Number(b.ox) || 0, oy = Number(b.oy) || 0;
  return {u, ox, oy, X:x => Number(x) / u + ox, Y:y => Number(y) / u + oy, IX:x => (x - ox) * u, IY:y => (y - oy) * u};
}
// What a floor holds of the building, in the building's metres.
function dwBldExt(d){
  const f = dwBldXf(d), b = {x0:Infinity, y0:Infinity, x1:-Infinity, y1:-Infinity};
  const add = (x, y) => { x = f.X(x); y = f.Y(y); if(!isFinite(x) || !isFinite(y)) return; if(x < b.x0) b.x0 = x; if(x > b.x1) b.x1 = x; if(y < b.y0) b.y0 = y; if(y > b.y1) b.y1 = y; };
  if((d.walls || []).length) dwArchModel(d).pieces.forEach(p => { for(let i = 0; i < p.poly.length; i += 2) add(p.poly[i], p.poly[i + 1]); });
  (d.cols || []).forEach(c => add(c.x, c.y));
  if(!isFinite(b.x0)) (d.items || []).forEach(it => add(it.x, it.y));
  if(!isFinite(b.x0) && d.bg && d.bg.ext){ const e = d.bg.ext; add(e.minX, e.minY); add(e.maxX, e.maxY); }
  return isFinite(b.x0) ? b : null;
}
function dwBldBox(F){ const b = {x0:Infinity, y0:Infinity, x1:-Infinity, y1:-Infinity}; F.forEach(d => { const e = dwBldExt(d); if(e){ b.x0 = Math.min(b.x0, e.x0); b.y0 = Math.min(b.y0, e.y0); b.x1 = Math.max(b.x1, e.x1); b.y1 = Math.max(b.y1, e.y1); } }); return isFinite(b.x0) ? b : null; }

// Where a floor has to be moved so it sits over another: by the crossing of
// two grid lines both have, else by a stair, a lift or a shaft both have, else
// by the corner of the outside walls. Answers {ox, oy, by}.
function dwBldAutoOff(ref, d){
  const A = dwBldXf(ref), u = dwUpm(d) || 1;
  const cross = q => {
    const V = new Map(), H = new Map();
    (q.grids || []).forEach(g => { if(!g.a || !g.b || !g.lb) return; const dx = Math.abs(g.b[0] - g.a[0]), dy = Math.abs(g.b[1] - g.a[1]); if(dx < dy * 0.01) V.set(String(g.lb), (g.a[0] + g.b[0]) / 2); else if(dy < dx * 0.01) H.set(String(g.lb), (g.a[1] + g.b[1]) / 2); });
    return {V, H};
  };
  const a = cross(ref), b = cross(d);
  const v = [...a.V.keys()].find(k => b.V.has(k)), h = [...a.H.keys()].find(k => b.H.has(k));
  if(v && h) return {ox:dwRound(A.X(a.V.get(v)) - b.V.get(v) / u, 4), oy:dwRound(A.Y(a.H.get(h)) - b.H.get(h) / u, 4), by:`grid ${v}/${h}`};
  for(const k of ["stairU", "stair", "lift", "shaft", "well"]){
    const p = (ref.fx || []).filter(f => f.k === k), q = (d.fx || []).filter(f => f.k === k);
    if(p.length && q.length && p.length === q.length) return {ox:dwRound(A.X(p[0].x) - q[0].x / u, 4), oy:dwRound(A.Y(p[0].y) - q[0].y / u, 4), by:DW_FX[k].lb.toLowerCase()};
  }
  const e = dwBldExt(ref), g = dwBldExt(Object.assign({}, d, {bld:null}));
  if(e && g) return {ox:dwRound(e.x0 - g.x0, 4), oy:dwRound(e.y0 - g.y0, 4), by:"the outside corner"};
  return {ox:0, oy:0, by:""};
}

// Which walls stand on the outside: one side of them is in no room or space.
// Answers a Map wall id → the outward normal [x, y].
function dwBldOuter(d){
  const m = dwArchModel(d); if(m._outer) return m._outer;
  const out = new Map(), u = m.u || 1, eps = 0.06 * u;
  const F = dwArchFaces(d), inF = (x, y) => F.some(f => _dwaInPoly(x, y, f.poly) && !f.holes.some(h => _dwaInPoly(x, y, h.poly)));
  const inW = (x, y) => m.full.some(p => _dwaInPoly(x, y, p.poly));
  m.recs.forEach(r => {
    let L = 0, R = 0, n = 0;
    for(const t of [0.22, 0.5, 0.78]){
      const a = _dwaPt(r, r.len * t, r.L + eps), b = _dwaPt(r, r.len * t, -r.R - eps);
      if(inW(a[0], a[1]) || inW(b[0], b[1])) continue;
      n++; if(!inF(a[0], a[1])) L++; if(!inF(b[0], b[1])) R++;
    }
    if(!n || (L * 2 > n) === (R * 2 > n)) return;                       // both sides in, or both out (a free-standing wall)
    out.set(r.id, L * 2 > n ? [r.nrm[0], r.nrm[1]] : [-r.nrm[0], -r.nrm[1]]);
  });
  return (m._outer = out);
}

// ── Saving floors ───────────────────────────────────────────────────────────
// Changes some floors: list = [{id, mut(d)}]. A floor open in the editor is
// changed there as well, and what is unsaved on it stays unsaved.
async function dwBldPatch(list, word){
  let bad = 0, done = 0; const big = [], was = [];
  const busy = list.length > 3;
  if(busy) dwBusy(word || "Saving the building", "Saving\u2026");
  for(const q of list){
    const raw = (state.drawings || []).find(x => x.id === q.id); if(!raw){ bad++; continue; }
    const rec = dwClone(raw), E = _dwE && _dwE.id === q.id ? _dwE : null;
    q.mut(rec);
    rec.updatedAt = dwNow(); rec.updatedBy = dwMe();
    if(typeof dwDocBytes === "function" && dwDocBytes(rec) > 1000000){ big.push(dwBldLb(raw)); bad++; continue; }
    was.push(dwClone(raw));
    if(E){ E.saving = true; }
    let how = null; try{ how = await fbSave("drawings", rec); }catch(e){ how = null; }
    if(E) E.saving = false;
    if(!how){ bad++; was.pop(); continue; }
    dwStatePut("drawings", rec);
    if(E && _dwE === E){
      E.pasted = "";
      if(q.touch){ dwEdBegin(); E.pasted = E.undo[E.undo.length - 1]; }
      // v347: a name, a height or the place of a floor is no step of the drawing's Undo: the next Undo in
      // the drawing put the old one back (a floor taken out came back into the building)
      else ["undo", "redo"].forEach(k => { E[k] = (E[k] || []).map(t => { try{ const x = JSON.parse(t); q.mut(x); return JSON.stringify(x); }catch(e){ return t; } }); });
      q.mut(E.d);
      // v347: someone else saved this floor while it has unsaved work here: Save must still ask before it
      // replaces theirs (the question was skipped and their work was lost)
      if(!E.dirty || String(raw.updatedAt || "") === String(E.baseAt || "")){ E.prevAt = E.baseAt; E.baseAt = rec.updatedAt; }
      else E.late = {by:raw.updatedBy, updatedAt:raw.updatedAt, now:rec.updatedAt};
      E.d.updatedAt = rec.updatedAt; E.d.updatedBy = rec.updatedBy;
      if(E.dirty) dwEdChanged(); else dwEdRenderContent();
      dwEdTitle();
    }
    if(busy) dwBusyMsg(`${++done} / ${list.length}\u2026`);
  }
  if(busy) dwSheetClose();
  if(big.length) toast(`\u26A0 ${big.join(", ")} would be too large to save: split the drawing into two sheets`, 6000);
  return {bad, was};
}
// "Undo" for a change that touched several floors: the records go back as they were.
function _dwBUndo(was, msg){
  if(!was.length || typeof showUndoBar !== "function") return;
  const at = () => Object.assign({}, {updatedAt:dwNow(), updatedBy:dwMe()});
  const first = Object.assign(dwClone(was[0]), at()), rest = was.slice(1);
  const back = async rec => { dwStatePut("drawings", rec); const E = _dwE; if(!E || E.id !== rec.id) return; if(!E.dirty){ await dwOpen(rec.id, {fresh:true}); return; }
    // v347: also on the open floor when it has unsaved work, which stays: what was copied to it is taken back, or its place in the building given back
    if(E.pasted){ if(E.undo[E.undo.length - 1] === E.pasted) dwUndo(); }
    else { const put = d => { if(rec.bld) d.bld = dwClone(rec.bld); else delete d.bld; d.lvl = rec.lvl || ""; }; put(E.d); ["undo", "redo"].forEach(k => { E[k] = E[k].map(t => { const x = JSON.parse(t); put(x); return JSON.stringify(x); }); }); dwEdChanged(); dwBldEdBar(); }
    E.pasted = ""; if(!E.late) E.baseAt = rec.updatedAt; };
  _undoBuf = {col:"drawings", id:first.id, data:_withoutId(Object.assign({}, first)), trashId:null, onUndo:async () => {
    await back(first);
    for(const r of rest){ const q = Object.assign(dwClone(r), at()); if(await fbSave("drawings", q)) await back(q); }
    _dwBldAgain(); if(state.tab === "Drawings" && !_dwE) render();
  }};
  showUndoBar(msg);
}

// ── The card in the list ────────────────────────────────────────────────────
function dwBldCardHTML(id, hits){
  const F = dwBldRaw(id); if(!F.length) return "";
  const d = F[0], b = d.bld, sc = {}, by = {}; let n = 0, done = 0, com = 0;
  F.forEach(x => { const s = dwSystemsOf(x); Object.keys(s).forEach(k => { sc[k] = (sc[k] || 0) + s[k]; }); const p = dwProgress(x); n += p.n; done += p.pct * p.n; com += p.by.commissioned; by[x.status || "draft"] = (by[x.status || "draft"] || 0) + 1; });
  const sys = DW_SYS_ORDER.filter(s => sc[s]).map(s => `<span class="dw-chip" style="--c:${DW_SYS[s].c}"><i></i>${DW_SYS[s].lb} ${sc[s]}</span>`).join("");
  const st = Object.keys(by).length === 1 ? DW_STATUS[Object.keys(by)[0]] || DW_STATUS.draft : null, pct = n ? Math.round(done / n) : 0;
  const where = [d.area, d.site].filter(Boolean).join(" \u00B7 "), last = F.slice().sort((p, q) => String(q.updatedAt || "").localeCompare(String(p.updatedAt || "")))[0];
  const pI = typeof prjIdent === "function" ? prjIdent(d.project) : null, a = jsArg(id);
  return `<div class="dw-card bl-card"${pI ? ` style="border-top:3px solid ${pI.color}"` : ""} role="button" tabindex="0" onclick="dwBldOpen(${a})" onkeydown="if(event.key==='Enter'&&event.target===this)dwBldOpen(${a})">
    <div class="dw-card-top"><span class="dw-no">${escapeHtml(b.no || "\u2014")}</span><span class="dw-rev">\u{1F3E2} ${F.length} floor${F.length === 1 ? "" : "s"}</span>
      ${st ? `<span class="dw-stp" style="--c:${st.c}">${st.lb}</span>` : ""}
      <button type="button" class="dw-more" aria-label="More" onclick="event.stopPropagation();dwBldMenu(${a})">\u22EF</button></div>
    <div class="dw-card-t">${escapeHtml(b.nm || dwTitleOf(d))}</div>
    ${where ? `<div class="dw-card-m">${escapeHtml(where)}</div>` : ""}
    <div class="bl-chips">${F.slice().reverse().map(x => `<button type="button" class="${hits && hits.size < F.length && hits.has(x.id) ? "hit" : ""}" title="${escapeHtml(dwTitleOf(x))}" onclick="event.stopPropagation();dwOpen(${jsArg(x.id)})">${escapeHtml(dwBldLb(x))}</button>`).join("")}</div>
    ${sys ? `<div class="dw-chips">${sys}</div>` : `<div class="dw-card-m" style="font-style:italic">No devices yet</div>`}
    ${n ? `<div class="dw-prog" title="${com} of ${n} commissioned"><div style="width:${pct}%"></div></div><div class="dw-card-f"><span>${pct}% done on site \u00B7 ${com}/${n} commissioned</span></div>` : ""}
    <div class="dw-card-f"><span>${last.updatedAt ? "Updated " + fmtDate(dwDayOf(last.updatedAt)) : ""}${last.updatedBy ? " \u00B7 " + escapeHtml(last.updatedBy) : ""}</span></div>
  </div>`;
}
// The cards of one project's drawings: a building once, with the floors found.
function dwBldCards(list){
  const seen = new Map(); list.forEach(d => { const b = dwBldOf(d); if(b){ if(!seen.has(b.id)) seen.set(b.id, new Set()); seen.get(b.id).add(d.id); } });
  const put = new Set();
  return list.map(d => { const b = dwBldOf(d); if(!b) return dwCardHTML(d); if(put.has(b.id)) return ""; put.add(b.id); return dwBldCardHTML(b.id, seen.get(b.id)); }).join("");
}
window.dwBldMenu = async function(id){
  const F = dwBldRaw(id); if(!F.length) return;
  const ed = dwCanEdit(), ex = ed || (typeof hasCap === "function" && hasCap("canExport")), nt = ed ? "" : "Needs edit rights", b = F[0].bld;
  const v = await uiChoose(b.nm || dwTitleOf(F[0]), [
    _dwB && _dwB.id === id && document.getElementById("dwBld") ? null : {v:"open", label:"Open the building", primary:true},
    ex ? {v:"exp", label:"\u2B07 Export \u2014 all floors, sections, PDF, DXF, Excel, 3D"} : null,
    {v:"add", label:"+ Add a floor", disabled:!ed, note:nt},
    {v:"set", label:"\u2699 Name, project, paper, slab", disabled:!ed, note:nt},
    {v:"dup", label:"Duplicate the building", disabled:!ed, note:nt},
    {v:"apart", label:"Take the building apart", disabled:!ed, note:ed ? "Every floor stays as a drawing of its own" : nt},
    {v:"del", label:"Delete the building", danger:true, disabled:!ed, note:nt}].filter(Boolean), {title:b.no || "Building"});
  if(v === "open") dwBldOpen(id);
  else if(v === "exp") dwBldExportOpen(id);
  else if(v === "add") dwBldAddOpen(id);
  else if(v === "set") dwBldSetOpen(id);
  else if(v === "dup") dwBldDup(id);
  else if(v === "apart") dwBldApart(id);
  else if(v === "del") dwBldDel(id);
};

// ── The window ──────────────────────────────────────────────────────────────
let _dwB = null;                                   // {id, tab, …} while the window is open
const DW_BLD_TABS = [["floors", "Floors"], ["all", "All floors"], ["sec", "Section"], ["elev", "Elevations"], ["riser", "Riser"], ["qty", "Quantities"]];
window.dwBldOpen = function(id, tab){
  if(!dwCanView()) return toast("You do not have access to drawings");
  const F = dwBldRaw(id); if(!F.length) return toast("That building is no longer available");
  const ed = dwCanEdit(), ex = ed || (typeof hasCap === "function" && hasCap("canExport")), a = jsArg(id);
  const keep = _dwB && _dwB.id === id ? _dwB : {};
  const L = dwLayOpen("dwBld", F[0].bld.nm || "Building", "", {cls:"bldw", act:`${ex ? `<button type="button" class="dw-save" onclick="dwBldExportOpen(${a})">\u2B07 Export</button>` : ""}<button type="button" class="dw-ib" aria-label="Menu" onclick="dwBldMenu(${a})">\u22EF</button>`,
    onClose:() => { _dwBPic = null; }, onSize:() => _dwBRedraw()});
  const bar = document.createElement("div"); bar.className = "bl-tabs no-swipe"; bar.id = "blTabs"; bar.setAttribute("role", "tablist");
  L.ov.insertBefore(bar, L.ov.querySelector(".dwx-in"));
  _dwB = Object.assign({sec:{}, elev:{}, all:{}, qty:{}}, keep, {id, tab:tab || keep.tab || "floors"});
  dwBldDraw();
};
window.dwBldTab = function(t){ if(!_dwB) return; if(t === "3d") return dwBld3dOpen(_dwB.id); _dwB.tab = t; dwBldDraw(); };
// Draws the window again when it is open (a floor saved, added, renamed …).
function _dwBldAgain(){ if(_dwB && document.getElementById("dwBld")){ if(!dwBldRaw(_dwB.id).length) dwLayClose(); else dwBldDraw(true); } }
// v347: the window follows what arrives while it is open: a floor another person changed, added or
// deleted, and a floor that Undo brought back (it stayed out of the list until the window was opened again).
const _dwBSig = id => dwBldRaw(id).map(d => d.id + d.updatedAt).join("|");
let _dwBoT = 0;
// v370: a floor's place in its building is saved at once by whoever changes it. A floor open here with unsaved work kept the
// old one and its next Save put it back: a mezzanine someone had just added stood over the 1st floor
function _dwBFollow(){
  const E = _dwE, cur = E && !E.saving && (state.drawings || []).find(x => x.id === E.id); if(!cur) return;
  const b = JSON.stringify(cur.bld || null), a0 = E.d.bld || {}; if(b === JSON.stringify(E.d.bld || null)) return;
  const put = d => { if(cur.bld && cur.bld.lb !== a0.lb) d.lvl = cur.lvl || ""; if(cur.bld) d.bld = dwClone(cur.bld); else delete d.bld; };
  put(E.d); ["undo", "redo"].forEach(k => { E[k] = (E[k] || []).map(t => { try{ const x = JSON.parse(t); put(x); return JSON.stringify(x); }catch(e){ return t; } }); });
}
function dwBldOnData(){
  _dwBFollow();
  if(!(_dwB && document.getElementById("dwBld")) && !(_dwE && dwBldOf(_dwE.d))) return;
  clearTimeout(_dwBoT);
  _dwBoT = setTimeout(() => { if(_dwB && document.getElementById("dwBld") && _dwB.sig !== _dwBSig(_dwB.id)) _dwBldAgain(); if(_dwE && dwBldOf(_dwE.d)) dwBldEdBar(); }, 300);
}
function dwBldDraw(keep){
  const B = _dwB, ov = document.getElementById("dwBld"); if(!B || !ov) return;
  const F = dwBldFloors(B.id); if(!F.length) return dwLayClose();
  B.sig = _dwBSig(B.id);
  const b = F[0].bld, bar = document.getElementById("blTabs"), ctl = document.getElementById("dwxCtl"), sub = document.getElementById("dwxSub");
  const t1 = ov.querySelector(".dw-t1"); if(t1) t1.textContent = [b.no, `${F.length} floor${F.length === 1 ? "" : "s"}`, F[0].project].filter(Boolean).join(" \u00B7 ");
  if(sub) sub.textContent = b.nm || "Building";
  bar.innerHTML = DW_BLD_TABS.slice(0, 4).concat([["3d", "3D"]], DW_BLD_TABS.slice(4)).map(([k, lb]) => `<button type="button" role="tab" aria-selected="${B.tab === k}" class="${B.tab === k ? "on" : ""}" onclick="dwBldTab('${k}')">${lb}</button>`).join("");
  const on = bar.querySelector(".on"); if(on) bar.scrollLeft = Math.max(0, on.offsetLeft - bar.clientWidth / 2 + on.offsetWidth / 2);
  ov.classList.toggle("pic", B.tab !== "floors" && B.tab !== "qty");
  const top = keep ? ctl.scrollTop : 0;
  if(B.tab === "floors") ctl.innerHTML = _dwBFloorsHTML(F);
  else if(typeof dwBldPane === "function") dwBldPane(B, F, ctl, document.getElementById("dwxStage"), keep);
  ctl.scrollTop = top;
}
function _dwBFloorsHTML(F){
  const ed = dwCanEdit(), z = dwBldLevels(F), box = dwBldBox(F), id = jsArg(F[0].bld.id);
  const noScale = F.filter(d => !dwUpm(d));
  const row = (d, k) => {
    const b = d.bld, sc = dwSystemsOf(d), nd = (d.items || []).filter(dwCountable).length, sys = DW_SYS_ORDER.filter(s => sc[s]), pr = dwProgress(d);
    const f = dwBldXf(d), E = box ? {x0:f.IX(box.x0), y0:f.IY(box.y0), x1:f.IX(box.x1), y1:f.IY(box.y1)} : null;
    let pic = ""; try{ pic = dwPlanThumb(d, {w:150, h:106, px:150, ext:dwUpm(d) ? E : null, names:false, m:0.6 * f.u, sym:4}); }catch(e){ console.warn("thumb", e); }
    const facts = [`${dwLvTxt(z[k])} m`, `${dwBldHt(d)} m high`, (d.rooms || []).length ? `${d.rooms.length} room${d.rooms.length === 1 ? "" : "s"}` : "", d.bg && d.bg.fid && !(d.walls || []).length ? (d.bg.pdf ? "PDF plan" : d.bg.kind === "dxf" ? "AutoCAD plan" : "plan as background") : "", nd ? `${nd} device${nd === 1 ? "" : "s"}` : typeof dwFlWait === "function" && dwFlWait(d).includes("devices") ? "its devices are waiting" : "no devices yet", pr.pct ? `${pr.pct}% on site` : ""].filter(Boolean).join(" \u00B7 ");
    return `<div class="bl-fl" role="button" tabindex="0" onclick="dwBldGoFloor(${jsArg(d.id)})" onkeydown="if(event.key==='Enter'&&event.target===this)dwBldGoFloor(${jsArg(d.id)})">
      <span class="bl-lb">${escapeHtml(dwBldLb(d))}</span><span class="bl-pic">${d.bg && d.bg.fid && !(d.walls || []).length && !(d.items || []).length ? `<i class="bl-bg">${d.bg.kind === "dxf" ? "DWG" : "PLAN"}</i>` : pic}</span>
      <span class="bl-tx"><b>${escapeHtml(_dwBShort(d))}</b><small><span class="bl-no">${escapeHtml(d.sheetNo || "")}${d.sheetNo ? " \u00B7 " : ""}</span>${d.rev ? "Rev " + escapeHtml(d.rev) + " \u00B7 " : ""}${(DW_STATUS[d.status || "draft"] || DW_STATUS.draft).lb}</small><small>${escapeHtml(facts)}</small>
        ${sys.length ? `<span class="bl-sys">${sys.map(s => `<i style="background:${DW_SYS[s].c}" title="${escapeHtml(DW_SYS[s].lb)} ${sc[s]}"></i>`).join("")}</span>` : ""}</span>
      <button type="button" class="dw-more" aria-label="More for ${escapeHtml(dwBldLb(d))}" onclick="event.stopPropagation();dwBldFloorMenu(${jsArg(d.id)})">\u22EF</button></div>`;
  };
  return `<div class="bl-list">${ed ? `<div class="dwx-btns"><button type="button" class="btn btn-primary btn-sm" onclick="dwBldAddOpen(${id})">+ Add a floor</button><button type="button" class="btn btn-secondary btn-sm" onclick="dwBldLineUp(${id})">Line up the floors</button></div>` : ""}
    ${ed && typeof dwFlBanner === "function" ? dwFlBanner(F[0].bld.id) : ""}${noScale.length ? `<div class="dw-note">${escapeHtml(noScale.map(dwBldLb).join(", "))} ${noScale.length === 1 ? "has" : "have"} no scale yet: calibrate ${noScale.length === 1 ? "it" : "them"} so sections, the 3D view and quantities are right.</div>` : ""}
    ${F.map((d, k) => row(d, k)).reverse().join("")}</div>`;
}
// Leaves the window for a floor. The window's own step in the phone's Back
// history has to be gone before the drawing adds its own.
function _dwBLeave(){
  return new Promise(res => {
    const st = (() => { try{ return history.state && history.state.dwx; }catch(e){ return null; } })();
    let done = false; const go = () => { if(done) return; done = true; window.removeEventListener("popstate", go); setTimeout(res, 0); };
    if(st) window.addEventListener("popstate", go);
    dwLayClose();
    if(st) setTimeout(go, 400); else go();
  });
}
window.dwBldGoFloor = async function(did){
  if(_dwE && _dwE.id === did) return dwLayClose();
  await _dwBLeave();
  if(_dwE) return dwBldGo(did);
  dwOpen(did);
};
window.dwBldFloorMenu = async function(did){
  const d = (state.drawings || []).find(x => x.id === did); if(!d || !d.bld) return;
  const ed = dwCanEdit(), nt = ed ? "" : "Needs edit rights", F = dwBldRaw(d.bld.id), k = F.findIndex(x => x.id === did);
  const v = await uiChoose(dwTitleOf(d), [
    {v:"open", label:"Open", primary:true},
    {v:"set", label:"\u2699 Name, height, position\u2026", disabled:!ed, note:nt},
    {v:"copy", label:"\u{1F4CB} Copy to other floors\u2026", disabled:!ed || F.length < 2, note:nt},
    {v:"add", label:"+ New floor from this one\u2026", disabled:!ed, note:nt},
    F.length > 1 && typeof dwFlPlace === "function" ? {v:"place", label:"\u2725 Place over the floor below\u2026", disabled:!ed || !dwUpm(d), note:nt || "Moves the whole floor, with its walls and devices"} : null,
    k < F.length - 1 ? {v:"up", label:"\u2191 Move up", disabled:!ed, note:nt} : null,
    k > 0 ? {v:"down", label:"\u2193 Move down", disabled:!ed, note:nt} : null,
    {v:"out", label:"Take out of the building", disabled:!ed, note:ed ? "It stays as a drawing of its own" : nt},
    {v:"del", label:"Delete this floor", danger:true, disabled:!ed, note:nt}].filter(Boolean), {title:dwBldLb(d)});
  if(v === "open") dwBldGoFloor(did);
  else if(v === "set") dwBldFloorSet(did);
  else if(v === "place") dwFlPlace(d.bld.id, did);
  else if(v === "copy") dwBldCopyOpen(did);
  else if(v === "add") dwBldAddOpen(d.bld.id, did);
  else if(v === "up" || v === "down") dwBldMove(did, v === "up" ? 1 : -1);
  else if(v === "out") dwBldOut(did);
  else if(v === "del"){ await dwDelete(did); _dwBldAgain(); }
};

// ── Floors: order, height, name ─────────────────────────────────────────────
// Two floors change places in the building; each keeps its name and height.
window.dwBldMove = async function(did, s){
  const d = (state.drawings || []).find(x => x.id === did); if(!d || !d.bld || !dwCanEdit()) return;
  const F = dwBldRaw(d.bld.id), k = F.findIndex(x => x.id === did), o = F[k + s]; if(!o) return;
  const a = Number(d.bld.i) || 0, b = Number(o.bld.i) || 0, L = [];
  if(a === b){ const nx = F.map(x => x.id); nx.splice(k, 1); nx.splice(k + s, 0, did); const lo = Number(F[0].bld.i) || 0; nx.forEach((id, j) => L.push({id, mut:q => { q.bld.i = lo + j; }})); }
  else L.push({id:did, mut:q => { q.bld.i = b; }}, {id:o.id, mut:q => { q.bld.i = a; }});
  const r = await dwBldPatch(L); if(!r.bad) saveToast(`${dwBldLb(d)} moved ${s > 0 ? "up" : "down"} \u2713`);
  _dwBldAgain();
};
window.dwBldOut = async function(did){
  const d = (state.drawings || []).find(x => x.id === did); if(!d || !d.bld || !dwCanEdit()) return;
  if(!await uiConfirm(`Take "${dwTitleOf(d)}" out of the building?\n\nIt stays in Drawings as a drawing of its own, with everything on it.`, {okText:"Take out"})) return;
  const r = await dwBldPatch([{id:did, mut:q => { q.lvl = q.lvl || (q.bld && q.bld.lb) || ""; delete q.bld; }}]);
  if(!r.bad){ _dwBUndo(r.was, "Taken out of the building"); render(); }
  _dwBldAgain(); if(_dwE && _dwE.id === did) dwBldEdBar();
};
const _dwBNum = (v, a, b, df) => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isFinite(n) ? Math.max(a, Math.min(b, n)) : df; };
window.dwBldFloorSet = function(did){
  const d = (state.drawings || []).find(x => x.id === did); if(!d || !d.bld || !dwCanEdit()) return;
  const b = d.bld, v = x => escapeHtml(x == null ? "" : String(x));
  window._dwBf = did;
  dwSheet(`${dwSheetHead("Floor " + dwBldLb(d), b.nm || "")}<div class="dw-body">
    <div class="dw-row2"><div><label class="dw-lbl" for="bfLb">Short code</label><input id="bfLb" maxlength="8" value="${v(b.lb)}" placeholder="1F"></div>
      <div><label class="dw-lbl" for="bfNo">Drawing No.</label><input id="bfNo" maxlength="40" value="${v(d.sheetNo)}"></div></div>
    <label class="dw-lbl" for="bfT">Title</label><input id="bfT" maxlength="120" value="${v(d.title)}">
    <div class="dw-row2"><div><label class="dw-lbl" for="bfH">Floor to floor height (m)</label><input id="bfH" inputmode="decimal" value="${dwBldHt(d)}"></div>
      <div><label class="dw-lbl" for="bfS">Slab thickness (m)</label><input id="bfS" inputmode="decimal" value="${dwBldSlab(d)}"></div></div>
    <div class="dw-tgs col bl-opt"><label class="dw-tg"><input type="checkbox" id="bfW" checked><span>Bring the walls to the new height<em>walls that reached the old ceiling</em></span></label>
    <label class="dw-tg"><input type="checkbox" id="bfR" ${b.rf ? "checked" : ""}><span>This is a roof plan</span></label></div>
    <div class="dw-sh">Position over the other floors</div>
    <div class="dw-row2"><div><label class="dw-lbl" for="bfX">Move right (m)</label><input id="bfX" inputmode="decimal" value="${dwRound(Number(b.ox) || 0, 3)}"></div>
      <div><label class="dw-lbl" for="bfY">Move up on the plan (m)</label><input id="bfY" inputmode="decimal" value="${dwRound(Number(b.oy) || 0, 3)}"></div></div>
    <div class="dw-note">Both are 0 when the floors are drawn over each other. The drawing itself does not move.</div></div>
    <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" onclick="dwBldFloorSave()">Save</button></div>`);
};
window.dwBldFloorSave = async function(){
  const did = window._dwBf, d = (state.drawings || []).find(x => x.id === did); if(!d || !d.bld) return;
  const V = id => { const e = document.getElementById(id); return e ? e.value : ""; }, C = id => { const e = document.getElementById(id); return !!(e && e.checked); };
  const h0 = dwBldHt(d), s0 = dwBldSlab(d), h = _dwBNum(V("bfH"), 1, 30, h0), st = _dwBNum(V("bfS"), 0.05, 1.5, s0), lb = V("bfLb").trim() || d.bld.lb || "";
  const ox = _dwBNum(V("bfX"), -5000, 5000, 0), oy = _dwBNum(V("bfY"), -5000, 5000, 0), t = V("bfT").trim() || d.title, no = V("bfNo").trim(), rf = C("bfR"), w = C("bfW") && (h !== h0 || st !== s0);
  dwSheetClose();
  const r = await dwBldPatch([{id:did, mut:q => {
    Object.assign(q.bld, {lb, h, st}); q.lvl = lb; q.title = t; q.sheetNo = no;
    if(rf) q.bld.rf = 1; else delete q.bld.rf;
    if(q.bld.sit && (Math.abs(ox - (Number(q.bld.ox) || 0)) > 0.0005 || Math.abs(oy - (Number(q.bld.oy) || 0)) > 0.0005)) q.bld.sit = "hand";
    if(ox) q.bld.ox = ox; else delete q.bld.ox; if(oy) q.bld.oy = oy; else delete q.bld.oy;
    if(w){ const a = h0 - s0, n = dwRound(h - st, 3); (q.walls || []).forEach(x => { if(Math.abs((Number(x.h) || 3) - a) < 0.06) x.h = n; }); (q.rooms || []).forEach(x => { if(Math.abs((Number(x.h) || 0) - a) < 0.06) x.h = n; });
      if(typeof dwCamHRefit === "function") dwCamHRefit(q); }      // v347: cameras hung from their wall come along, as in a copy: a lower floor left them at the old height
  }}]);
  if(!r.bad) saveToast("Floor saved \u2713");
  _dwBldAgain(); if(_dwE && _dwE.id === did) dwBldEdBar();
};
window.dwBldLineUp = async function(id){
  const F = dwBldFloors(id).filter(d => dwUpm(d)); if(F.length < 2) return toast("Nothing to line up yet");
  if(typeof dwFlPlace === "function" && F.some(d => d.bg && d.bg.fid && d.bg.kind === "dxf")) return dwFlPlace(id);      // v351: AutoCAD plans are compared, and shown over each other
  const ref = F.find(d => (Number(d.bld.i) || 0) === 0) || F[0], L = [], say = [];
  F.forEach(d => { if(d === ref) return; const o = dwBldAutoOff(ref, d); if(Math.abs(o.ox - (Number(d.bld.ox) || 0)) < 0.002 && Math.abs(o.oy - (Number(d.bld.oy) || 0)) < 0.002) return; say.push(`${dwBldLb(d)}: by ${o.by}`); L.push({id:d.id, mut:q => { if(o.ox) q.bld.ox = o.ox; else delete q.bld.ox; if(o.oy) q.bld.oy = o.oy; else delete q.bld.oy; }}); });
  if(!L.length) return toast(`Every floor already sits over ${dwBldLb(ref)} \u2713`);
  if(!await uiConfirm(`These floors will be placed over ${dwBldLb(ref)}:\n\n${say.join("\n")}\n\nThe plans themselves do not change.`, {okText:"Line up", title:"Line up the floors"})) return;
  const r = await dwBldPatch(L); if(!r.bad) _dwBUndo(r.was, "Floors lined up");
  _dwBldAgain();
};

// ── The building: name, project, paper, slab ────────────────────────────────
window.dwBldSetOpen = function(id){
  const F = dwBldRaw(id); if(!F.length || !dwCanEdit()) return;
  const d = F[0], b = d.bld, projects = (state.projects || []).map(p => p.name).filter(Boolean).sort(), v = x => escapeHtml(x == null ? "" : String(x));
  const one = f => F.every(x => (x[f] == null ? "" : x[f]) === (d[f] == null ? "" : d[f]));
  window._dwBs = id;
  dwSheet(`${dwSheetHead("Building", `${F.length} floors`)}<div class="dw-body">
    <div class="dw-row2"><div><label class="dw-lbl" for="bsN">Name</label><input id="bsN" maxlength="90" value="${v(b.nm)}"></div><div><label class="dw-lbl" for="bsNo">Number</label><input id="bsNo" maxlength="40" value="${v(b.no)}"></div></div>
    <label class="dw-lbl" for="dwNProj">Project</label><select id="dwNProj" onchange="dwNewAreas()"><option value="">\u2014</option>${projects.map(p => `<option ${p === d.project ? "selected" : ""}>${v(p)}</option>`).join("")}${d.project && !projects.includes(d.project) ? `<option selected>${v(d.project)}</option>` : ""}</select>
    <div class="dw-row2"><div><label class="dw-lbl" for="dwNArea">Area</label><select id="dwNArea" onchange="dwNewSites()"><option value="${v(d.area)}">${v(d.area) || "\u2014"}</option></select></div>
      <div><label class="dw-lbl" for="dwNSite">Site</label><select id="dwNSite"><option value="${v(d.site)}">${v(d.site) || "\u2014"}</option></select></div></div>
    <div class="dw-row2"><div><label class="dw-lbl" for="bsP">Paper of every floor</label><select id="bsP">${one("paper") ? "" : `<option value="">As each floor has it</option>`}${Object.keys(DW_PAPER).map(p => `<option ${one("paper") && p === (d.paper || "A1") ? "selected" : ""}>${p}</option>`).join("")}</select></div>
      <div><label class="dw-lbl" for="bsC">Scale of every floor</label><select id="bsC">${one("scale") ? "" : `<option value="">As each floor has it</option>`}${dwScaleOptions(one("scale") ? d.scale : null)}</select></div></div>
    <div class="dw-row2"><div><label class="dw-lbl" for="bsS">Slab thickness (m)</label><input id="bsS" inputmode="decimal" value="${dwBldSlab(d)}"></div>
      <div><label class="dw-lbl" for="bsA">North angle (\u00B0)</label><input id="bsA" inputmode="decimal" value="${dwRound(Number(d.north) || 0, 1)}"></div></div></div>
    <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" onclick="dwBldSetSave()">Save on every floor</button></div>`, {wide:true});
  const keepA = d.area || "", keepS = d.site || ""; try{ dwNewAreas(); const a = document.getElementById("dwNArea"); if(a && keepA){ if(![...a.options].some(o => o.value === keepA)) a.add(new Option(keepA, keepA)); a.value = keepA; dwNewSites(); const s = document.getElementById("dwNSite"); if(s && keepS){ if(![...s.options].some(o => o.value === keepS)) s.add(new Option(keepS, keepS)); s.value = keepS; } } }catch(e){}
};
window.dwBldSetSave = async function(){
  const id = window._dwBs, F = dwBldRaw(id); if(!F.length) return;
  const V = x => { const e = document.getElementById(x); return e ? String(e.value).trim() : ""; };
  const b = F[0].bld, nm = V("bsN") || b.nm, no = V("bsNo"), project = V("dwNProj"), area = V("dwNArea"), site = V("dwNSite"), paper = V("bsP"), sc = V("bsC"), st = _dwBNum(V("bsS"), 0.05, 1.5, dwBldSlab(F[0])), north = _dwBNum(V("bsA"), -360, 360, 0);
  const p = (state.projects || []).find(x => x.name === project), client = project === (F[0].project || "") ? null : projClientOf(p), st0 = dwBldSlab(F[0]), n0 = Number(F[0].north) || 0;
  dwSheetClose();
  const r = await dwBldPatch(F.map(d => ({id:d.id, mut:q => {
    const on = q.bld.nm || "", ono = q.bld.no || "";
    if(on && nm !== on && String(q.title || "").startsWith(on)) q.title = nm + String(q.title).slice(on.length);
    if(ono && no !== ono && String(q.sheetNo || "").startsWith(ono)) q.sheetNo = no ? no + String(q.sheetNo).slice(ono.length) : String(q.sheetNo).slice(ono.length).replace(/^-/, "");
    Object.assign(q.bld, {nm, no}); if(st !== st0) q.bld.st = st;
    q.project = project; q.area = area; q.site = site; if(client != null) q.client = client;
    if(paper) q.paper = paper; if(sc !== "") q.scale = Number(sc); if(north !== n0) q.north = north;
  }})), "Saving the building");
  if(r.bad) toast(`\u26A0 ${r.bad} floor${r.bad === 1 ? "" : "s"} could not be saved`); else saveToast("Building saved \u2713");
  _dwBldAgain(); render();
};
window.dwBldApart = async function(id){
  const F = dwBldRaw(id); if(!F.length || !dwCanEdit()) return;
  if(!await uiConfirm(`Take "${F[0].bld.nm}" apart?\n\nIts ${F.length} floors stay in Drawings, each as a drawing of its own. Nothing on them is lost.`, {okText:"Take apart"})) return;
  const r = await dwBldPatch(F.map(d => ({id:d.id, mut:q => { q.lvl = q.lvl || (q.bld && q.bld.lb) || ""; delete q.bld; }})));
  if(!r.bad) _dwBUndo(r.was, "The building was taken apart"); else toast(`\u26A0 ${r.bad} could not be saved`);
  _dwBldAgain(); if(_dwE) dwBldEdBar(); render();
};
window.dwBldDel = async function(id){
  const F = dwBldRaw(id); if(!F.length || !dwCanEdit()) return;
  if(!await uiConfirm(`Move "${F[0].bld.nm}" with its ${F.length} floors to the Recycle Bin?\n\nEverything on the floors goes with them. They can be restored for 30 days.`, {okText:"Move to bin"})) return;
  const gone = [];
  for(const d of F){ const rec = dwClone(d); window._lastTrashId = null; if(await fbDelete("drawings", d.id)) gone.push({rec, tid:window._lastTrashId}); }
  if(!gone.length) return;
  const g0 = gone[0];
  if(typeof showUndoBar === "function"){
    _undoBuf = {col:"drawings", id:g0.rec.id, data:_withoutId(Object.assign({}, g0.rec)), trashId:g0.tid || null, onUndo:async () => {
      const {db, doc, deleteDoc} = window.__fb;
      for(const g of gone.slice(1)){ if(await fbSave("drawings", g.rec) && g.tid) try{ await _ackWrite(deleteDoc(doc(db, "trash", g.tid))); }catch(e){} }
      render();
    }};
    showUndoBar(gone.length === F.length ? "Building moved to the Recycle Bin" : `${gone.length} of ${F.length} floors moved to the Recycle Bin`);
  }
  _dwBldAgain(); render();
};
// A second building like this one: devices are planned again, so links to real
// ones and their addresses stay with the first.
window.dwBldDup = async function(id){
  const F = dwBldFloors(id); if(!F.length || !dwCanEdit()) return;
  const b = F[0].bld, nm = await uiPrompt("Name of the copy", `${b.nm} (copy)`, {title:"Duplicate the building", okText:"Duplicate"}); if(nm === null) return;
  const name = String(nm).trim() || `${b.nm} (copy)`, bid = dwId("bl"), now = dwNow(), me = dwMe();
  const no = await dwAutoNumber({project:F[0].project || ""}), ids = new Map(F.map(d => [d.id, dwId("dwg")]));
  const docs = F.map(d => { const c = dwClone(d); c.id = ids.get(d.id); c.bld = Object.assign({}, c.bld, {id:bid, nm:name, no}); c.title = String(d.title || "").startsWith(b.nm || "\u0000") ? name + String(d.title).slice(b.nm.length) : `${name} \u2014 ${dwBldLb(d)}`; c.sheetNo = `${no}-${dwBldLb(d)}`; c.rev = "0"; c.status = "draft"; c.revs = [];
    (c.items || []).forEach(it => { delete it.dev; if(it.p){ delete it.p.ip; delete it.p.mac; delete it.p.sn; } });      // v347: the addresses too, as in a copy of one floor
    (c.cables || []).forEach(q => { if(q.xf){ if(ids.has(q.xf.d)) q.xf.d = ids.get(q.xf.d); else delete q.xf; } });
    c.createdAt = c.updatedAt = now; c.createdBy = c.updatedBy = me; return c; });
  dwBusy("Duplicate the building", "Saving\u2026");
  const bad = await _dwTpSave(docs); docs.forEach(d => { delete d._ok; }); dwSheetClose();
  if(bad) toast(`\u26A0 ${bad} floor${bad === 1 ? "" : "s"} could not be saved`); else saveToast("Building copied \u2713");
  render(); if(bad < docs.length) dwBldOpen(bid, "floors");
};

// ── A new floor ─────────────────────────────────────────────────────────────
// "-1F-" in a tag becomes "-2F-"; room 105 becomes 205.
function dwBldRetag(s, a, b){ if(!s || !a || !b || a === b) return s; const q = a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); return String(s).replace(new RegExp(`(^|[-_ ./])${q}(?=$|[-_ ./])`, "g"), (m, p) => p + b); }
function _dwBNoPre(lb){ const s = String(lb || "").toUpperCase(); return s === "GF" || s === "G" ? "G" : /^R/.test(s) ? "R" : /^B\d+$/.test(s) ? s : (/^(\d+)F?$/.exec(s) || [])[1] || ""; }
function dwBldRoomNo(no, a, b){ const p = _dwBNoPre(a), q = _dwBNoPre(b), s = String(no || ""); return p && q && s.startsWith(p) && /^\d{2}[A-Z]?$/.test(s.slice(p.length)) ? q + s.slice(p.length) : dwBldRetag(s, a, b); }
// What is copied from a floor. what: "all" | "arch" (the building without the
// systems) | "shell" (outside walls, columns, stairs, lifts, shafts) | "none"
const DW_VERT = {stair:1, stairU:1, lift:1, shaft:1, well:1, void:1};
// v349: the walls that stand round the stairs, lifts and shafts of a floor: [{id, p:[[from, to], …]}] along each wall, p empty for all of it.
// Three points of each wall were looked at, so a long wall with a shaft at one end was left behind and the shaft stood
// open on the new floor ("two rooms in one space"); and one that was taken came whole, with the doors of the rooms beside it.
function _dwBCoreWalls(src, core, outer){
  const M = dwArchModel(src), u = M.u || 1, e = 0.012 * u, S = new Map(), whole = new Set();
  core.forEach(q => { const p = q.poly; for(let i = 0; i < p.length; i += 2){
    const j = (i + 2) % p.length, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], L = Math.hypot(dx, dy); if(!(L > 0.004 * u)) continue; const m = [(p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2];
    const r = M.recs.find(r => { if(Math.abs(r.dir[0] * dy - r.dir[1] * dx) > 0.02 * L) return false; const v = (m[0] - r.w.a[0]) * r.nrm[0] + (m[1] - r.w.a[1]) * r.nrm[1], t = _dwaTof(r, m); return (Math.abs(v - r.L) < e || Math.abs(v + r.R) < e) && t > r.ta - e && t < r.tb + e; });
    if(!r){ (src.walls || []).forEach(w => { if(w.ty !== "sep") return; const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, x = (w.b[0] - w.a[0]) / l, y = (w.b[1] - w.a[1]) / l, t = (m[0] - w.a[0]) * x + (m[1] - w.a[1]) * y; if(Math.abs((m[0] - w.a[0]) * y - (m[1] - w.a[1]) * x) < e && t > -e && t < l + e) whole.add(w.id); }); continue; }
    if(outer.has(r.id)) continue; const a = _dwaTof(r, [p[i], p[i + 1]]), b = _dwaTof(r, [p[j], p[j + 1]]); if(!S.has(r)) S.set(r, []); S.get(r).push([Math.min(a, b), Math.max(a, b)]);
  } });
  const near = [...S.keys()].concat(M.recs.filter(r => outer.has(r.id)));
  S.forEach((L, r) => {
    // to the middle of the wall that closes the shaft at that end
    const end = (t, d) => { let best = null; near.forEach(k => { if(k === r) return; const c = r.dir[0] * k.dir[1] - r.dir[1] * k.dir[0]; if(Math.abs(c) < 0.1) return; const x = k.w.a[0] - r.w.a[0], y = k.w.a[1] - r.w.a[1], s = (x * k.dir[1] - y * k.dir[0]) / c, q = (x * r.dir[1] - y * r.dir[0]) / c;
      if(q < k.ta - r.T - e || q > k.tb + r.T + e) return; const g = (s - t) * d; if(g > -e && g < k.T / Math.abs(c) + e && (best == null || g < best.g)) best = {s, g}; }); return best ? best.s : t; };
    L = L.map(q => [end(q[0], -1), end(q[1], 1)]).sort((a, b) => a[0] - b[0]); const J = []; L.forEach(q => { const z = J[J.length - 1]; if(z && q[0] - z[1] < 0.3 * u) z[1] = Math.max(z[1], q[1]); else J.push(q); });
    J.forEach(q => { if(q[0] < 0.35 * u) q[0] = 0; if(q[1] > r.len - 0.35 * u) q[1] = r.len; }); S.set(r, J.length === 1 && q0(J[0], r) ? [] : J);
  });
  function q0(q, r){ return q[0] <= 0 && q[1] >= r.len; }
  return [...S].map(([r, p]) => ({id:r.id, p})).concat([...whole].map(id => ({id, p:[]})));
}
// v370: a device names its switch by the switch's tag, by its unit in a rack (RACK-GF-01-SW-GF-01) or by the unit alone. In a copy
// those names get the code of the new floor too, or its devices stay on the switches of the floor they were copied from.
// L: the copies, tagged anew; was: id → the tag before; more: [[old, new]] of what stood there already
function _dwBNames(L, was, a, b, more){
  const P = [], Q = [], R = [];
  L.forEach(it => { const t = was.get(it.id) || ""; ((it.p && it.p.eq) || []).forEach(q => { const n = q && q.n ? dwBldRetag(q.n, a, b) : ""; if(!n || n === q.n) return; P.push([`${t}-${q.n}`, `${it.tag}-${n}`]); Q.push([q.n, n]); q.n = n; }); R.push([t, it.tag]); });
  if(typeof dwTagsMoved === "function") dwTagsMoved({items:L}, P.concat(Q, R, more || []));
}
function dwBldTake(src, what, lb, opt){
  const s = dwClone(src), a = dwBldLb(src), o = opt || {}, out = {walls:[], opens:[], rooms:[], cols:[], grids:[], dims:[], fx:[], items:[], cables:[], zones:[], notes:[], trays:[]};
  ["upm", "units", "org", "bg", "bgMode", "cad", "paper", "scale", "sym", "txt", "szk", "north", "slack", "covStd", "covShow", "covTh", "cat", "cts", "wallFill", "archTone", "dimU", "wcol", "lay",
    // v370: a copied floor counted its cables otherwise: its route height, end lengths, own cable types and accessories stayed behind
    "routeH", "endA", "autoRise", "slackRef", "cbPar", "cbDet", "cbX", "catX", "pcd", "cal", "symS"].forEach(k => { if(s[k] !== undefined) out[k] = s[k]; });
  if(what === "none" || what === "shell"){ delete out.cal; dwSymBack(out); }
  if(what === "none"){ out.bg = null; out.org = [0, 0]; if(!dwUpm(src)) out.upm = 1; return out; }
  if(what !== "all"){ out.bg = what === "arch" ? s.bg || null : null; if(what !== "arch") delete out.cad; }
  if(what === "all" || what === "arch"){
    ["walls", "opens", "rooms", "cols", "grids", "dims", "fx", "notes"].forEach(k => { out[k] = s[k] || []; });
    out.items = (s.items || []).filter(it => what === "all" || (dwKind(it.k) || {}).door);
    if(what === "all"){ out.cables = s.cables || []; out.zones = s.zones || []; out.trays = s.trays || []; ["plinks", "gpX", "calc", "gnotes"].forEach(k => { if(s[k] !== undefined) out[k] = s[k]; }); }      // v370: with the patching of its racks
  } else {
    // the walls on the outside, and those round every stair, lift and shaft
    const F0 = dwArchFaces(src), core = (src.fx || []).filter(f => DW_VERT[f.k]).map(f => F0.find(q => _dwaInPoly(f.x, f.y, q.poly))).filter(Boolean), M = dwArchModel(src), ou = dwBldOuter(src), u = dwUpm(src) || 1, keep = new Set(ou.keys());
    const cw = _dwBCoreWalls(src, core, keep), parts = new Map(cw.map(q => [q.id, q.p])), cut = new Map();      // v349
    out.walls = (s.walls || []).flatMap(w => { if(keep.has(w.id)) return [w]; const P = parts.get(w.id); if(!P) return []; if(!P.length) return [w];
      const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, at = t => [dwRound(w.a[0] + (w.b[0] - w.a[0]) * t / L, 4), dwRound(w.a[1] + (w.b[1] - w.a[1]) * t / L, 4)], N = P.map((q, i) => Object.assign({}, w, {id:i ? dwId("w") : w.id, a:q[0] > 0 ? at(q[0]) : w.a, b:q[1] < L ? at(q[1]) : w.b}));
      cut.set(w.id, P.map((q, i) => ({id:N[i].id, lo:q[0], hi:q[1]}))); return N; });
    out.cols = s.cols || []; out.grids = s.grids || []; const bx = dwBldExt(Object.assign({}, src, {bld:null}));
    // of the dimensions, the chains round the outside
    out.dims = (s.dims || []).filter(q => { if(!bx || !q.a || !q.b) return false; const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) || 1, x = ((q.a[0] + q.b[0]) / 2 - (q.b[1] - q.a[1]) / L * (q.o || 0)) / u, y = ((q.a[1] + q.b[1]) / 2 + (q.b[0] - q.a[0]) / L * (q.o || 0)) / u; return x < bx.x0 || x > bx.x1 || y < bx.y0 || y > bx.y1; });
    out.opens = (s.opens || []).filter(q => (keep.has(q.w) || parts.has(q.w)) && (q.k === "win" ? !o.roof : !ou.has(q.w))).filter(q => { const P = cut.get(q.w); if(!P) return true;
      const h = (Number(q.wd) || 0.9) * u / 2, k = P.find(z => q.at - h >= z.lo - 0.01 * u && q.at + h <= z.hi + 0.01 * u); if(!k) return false; q.w = k.id; q.at = dwRound(q.at - Math.max(0, k.lo), 4); return true; });
    out.fx = (s.fx || []).filter(f => DW_VERT[f.k]);
    out.rooms = (s.rooms || []).filter(r => core.some(q => _dwaInPoly(r.x, r.y, q.poly)));
    if(o.roof){ out.walls.forEach(w => { if(ou.has(w.id)) w.h = 1.1; }); out.cols = []; }
  }
  out.opens.forEach(q => { if(q.tag) q.tag = dwBldRetag(q.tag, a, lb); });
  out.rooms.forEach(q => { if(q.no) q.no = dwBldRoomNo(q.no, a, lb); });
  const was = new Map(); out.items.forEach(it => { was.set(it.id, it.tag); it.tag = dwBldRetag(it.tag, a, lb); delete it.dev; if(it.p){ delete it.p.ip; delete it.p.mac; delete it.p.sn; if(typeof dwNtUnlb === "function") dwNtUnlb(it.p); _dwBRelink(it.p, new Map(), new Set((src.items || []).filter(x => !out.items.some(y => y.id === x.id)).map(x => x.id))); } });
  _dwBNames(out.items, was, a, lb);
  if(typeof _dwrkSwaSync === "function") _dwrkSwaSync(out);
  out.opens.forEach(q => { if(q.acs && !out.items.some(it => it.id === q.acs)) delete q.acs; });
  out.cables.forEach(c => { if(c.tag) c.tag = dwBldRetag(c.tag, a, lb); if(c.xf) delete c.xf.dz; }); out.trays.forEach(t => { if(t.tag) t.tag = dwBldRetag(t.tag, a, lb); });
  return out;
}
// The next free places in the building: [{v, lb, nm, i, rf, h}]
function _dwBPlaces(F){
  const up = F.filter(d => !d.bld.rf), rf = F.filter(d => d.bld.rf), hi = up.length ? Math.max(...up.map(d => Number(d.bld.i) || 0)) : -1, lo = F.length ? Math.min(...F.map(d => Number(d.bld.i) || 0)) : 1;
  const L = [], nb0 = Math.max(1, -Math.min(-1, lo - 1)), num = (re, L2) => Math.max(0, ...L2.map(d => { const m = re.exec(dwBldLb(d)); return m ? Number(m[1]) : 0; })), taken = new Set(F.map(dwBldLb));
  // the next code after those in use: with a mezzanine in between, the floor over 2F is still 3F
  const nf = num(/^(\d{1,2})F$/, up), nbL = num(/^B(\d{1,2})$/, F), nb = nb0, bN = nbL ? nbL + 1 : nb0; let mz = "MZ"; for(let k = 2; taken.has(mz); k++) mz = "MZ" + k;
  const i1 = Math.max(0, hi + 1), tN = nf ? nf + 1 : i1;
  L.push({v:"top", i:i1, lb:dwFloorLb(tN), nm:dwFloorNm(tN), t:`${dwFloorNm(tN)} \u2014 above ${up.length ? dwBldLb(up[up.length - 1]) : "the ground"}`});
  L.push({v:"base", i:-nb, lb:dwFloorLb(-bN), nm:dwFloorNm(-bN, null, bN), t:`${dwFloorNm(-bN, null, bN)} \u2014 below ${F.length ? dwBldLb(F[0]) : "the ground"}`});
  if(!rf.length) L.push({v:"roof", i:hi + 1, lb:"RF", nm:"Roof", rf:1, t:"Roof plan"});
  F.slice(0, -1).forEach((d, k) => { if(d.bld.rf) return; const a = Number(d.bld.i) || 0, b = Number(F[k + 1].bld.i) || 0, gap = b - a > 1 && !F[k + 1].bld.rf;
    // a floor that is missing goes back to its own place; under the ground the basements move down, so the ground floor stays at ±0.00
    L.push({v:"in:" + d.id, i:gap ? a + 1 : b <= 0 ? a : a + 1, gap, down:!gap && b <= 0, lb:gap ? dwFloorLb(a + 1) : mz, nm:gap ? dwFloorNm(a + 1) : mz === "MZ" ? "Mezzanine" : "Mezzanine " + mz.slice(2), t:`Between ${dwBldLb(d)} and ${dwBldLb(F[k + 1])}`, mid:1}); });
  return L;
}
window.dwBldAddOpen = function(id, from){
  const F = dwBldRaw(id); if(!F.length || !dwCanEdit()) return;
  window._dwBa = {id, at:"top", src:from || "", what:"shell", lb:null, nm:null, h:null, old:""};
  _dwBAddDraw();
};
function _dwBAddDraw(){
  const A = window._dwBa, F = dwBldRaw(A.id), P = _dwBPlaces(F), p = P.find(q => q.v === A.at) || P[0], v = x => escapeHtml(x == null ? "" : String(x));
  const up = F.filter(d => !d.bld.rf);
  const near = p.v === "base" ? F[0] : p.mid ? F.find(d => "in:" + d.id === p.v) : up[up.length - 1] || F[F.length - 1];
  if(!A.src || !F.some(d => d.id === A.src)) A.src = A.srcSet ? A.src : near.id;
  const src = F.find(d => d.id === A.src) || near;
  const h = A.h != null ? A.h : p.rf ? 2.8 : dwBldHt(src), lb = A.lb != null ? A.lb : p.lb, nm = A.nm != null ? A.nm : p.nm;
  const loose = (state.drawings || []).filter(d => !dwBldOf(d)).sort((a, b) => ((b.project || "") === (F[0].project || "")) - ((a.project || "") === (F[0].project || "")) || dwTitleOf(a).localeCompare(dwTitleOf(b)));
  const r = (k, t, s) => `<label class="dw-tg"><input type="radio" name="baW" ${A.what === k ? "checked" : ""} onchange="_dwBaSet('what','${k}')"><span>${t}<em>${s}</em></span></label>`;
  dwSheet(`${dwSheetHead("Add a floor", F[0].bld.nm || "")}<div class="dw-body">
    <label class="dw-lbl" for="baAt">Where</label><select id="baAt" onchange="_dwBaSet('at',this.value)">${P.map(q => `<option value="${v(q.v)}" ${q.v === p.v ? "selected" : ""}>${v(q.t)}</option>`).join("")}</select>
    <div class="dw-row2"><div><label class="dw-lbl" for="baLb">Short code</label><input id="baLb" maxlength="8" value="${v(lb)}" onchange="_dwBaSet('lb',this.value,1)"></div><div><label class="dw-lbl" for="baNm">Name</label><input id="baNm" maxlength="60" value="${v(nm)}" onchange="_dwBaSet('nm',this.value,1)"></div></div>
    <label class="dw-lbl" for="baH">Floor to floor height (m)</label><input id="baH" inputmode="decimal" value="${v(h)}" onchange="_dwBaSet('h',this.value,1)">
    <div class="dw-sh">Start from</div><div class="dw-tgs col bl-opt">
      ${r("shell", "Outside walls, columns, stairs, lifts and shafts", "the inside is empty, ready to divide")}${r("arch", "The whole plan without the systems", "walls, rooms, doors, windows, furniture")}
      ${r("all", "A full copy", "with devices, cables and trays, their floor code changed")}${r("none", "An empty sheet", "")}${loose.length ? r("old", "A drawing I already have", "it moves into the building") : ""}</div>
    ${A.what === "old" ? `<label class="dw-lbl" for="baOld">Drawing</label><select id="baOld" onchange="_dwBaSet('old',this.value,1)"><option value="">Choose\u2026</option>${loose.map(d => `<option value="${v(d.id)}" ${A.old === d.id ? "selected" : ""}>${v([d.sheetNo, dwTitleOf(d), d.project].filter(Boolean).join(" \u00B7 "))}</option>`).join("")}</select>`
      : A.what === "none" ? "" : `<label class="dw-lbl" for="baSrc">Copied from</label><select id="baSrc" onchange="_dwBaSet('src',this.value,1)">${F.slice().reverse().map(d => `<option value="${v(d.id)}" ${d.id === src.id ? "selected" : ""}>${v(dwBldLb(d) + " \u00B7 " + dwTitleOf(d))}</option>`).join("")}</select>`}</div>
    <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" id="baGo" onclick="dwBldAdd()">Add the floor</button></div>`, {wide:true});
}
window._dwBaSet = function(k, v, quiet){
  const A = window._dwBa; if(!A) return;
  A[k] = k === "h" ? _dwBNum(v, 1, 30, 3.5) : v;
  if(k === "src") A.srcSet = true;
  if(k === "at"){ A.lb = A.nm = A.h = null; if(!A.srcSet) A.src = ""; }
  if(!quiet){ const b = document.querySelector("#dwSheet .dw-body"), t = b ? b.scrollTop : 0; _dwBAddDraw(); const c = document.querySelector("#dwSheet .dw-body"); if(c) c.scrollTop = t; }
};
window.dwBldAdd = async function(){
  const A = window._dwBa; if(!A || window._dwCreating) return;
  const a = document.activeElement; if(a && /INPUT|SELECT/.test(a.tagName)) a.blur();
  const F = dwBldRaw(A.id), P = _dwBPlaces(F), p = P.find(q => q.v === A.at) || P[0], b0 = F[0].bld;
  const up = F.filter(d => !d.bld.rf), src = dwBldDoc(F.find(d => d.id === A.src) || up[up.length - 1] || F[0]);
  const lb = String(A.lb != null ? A.lb : p.lb).trim() || p.lb, nm = String(A.nm != null ? A.nm : p.nm).trim() || p.nm, h = A.h != null ? A.h : p.rf ? 2.8 : dwBldHt(src);
  if(A.what === "old" && !A.old) return toast("Choose the drawing");
  window._dwCreating = true;
  try{
    // the floors above a new one move up by one
    const shift = p.gap || p.v === "base" ? [] : F.filter(d => { const i = Number(d.bld.i) || 0; return p.down ? i <= p.i : i >= p.i; });
    if(shift.length){ const r = await dwBldPatch(shift.map(d => ({id:d.id, mut:q => { q.bld.i = (Number(q.bld.i) || 0) + (p.down ? -1 : 1); }}))); if(r.bad) return; }
    const now = dwNow(), bld = {id:A.id, nm:b0.nm, no:b0.no, i:p.i, lb, h, st:dwBldSlab(F[0])}; if(p.rf) bld.rf = 1;
    if(A.what === "old"){
      const ref = dwBldDoc(F.find(d => (Number(d.bld.i) || 0) === 0) || F[0]), o0 = (state.drawings || []).find(x => x.id === A.old); if(!o0) return toast("That drawing is no longer available");
      const o = dwUpm(o0) ? dwBldAutoOff(ref, dwBldDoc(o0)) : {ox:0, oy:0, by:""};
      if(o.ox) bld.ox = o.ox; if(o.oy) bld.oy = o.oy;
      const r = await dwBldPatch([{id:A.old, mut:q => { q.bld = bld; q.lvl = lb; }}]); if(r.bad) return;
      dwSheetClose(); saveToast(`Added as ${lb}${o.by ? ` \u2014 lined up by ${o.by}` : ""} \u2713`);
    } else {
      const g = src.bld || {}; if(A.what !== "none"){ if(Number(g.ox)) bld.ox = Number(g.ox); if(Number(g.oy)) bld.oy = Number(g.oy); }
      const T = dwBldTake(src, A.what, lb, {roof:!!p.rf}), dh = dwRound(h - bld.st, 3), h0 = dwRound(dwBldHt(src) - dwBldSlab(src), 3);
      (T.walls || []).forEach(w => { if(Math.abs((Number(w.h) || 3) - h0) < 0.06) w.h = dh; }); (T.rooms || []).forEach(w => { if(Math.abs((Number(w.h) || 0) - h0) < 0.06) w.h = dh; });
      if(typeof dwCamHRefit === "function") dwCamHRefit(T);                          // v346: cameras placed from the wall follow the copy's walls
      const d = Object.assign({id:dwId("dwg"), v:1}, T, {title:`${b0.nm} \u2014 ${nm}`, sheetNo:b0.no ? `${b0.no}-${lb}` : "", rev:"0", status:"draft", revs:[], lvl:lb, bld,
        project:F[0].project || "", client:F[0].client || "", area:F[0].area || "", site:F[0].site || "", createdAt:now, createdBy:dwMe(), updatedAt:now, updatedBy:dwMe()});
      if(!d.sheetNo) d.sheetNo = await dwAutoNumber(d);
      if(!d.covStd){ d.covStd = "iec2025"; d.covShow = DW_COV_STD.iec2025.def.slice(); }
      if(!await fbSave("drawings", d)) return;
      dwStatePut("drawings", d); dwSheetClose(); saveToast(`${nm} added \u2713`);
    }
    render(); if(document.getElementById("dwBld")) _dwBldAgain(); else if(_dwE) dwBldEdBar(); else dwBldOpen(A.id, "floors");
  } finally { window._dwCreating = false; }
};
// A drawing that stands alone goes into a building, or starts one.
window.dwBldPut = async function(did){
  const d = (state.drawings || []).find(x => x.id === did); if(!d || dwBldOf(d) || !dwCanEdit()) return;
  const B = dwBldAll().sort((a, b) => (b.project === (d.project || "")) - (a.project === (d.project || "")));
  const v = await uiChoose(`"${dwTitleOf(d)}" becomes a floor of a building. Its plan, devices and number stay.`, [{v:"new", label:"\u{1F3E2} A new building", primary:!B.length}].concat(B.slice(0, 12).map(b => ({v:b.id, label:b.nm, note:[b.no, b.project, `${b.floors.length} floors`].filter(Boolean).join(" \u00B7 ")}))), {title:"Put in a building"});
  if(!v) return;
  if(v !== "new"){ window._dwBa = {id:v, at:"top", src:"", what:"old", lb:d.lvl || null, nm:null, h:null, old:did}; return _dwBAddDraw(); }
  const nm = await uiPrompt("Name of the building", dwTitleOf(d), {title:"New building", okText:"Make it"}); if(nm === null) return;
  const k = dwMepLevelKey(d.lvl), i = d.lvl && Math.abs(k) < 90 && k !== 50 ? Math.round(k) : 0, id = dwId("bl"), lb = d.lvl || dwFloorLb(i);
  const hs = (d.walls || []).map(w => Number(w.h) || 0), top = hs.length ? Math.max(...hs) : 0;
  const r = await dwBldPatch([{id:did, mut:q => { q.bld = {id, nm:String(nm).trim() || dwTitleOf(d), no:String(d.sheetNo || "").replace(new RegExp("[-_ ]?" + String(lb).replace(/[^\w]/g, "") + "$", "i"), ""), i, lb, h:top > 1.5 ? dwRound(top + DW_BLD_ST, 2) : DW_BLD_H, st:DW_BLD_ST}; q.lvl = lb; }}]);
  if(r.bad) return;
  saveToast("Building made \u2713"); render(); if(_dwE && _dwE.id === did) dwBldEdBar();
  dwBldOpen(id, "floors");
};

// ── In the drawing: the floor switch ────────────────────────────────────────
function _dwBNear(){ const E = _dwE, b = E && dwBldOf(E.d); if(!b) return null; const F = dwBldFloors(b.id), k = F.findIndex(d => d === E.d || d.id === E.id); return k < 0 ? null : {F, k, up:F[k + 1] || null, dn:F[k - 1] || null}; }
function dwBldEdBar(){
  const E = _dwE; if(!E || !E.els) return;
  let el = document.getElementById("dwFlr"); const N = _dwBNear();
  if(!N){ if(el) el.remove(); if(E.els.blw) E.els.blw.innerHTML = ""; return; }
  if(!el){ el = document.createElement("div"); el.id = "dwFlr"; el.className = "dw-flr"; E.els.stage.appendChild(el); }
  el.innerHTML = `<button type="button" aria-label="Floor above${N.up ? ", " + escapeHtml(dwBldLb(N.up)) : ""}" ${N.up ? `onclick="dwBldGo(${jsArg(N.up.id)})"` : "disabled"}>\u25B2</button>
    <button type="button" class="lb" aria-label="Floors of the building" onclick="dwBldPick()">${escapeHtml(dwBldLb(E.d))}</button>
    <button type="button" aria-label="Floor below${N.dn ? ", " + escapeHtml(dwBldLb(N.dn)) : ""}" ${N.dn ? `onclick="dwBldGo(${jsArg(N.dn.id)})"` : "disabled"}>\u25BC</button>`;
  dwBldRenderBelow();
}
window.dwBldPick = async function(){
  const N = _dwBNear(); if(!N) return;
  const E = _dwE, bv = E.view.blw || "";
  const v = await uiChoose(N.F[0].bld.nm || "", N.F.slice().reverse().map(d => ({v:d.id, label:`${dwBldLb(d)} \u2014 ${_dwBShort(d)}`, primary:d.id === E.id})).concat([
    N.dn ? {v:"blw", label:bv === "b" ? "\u2713 Showing the floor below in grey" : "Show the floor below in grey"} : null, N.up ? {v:"abv", label:bv === "a" ? "\u2713 Showing the floor above in grey" : "Show the floor above in grey"} : null,
    E.canEdit && N.F.length > 1 ? {v:"copy", label:"\u{1F4CB} Copy to other floors\u2026"} : null, {v:"bld", label:"\u{1F3E2} The whole building\u2026"}]).filter(Boolean), {title:"Floors"});
  if(!v) return;
  if(v === "blw" || v === "abv"){ const k = v === "blw" ? "b" : "a"; dwBldBelow(bv === k ? "" : k); }
  else if(v === "copy") dwBldCopyOpen(E.id);
  else if(v === "bld") dwBldOpen(N.F[0].bld.id);
  else if(v !== E.id) dwBldGo(v);
};
// Another floor of the same building: what is unsaved here is saved first, and
// the picture stays over the same spot at the same size.
window.dwBldGo = async function(id){
  const E = _dwE; if(!E || E.id === id || E._go) return;
  E._go = true;
  try{
    dwEdCommit(); if(E.tmp) dwEdCancelTmp();
    if(E.dirty){ if(!E.canEdit || !await dwSave(true)) return; if(E.dirty || _dwE !== E) return; }
    const [W, H] = dwEdSize(), c = dwS2W(W / 2, H / 2), a = dwBldXf(E.d), at = [a.X(c[0]), a.Y(c[1])], s = E.s * a.u, scaled = dwUpm(E.d) > 0;
    const view = Object.assign({}, E.view); delete view.lay;
    await dwOpen(id, {swap:true, view, tb:E.tb});
    const N = _dwE; if(!N || N.id !== id) return;
    if(scaled && dwUpm(N.d) > 0){
      const b = dwBldXf(N.d), o = dwOrigin(N.d), [W2, H2] = dwEdSize();
      N.s = s / b.u; N.tx = W2 / 2 - N.s * (b.IX(at[0]) - o[0]); N.ty = H2 / 2 + N.s * (b.IY(at[1]) - o[1]);
      if(typeof dwEdBoost === "function") N.boost = dwEdBoost();
      dwEdRenderAll();
    }
  } finally { E._go = false; }
};

// ── The floor below (or above), in grey under the plan ──────────────────────
window.dwBldBelow = function(k){ const E = _dwE; if(!E) return; E.view.blw = k || ""; dwEdKeepView(); dwBldRenderBelow(); if(document.getElementById("dwLayersBox")) dwLayersOpen(); };
// Primitives of one floor drawn in another floor's units.
function dwBldMapPrims(prims, A, B, col){
  const X = x => B.IX(A.X(x)), Y = y => B.IY(A.Y(y)), k = B.u / A.u, mp = p => { const o = new Array(p.length); for(let i = 0; i < p.length; i += 2){ o[i] = X(p[i]); o[i + 1] = Y(p[i + 1]); } return o; }, out = [];
  prims.forEach(P => {
    if(P.t === "x" || (P.t === "m" && !P.st && !P.solid)) return;
    const q = {t:P.t, st:col, lw:0.18};
    if(P.t === "p"){ q.pts = mp(P.pts); q.z = P.z; } else if(P.t === "m"){ q.sub = P.sub.map(mp); q.fi = "#DCE6F4"; q.op = 0.7; } else if(P.t === "l"){ q.segs = mp(P.segs); } else if(P.t === "c"){ q.x = X(P.x); q.y = Y(P.y); q.r = P.r * k; } else return;
    out.push(q);
  });
  return out;
}
function dwBldRenderBelow(){
  const E = _dwE; if(!E || !E.els || !E.els.blw) return;
  const N = E.view.blw && dwBldOf(E.d) ? _dwBNear() : null, d = N ? (E.view.blw === "a" ? N.up : N.dn) : null;
  if(!d || !dwUpm(d) || !dwUpm(E.d)){ if(E._blwK){ E._blwK = ""; E.els.blw.innerHTML = ""; } return; }
  const o = dwOrigin(E.d), key = [d.id, d.updatedAt, E.view.blw, o.join(), E.d.bld.ox, E.d.bld.oy, d.bld.ox, d.bld.oy, dwUpm(E.d)].join("|");
  if(E._blwK === key) return;
  E._blwK = key;
  let P = []; try{ P = dwArchPrims(d, {view:{arch:{dims:false, grid:false, otag:false, rooms:false}}, hatch:false}); }catch(e){ console.warn("below", e); }
  E.els.blw.innerHTML = dwBldMapPrims(P, dwBldXf(d), dwBldXf(E.d), "#8CA9D6").map(p => _dwPrimSVG(p, o, 2.6)).join("");
}
function dwBldLayersHTML(){
  const E = _dwE, N = _dwBNear(); if(!N || N.F.length < 2) return "";
  const v = E.view.blw || "", r = (k, lb) => `<label class="dw-tg"><input type="radio" name="dwBlw" ${v === k ? "checked" : ""} onchange="dwBldBelow('${k}')"><span>${lb}</span></label>`;
  return `<div class="dw-sh">Other floors</div><div class="dw-tgs col">${r("", "This floor only")}${N.dn ? r("b", `The floor below in grey<em>${escapeHtml(dwBldLb(N.dn))}</em>`) : ""}${N.up ? r("a", `The floor above in grey<em>${escapeHtml(dwBldLb(N.up))}</em>`) : ""}</div><div class="dw-note">On the screen only: it does not print.</div>`;
}

// ── Copy to other floors ────────────────────────────────────────────────────
const DW_BC = [["walls", "Walls, doors and windows"], ["rooms", "Room names"], ["cols", "Columns and grid lines"], ["vert", "Stairs, lifts and shafts"], ["furn", "Furniture and fixtures"], ["cables", "Cables and trays"], ["zones", "Areas and texts"]];
window.dwBldCopyOpen = function(did){
  const d = dwBldDoc((state.drawings || []).find(x => x.id === did)); if(!d || !d.bld || !dwCanEdit()) return;
  const E = _dwE && _dwE.id === did ? _dwE : null, F = dwBldFloors(d.bld.id).filter(x => x.id !== did); if(!F.length) return toast("The building has one floor only");
  const cnt = {walls:(d.walls || []).length, rooms:(d.rooms || []).length, cols:(d.cols || []).length + (d.grids || []).length, vert:(d.fx || []).filter(f => DW_VERT[f.k] || f.k === "ramp").length, furn:(d.fx || []).filter(f => !DW_VERT[f.k] && f.k !== "ramp").length, cables:(d.cables || []).length + (d.trays || []).length, zones:(d.zones || []).length + (d.notes || []).length};
  const sc = dwSystemsOf(d), sel = E && E.sel && _dwSelObj() ? E.sel : null;
  const A = window._dwBc = {did, sel, one:!!sel, pick:new Set(DW_SYS_ORDER.filter(s => sc[s]).map(s => "s:" + s).concat(cnt.cables ? ["cables"] : [])), to:new Set(), rep:false};
  const ck = (v, lb, n, on) => `<label class="dw-tg"><input type="checkbox" value="${v}" ${on ? "checked" : ""} onchange="_dwBcTick('pick',this)"><span>${lb}<em>${n}</em></span></label>`;
  dwSheet(`${dwSheetHead("Copy to other floors", `From ${dwBldLb(d)}`)}<div class="dw-body">
    ${sel ? `<div class="dw-tgs col"><label class="dw-tg"><input type="radio" name="bcO" checked onchange="_dwBcOne(true)"><span>Only what is selected</span></label><label class="dw-tg"><input type="radio" name="bcO" onchange="_dwBcOne(false)"><span>Choose what to copy</span></label></div>` : ""}
    <div id="bcWhat" ${sel ? `style="display:none"` : ""}><div class="dw-sh">What</div><div class="dw-tgs col">${DW_SYS_ORDER.filter(s => sc[s]).map(s => ck("s:" + s, `<i class="dw-dot" style="background:${DW_SYS[s].c}"></i>${DW_SYS[s].lb}`, sc[s], true)).join("")}${DW_BC.filter(q => cnt[q[0]]).map(q => ck(q[0], q[1], cnt[q[0]], A.pick.has(q[0]))).join("")}</div></div>
    <div class="dw-sh">To <button type="button" class="dw-only" onclick="_dwBcAll()">All</button></div><div class="dw-tgs bl-to">${F.slice().reverse().map(x => `<label class="dw-tg"><input type="checkbox" value="${escapeHtml(x.id)}" onchange="_dwBcTick('to',this)"><span>${escapeHtml(dwBldLb(x))}</span></label>`).join("")}</div>
    <div class="dw-sh">What those floors already have</div><div class="dw-tgs col bl-opt"><label class="dw-tg"><input type="radio" name="bcR" checked onchange="window._dwBc.rep=false"><span>Keep it and add<em>something of the same kind at the same place is not doubled</em></span></label>
      <label class="dw-tg" id="bcRep" ${sel ? `style="display:none"` : ""}><input type="radio" name="bcR" onchange="window._dwBc.rep=true"><span>Replace it<em>the kinds ticked above are removed there first</em></span></label></div>
    <div class="dw-note">Floor codes in the tags are changed (${escapeHtml(dwBldLb(d))} \u2192 the other floor). Addresses and links to real devices are not copied.</div></div>
    <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" onclick="dwBldCopyGo()">Copy</button></div>`, {wide:true});
};
window._dwBcTick = function(k, el){ const A = window._dwBc; if(!A) return; if(el.checked) A[k].add(el.value); else A[k].delete(el.value); };
window._dwBcOne = function(on){ const A = window._dwBc; if(!A) return; A.one = on; if(on) A.rep = false; const w = document.getElementById("bcWhat"), r = document.getElementById("bcRep"); if(w) w.style.display = on ? "none" : ""; if(r) r.style.display = on ? "none" : ""; if(on){ const k = document.querySelector("#dwSheet input[name=bcR]"); if(k) k.checked = true; } };
window._dwBcAll = function(){ const A = window._dwBc; if(!A) return; const L = [...document.querySelectorAll("#dwSheet .bl-to input")], on = L.some(x => !x.checked); L.forEach(x => { x.checked = on; _dwBcTick("to", x); }); };
// Links between copied things (a camera on its pole, a board that feeds another,
// a cable on its tray) follow their new ids; a link to something left behind goes.
const _DWB_TXT = new Set(["id", "tag", "nm", "m", "note", "z", "zone", "ip", "sw", "port", "loop", "addr", "lb", "no", "s", "vlan", "k", "t", "ty", "sn", "mac", "dname", "fedTag"]);
function _dwBRelink(o, id, src){
  Object.keys(o).forEach(k => {
    const v = o[k]; if(_DWB_TXT.has(k)) return;
    if(typeof v === "string"){ if(id.has(v)) o[k] = id.get(v); else if(src.has(v)) delete o[k];
      // v370: "carport:column": the cameras of a copied floor were on no column of it, and stayed behind when its carport was moved
      else if(k === "cpcol"){ const m = /^(.*):(\d+)$/.exec(v); if(m && id.has(m[1])) o[k] = id.get(m[1]) + ":" + m[2]; else delete o[k]; }
      else { const m = /^([A-Z]):([^:]+)(:.*)?$/.exec(v); if(m && id.has(m[2])) o[k] = `${m[1]}:${id.get(m[2])}${m[3] || ""}`; else if(m && src.has(m[2])) delete o[k]; } }      // v370: a camera's recorder (Q:rack:unit)
    else if(Array.isArray(v)){ if(v.length && v.every(x => typeof x === "string")) o[k] = v.filter(x => id.has(x) || !src.has(x)).map(x => id.has(x) ? id.get(x) : x); else v.forEach(x => { if(x && typeof x === "object") _dwBRelink(x, id, src); }); }
    else if(v && typeof v === "object") _dwBRelink(v, id, src);
  });
}
// The parts of a floor that a copy takes.
function _dwBcTake(d, A){
  const out = {walls:[], opens:[], rooms:[], cols:[], grids:[], dims:[], fx:[], items:[], cables:[], zones:[], notes:[], trays:[]}, P = A.pick, K = {wall:"walls", open:"opens", room:"rooms", col:"cols", grid:"grids", dim:"dims", fx:"fx", item:"items", cable:"cables", zone:"zones", note:"notes", tray:"trays"};
  if(A.one && A.sel){
    const k = K[A.sel.t], o = (d[k] || []).find(x => x.id === A.sel.id); if(!o) return out;
    out[k].push(o); if(k === "walls") out.opens = (d.opens || []).filter(x => x.w === o.id);
    if(k === "opens"){ const w = (d.walls || []).find(x => x.id === o.w); out.onWall = w ? {w, o} : null; }
    return out;
  }
  if(P.has("walls")){ out.walls = d.walls || []; out.opens = d.opens || []; }
  if(P.has("rooms")) out.rooms = d.rooms || [];
  if(P.has("cols")){ out.cols = d.cols || []; out.grids = d.grids || []; }
  out.fx = (d.fx || []).filter(f => DW_VERT[f.k] || f.k === "ramp" ? P.has("vert") : P.has("furn"));
  out.items = (d.items || []).filter(it => P.has("s:" + dwSysOf(it)));
  if(P.has("cables")){ out.cables = d.cables || []; out.trays = d.trays || []; }
  if(P.has("zones")){ out.zones = d.zones || []; out.notes = d.notes || []; }
  return out;
}
// Puts the parts on another floor. New ids keep every link among them.
function dwBldPaste(q, T0, src, rep, A){
  const T = dwClone(Object.assign({}, T0, {onWall:null})), a = dwBldXf(src), b = dwBldXf(q), X = x => dwRound(b.IX(a.X(x)), 5), Y = y => dwRound(b.IY(a.Y(y)), 5), la = dwBldLb(src), lb = dwBldLb(q), eps = 0.12 * b.u, id = new Map(), added = {n:0, skip:0}, kU = b.u / a.u, rev = new Set(), acs = [], was = new Map(), had = new Set(), tagOf = [], first = !(q.cables || []).length && !(q.plinks || []).length, srcIds = new Set([].concat(src.items || [], src.trays || []).map(o => o.id));
  const L = k => { if(!Array.isArray(q[k])) q[k] = []; return q[k]; }, nid = (o, p) => { const n = dwId(p); id.set(o.id, n); o.id = n; }, near = (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2) < eps;
  const mp = p => { for(let i = 0; i < p.length; i += 2){ p[i] = X(p[i]); p[i + 1] = Y(p[i + 1]); } return p; };
  if(rep){
    const P = A.pick;
    if(P.has("walls")){ q.walls = []; q.opens = []; } if(P.has("rooms")) q.rooms = []; if(P.has("cols")){ q.cols = []; q.grids = []; }
    q.fx = (q.fx || []).filter(f => !(DW_VERT[f.k] || f.k === "ramp" ? P.has("vert") : P.has("furn")));
    const gone = new Set((q.items || []).filter(it => P.has("s:" + dwSysOf(it))).map(it => it.id)); q.items = (q.items || []).filter(it => !gone.has(it.id));
    if(P.has("cables")){ q.cables = []; q.trays = []; } else (q.cables || []).forEach(c => { if(gone.has(c.from)) c.from = ""; if(gone.has(c.to)) c.to = ""; });
    (q.items || []).forEach(it => { if(it.p) _dwBRelink(it.p, new Map(), gone); });
    if((q.plinks || []).length && typeof dwRkOnItemDelete === "function") gone.forEach(id => dwRkOnItemDelete(q, id));      // v370: their patching goes with them, as when they are deleted
    if(P.has("zones")){ q.zones = []; q.notes = []; }
  }
  // walls first: a wall already there takes the doors and windows that are missing
  T.walls.forEach(w => {
    const p = [X(w.a[0]), Y(w.a[1])], r = [X(w.b[0]), Y(w.b[1])], same = L("walls").find(z => (near(z.a[0], z.a[1], p[0], p[1]) && near(z.b[0], z.b[1], r[0], r[1])) || (near(z.a[0], z.a[1], r[0], r[1]) && near(z.b[0], z.b[1], p[0], p[1])));
    if(same){ id.set(w.id, same.id); if(!near(same.a[0], same.a[1], p[0], p[1])) rev.add(w.id); added.skip++; return; }
    nid(w, "w"); w.a = p; w.b = r; L("walls").push(w); added.n++;
  });
  if(T0.onWall){                                                        // one door or window: onto the same wall of the other floor
    const w = T0.onWall.w, z = L("walls").find(z => (near(z.a[0], z.a[1], X(w.a[0]), Y(w.a[1])) && near(z.b[0], z.b[1], X(w.b[0]), Y(w.b[1])))); if(z) id.set(w.id, z.id); else { T.opens = []; added.miss = 1; }
  }
  T.opens.forEach(o => { const w = id.get(o.w); if(!w) return;
    // v370: its place counts from the start of its wall, in the drawing's units: on a floor in other units it stood at the start of
    // the wall, and on one whose wall was drawn from the other end it stood mirrored
    if(o.at != null && isFinite(Number(o.at))) o.at = dwRound(Number(o.at) * kU, 5);
    if(rev.has(o.w)){ const z = L("walls").find(x => x.id === w); if(o.at != null) o.at = dwRound(Math.hypot(z.b[0] - z.a[0], z.b[1] - z.a[1]) - Number(o.at), 5); if(o.k !== "win"){ o.sw = Number(o.sw) === -1 ? 1 : -1; if(o.hg === "b") delete o.hg; else o.hg = "b"; } }
    const same = L("opens").find(z => z.w === w && Math.abs((Number(z.at) || 0) - (Number(o.at) || 0)) < 0.05 * b.u); if(same){ id.set(o.id, same.id); added.skip++; return; }
    nid(o, "o"); o.w = w; if(o.acs) acs.push([o, o.acs]); delete o.acs; if(o.tag) o.tag = dwBldRetag(o.tag, la, lb); L("opens").push(o); added.n++; });
  T.rooms.forEach(r => { r.x = X(r.x); r.y = Y(r.y); if(L("rooms").some(z => near(z.x, z.y, r.x, r.y))){ added.skip++; return; } nid(r, "r"); if(r.no) r.no = dwBldRoomNo(r.no, la, lb); L("rooms").push(r); added.n++; });
  T.grids.forEach(g => { if(L("grids").some(z => z.lb === g.lb)){ added.skip++; return; } nid(g, "g"); g.a = [X(g.a[0]), Y(g.a[1])]; g.b = [X(g.b[0]), Y(g.b[1])]; L("grids").push(g); added.n++; });
  T.dims.forEach(g => { nid(g, "d"); ["a", "b"].forEach(k => { if(Array.isArray(g[k])) g[k] = [X(g[k][0]), Y(g[k][1])]; }); g.o = (Number(g.o) || 0) * b.u / a.u; if(L("dims").some(z => z.a && z.b && near(z.a[0], z.a[1], g.a[0], g.a[1]) && near(z.b[0], z.b[1], g.b[0], g.b[1]))){ added.skip++; return; } L("dims").push(g); added.n++; });
  [["cols", "c", ""], ["fx", "f", "k"], ["items", "i", "k"]].forEach(([k, p, kk]) => {
    T[k].forEach(o => {
      o.x = X(o.x); o.y = Y(o.y);
      const same = L(k).find(z => (!kk || z[kk] === o[kk]) && near(z.x, z.y, o.x, o.y)); if(same){ if(k === "items"){ had.add(o.id); tagOf.push([o.tag, same.tag]); } id.set(o.id, same.id); o._x = 1; added.skip++; return; }
      nid(o, p); added.n++;
      if(k === "items"){ was.set(o.id, o.tag); o.tag = dwBldRetag(o.tag, la, lb); delete o.dev; if(o.p){ delete o.p.ip; delete o.p.mac; delete o.p.sn; if(typeof dwNtUnlb === "function") dwNtUnlb(o.p); } }      // v370: port labels too
    });
    if(k === "items"){                                                  // links among the copied devices; the others are let go
      const tags = new Set(L("items").map(z => z.tag)), D = {items:L("items"), lvl:q.lvl};
      T.items.forEach(o => { if(o._x) return; if(o.tag && tags.has(o.tag)){ const pre = String(o.tag).replace(/\d+$/, ""), w = (/(\d+)$/.exec(String(o.tag)) || ["", "001"])[1].length; let n = 1; while(tags.has(pre + String(n).padStart(w, "0"))) n++; o.tag = pre + String(n).padStart(w, "0"); } tags.add(o.tag);
        if(o.p) _dwBRelink(o.p, id, srcIds); });
      _dwBNames(T.items.filter(o => !o._x), was, la, lb, tagOf);
    }
    T[k].forEach(o => { if(!o._x) L(k).push(o); });
  });
  // v370: the patching between racks and devices that were copied together comes along; what was written from it follows
  if(Array.isArray(src.plinks)){ const ep = s => { const p = String(s).split(":"); if(!id.has(p[1]) || had.has(p[1])) return ""; p[1] = id.get(p[1]); return p.join(":"); }; src.plinks.forEach(l => { const x = ep(l.a), y = ep(l.b); if(x && y) L("plinks").push(Object.assign(dwClone(l), {id:dwId("l"), a:x, b:y})); }); if(first && src.pcd && !q.pcd && (q.plinks || []).length) q.pcd = dwClone(src.pcd); }
  if(typeof _dwrkSwaSync === "function") _dwrkSwaSync(q);
  // v370: a door and its access control stay together (each had the other's old id, so both let go): with the door copied too, or on
  // the door that stands at the same place there
  { const I = L("items"), O = L("opens"), on = it => O.some(z => z.id === it.p.host && z.acs === it.id); acs.forEach(([o, i]) => { const it = I.find(z => z.id === id.get(i)); if(it && !(it.p && it.p.host && it.p.host !== o.id && on(it))){ it.p = it.p || {}; it.p.host = o.id; o.acs = it.id; } });
    I.forEach(it => { if(!it.p || !it.p.host || on(it)) return; delete it.p.host; if(typeof dwDoorSetLinkNear === "function") dwDoorSetLinkNear(it, q); }); }
  // v347: cables and trays get a number of their own too: a floor had two cables C-GF-01 after a copy
  const own = k => { const S = new Set(L(k).map(z => z.tag)); return tg => { let o = tg; if(o && S.has(o)){ const m = /^(.*?)(\d*)$/.exec(String(o)), w = (m[2] || "001").length; let n = 1; while(S.has(m[1] + String(n).padStart(w, "0"))) n++; o = m[1] + String(n).padStart(w, "0"); } S.add(o); return o; }; }, tTag = own("trays"), cTag = own("cables");
  T.trays.forEach(t => { mp(t.pts || []); if(L("trays").some(z => (z.t === "trench") === (t.t === "trench") && (z.pts || []).length === (t.pts || []).length && (z.pts || []).length && near(z.pts[0], z.pts[1], t.pts[0], t.pts[1]) && near(z.pts[z.pts.length - 2], z.pts[z.pts.length - 1], t.pts[t.pts.length - 2], t.pts[t.pts.length - 1]))){ added.skip++; return; } nid(t, "t"); if(t.tag) t.tag = tTag(dwBldRetag(t.tag, la, lb)); L("trays").push(t); added.n++; });
  T.cables.forEach(c => { if(c.xf && c.xf.d === q.id) return;           // v347: a cable that comes to this very floor is not drawn on it a second time, going nowhere
    mp(c.pts || []); c.from = id.get(c.from) || ""; c.to = id.get(c.to) || ""; const xf = c.xf; delete c.xf; { const f = c.from, t = c.to; _dwBRelink(c, id, srcIds); c.from = f; c.to = t; }
    if(xf){ delete xf.dz; c.xf = xf; }                // a riser goes to the same place from here, its length counted again
    if(L("cables").some(z => z.t === c.t && (z.pts || []).length === (c.pts || []).length && (z.pts || []).length && near(z.pts[0], z.pts[1], c.pts[0], c.pts[1]) && near(z.pts[z.pts.length - 2], z.pts[z.pts.length - 1], c.pts[c.pts.length - 2], c.pts[c.pts.length - 1]))){ added.skip++; return; }
    nid(c, "k"); if(c.tag) c.tag = cTag(dwBldRetag(c.tag, la, lb)); L("cables").push(c); added.n++; });
  { const J = JSON.stringify([T.cables, T.items]); ["cbX", "catX"].forEach(k => (src[k] || []).forEach(x => { if(x && x.id && J.includes(x.id) && !L(k).some(z => z.id === x.id)) L(k).push(dwClone(x)); if(!L(k).length) delete q[k]; })); }      // v370: the drawing's own cable types and items that they use
  T.zones.forEach(z => { mp(z.pts || []);
    // v347: an area already there is not doubled either (copied twice, a raised floor counted twice)
    if(L("zones").some(y => { const a = y.pts || [], c = z.pts || []; return y.t === z.t && a.length === c.length && a.length && a.every((v, i) => Math.abs(v - c[i]) < eps); })){ added.skip++; return; }
    nid(z, "z"); if(z.lb) z.lb = dwBldRetag(z.lb, la, lb); L("zones").push(z); added.n++; });
  T.notes.forEach(n => { if(n.tn){ if(!id.has(n.tn)) return; n.tn = id.get(n.tn); } n.x = X(n.x); n.y = Y(n.y); if(L("notes").some(z => z.s === n.s && near(z.x, z.y, n.x, n.y))){ added.skip++; return; } nid(n, "n"); L("notes").push(n); added.n++; });
  return added;
}
window.dwBldCopyGo = async function(){
  const A = window._dwBc; if(!A) return;
  const src = dwBldDoc((state.drawings || []).find(x => x.id === A.did)); if(!src) return;
  if(!A.to.size) return toast("Tick the floors to copy to");
  if(!A.one && !A.pick.size) return toast("Tick what to copy");
  if(!dwUpm(src)) return toast("This floor has no scale yet \u2014 calibrate it first");
  const T = _dwBcTake(src, A), to = dwBldFloors(src.bld.id).filter(d => A.to.has(d.id)), noU = to.filter(d => !dwUpm(d));
  if(noU.length) return toast(`${noU.map(dwBldLb).join(", ")}: no scale yet \u2014 calibrate first`);
  if(A.rep && !await uiConfirm(`On ${to.map(dwBldLb).join(", ")} the ticked kinds will be removed and replaced by those of ${dwBldLb(src)}.`, {okText:"Replace", title:"Copy to other floors"})) return;
  dwSheetClose();
  let n = 0, skip = 0, miss = 0; const plan = to.map(d => { let first = true; return {id:d.id, touch:true, mut:q => { const r = dwBldPaste(q, T, src, A.rep, A); if(first){ first = false; n += r.n; skip += r.skip; miss += r.miss || 0; } }}; });
  const r = await dwBldPatch(plan, "Copy to other floors");
  if(r.bad) toast(`\u26A0 ${r.bad} floor${r.bad === 1 ? "" : "s"} could not be saved`);
  else if(!n) toast(miss ? "That wall is not on the other floor" : "Everything was already there");
  if(n && r.was.length) _dwBUndo(r.was, `${n} thing${n === 1 ? "" : "s"} copied to ${r.was.length} floor${r.was.length === 1 ? "" : "s"}${skip ? `, ${skip} already there` : ""}`);
  _dwBldAgain();
};

// ── Menu of the drawing ─────────────────────────────────────────────────────
function dwBldMenuItems(d, ed){
  const b = dwBldOf(d);
  if(b) return [{v:"b:open", label:"\u{1F3E2} The whole building \u2014 all floors, sections, 3D, export"}, ed && dwBldRaw(b.id).length > 1 ? {v:"b:copy", label:"\u{1F4CB} Copy to other floors\u2026"} : null].filter(Boolean);
  return ed ? [{v:"b:put", label:"\u{1F3E2} Put in a building of several floors\u2026"}] : [];
}
function dwBldMenuDo(v){
  const E = _dwE; if(!E || !/^b:/.test(String(v))) return false;
  if(v === "b:open") dwBldOpen(E.d.bld.id); else if(v === "b:copy") dwBldCopyOpen(E.id);
  else if(v === "b:put"){ if(E.dirty) dwSave(true).then(ok => { if(ok) dwBldPut(E.id); }); else dwBldPut(E.id); }
  return true;
}
Object.assign(window, {dwBldOf, dwBldDoc, dwBldRaw, dwBldFloors, dwBldAll, dwBldLevels, dwBldXf, dwBldExt, dwBldBox, dwBldOuter, dwBldAutoOff, dwBldPatch, dwBldTake, dwBldPaste, dwBldRetag, dwBldRoomNo, dwBldCards, dwBldEdBar, dwBldDraw});

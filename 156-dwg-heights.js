// Girêk — ELV Drawings (v382) · the heights of every building and every room, in one window
// ═══════════════════════════════════════════════════════════════════════════
//  A height stood in three places: each wall had its own, a room its ceiling, a
//  floor of a building its storey. Two halls of different height on one drawing
//  meant changing wall by wall. Here they are set together:
//   · per building: the floors of a building (69) with their storey height and
//     slab; on a drawing that stands alone, every group of walls that touch each
//     other is a building with one height for all of it;
//   · per room, or for several rooms at once: how high it is up to the slab, where
//     its ceiling hangs, which ceiling it is (155), the raised floor in it;
//   · the walls follow: a wall between two rooms is as high as the higher one, and
//     a wall that runs past a room is divided where the room ends.
//  3D, sections, ceiling plans, schedules, lengths of cables and the volume of a
//  gas room read the same fields as before, so they follow by themselves.
//
//  Data: rooms[].h the ceiling (as before) · rooms[].hs up to the slab, when it was
//  set here (without it the walls say it, as before) · d.bdg [{x, y, nm}]: names of
//  the buildings on a drawing, each at a point inside · d.ch: the height used where
//  no room is drawn (without it 3 m, as before).
// ═══════════════════════════════════════════════════════════════════════════
const _hg = {sel:new Set(), open:"", did:""};
const _hgN = v => { const n = parseFloat(_digitsAscii(String(v == null ? "" : v)).replace(",", ".")); return isFinite(n) ? n : NaN; };
const _hgM = v => dwFmtM(v) + " m";

// ── What belongs together ───────────────────────────────────────────────────
const _hgWalls = d => (d.walls || []).filter(w => w && w.ty !== "sep" && Array.isArray(w.a) && Array.isArray(w.b));
// The walls round a room with the part of each that stands at it: [{w, t0, t1, L}], along the wall in drawing units
function hgRound(d, r){
  const I = dwRoomInfo(d).get(r.id), u = dwUpm(d) || 1, M = new Map(); if(!I || !I.poly || I.dup) return []; const W = _hgWalls(d).map(w => { const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], L = Math.hypot(dx, dy) || 1; return {w, L, ux:dx / L, uy:dy / L, t:(Number(w.t) || 0.2) * u}; });
  [I.poly].concat(I.holes || []).forEach(P => { for(let i = 0, n = P.length; i < n; i += 2){ const ax = P[i], ay = P[i + 1], bx = P[(i + 2) % n], by = P[(i + 3) % n], l = Math.hypot(bx - ax, by - ay); if(l < 0.02 * u) continue; const k = Math.max(3, Math.min(40, Math.ceil(l / u / 0.4))); for(let j = 0; j < k; j++){ const s = (j + 0.5) / k, x = ax + (bx - ax) * s, y = ay + (by - ay) * s; let b = null; W.forEach(q => { const t = (x - q.w.a[0]) * q.ux + (y - q.w.a[1]) * q.uy; if(t < -q.t || t > q.L + q.t) return; const o = Math.abs((x - q.w.a[0]) * -q.uy + (y - q.w.a[1]) * q.ux), pr = Math.abs((bx - ax) * q.ux + (by - ay) * q.uy) / l; if(o > q.t * 0.8 + 0.04 * u || pr < 0.5) return; if(!b || o < b.o) b = {o, q, t}; }); if(!b) continue; const h = l / k / 2, e = M.get(b.q.w) || {w:b.q.w, t0:Infinity, t1:-Infinity, L:b.q.L}; e.t0 = Math.min(e.t0, b.t - h); e.t1 = Math.max(e.t1, b.t + h); M.set(b.q.w, e); } } });
  return [...M.values()].map(e => Object.assign(e, {t0:Math.max(0, e.t0), t1:Math.min(e.L, e.t1)}));
}
// Buildings on one drawing: walls that touch each other, with the rooms between them
let _hgGc = null;
function hgGroups(d){
  const W = _hgWalls(d), u = dwUpm(d) || 1, key = JSON.stringify([W.map(w => [w.id, w.a, w.b, w.t]), (d.rooms || []).map(r => [r.id, r.x, r.y]), d.bdg, u]); if(_hgGc && _hgGc.d === d && _hgGc.k === key) return _hgGc.G; const up = W.map((_, i) => i), root = i => { while(up[i] !== i) i = up[i] = up[up[i]]; return i; }, box = W.map(w => [Math.min(w.a[0], w.b[0]), Math.min(w.a[1], w.b[1]), Math.max(w.a[0], w.b[0]), Math.max(w.a[1], w.b[1])]), far = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
  for(let i = 0; i < W.length; i++) for(let j = i + 1; j < W.length; j++){ if(root(i) === root(j)) continue; const g = Math.max(Number(W[i].t) || 0.2, Number(W[j].t) || 0.2) * 0.75 * u + 0.06 * u; if(box[i][0] - g > box[j][2] || box[j][0] - g > box[i][2] || box[i][1] - g > box[j][3] || box[j][1] - g > box[i][3]) continue; const a = W[i], b = W[j]; let m = Math.min(far(a.a, b.a, b.b), far(a.b, b.a, b.b), far(b.a, a.a, a.b), far(b.b, a.a, a.b)); if(m > g){ const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if(s(a.a, a.b, b.a) * s(a.a, a.b, b.b) < 0 && s(b.a, b.b, a.a) * s(b.a, b.b, a.b) < 0) m = 0; } if(m <= g) up[root(j)] = root(i); }
  const M = new Map(), G = []; W.forEach((w, i) => { const k = root(i); if(!M.has(k)){ M.set(k, {walls:[], rooms:[]}); G.push(M.get(k)); } M.get(k).walls.push(w); }); const at = new Map(); G.forEach(g => g.walls.forEach(w => at.set(w, g))); const loose = [];
  (d.rooms || []).forEach(r => { const R = hgRound(d, r), g = R.length ? at.get(R[0].w) : null; if(g) g.rooms.push(r); else loose.push(r); });
  const out = G.filter(g => g.rooms.length || g.walls.length > 2).map(g => { const b = [Infinity, Infinity, -Infinity, -Infinity]; g.walls.forEach(w => [w.a, w.b].forEach(p => { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); })); const q = (d.bdg || []).find(e => e.x >= b[0] && e.x <= b[2] && e.y >= b[1] && e.y <= b[3] && (!g.rooms.length || g.rooms.some(r => Math.hypot(r.x - e.x, r.y - e.y) < 0.01 * u) || G.length === 1)); return Object.assign(g, {b, nm:q ? q.nm : "", tag:q || null}); }).sort((a, b) => a.b[0] - b.b[0] || b.b[3] - a.b[3]); out.forEach((g, i) => { g.i = i; }); _hgGc = {d, k:key, G:out}; out.loose = loose; return out;
}
// The height most of its walls have, and the span when they differ
function hgOf(g){ const M = new Map(); let lo = Infinity, hi = 0; g.walls.forEach(w => { const h = Number(w.h) > 0 ? Number(w.h) : 3, l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); if(h < 2) return; lo = Math.min(lo, h); hi = Math.max(hi, h); const k = dwRound(h, 2); M.set(k, (M.get(k) || 0) + l); }); const b = [...M].sort((a, b) => b[1] - a[1])[0]; return {h:b ? b[0] : 3, lo:isFinite(lo) ? lo : 3, hi:hi || 3, one:M.size < 2}; }
// How high a room is up to the slab
function hgTop(d, r){
  if(Number(r.hs) > 0) return Number(r.hs); const fl = d.bld && d.bld.id ? dwBldHt(d) - dwBldSlab(d) : 0, I = dwRoomInfo(d).get(r.id), u = dwUpm(d) || 1; if(!r.cl && Number(r.h) > 0) return Number(r.h); const w = I && I.poly ? _dwhWallsOf(d, I.poly, u, false).h : 0, q = dwHdCl(r) ? dwHdRoom(d, r).e : 0; return dwRound(q || (fl > 0 && Math.abs(w - fl) < 0.66 ? fl : w) || Number(r.h) || 3, 2);
}
const _hgRf = (d, r) => (d.zones || []).find(z => z.t === "rf" && (z.pts || []).length >= 6 && _dwInPoly(Number(r.x), Number(r.y), z.pts)) || null;
function hgClear(d, r){ const q = dwHdRoom(d, r), z = _hgRf(d, r); return dwRound((Number(r.h) > 0 ? Number(r.h) : q.h) - (z ? (Number(z.fh) || 600) / 1000 : 0), 2); }

// ── Changing it ─────────────────────────────────────────────────────────────
// A wall divided at s (from its start); its openings stay where they are. null: a door or a window stands there
function _hgCut(d, w, s){
  const u = dwUpm(d) || 1, L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); if(s < 0.05 * u || s > L - 0.05 * u) return null; const O = (d.opens || []).filter(o => o.w === w.id), hw = o => Math.max(0.05, Number(o.wd) || 0.9) * u / 2, at = o => isFinite(Number(o.at)) ? Number(o.at) : L / 2; if(O.some(o => Math.abs(at(o) - s) < hw(o))) return null;
  const m = [dwRound(w.a[0] + (w.b[0] - w.a[0]) * s / L, 4), dwRound(w.a[1] + (w.b[1] - w.a[1]) * s / L, 4)], n = dwClone(w); n.id = dwId("w"); n.a = m.slice(); w.b = m.slice(); delete n.dm; O.forEach(o => { if(at(o) > s){ o.w = n.id; o.at = dwRound(at(o) - s, 4); } }); d.walls.push(n); return n;
}
// The room is H high up to the slab, and its walls with it. Answers how many walls were divided
function hgSetTop(d, r, H){
  const u = dwUpm(d) || 1, R = d.rooms || [], top = new Map(R.map(q => [q.id, hgTop(d, q)])), nb = new Map(R.filter(q => q !== r).map(q => [q.id, hgRound(d, q)])); let cuts = 0; top.set(r.id, H);
  hgRound(d, r).forEach(e => {
    let w = e.w, t0 = e.t0, t1 = e.t1; const L = e.L, tie = s => { let b = null; _hgWalls(d).forEach(q => { if(q === w) return; [q.a, q.b].forEach(p => { const t = ((p[0] - w.a[0]) * (w.b[0] - w.a[0]) + (p[1] - w.a[1]) * (w.b[1] - w.a[1])) / L, o = Math.abs((p[0] - w.a[0]) * -(w.b[1] - w.a[1]) + (p[1] - w.a[1]) * (w.b[0] - w.a[0])) / L, tk = (Number(w.t) || 0.2) * u; if(o < tk && Math.abs(t - s) < 0.6 * u && (!b || Math.abs(t - s) < Math.abs(b - s))) b = t; }); }); return b == null ? s : b; };
    if(Math.abs((Number(w.h) || 3) - H) < 0.005) return; const other = (a, b) => R.some(q => q !== r && (nb.get(q.id) || []).some(z => z.w === e.w && Math.min(z.t1, b) - Math.max(z.t0, a) > 0.15 * u));
    const a = t0 > 0.35 * u && other(0, t0) ? tie(t0) : 0, b = t1 < L - 0.35 * u && other(t1, L) ? tie(t1) : L, sides = R.filter(q => q !== r && (nb.get(q.id) || []).some(z => z.w === e.w && Math.min(z.t1, b) - Math.max(z.t0, a) > 0.15 * u)); let whole = true;
    if(b < L){ if(_hgCut(d, w, b)) cuts++; else whole = false; } if(a > 0){ const n = _hgCut(d, w, a); if(n){ cuts++; w = n; } else whole = false; }
    w.h = dwRound(Math.max(H, ...sides.map(q => top.get(q.id)), whole ? 0 : Number(e.w.h) || 3), 3); });
  r.hs = dwRound(H, 3); if(!dwHdCl(r)) r.h = r.hs; else if(Number(r.h) > r.hs) r.h = r.hs; return cuts;
}
const _hgDone = (d, say) => { if(typeof dwCamHRefit === "function") dwCamHRefit(d); dwEdChanged(); dwEdPanel(); hgAgain(); if(say) dwEdHint(_dwEsc(say), 4500); const S = typeof _dw3 !== "undefined" && _dw3; if(S && S.root && S.d === d && !S.walk && S.R){ S.hdM = null; _dw3Build(); _dw3Need(); } };
// f: h the ceiling · hs up to the slab · fh the raised floor (mm) · for one room or a list of them
window.hgSet = function(ids, f, v){
  const E = _dwE, d = E && E.d, L = E && E.canEdit ? _ceRooms(ids) : []; if(!L.length) return; const n = _hgN(v), back = t => { toast(t); hgAgain(); dwEdPanel(); };
  if(f === "fh"){ if(!(n >= 50 && n <= 3000)) return back("A raised floor is between 50 and 3000 mm high"); dwEdBegin(); const Z = new Set(L.map(r => _hgRf(d, r)).filter(Boolean)); Z.forEach(z => { z.fh = Math.round(n); }); return _hgDone(d, Z.size ? "" : "No raised floor is drawn there"); }
  if(String(v).trim() === "" && f === "h"){ dwEdBegin(); L.forEach(r => { delete r.h; }); return _hgDone(d); } if(!(n >= 1.5 && n <= 40)) return back("A height is between 1.5 and 40 m");
  const fl = d.bld && d.bld.id && !d.bld.rf ? dwBldHt(d) - dwBldSlab(d) : 0; if(fl && n > fl + 0.005 && !L.every(r => r.rf)) return back(`This storey is ${_hgM(fl)} high under its slab. Change the storey first`);
  dwEdBegin(); let cut = 0, low = 0; L.forEach(r => { if(f === "hs" || !dwHdCl(r)) cut += hgSetTop(d, r, n); else { const t = hgTop(d, r); if(n > t + 0.005){ cut += hgSetTop(d, r, n); low++; } r.h = dwRound(n, 3); } }); _hgDone(d, [low ? "The walls were raised with the ceiling." : "", cut ? `${cut} wall${cut === 1 ? " was" : "s were"} divided where a room ends.` : ""].filter(Boolean).join(" "));
};
// Every wall and room of one building of this drawing. Low walls (under 2 m) stay
window.hgBuild = function(i, v){
  const E = _dwE, d = E && E.d, g = E && E.canEdit ? hgGroups(d)[i] : null, n = _hgN(v); if(!g) return; if(!(n >= 1.5 && n <= 60)){ toast("A height is between 1.5 and 60 m"); return hgAgain(); } dwEdBegin(); let low = 0; g.walls.forEach(w => { if(Number(w.h) > 0 && Number(w.h) < 2 && n >= 2) low++; else w.h = dwRound(n, 3); }); g.rooms.forEach(r => { r.hs = dwRound(n, 3); if(!dwHdCl(r) || Number(r.h) > n) r.h = r.hs; }); _hgDone(d, low ? `${low} low wall${low === 1 ? " keeps its" : "s keep their"} height.` : "");
};
window.hgName = function(i, v){ const E = _dwE, d = E && E.d, g = E && E.canEdit ? hgGroups(d)[i] : null; if(!g) return; const t = String(v || "").trim().slice(0, 60); dwEdBegin(); d.bdg = (d.bdg || []).filter(e => e !== g.tag); if(t){ const r = g.rooms[0]; d.bdg.push({x:r ? Number(r.x) : (g.b[0] + g.b[2]) / 2, y:r ? Number(r.y) : (g.b[1] + g.b[3]) / 2, nm:t}); } if(!d.bdg.length) delete d.bdg; dwEdChanged(); hgAgain(); };
window.hgPlain = function(v){ const E = _dwE, d = E && E.canEdit && E.d; if(!d) return; const n = _hgN(v); dwEdBegin(); if(n >= 1.5 && n <= 60 && n !== 3) d.ch = dwRound(n, 3); else delete d.ch; _hgDone(d); };
// A floor of a building: its storey, as in the window of the building (69): walls and ceilings that reached the old slab come along
window.hgStorey = async function(did, f, v){
  const all = did === "*", E = _dwE, F = E && E.d.bld && dwCanEdit() ? dwBldFloors(E.d.bld.id).filter(q => all || q.id === did) : [], n = _hgN(v); if(!F.length) return; if(f === "h" ? !(n >= 1 && n <= 30) : !(n >= 0.05 && n <= 1.5)){ toast(f === "h" ? "A storey is between 1 and 30 m high" : "A slab is between 0.05 and 1.5 m thick"); return hgAgain(); }
  const r = await dwBldPatch(F.map(q => ({id:q.id, mut:x => { const a = dwBldHt(x) - dwBldSlab(x); x.bld[f === "h" ? "h" : "st"] = dwRound(n, 3); const b = dwRound(dwBldHt(x) - dwBldSlab(x), 3), near = h => Math.abs((Number(h) || 0) - a) < 0.06; (x.walls || []).forEach(w => { if(near(Number(w.h) || 3)) w.h = b; }); (x.rooms || []).forEach(m => { if(near(m.hs)) m.hs = b; if(near(m.h)) m.h = b; else if(Number(m.h) > b) m.h = b; }); if(typeof dwCamHRefit === "function") dwCamHRefit(x); }})), "Saving the heights"); if(document.querySelector(".dw-busy")) dwSheetClose(); if(!r.bad) saveToast(`${F.length === 1 ? "Floor" : F.length + " floors"} saved ✓`); if(typeof _dwBldAgain === "function") _dwBldAgain(); if(typeof dwBldEdBar === "function") dwBldEdBar(); if(document.getElementById("hgBox")) hgAgain(); else hgOpen();
};
// A wall whose height is changed by itself: the rooms at it go by their walls again
if(typeof window.dwASet === "function"){ const f0 = window.dwASet; window.dwASet = function(f, v, k){ const E = _dwE, o = E && E.sel && E.sel.t === "wall" && f === "h" ? _dwSelObj() : null, L = o ? (E.d.rooms || []).filter(r => r.hs != null && hgRound(E.d, r).some(e => e.w === o)) : []; f0(f, v, k); L.forEach(r => { delete r.hs; }); }; }

// ── The window ──────────────────────────────────────────────────────────────
window.hgOpen = function(id){
  const E = _dwE; if(!E) return; if(_hg.did !== E.id){ _hg.did = E.id; _hg.sel.clear(); _hg.open = ""; } if(id && typeof id === "string") _hg.open = id;
  dwSheet(`${dwSheetHead("Heights & ceilings", dwTitleOf(E.d))}<div class="dw-body" id="hgBody"><div id="hgBox">${hgHTML()}</div></div><div class="dw-ft" id="hgFt">${hgFoot()}</div>`, {wide:true}); const e = id && document.getElementById("hg_" + id); if(e && e.scrollIntoView) setTimeout(() => e.scrollIntoView({block:"center"}), 60);
};
function hgAgain(){ const b = document.getElementById("hgBox"); if(!b || !_dwE) return; const s = document.getElementById("hgBody"), y = s ? s.scrollTop : 0; b.innerHTML = hgHTML(); const f = document.getElementById("hgFt"); if(f) f.innerHTML = hgFoot(); if(s) s.scrollTop = y; }
window.hgAgain = hgAgain;
window.hgTick = function(id, on){ const E = _dwE; if(!E) return; if(id === "*") (E.d.rooms || []).forEach(r => on ? _hg.sel.add(r.id) : _hg.sel.delete(r.id)); else if(/^g\d+$/.test(id)){ const g = hgGroups(E.d)[Number(id.slice(1))]; if(g) g.rooms.forEach(r => on ? _hg.sel.add(r.id) : _hg.sel.delete(r.id)); } else if(on) _hg.sel.add(id); else _hg.sel.delete(id); hgAgain(); };
window.hgFold = function(id){ _hg.open = _hg.open === id ? "" : id; hgAgain(); };
const _hgIn = (v, on, ph, lb, dis) => `<label class="dw-f"><span>${lb}</span><input type="text" inputmode="decimal" autocomplete="off" value="${_dwEsc(v == null ? "" : v)}" placeholder="${_dwEsc(ph == null ? "" : ph)}" ${dis ? "disabled" : `onchange="${on}"`}></label>`;
function hgRoomHTML(d, r, ed){
  const cl = dwHdCl(r), top = hgTop(d, r), q = dwHdRoom(d, r), z = _hgRf(d, r), v = ceVoidOf(d, r), W = ceChecks(d, r), on = _hg.open === r.id, h = Number(r.h) > 0 ? Number(r.h) : q.h, id = jsArg(r.id), line = [cl ? `ceiling ${_hgM(h)}` : "", `${cl ? "slab" : "height"} ${_hgM(cl ? top : h)}`, z ? `${_hgM(hgClear(d, r))} over the raised floor` : ""].filter(Boolean).join(" · ");
  return `<div class="hg-r${on ? " on" : ""}" id="hg_${_dwEsc(r.id)}"><div class="hg-h">${ed ? `<label class="hg-c"><input type="checkbox" aria-label="Choose ${_dwEsc(dwRoomLabel(r) || "Room")}" ${_hg.sel.has(r.id) ? "checked" : ""} onchange="hgTick(${id},this.checked)"></label>` : ""}<button type="button" class="hg-b" aria-expanded="${on}" onclick="hgFold(${id})"><span><b>${_dwEsc(dwRoomLabel(r) || "Room")}</b><em>${_dwEsc(line)}</em><em>${_dwEsc(cl ? r.cl === "tile" ? `Tiles ${ceMm(r)} mm` : CE_KIND[r.cl] : CE_KIND[""])}${W.filter(w => !w.i).length ? ` · <i>${W.filter(w => !w.i).length} to look at</i>` : ""}</em></span><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
    ${on ? `<div class="hg-d"><div class="dw-grid2">${cl ? _hgIn(dwRound(h, 3), `hgSet(${id},'h',this.value)`, "", "Ceiling height (m)", !ed) + _hgIn(dwRound(top, 3), `hgSet(${id},'hs',this.value)`, "", "Up to the slab (m)", !ed) : _hgIn(dwRound(h, 3), `hgSet(${id},'hs',this.value)`, "", "Height up to the slab (m)", !ed)}${z ? _hgIn(Number(z.fh) || 600, `hgSet(${id},'fh',this.value)`, "600", "Raised floor (mm)", !ed) : ""}</div>${cl ? `<div class="dw-note">${v ? `${_hgM(v)} over the ceiling.` : "There is no space over this ceiling: raise the height up to the slab to hang something in it."}</div>` : ""}<div class="ce-l">Ceiling</div>${ceHTML(r, "", ed)}${ceCheckHTML(W)}</div>` : ""}</div>`;
}
function hgHTML(){
  const E = _dwE, d = E.d, ed = E.canEdit, G = hgGroups(d), b = d.bld && d.bld.id, R = d.rooms || []; let h = "";
  if(b){ const F = dwBldFloors(d.bld.id).map(q => q.id === E.id ? d : q), z = dwBldLevels(F), one = new Set(F.map(dwBldHt)).size === 1, s1 = new Set(F.map(dwBldSlab)).size === 1, bed = ed && dwCanEdit(); h += `<div class="hg-g"><div class="hg-t"><b>${_dwEsc(d.bld.nm || "Building")}</b><em>${F.length} floor${F.length === 1 ? "" : "s"}</em></div><div class="dw-grid2">${_hgIn(one ? dwBldHt(d) : "", "hgStorey('*','h',this.value)", one ? "" : "differs", "Every storey, floor to floor (m)", !bed)}${_hgIn(s1 ? dwBldSlab(d) : "", "hgStorey('*','st',this.value)", s1 ? "" : "differs", "Every slab (m)", !bed)}</div>${F.slice().reverse().map(q => { const i = F.indexOf(q), me = q === d; return `<div class="hg-f${me ? " me" : ""}"><span><b>${_dwEsc(dwBldLb(q))}</b><em>level ${dwLvTxt(z[i])}${me ? " · this drawing" : ""}</em></span>${_hgIn(dwBldHt(q), `hgStorey(${jsArg(q.id)},'h',this.value)`, "", "Storey (m)", !bed)}${_hgIn(dwBldSlab(q), `hgStorey(${jsArg(q.id)},'st',this.value)`, "", "Slab (m)", !bed)}</div>`; }).join("")}<div class="dw-note">Walls and ceilings that reach the slab come along. Floors are saved at once.</div></div>`; }
  const all = R.length && R.every(r => _hg.sel.has(r.id)); if(R.length && ed) h += `<div class="hg-all"><label class="hg-c"><input type="checkbox" ${all ? "checked" : ""} onchange="hgTick('*',this.checked)"><span>All ${R.length} rooms of this drawing</span></label></div>`;
  G.forEach((g, i) => { const H = hgOf(g), sel = g.rooms.length && g.rooms.every(r => _hg.sel.has(r.id)), many = G.length > 1, nm = g.nm || (many ? `Building ${i + 1}` : b ? "Rooms of this floor" : "The building"); h += `<div class="hg-g"><div class="hg-t">${ed && many && g.rooms.length ? `<label class="hg-c"><input type="checkbox" aria-label="Choose all its rooms" ${sel ? "checked" : ""} onchange="hgTick('g${i}',this.checked)"></label>` : ""}<b>${_dwEsc(nm)}</b><em>${g.rooms.length} room${g.rooms.length === 1 ? "" : "s"}</em></div>${b ? "" : `<div class="dw-grid2">${_hgIn(H.one ? dwRound(H.h, 3) : "", `hgBuild(${i},this.value)`, H.one ? "" : `${dwFmtM(H.lo)} to ${dwFmtM(H.hi)}`, "Height of all its walls (m)", !ed)}${_hgIn(g.nm, `hgName(${i},this.value)`, many ? `Building ${i + 1}` : "Its name", "Name", !ed).replace('inputmode="decimal"', 'maxlength="60"')}</div>${H.one ? "" : `<div class="dw-note">Its rooms differ. A height typed here counts for all of them.</div>`}`}<div class="hg-l">${g.rooms.map(r => hgRoomHTML(d, r, ed)).join("")}</div></div>`; });
  const L = G.loose || R.filter(r => !G.some(g => g.rooms.includes(r))); if(L.length) h += `<div class="hg-g"><div class="hg-t"><b>Rooms without closed walls</b></div><div class="hg-l">${L.map(r => hgRoomHTML(d, r, ed)).join("")}</div></div>`;
  h += `<div class="hg-g"><div class="hg-t"><b>${R.length ? "Where no room is drawn" : "No rooms are drawn yet"}</b></div><div class="dw-grid2">${_hgIn(d.ch || "", "hgPlain(this.value)", "3", "Ceiling height (m)", !ed)}</div><div class="dw-note">${R.length ? "Used for what stands outside the rooms." : "Devices, racks and trays on a plan without walls go by this height in 3D. With walls and rooms, every room gets its own."}</div></div>`; return h;
}
function hgFoot(){
  const E = _dwE, d = E.d, L = (d.rooms || []).filter(r => _hg.sel.has(r.id)); if(!L.length || !E.canEdit) return `<button class="btn btn-secondary" onclick="dwSheetClose()">Done</button>${(d.walls || []).length && typeof dw3dOpen === "function" && !document.getElementById("dw3d") ? `<button class="btn btn-primary" onclick="dwSheetClose();dw3dOpen()">See it in 3D</button>` : ""}`;
  const ids = jsArg(L.map(r => r.id)), one = f => { const S = new Set(L.map(f)); return S.size === 1 ? [...S][0] : null; }, k = one(r => dwHdCl(r) ? r.cl : ""), h = one(r => dwRound(Number(r.h) || dwHdRoom(d, r).h, 3)), t = one(r => hgTop(d, r));
  return `<div class="hg-m"><div class="hg-t"><b>${L.length} room${L.length === 1 ? "" : "s"} chosen</b><button type="button" class="btn btn-sm btn-secondary" onclick="hgTick('*',false)">None</button></div><div class="dw-chx">${Object.keys(CE_KIND).map(q => `<button type="button" class="${k === q ? "on" : ""}" aria-pressed="${k === q}" onclick="ceSet(${ids},'cl','${q}')">${CE_KIND[q]}</button>`).join("")}</div>${k === "tile" ? `<div class="dw-chx">${CE_SZ.map(s => { const m = one(r => ceMm(r)), x = s.join(" × "); return `<button type="button" class="${m === x ? "on" : ""}" aria-pressed="${m === x}" onclick="ceSet(${ids},'size','${s.join("x")}')">${x}</button>`; }).join("")}</div>` : ""}<div class="dw-grid2">${_hgIn(h == null ? "" : h, `hgSet(${ids},'h',this.value)`, "differs", "Ceiling height (m)")}${_hgIn(t == null ? "" : t, `hgSet(${ids},'hs',this.value)`, "differs", "Up to the slab (m)")}</div></div><button class="btn btn-secondary" onclick="dwSheetClose()">Done</button>`;
}

// The heights in the panel of a room (31)
function hgPanelHTML(d, r, ed){ const cl = dwHdCl(r), id = jsArg(r.id); return cl ? _hgIn(r.h, `hgSet(${id},'h',this.value)`, dwFmtM(dwHdRoom(d, r).h), "Ceiling height (m)", !ed) + _hgIn(dwRound(hgTop(d, r), 3), `hgSet(${id},'hs',this.value)`, "", "Up to the slab (m)", !ed) : _hgIn(r.h, `hgSet(${id},'h',this.value)`, "3.00", "Ceiling height (m)", !ed); }

// ── Where it is reached ─────────────────────────────────────────────────────
if(typeof dwMepMenuItems === "function"){ const i0 = dwMepMenuItems, d0 = dwMepMenuDo; dwMepMenuItems = function(d, ed){ const L = i0(d, ed); L.unshift({v:"hgt", label:"↕ Heights & ceilings — every building, every room"}); return L; }; dwMepMenuDo = function(v){ if(v === "hgt"){ hgOpen(); return true; } return d0(v); }; }
if(typeof dvBarMore === "function"){ const f0 = dvBarMore; dvBarMore = window.dvBarMore = function(S, put, btn, tx){ f0(S, put, btn, tx); if(!S.bl && !S.walk && S.E && S.E === _dwE) put("tool", btn(false, "hgOpen()", "↕ Heights & ceilings")); }; }

// ── The gas room goes by the drawing ────────────────────────────────────────
// What the drawing shows beside what was typed for the gas; nothing is changed without a tap
function hgGasHTML(z, G){
  const E = _dwE, d = E.d, P = z.pts || [], n = P.length / 2; if(n < 3 || !dwUpm(d)) return ""; let x = 0, y = 0; for(let i = 0; i < P.length; i += 2){ x += P[i] / n; y += P[i + 1] / n; } const r = dwRoomOfPt(d, x, y); if(!r) return ""; const v = ceVoidOf(d, r), rf = _hgRf(d, r), fh = rf ? dwRound((Number(rf.fh) || 600) / 1000, 3) : 0, L = [], b = (f, k, t) => E.canEdit ? `<button type="button" class="btn btn-sm btn-secondary" onclick="hgGas(${jsArg(z.id)},'${f}',${k})">${t}</button>` : "";
  if(v && Math.abs(G.cv - v) > 0.005) L.push([G.cv ? `${_hgM(G.cv)} is entered for the space over the ceiling, the drawing shows ${_hgM(v)}.` : `The drawing shows ${_hgM(v)} over the false ceiling. That space is not counted in the gas.`, b("cv", v, G.cv ? `Take ${_hgM(v)}` : "Protect it too")]); if(!v && G.cv && dwHdCl(r)) L.push([`${_hgM(G.cv)} is entered for the space over the ceiling, the drawing shows none.`, ""]); if(!dwHdCl(r) && G.cv) L.push(["This room has no false ceiling, and a space over it is entered.", b("cv", 0, "Take it out")]);
  if(fh && Math.abs(G.rf - fh) > 0.005) L.push([G.rf ? `${_hgM(G.rf)} is entered for the raised floor, the drawing shows ${_hgM(fh)}.` : `The drawing shows a raised floor of ${_hgM(fh)}. That space is not counted in the gas.`, b("rf", fh, G.rf ? `Take ${_hgM(fh)}` : "Protect it too")]); const h = dwGsRoomH(Object.assign({}, z, {rh:null}), d); if(z.rh !== "" && z.rh != null && Math.abs(Number(z.rh) - h) > 0.005) L.push([`${_hgM(Number(z.rh))} is entered for the room, the drawing gives ${_hgM(h)}.`, b("rh", 0, `Take ${_hgM(h)}`)]);
  const t = ceGasText(d, z); return (L.length ? `<div class="hg-gs">${L.map(q => `<div><span>${_dwEsc(q[0])}</span>${q[1]}</div>`).join("")}</div>` : "") + (t ? `<div class="dw-note">${_dwEsc(t)}</div>` : "");
}
window.hgGas = function(id, f, v){ const E = _dwE, z = E && E.canEdit && (E.d.zones || []).find(q => q.id === id); if(!z) return; dwEdBegin(); if(f === "rh") delete z.rh; else if(v > 0) z[f] = v; else delete z[f]; dwEdChanged(); dwEdPanel(); };

// ── Excel ───────────────────────────────────────────────────────────────────
if(typeof dwArchSheets === "function"){ const f0 = dwArchSheets; dwArchSheets = function(d, sheet){ f0.apply(this, arguments); try{ if(!(d.rooms || []).some(r => r.hs != null || r.cl)) return; const G = hgGroups(d); sheet("Heights", "Heights of the rooms", ["Building", "Room", "Ceiling", "Ceiling height (m)", "Up to the slab (m)", "Over the ceiling (m)", "Raised floor (mm)", "Clear height (m)"], d.rooms.map(r => { const g = G.find(q => q.rooms.includes(r)), z = _hgRf(d, r); return [d.bld ? d.bld.nm || "" : g ? g.nm || (G.length > 1 ? `Building ${g.i + 1}` : "") : "", dwRoomLabel(r) || "Room", CE_KIND[dwHdCl(r) ? r.cl : ""], dwRound(Number(r.h) || dwHdRoom(d, r).h, 2), dwRound(hgTop(d, r), 2), ceVoidOf(d, r) || "", z ? Number(z.fh) || 600 : "", hgClear(d, r)]; })); }catch(e){ console.warn("heights sheet", e); } }; }
Object.assign(window, {hgGroups, hgRound, hgTop, hgSetTop, hgOf, hgClear, hgHTML, hgFoot, hgGasHTML, hgPanelHTML});

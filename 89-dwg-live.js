// ════════════════════════════════════════════════════════════════════════════
//  v355 · WHAT THE CAMERAS MISS, AND WHAT IS BROKEN, ON THE PLAN
//  1 · Blind spots: the floor of every room that no camera sees at the level
//      asked for is coloured, with the share seen, and the app can say where
//      one more camera would fill most of the gap.
//  2 · Fault map: a device whose asset has an open request or incident is
//      ringed in red, one whose maintenance is due in orange, live.
//  Both are views: nothing is written in the drawing until "Add it".
// ════════════════════════════════════════════════════════════════════════════

// A see-through disc: a circle of its own is always solid on paper
function _dwLvDisc(x, y, r, fi, op){ return {t:"p", pts:dwArcPts(x, y, r, 0, 360, 40), z:true, fi, op}; }
// ── 1 · Blind spots ─────────────────────────────────────────────────────────
// Nobody plans a camera into a toilet or a prayer room: such rooms are left
// out by their name, and any room can be taken out or in by hand (room.nocam).
const DW_BL_PRIV = /\b(w\.?c\.?\d*|toilets?|rest ?rooms?|bath(room)?s?|showers?|wash ?rooms?|ablution|wudu|changing|locker|prayer|mosque|musall?a|bed ?rooms?|nursing|ladies|gents)\b|\u062d\u0645\u0627\u0645|\u0645\u0631\u062d\u0627\u0636|\u062f\u0648\u0631\u0629 \u0645\u064a\u0627\u0647|\u0645\u0635\u0644\u0649|\u0648\u0636\u0648\u0621|\u063a\u0631\u0641\u0629 \u0646\u0648\u0645|\u062a\u0628\u062f\u064a\u0644/i;
function dwBlSkip(r){ return !r ? false : r.nocam === true || r.nocam === 1 ? true : r.nocam === 0 || r.nocam === false ? false : DW_BL_PRIV.test(String(r.nm || r.lb || "")); }
function dwBlLevel(d, k){ const L = dwCovLevels(d).levels.slice().sort((a, b) => a.ppm - b.ppm); return L.find(l => l.k === k) || L[0] || null; }
// What one camera sees at the level or better: rings to test a point against
function _dwBlSee(it, d, lv){
  const B = dwCoverage(it, d).filter(b => b.lvl.ppm >= lv.ppm - 1e-9 && b.poly && b.poly.length); if(!B.length) return null;
  const c = dwItemCenter(it, d), R = Math.max(...B.map(b => b.outer));
  return {x:c[0], y:c[1], R, B:B.map(b => b.poly)};
}
function _dwBlSees(S, x, y){
  if(Math.abs(x - S.x) > S.R || Math.abs(y - S.y) > S.R) return false;
  for(const rings of S.B){ let c = false; for(const q of rings) if(_dwkIn(x, y, q)) c = !c; if(c) return true; }
  return false;
}
// The rooms of the plan; where none are drawn, its areas and zones
function _dwBlPlaces(d){
  const out = [];
  if((d.rooms || []).length && typeof dwRoomInfo === "function"){
    let I = null; try{ I = dwRoomInfo(d); }catch(e){}
    if(I) for(const [, R] of I) if(R.poly && !R.dup) out.push({t:"room", r:R.r, name:dwRoomLabel(R.r) || "Room", area:R.area, poly:_dwkPolyOf(R.poly), holes:(R.holes || []).map(_dwkPolyOf)});
  }
  if(!out.length) (d.zones || []).forEach(z => { if((z.pts || []).length >= 6 && !["hot", "cold", "rf"].includes(z.t)) out.push({t:"zone", r:z, name:z.lb || "Area", area:Math.abs(_dwPolyA(z.pts)) / Math.pow(dwUpm(d) || 1, 2), poly:z.pts.map(Number), holes:[]}); });
  return out;
}
let _dwBlMem = {key:"", v:null};
function dwBlind(d, lk){
  const u = dwUpm(d), lv = dwBlLevel(d, lk); if(!u || !lv) return null;
  const cams = (d.items || []).filter(it => (dwKind(it.k) || {}).cam), poles = (d.items || []).filter(it => (dwKind(it.k) || {}).pole).map(p => [p.id, p.x, p.y, p.a]);
  const key = [d.id, u, lv.k, d.covStd, d.covShow, d.covTh, cams.map(c => [c.id, c.k, c.x, c.y, c.a, c.p]), poles, d.walls, d.opens, d.rooms, (d.rooms || []).length ? 0 : d.zones].map(x => JSON.stringify(x === undefined ? null : x)).join("|");
  if(_dwBlMem.key === key) return _dwBlMem.v;
  const V = cams.map(it => _dwBlSee(it, d, lv)).filter(Boolean), rows = [];
  _dwBlPlaces(d).forEach(p => {
    const row = {...p, skip:dwBlSkip(p.r), pct:null, runs:[], pts:[], cell:0}; rows.push(row); if(row.skip) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for(let i = 0; i < p.poly.length; i += 2){ x0 = Math.min(x0, p.poly[i]); x1 = Math.max(x1, p.poly[i]); y0 = Math.min(y0, p.poly[i + 1]); y1 = Math.max(y1, p.poly[i + 1]); }
    let s = 0.25 * u; while(((x1 - x0) / s) * ((y1 - y0) / s) > 4000) s *= 1.25;
    const near = V.filter(c => c.x + c.R > x0 && c.x - c.R < x1 && c.y + c.R > y0 && c.y - c.R < y1); let tot = 0, seen = 0;
    for(let y = y0 + s / 2; y < y1; y += s){
      let run = null;
      for(let x = x0 + s / 2; x < x1; x += s){
        const inn = _dwkIn(x, y, p.poly) && !p.holes.some(h => _dwkIn(x, y, h)), ok = inn && near.some(c => _dwBlSees(c, x, y));
        if(inn) tot++; if(ok) seen++;
        if(inn && !ok){ row.pts.push(x, y); if(run) run[1] = x + s / 2; else row.runs.push(run = [x - s / 2, x + s / 2, y - s / 2, y + s / 2]); } else run = null;
      }
    }
    row.cell = s * s / (u * u); row.tot = tot; row.seen = seen; row.pct = tot ? seen * 100 / tot : 100;
  });
  const on = rows.filter(r => !r.skip && r.tot), T = on.reduce((a, r) => a + r.tot * r.cell, 0), v = {lv, rows, cams:cams.length, area:T, pct:T ? on.reduce((a, r) => a + r.seen * r.cell, 0) * 100 / T : null};
  _dwBlMem = {key, v}; return v;
}
function dwBlindPrims(d, lk, th){      // th: the height of lettering on the screen
  const h = th || dwTxtH(d);
  const M = dwBlind(d, lk); if(!M) return []; const out = [];
  M.rows.forEach(r => {
    if(r.skip) return;
    if(r.runs.length) out.push({t:"m", sub:r.runs.map(q => [q[0], q[2], q[1], q[2], q[1], q[3], q[0], q[3]]), fi:"#D50000", op:0.3});
    const c = dwBlLabelAt(r); out.push({t:"x", s:`${Math.round(r.pct)}% seen`, x:c[0], y:c[1] - h * 2.9, h:h * 1.05, al:"c", va:"m", co:r.pct >= 95 ? "#1B5E20" : r.pct >= 70 ? "#B26A00" : "#B71C1C", b:true, halo:1});
  });
  return out;
}
function dwBlLabelAt(r){
  if(r.t === "room" && isFinite(Number(r.r.x)) && isFinite(Number(r.r.y))) return [Number(r.r.x), Number(r.r.y)];
  let x = 0, y = 0; for(let i = 0; i < r.poly.length; i += 2){ x += r.poly[i]; y += r.poly[i + 1]; } const n = r.poly.length / 2 || 1; return [x / n, y / n];
}
// The camera to propose: the one used most on this drawing, else a 4 MP dome
function _dwBlModel(d){
  const n = new Map(); (d.items || []).forEach(it => { const K = dwKind(it.k); if(!K || !K.cam || K.cam === "fish") return; const p = it.p || {}, k = JSON.stringify([it.k, p.fov, p.hpx, p.rng, p.m || ""]), q = n.get(k) || {n:0, it}; q.n++; n.set(k, q); });
  const top = [...n.values()].sort((a, b) => b.n - a.n)[0], k = top ? top.it.k : "cam_dome", p = dwDefaultProps(k);
  if(top) ["fov", "hpx", "res", "rng", "m", "circ", "h"].forEach(q => { const v = (top.it.p || {})[q]; if(v != null && v !== "") p[q] = v; });
  return {k, p};
}
// Where one more camera sees most of what is missing in this room
function dwBlSuggest(d, row, lk){
  const u = dwUpm(d), lv = dwBlLevel(d, lk); if(!u || !lv || !row || row.skip || !row.pts.length) return null;
  const M = _dwBlModel(d), C = dwCamParams({k:M.k, p:M.p}), full = C.type !== "fixed" || C.hfov >= 359, P = row.poly, inn = (x, y) => _dwkIn(x, y, P) && !row.holes.some(h => _dwkIn(x, y, h));
  const R = dwCovDist({id:"_", k:M.k, x:0, y:0, a:0, p:M.p}, lv.ppm, d).plan * u; if(!(R > 0)) return null;
  const busy = (d.items || []).filter(it => dwKind(it.k) && !dwKind(it.k).under).map(it => dwItemCenter(it, d)), cand = [], off = 0.2 * u, add = (x, y) => { if(inn(x, y) && !cand.some(q => Math.hypot(q[0] - x, q[1] - y) < 0.4 * u) && !busy.some(q => Math.hypot(q[0] - x, q[1] - y) < 0.35 * u)) cand.push([x, y]); };
  let per = 0; for(let i = 0; i < P.length; i += 2){ const j = (i + 2) % P.length; per += Math.hypot(P[j] - P[i], P[j + 1] - P[i + 1]); }
  const step = Math.max(1 * u, per / 70);
  if(!full) for(let i = 0; i < P.length; i += 2){ [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(q => add(P[i] + q[0] * off, P[i + 1] + q[1] * off)); }      // the corners first
  for(let i = 0; i < P.length; i += 2){
    const j = (i + 2) % P.length, dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], L = Math.hypot(dx, dy); if(L < 0.5 * u) continue; const n = Math.max(1, Math.round(L / step)), nx = -dy / L, ny = dx / L;
    for(let k = 0; k < n; k++){ const t = (k + 0.5) / n, x = P[i] + dx * t, y = P[i + 1] + dy * t; add(x + nx * off, y + ny * off); add(x - nx * off, y - ny * off); }
  }
  if(full || !cand.length){ const c = dwBlLabelAt(row); add(c[0], c[1]); for(let q = 0; q < row.pts.length; q += Math.max(2, 2 * Math.floor(row.pts.length / 60))) add(row.pts[q], row.pts[q + 1]); }
  const every = Math.max(1, Math.ceil(row.pts.length / 2 / 700)), pts = []; for(let i = 0; i < row.pts.length; i += 2 * every) pts.push(row.pts[i], row.pts[i + 1]);
  let best = null;
  cand.forEach(c => {
    let ring = null; if((d.walls || []).length){ const b = dwSightBands(d, c, 0, 360, true, [[R, 0]]); ring = b && b[0]; }
    const A = []; for(let i = 0; i < pts.length; i += 2){
      const dx = pts[i] - c[0], dy = pts[i + 1] - c[1]; if(dx * dx + dy * dy > R * R) continue;
      if(ring){ let o = false; for(const q of ring) if(_dwkIn(pts[i], pts[i + 1], q)) o = !o; if(!o) continue; }
      A.push((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360);
    }
    if(!A.length) return; let n = A.length, a = 0;
    if(!full){
      A.sort((p, q) => p - q); const m = A.length, X = A.concat(A.map(v => v + 360)); n = 0; let hi = 0;
      for(let lo = 0; lo < m; lo++){ if(hi < lo) hi = lo; while(hi + 1 < lo + m && X[hi + 1] - X[lo] <= C.hfov - 2) hi++; if(hi - lo + 1 > n){ n = hi - lo + 1; a = (X[lo] + X[hi]) / 2; } }
      a = Math.round(a / 5) * 5 % 360;
    }
    if(!best || n > best.n) best = {n, x:c[0], y:c[1], a};
  });
  if(!best) return null;
  const gain = best.n / (pts.length / 2) * (row.tot - row.seen), pct = Math.min(100, (row.seen + gain) * 100 / row.tot);
  return {k:M.k, p:M.p, x:dwRound(best.x, 4), y:dwRound(best.y, 4), a:best.a, gain:gain * row.cell, pct, from:row.pct};
}
function _dwBlItem(d, S){
  const it = {id:dwId("i"), k:S.k, x:S.x, y:S.y, a:S.a, tag:dwNextTag(S.k, d), p:dwClone(S.p)}; if(typeof dwCamHNew === "function") dwCamHNew(it, d); return it;
}
window.dwBlOpen = function(){
  const E = _dwE; if(!E) return; const d = E.d, V = E.view, M = dwBlind(d, V.blv), n = (d.items || []).filter(it => (dwKind(it.k) || {}).cam).length;
  if(!dwUpm(d)) return toast("Blind spots need a scale \u2014 calibrate the drawing first");
  if(!M) return;
  const lv = dwCovLevels(d).levels.slice().sort((a, b) => a.ppm - b.ppm), col = p => p >= 95 ? "#2E7D32" : p >= 70 ? "#EF6C00" : "#C62828";
  if(!M.rows.length) return dwSheet(`${dwSheetHead("Camera blind spots")}<div class="dw-body"><p class="dw-p">Blind spots are counted room by room. Mark the rooms first: Build, then Room, and tap inside each room. Outdoors, draw an area with Zone.</p></div><div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
  if(!V.blind){ V.blind = true; dwEdKeepView(); dwEdRenderContent(); }
  dwSheet(`${dwSheetHead("Camera blind spots", M.pct == null ? "" : `${Math.round(M.pct)}% of ${Math.round(M.area)} m\u00B2 is seen by ${n} camera${n === 1 ? "" : "s"}`)}
  <div class="dw-body" id="dwBlBox">
    <label class="dw-lbl">A place counts as seen from this level up</label><select onchange="dwBlLv(this.value)">${lv.map(l => `<option value="${l.k}" ${l.k === M.lv.k ? "selected" : ""}>${_dwEsc(l.lb)} \u00B7 ${l.ppm} px/m</option>`).join("")}</select>
    <div class="dw-tgs"><label class="dw-tg"><input type="checkbox" ${V.blind ? "checked" : ""} onchange="dwToggleView('blind')"><span>Colour the blind spots on the plan, and in its PDF</span></label></div>
    <div class="lv-list">${M.rows.map((r, i) => `<div class="lv-row${r.skip ? " off" : ""}"><div class="lv-t"><b>${_dwEsc(r.name)}</b><span>${r.skip ? "No camera wanted here" : `${dwFmtM(r.area)} m\u00B2`}</span></div>
      ${r.skip ? "" : `<div class="lv-bar"><i style="width:${Math.round(r.pct)}%;background:${col(r.pct)}"></i></div><b class="lv-pct" style="color:${col(r.pct)}">${Math.round(r.pct)}%</b>`}
      <div class="lv-b">${!r.skip && r.pct < 99 && E.canEdit ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwBlAsk(${i})">Suggest a camera</button>` : ""}
      ${E.canEdit && r.t === "room" ? `<button type="button" class="dw-only" onclick="dwBlSkipSet(${i})">${r.skip ? "Count it" : "Leave out"}</button>` : ""}</div></div>`).join("")}</div>
    <div class="dw-note">Walls stop the view, doors and windows do not. Furniture and shelves are not taken into account, nor the strip right under a camera. Toilets, prayer and changing rooms are left out by their name.</div>
  </div><div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Close</button><button class="btn btn-primary" onclick="dwSheetClose()">See the plan</button></div>`, {wide:true});
};
window.dwBlLv = function(k){ const E = _dwE; if(!E) return; E.view.blv = k; E.blg = null; dwEdKeepView(); dwEdRenderContent(); dwBlOpen(); };
window.dwBlSkipSet = function(i){
  const E = _dwE, M = E && dwBlind(E.d, E.view.blv), r = M && M.rows[i]; if(!r || !E.canEdit) return;
  const to = !r.skip, room = (E.d.rooms || []).find(x => x.id === r.r.id); if(!room) return; dwEdBegin(); room.nocam = to ? 1 : 0; dwEdChanged(); dwBlOpen();
};
window.dwBlAsk = function(i){
  const E = _dwE, M = E && dwBlind(E.d, E.view.blv), r = M && M.rows[i]; if(!r || !E.canEdit) return;
  const S = dwBlSuggest(E.d, r, E.view.blv); if(!S) return toast("No place on the walls of this room sees more of it");
  E.blg = {S, room:r.r.id, name:r.name}; dwSheetClose(); if(E.mode !== "select") dwSetMode("select"); E.sel = null; dwEdPanel();
  const [W, H] = dwEdSize(), o = dwOrigin(E.d); let w = 0; for(let q = 0; q < r.poly.length; q += 2) w = Math.max(w, Math.hypot(r.poly[q] - S.x, r.poly[q + 1] - S.y));
  E.s = Math.min(W, H) / (w * 2.4 || 1); E.boost = dwEdBoost(); E.tx = W / 2 - E.s * (S.x - o[0]); E.ty = H / 2 + E.s * (S.y - o[1]); dwEdApplyView(); dwEdRenderContent();
  dwEdHint(`<b>${_dwEsc(dwKind(S.k).lb)}</b> here, turned to ${S.a}\u00B0, brings ${_dwEsc(r.name)} from ${Math.round(S.from)}% to about ${Math.round(S.pct)}% <button type="button" onclick="dwBlAdd()">Add it</button> <button type="button" onclick="dwBlAdd(true)">Add until it is covered</button> <button type="button" onclick="dwBlNo()">No</button>`);
};
window.dwBlNo = function(){ const E = _dwE; if(!E) return; E.blg = null; dwEdRenderContent(); dwEdModeHint(); };
// One camera, or as many as the room needs (six at most), in one Undo
window.dwBlAdd = function(all){
  const E = _dwE, G = E && E.blg; if(!G || !E.canEdit) return; const d = E.d; E.blg = null; dwEdBegin(); let S = G.S, n = 0, last = null;
  for(let i = 0; S && i < (all ? 6 : 1); i++){
    last = _dwBlItem(d, S); d.items.push(last); n++; if(!all) break;
    const r = dwBlind(d, E.view.blv).rows.find(x => x.r.id === G.room); if(!r || r.pct >= 95) break; S = dwBlSuggest(d, r, E.view.blv); if(S && S.pct - r.pct < 2) S = null;
  }
  dwEdChanged(); const r = dwBlind(d, E.view.blv).rows.find(x => x.r.id === G.room);
  dwEdHint(`<b>${n === 1 ? _dwEsc(last.tag) : n + " cameras"}</b> added. ${_dwEsc(G.name)} is now ${r ? Math.round(r.pct) : 0}% seen. Undo takes ${n === 1 ? "it" : "them"} back. <button type="button" onclick="dwBlOpen()">Rooms</button> <button type="button" onclick="dwEdModeHint()">Done</button>`);
};

// ── 2 · Fault map ───────────────────────────────────────────────────────────
const DW_FLT = {red:{c:"#D50000", lb:"Open fault"}, due:{c:"#EF6C00", lb:"Maintenance due"}};
const DW_FLT_DAYS = 7;
// iid → {lv, why:[{t, s, ref}]}. Read from the records the app already has.
function dwFaults(d){
  const out = new Map(), D = new Map((state.devices || []).map(x => [x.id, x])), low = s => String(s || "").trim().toLowerCase();
  const pms = typeof pmNextDue === "function" ? (state.pmSchedules || []).filter(s => s.active !== false).map(s => { let l = null; try{ l = pmDaysLeft(s); }catch(e){} return {s, l}; }).filter(q => q.l != null && isFinite(q.l) && q.l <= DW_FLT_DAYS) : [];
  (d.items || []).forEach(it => {
    const v = it.dev && D.get(it.dev); if(!v) return; const sn = String(v.serialNumber || ""), me = r => !!r && ((sn && r === sn) || r === "id:" + v.id), why = [];
    (state.clientRequests || []).forEach(r => { if(me(r.deviceSerial) && !/closed|done|resolved|cancel|reject/i.test(String(r.status || ""))) why.push({lv:"red", t:"Request", s:r.title || "Request", at:r.createdAt || ""}); });
    (state.incidents || []).forEach(r => { if(me(r.deviceSerial) && !["Resolved", "Closed"].includes(r.status || "Open")) why.push({lv:"red", t:"Incident", s:r.title || "Incident", at:r.date || ""}); });
    pms.forEach(q => {
      const s = q.s; if(s.system && v.system && low(s.system) !== low(v.system)) return; if(s.deviceSerial && !me(s.deviceSerial)) return;
      if(!_pmScopeMatch(s, {project:v.project || "", projects:v.project ? [v.project] : [], area:v.area || "", site:v.site || "", deviceSerial:s.deviceSerial ? s.deviceSerial : sn})) return;
      why.push({lv:"due", t:"Maintenance", s:`${s.title || "Maintenance"} \u00B7 ${q.l < 0 ? `${-q.l} day${q.l === -1 ? "" : "s"} late` : q.l === 0 ? "due today" : `due in ${q.l} day${q.l === 1 ? "" : "s"}`}`, at:""});
    });
    if(why.length) out.set(it.id, {lv:why.some(w => w.lv === "red") ? "red" : "due", why});
  });
  return out;
}
function dwFaultPrims(d, F, R0){
  const out = []; (d.items || []).forEach(it => {
    const q = F.get(it.id); if(!q) return; const c = dwItemCenter(it, d), f = dwFoot(it, d), R = Math.max(R0, f ? Math.max(f.hd, f.hw) : 0) * 1.55, C = DW_FLT[q.lv].c;
    out.push(_dwLvDisc(c[0], c[1], R * 1.18, C, 0.16), {t:"c", x:c[0], y:c[1], r:R, st:C, lw:0.9});
    if(q.why.length > 1) out.push({t:"x", s:String(q.why.length), x:c[0] + R * 0.95, y:c[1] + R * 0.95, h:R0 * 0.9, al:"c", va:"m", co:C, b:true, halo:1});
  }); return out;
}
window.dwFltOpen = function(){
  const E = _dwE; if(!E) return; const d = E.d, V = E.view, F = dwFaults(d), L = (d.items || []).filter(it => F.has(it.id)).map(it => ({it, q:F.get(it.id)})).sort((a, b) => (a.q.lv === "red" ? 0 : 1) - (b.q.lv === "red" ? 0 : 1) || String(a.it.tag).localeCompare(String(b.it.tag)));
  const own = (d.items || []).filter(it => { const K = dwKind(it.k); return K && !K.na && !K.under && !K.door; }), un = own.filter(it => !it.dev || !(state.devices || []).some(x => x.id === it.dev)).length, red = L.filter(x => x.q.lv === "red").length;
  if(!V.flt){ V.flt = true; dwEdKeepView(); dwEdRenderContent(); }
  dwSheet(`${dwSheetHead("Faults and maintenance", L.length ? `${red} with an open fault \u00B7 ${L.length - red} with maintenance due` : "Nothing open on this drawing")}
  <div class="dw-body" id="dwFltBox"><div class="dw-tgs"><label class="dw-tg"><input type="checkbox" ${V.flt ? "checked" : ""} onchange="dwToggleView('flt')"><span>Show them on the plan</span></label></div>
    <div class="dw-legend"><span><i class="dw-dot" style="background:${DW_FLT.red.c}"></i>Open request or incident</span><span><i class="dw-dot" style="background:${DW_FLT.due.c}"></i>Maintenance late or due within ${DW_FLT_DAYS} days</span></div>
    <div class="dw-list">${L.map(x => `<button type="button" class="dw-li" onclick="dwSheetClose();dwEdFocus(${jsArg(x.it.id)})"><b><i class="dw-dot" style="background:${DW_FLT[x.q.lv].c}"></i>${_dwEsc(x.it.tag || "")}</b>${x.q.why.slice(0, 4).map(w => `<span>${w.t}: ${_dwEsc(w.s)}</span>`).join("")}</button>`).join("")}</div>
    ${un ? `<div class="dw-note">${un} of ${own.length} devices here are not linked to an asset, so no request can point at them. Tap a device, then Link to an asset${E.canEdit ? ", or \u22EF, then Create in Assets" : ""}.</div>` : ""}
  </div><div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">See the plan</button></div>`, {wide:true});
};
// What is wrong with the tapped device, in its panel
function dwFltHTML(it){
  const q = it && it.dev && dwFaults({items:[it]}).get(it.id); if(!q) return "";
  return `<div class="dw-sec"><div class="lv-why ${q.lv}">${q.why.slice(0, 5).map(w => `<div><b>${w.t}</b> ${_dwEsc(w.s)}</div>`).join("")}</div></div>`;
}
// A request, an incident or a schedule arrived or was closed (01): the map follows
let _dwLiveT = 0;
function dwOnLive(col){
  const E = _dwE; if(!E || !E.view.flt || !["clientRequests", "incidents", "pmSchedules", "devices"].includes(col)) return;
  clearTimeout(_dwLiveT); _dwLiveT = setTimeout(() => { if(_dwE === E && !E.g && !E.tmp) dwEdRenderContent(); }, 250);
}

// ── On the screen and on paper ──────────────────────────────────────────────
function dwLiveRender(){
  const E = _dwE; if(!E || !E.els) return; const d = E.d, V = E.view, o = dwOrigin(d), svg = (P, k) => P.map(q => _dwPrimSVG(q, o, k || 2.6)).join("");
  if(V.blind && dwUpm(d) && _dwSysOn("cctv") && E.els.cov) E.els.cov.insertAdjacentHTML("beforeend", svg(dwBlindPrims(d, V.blv, dwTxtH(_dwDb()))));
  if(E.blg && E.els.notes){
    const S = E.blg.S, g = {id:"_blg", k:S.k, x:S.x, y:S.y, a:S.a, tag:"", p:S.p}, b = _dwBlSee(g, d, dwBlLevel(d, V.blv)), R = _dwRb();
    E.els.notes.insertAdjacentHTML("beforeend", (b ? svg(b.B.map(q => ({t:"m", sub:q, fi:"#1565C0", op:0.16, st:"#1565C0", lw:0.4, dash:[2, 1.5]}))) : "") + svg(dwItemPrims(g, _dwDb(), {color:"#1565C0", label:false})) + svg([{t:"c", x:S.x, y:S.y, r:R * 1.7, st:"#1565C0", lw:0.7, dash:[1.5, 1]}]));
  }
  if(V.flt && E.els.notes) E.els.notes.insertAdjacentHTML("beforeend", `<g data-lv="flt">${svg(dwFaultPrims(d, dwFaults(d), _dwRb()))}</g>`);
  if(typeof dwCmpRender === "function") dwCmpRender(E, svg);
  if(typeof dwPnRender === "function") dwPnRender(E, svg);
}
function dwLiveLayers(tg, V){
  const E = _dwE, cams = (E.d.items || []).some(it => (dwKind(it.k) || {}).cam);
  return (cams ? tg(V.blind, "dwToggleView('blind')", "Camera blind spots") : "") + tg(V.flt, "dwToggleView('flt')", "Faults and maintenance due") + (typeof dwPnOf === "function" ? tg(V.pn !== false, "dwToggleView('pn')", "Handover notes", String(dwPnOf(E.id).filter(p => p.ps !== "closed").length || "")) : "");
}
Object.assign(window, {dwBlind, dwBlSuggest, dwBlindPrims, dwBlSkip, dwFaults, dwFaultPrims, dwFltHTML, dwOnLive, dwLiveRender, dwLiveLayers});

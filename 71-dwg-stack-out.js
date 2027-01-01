// ═══════════════════════════════════════════════════════════════════════════
//  71-dwg-stack-out.js — a building of several floors, second half (v345)
//
//  1 · Cables between floors: drawn once, on the floor they start from, with
//      a note of where they go: c.xf = {d: floor, it: device, dz, run}.
//      Lengths take in the rise between the floors and the way to the device
//      there; the other floor shows the cable by itself, dashed.
//  2 · The building in 3D: the floors' own 3D models on each other, with the
//      slabs between them open at stairs, lifts, shafts and light wells.
//  3 · Export: PDF set, single sheets, DXF, Excel, pictures, 3D models.
// ═══════════════════════════════════════════════════════════════════════════

// ════ 1 · CABLES BETWEEN FLOORS ════
const _dwBRec = id => (state.drawings || []).find(x => x.id === id) || null;
// Where a cable goes on the other floor, and how long that part is.
function dwBldXfOf(c, d){
  const x = c && c.xf; if(!x || !x.d || !d || !d.bld) return null;
  const r = _dwBRec(x.d), o = r && r.bld && r.bld.id === d.bld.id ? dwBldDoc(r) : null; if(!o) return {miss:true, dz:Number(x.dz) || 0, run:Number(x.run) || 0};
  const F = dwBldFloors(d.bld.id).map(q => q.id === d.id ? d : q), z = dwBldLevels(F), a = F.findIndex(q => q.id === d.id), b = F.findIndex(q => q.id === o.id), it = (o.items || []).find(q => q.id === x.it) || null;
  const p = c.pts || [], X = dwBldXf(d), Y = dwBldXf(o), rx = Y.IX(X.X(p[p.length - 2])), ry = Y.IY(X.Y(p[p.length - 1])), u = dwUpm(o);
  const t = it ? dwItemCenter(it, o) : null, run = t && u ? (Math.abs(t[0] - rx) + Math.abs(t[1] - ry)) / u : 0, rise = Math.abs((z[b] || 0) - (z[a] || 0)) + (it ? Math.abs(dwDgRouteH(o) - dwDgEndH(it, o)) : 0);
  return {o, it, up:(z[b] || 0) > (z[a] || 0), rx, ry, t, dz:Number(x.dz) > 0 ? Number(x.dz) : dwRound(rise, 2), run:x.run != null && x.run !== "" && Number(x.run) >= 0 ? Number(x.run) : dwRound(run, 2), auto:{dz:dwRound(rise, 2), run:dwRound(run, 2)}};
}
if(typeof dwCableLen === "function"){
  const _dwBLen = dwCableLen;
  dwCableLen = function(c, d){
    const L = _dwBLen(c, d);
    if(!c || !c.xf || L.byHand || !L.ok) return L;
    try{ const q = dwBldXfOf(c, d); if(q){ L.dz = q.dz; L.run = q.run; L.vert += q.dz; L.plan += q.run; L.total += (q.dz + q.run) * (1 + L.slack / 100); } }catch(e){ console.warn("riser cable", e); }
    return L;
  };
}
// The mark where a cable leaves the floor: a circle with an arrow up or down.
function _dwBMark(x, y, R, up, col, lb, h){
  const s = up ? 1 : -1, P = [{t:"c", x, y, r:R, st:col, fi:"#FFFFFF", lw:0.3}, {t:"p", pts:[x, y + s * R * 0.72, x - R * 0.6, y - s * R * 0.42, x + R * 0.6, y - s * R * 0.42], z:true, st:col, fi:col, lw:0.15}];
  if(lb) P.push({t:"x", s:lb, x:x + R * 1.35, y, h, r:0, al:"l", va:"m", co:col, b:true, halo:true, lb:{p:1.2, x, y, R:R * 1.1}});      // lb (v375): it makes way for the cable that leaves there
  return P;
}
if(typeof dwCablePrims === "function"){
  const _dwBCab = dwCablePrims;
  dwCablePrims = function(c, d, opt){
    const out = _dwBCab(c, d, opt); if(!c || !c.xf || (c.pts || []).length < 4) return out;
    try{ const q = dwBldXfOf(c, d), p = c.pts, col = (opt && opt.color) || (DW_CABLES[c.t] || DW_CABLES.cat6).c; const n = p.length, r = dwSymR(d), G = (d.cables || []).filter(k => k.xf && k.xf.d === c.xf.d && (k.pts || []).length >= 4 && Math.hypot(k.pts[k.pts.length - 2] - p[n - 2], k.pts[k.pts.length - 1] - p[n - 1]) < r * 1.2);
      // cables that leave at one place share one mark
      if(q && (!G.length || G[0].id === c.id)) out.push(..._dwBMark(p[n - 2], p[n - 1], r * 0.55, q.up, col, opt && opt.label === false ? "" : q.miss ? "floor deleted" : `${dwBldLb(q.o)}${G.length > 1 ? " \u00D7 " + G.reduce((s, k) => s + dwCbNq(k), 0) : q.it ? " \u00B7 " + (q.it.tag || "") : ""}`, dwTxtH(d) * 0.8)); }catch(e){}
    return out;
  };
}
function dwBldXfTo(c, d){ const q = dwBldXfOf(c, d); return !q ? "\u2014" : q.miss ? "a deleted floor" : `${dwBldLb(q.o)}${q.it ? " \u00B7 " + (q.it.tag || "") : ""}`; }
// Cables of other floors that end on this one.
function dwBldIncoming(d){
  if(!d || !d.bld || !d.bld.id) return [];
  const out = []; dwBldRaw(d.bld.id).forEach(r => { if(r.id === d.id || !(r.cables || []).some(c => c.xf && c.xf.d === d.id) && !(_dwE && _dwE.id === r.id)) return; const o = dwBldDoc(r); (o.cables || []).forEach(c => { if(!c.xf || c.xf.d !== d.id) return; const q = dwBldXfOf(c, o); if(q && !q.miss) out.push({c, from:o, q}); }); });
  return out;
}
function dwBldInPrims(d, V, opt){
  const out = []; if(!d || !d.bld) return out;
  try{
    const L = dwBldIncoming(d), r = dwSymR(d), at = [];
    L.forEach(x => { const g = at.find(a => a.from === x.from && Math.hypot(a.x - x.q.rx, a.y - x.q.ry) < r * 1.2); if(g){ g.n++; g.q += dwCbNq(x.c); x.g = null; } else at.push(x.g = {from:x.from, x:x.q.rx, y:x.q.ry, n:1, q:dwCbNq(x.c)}); });
    L.forEach(({c, from, q, g}) => {
      if(V && V.sys && V.sys[typeof dwCbSysOf === "function" ? dwCbSysOf(c, from) : "net"] === false) return;
      const T = DW_CABLES[c.t] || DW_CABLES.cat6;
      if(q.t) out.push({t:"p", pts:[q.rx, q.ry, q.t[0], q.ry, q.t[0], q.t[1]], z:false, st:T.c, lw:0.3, dash:[1.4, 0.9]});
      if(g) out.push(..._dwBMark(q.rx, q.ry, r * 0.55, !q.up, T.c, opt && opt.label === false ? "" : `${dwBldLb(from)}${g.n > 1 ? " \u00D7 " + g.q : c.tag ? " \u00B7 " + c.tag : ""}`, dwTxtH(d) * 0.8));
    });
  }catch(e){ console.warn("riser", e); }
  return out;
}
// In the panel of a device: its cables to and from other floors.
function dwBldItemHTML(it){
  const E = _dwE; if(!E || !dwBldOf(E.d) || dwBldRaw(E.d.bld.id).length < 2) return ""; const K = dwKind(it.k); if(!K || K.under) return "";
  const L = [];
  (E.d.cables || []).forEach(c => { if(!c.xf || (c.from !== it.id && c.to !== it.id)) return; const q = dwBldXfOf(c, E.d); L.push(`<button type="button" class="bl-xl" onclick="_dwE.sel={t:'cable',id:${jsArg(c.id)}};dwEdRenderSel();dwEdPanel()"><b>${_dwEsc(c.tag || "Cable")}</b> ${q && !q.miss ? `${q.up ? "\u2191" : "\u2193"} ${_dwEsc(dwBldLb(q.o))}${q.it ? " \u00B7 " + _dwEsc(q.it.tag || "") : ""} \u00B7 ${dwFmtLen(dwCableLen(c, E.d).total)} m` : "\u26A0 that floor was deleted"}</button>`); });
  dwBldIncoming(E.d).forEach(({c, from, q}) => { if(q.it && q.it.id === it.id){ const s = (from.items || []).find(x => x.id === c.from); L.push(`<button type="button" class="bl-xl" onclick="dwBldGo(${jsArg(from.id)})"><b>${_dwEsc(c.tag || "Cable")}</b> from ${_dwEsc(dwBldLb(from))}${s ? " \u00B7 " + _dwEsc(s.tag || "") : ""} \u00B7 ${dwFmtLen(dwCableLen(c, from).total)} m</button>`); } });
  if(!L.length && !E.canEdit) return "";
  return `<div class="dw-sec"><div class="dw-sh">Other floors</div>${L.join("")}${E.canEdit ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwBldRiserOpen(${jsArg(it.id)})">\u21C5 Cable to another floor\u2026</button></div>` : ""}</div>`;
}
function dwBldCableHTML(c){
  const E = _dwE; if(!E || !c || !c.xf) return ""; const q = dwBldXfOf(c, E.d), ed = E.canEdit; if(!q) return "";
  if(q.miss) return `<div class="dw-sec"><div class="dw-warn">This cable went to a floor that is no longer in the building.</div>${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwBldXfDrop()">End it on this floor</button></div>` : ""}</div>`;
  const inp = (k, ph) => `<input type="number" inputmode="decimal" step="any" value="${c.xf[k] == null ? "" : _dwEsc(c.xf[k])}" placeholder="${ph}" ${ed ? `onchange="dwSetP('xf.${k}',this.value,1,1)"` : "disabled"}>`;
  return `<div class="dw-sec"><div class="dw-sh">Goes ${q.up ? "up" : "down"} to ${_dwEsc(dwBldLb(q.o))}${q.it ? " \u00B7 " + _dwEsc(q.it.tag || "") : ""}</div><div class="dw-grid2">${_dwFld("Between floors (m)", inp("dz", q.auto.dz))}${_dwFld("On that floor (m)", inp("run", q.auto.run))}</div>
    <div class="dw-note">Counted by itself from the floor heights and the way to the device there; type a length to use your own. Both are in the length to order.</div>
    <div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwBldGo(${jsArg(q.o.id)})">Open ${_dwEsc(dwBldLb(q.o))}</button>${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwBldXfDrop()">End it on this floor</button>` : ""}</div></div>`;
}
window.dwBldXfDrop = function(){ const c = _dwSelObj(); if(!c || !c.xf) return; dwEdBegin(); delete c.xf; dwEdChanged(); dwEdPanel(); };
// The places a cable can go up through: shafts, light ducts, ELV rooms, the stair last.
function dwBldShafts(d){
  const L = [], u = dwUpm(d) || 1, put = (x, y, lb, r) => { if(!L.some(q => Math.hypot(q.x - x, q.y - y) < 0.5 * u)) L.push({x, y, lb, r}); };
  const nm = f => { const r = dwRoomOfPt(d, Number(f.x), Number(f.y)); return r ? dwRoomLabel(r) : ""; };
  (d.fx || []).forEach(f => { if(f.k === "shaft") put(Number(f.x), Number(f.y), nm(f) || "Shaft", 0); });
  (d.rooms || []).forEach(r => { if(/shaft|duct|riser|\u0645\u0646\u0648\u0631/i.test(r.nm || "")) put(Number(r.x), Number(r.y), dwRoomLabel(r), 1); else if(/\belv\b|electrical riser|idf|telecom/i.test(r.nm || "")) put(Number(r.x), Number(r.y), dwRoomLabel(r), 2); });
  (d.fx || []).forEach(f => { if(f.k === "stair" || f.k === "stairU") put(Number(f.x), Number(f.y), nm(f) || "Stair", 3); });
  return L.sort((a, b) => a.r - b.r);
}
window.dwBldRiserOpen = function(iid){
  const E = _dwE, it = E && E.d.items.find(x => x.id === iid); if(!it || !E.canEdit) return;
  if(!dwUpm(E.d)) return toast("This floor has no scale yet \u2014 calibrate it first");
  const F = dwBldFloors(E.d.bld.id).filter(d => d.id !== E.id && dwUpm(d)); if(!F.length) return toast("The other floors have no scale yet");
  const c0 = dwItemCenter(it, E.d), S = dwBldShafts(E.d).map(s => Object.assign(s, {dist:Math.abs(s.x - c0[0]) + Math.abs(s.y - c0[1])})).sort((a, b) => a.r - b.r || a.dist - b.dist);
  // the floor with a head-end of this device's system, or with a rack, first
  const hub = d => (d.items || []).filter(x => { const K = dwKind(x.k); return K && !K.under && (K.rack || K.panel || _DWB_HUB.test(x.k)); }).length, best = F.slice().sort((a, b) => hub(b) - hub(a) || Math.abs(a.bld.i - E.d.bld.i) - Math.abs(b.bld.i - E.d.bld.i))[0];
  const sys = dwSysOf(it); window._dwBr = {iid, to:best.id, it:"", t:DW_CABLE_BY_SYS[sys] || "cat6", sh:S.length ? 0 : -1, S, n:1};
  _dwBRiserDraw();
};
window._dwBrN = v => { window._dwBr.n = Math.max(1, Math.min(48, parseInt(v, 10) || 1)); };
function _dwBRiserDraw(){
  const R = window._dwBr, E = _dwE; if(!R || !E) return; const it = E.d.items.find(x => x.id === R.iid); if(!it) return;
  const F = dwBldFloors(E.d.bld.id).filter(d => d.id !== E.id && dwUpm(d)), o = F.find(d => d.id === R.to) || F[0], sys = dwSysOf(it);
  const rank = x => { const K = dwKind(x.k); return K.rack ? 0 : K.panel || _DWB_HUB.test(x.k) ? 1 : dwSysOf(x) === sys ? 2 : 3; }, L = (o.items || []).filter(x => { const K = dwKind(x.k); return K && !K.under && !K.pole; }).sort((a, b) => rank(a) - rank(b) || String(a.tag || "").localeCompare(String(b.tag || ""), undefined, {numeric:true}));
  if(!L.some(x => x.id === R.it)) R.it = L.length ? L[0].id : "";
  let ty = Object.keys(DW_CABLES); try{ const q = dwCbTypesFor(sys, E.d); if(q && q.length) ty = [...new Set(q.concat(ty))]; }catch(e){}
  if(ty.indexOf(R.t) < 0) R.t = ty[0];
  const v = x => escapeHtml(x == null ? "" : String(x));
  dwSheet(`${dwSheetHead("Cable to another floor", `From ${it.tag || dwKind(it.k).lb} on ${dwBldLb(E.d)}`)}<div class="dw-body">
    <label class="dw-lbl" for="brF">Floor</label><select id="brF" onchange="window._dwBr.to=this.value;_dwBRiserDraw()">${F.slice().reverse().map(d => `<option value="${v(d.id)}" ${d.id === o.id ? "selected" : ""}>${v(dwBldLb(d) + " \u00B7 " + _dwBShort(d))}</option>`).join("")}</select>
    <label class="dw-lbl" for="brI">To</label><select id="brI" onchange="window._dwBr.it=this.value">${L.map(x => `<option value="${v(x.id)}" ${x.id === R.it ? "selected" : ""}>${v([x.tag, dwKind(x.k).lb].filter(Boolean).join(" \u00B7 "))}</option>`).join("")}<option value="" ${R.it ? "" : "selected"}>Only up the shaft \u2014 no device yet</option></select>
    <label class="dw-lbl" for="brT">Cable</label><select id="brT" onchange="window._dwBr.t=this.value">${ty.filter(k => DW_CABLES[k]).map(k => `<option value="${v(k)}" ${k === R.t ? "selected" : ""}>${v(DW_CABLES[k].lb)}</option>`).join("")}</select>
    <div class="dw-row2"><div><label class="dw-lbl" for="brS">Goes through</label><select id="brS" onchange="window._dwBr.sh=Number(this.value)">${R.S.map((s, i) => `<option value="${i}" ${i === R.sh ? "selected" : ""}>${v(s.lb)}</option>`).join("")}<option value="-1" ${R.sh < 0 ? "selected" : ""}>Straight up from the device</option></select></div>
      <div><label class="dw-lbl" for="brN">How many</label><input id="brN" inputmode="numeric" value="${R.n}" onchange="_dwBrN(this.value)"></div></div>
    <div class="dw-note">The cable is drawn from the device to the shaft on this floor, and dashed from the shaft on the other one. Its length takes in the height between the floors.</div></div>
    <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" onclick="dwBldRiserGo()">Draw the cable</button></div>`);
}
window.dwBldRiserGo = function(){
  const R = window._dwBr, E = _dwE, it = R && E && E.d.items.find(x => x.id === R.iid); if(!it) return;
  const a = document.activeElement; if(a && a.id === "brN") a.blur();
  const d = E.d, c0 = dwKind(it.k).rack ? [it.x, it.y] : dwEdItemPos(it), s = R.S[R.sh], r = dwSymR(d), T = s ? [s.x, s.y] : [c0[0] + r * 2.4, c0[1]]; let last = null;
  dwEdBegin();
  for(let i = 0; i < R.n; i++){
    const off = i * r * 0.35, tx = T[0] + (s ? off : 0), ty = T[1] - (s ? off : -off), pts = s && Math.abs(tx - c0[0]) > r * 0.2 && Math.abs(ty - c0[1]) > r * 0.2 ? [c0[0], c0[1], c0[0], ty, tx, ty] : [c0[0], c0[1], tx, ty];
    const c = {id:dwId("c"), t:R.t, pts, from:it.id, to:"", tag:dwNextCableTag(d), vert:3, xf:{d:R.to}}; if(R.it) c.xf.it = R.it;
    if(typeof dwCbOnNew === "function") try{ dwCbOnNew(c, d); }catch(e){}
    d.cables.push(c); last = c;
  }
  dwSheetClose(); E.sel = {t:"cable", id:last.id}; dwEdChanged(); dwEdPanel();
  dwEdHint(`${_dwEsc(last.tag)} goes to ${_dwEsc(dwBldLb(_dwBRec(R.to)))} \u2014 ${dwFmtLen(dwCableLen(last, d).total)} m to order`, 4500);
};

// ════ 2 · THE BUILDING IN 3D ════
// One floor's model as coloured triangles in the building's metres, its own
// floor at 0. Kept until the floor or the options change.
const _dwB3Mem = new Map();
// v370: at most `max` bytes of models are kept, the last ones: floor after floor, with and without devices, came to hundreds of megabytes on a phone, also after the view was closed
function _dwB3Put(mk, v){ let b = 0; const M = v.M; (M.L || []).forEach(q => q.traverse(x => { const g = x.geometry; if(!g) return; for(const k in g.attributes) b += g.attributes[k].array.byteLength; if(g.index) b += g.index.array.byteLength; })); (M.groups || []).concat(...(M.inst || []).map(q => q.groups)).forEach(G => { b += 8 * (G.pos.length + G.nrm.length + (G.uv ? G.uv.length : 0)); }); v.by = b; _dwB3Mem.delete(mk); _dwB3Mem.set(mk, v); _dwB3Trim(8e7); return v.M; }
function _dwB3Trim(max){ let s = 0; [..._dwB3Mem.entries()].reverse().forEach(([k, v]) => { s += v.by || 0; if(s > max) _dwB3Mem.delete(k); }); if(_dwB3Mt.size > 400) _dwB3Mt.clear(); }
// v347: the plan itself, not its length and the count of steps back: after 60 steps (the most that are kept) a
// device moved on the open floor stayed at its old place in 3D
function _dwB3Hash(s){ let h = 0; for(let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return s.length + ":" + h; }
function _dwB3Floor(F, k, o){
  const d = F[k], lo = _dwBUnder(F, dwBldLevels(F), k), rl = o.rl ? 1 : 0, key = [o.det == null ? "" : o.det + ":" + (o.out || 0) + ":" + (o.tx ? 1 : 0) + (o.inst || ""), d.id, d.updatedAt, _dwE && _dwE.id === d.id ? _dwB3Hash(JSON.stringify([d.walls, d.opens, d.items, d.fx, d.rooms, d.cols, d.trays, d.cables, d.zones, d.plinks, d.pcd, d.routeH, d.wcol, d.upm, d.iw])) : "", o.dev, o.sim ? "sim" : "", o.hid || 0, o.roof, lo ? lo.id + lo.updatedAt : "", JSON.stringify(d.bld), (d.fx || []).filter(f => dw3FxDown(f, d)).length, o.dev && typeof dwCkXs === "function" ? _dwB3Hash(JSON.stringify(dwCkXs(d, o.vis || F.map(q => q.id)))) : ""].join("|"), mk = d.id + "|" + (o.roof ? 1 : 0) + (o.dev ? 1 : 0) + (o.join ? 2 : 0) + rl + (o.sim ? "s" : "") + (o.inst ? "i" : "") + (o.hid ? "h" + o.hid : "");
  const c = _dwB3Mem.get(mk); if(c && c.key === key){ _dwB3Mem.delete(mk); _dwB3Mem.set(mk, c); return c.M; }
  // the floor covering stays out where the slab is open
  const holes = dwBldHoles(lo, d), X = dwBldXf(d), skip = new Set(), open = d.bld.rf ? dwBldOpenFaces(d) : new Set();
  dwRoomInfo(d).forEach(q => { if(!q.poly) return; if(open.has(q.face) || holes.some(h => { const cx = (h.p[0] + h.p[4]) / 2, cy = (h.p[1] + h.p[5]) / 2; return _dwaInPoly(X.IX(cx), X.IY(cy), q.poly) && Math.abs(_dwPolyA(h.p)) > 0.25 * q.area; }) || (d.fx || []).some(f => (f.k === "ramp" && f.p && f.p.dn || f.k === "well" && lo) && _dwaInPoly(f.x, f.y, q.poly))) skip.add(q.r.id); });
  let S; const ot = _dwRlOut; _dwRlOut = o.out || 0; try{ S = _dw3xScene(d, {dev:o.dev, cov:false, lbl:false, cut:false, roof:o.roof, cab:o.dev, hid:o.hid || 0, noFloor:skip, cpRoof:1, bl:o.vis || F.map(q => q.id), join:rl || o.join, inst:!!o.inst, det:o.det == null ? null : o.det, max:[Infinity, Infinity, Infinity]}); } finally { _dwRlOut = ot; }
  const u = X.u, dx = S.cx / u + X.ox, dy = S.cy / u + X.oy;
  if(rl) return _dwB3Keep(S, mk, key, dx, dy);
  const M = o.inst && S.mx ? dwMxTris(S, {tx:o.tx, kind:o.inst}) : _dw3xTris(S, {tx:o.tx});      // v371: repeated things once (128)
  M.groups.forEach(G => { for(let i = 0; i < G.pos.length; i += 3){ G.pos[i] += dx; G.pos[i + 1] += dy; } }); (M.inst || []).forEach(q => q.at.forEach(t => { t.m.elements[12] += dx; t.m.elements[13] += dy; }));
  _dw3xFree(S); return _dwB3Put(mk, {key, M});
}
// v348: the same floor for the view, with its real materials and pictures: one part per
// material, ready for the graphics chip, the middle of the building's metres at 0.
const _dwB3Mt = new Map();
function _dwB3Keep(S, mk, key, dx, dy){
  const L = []; let tris = 0;
  S.root.children.slice().forEach(q => { if(q.isMesh && q.geometry.type === "PlaneGeometry"){ S.root.remove(q); q.geometry.dispose(); } });      // each floor's own ground stays out
  dwRlMerge(S.root, mt => _dwRlConv(mt, _dwB3Mt)); [..._dwB3Mt.keys()].forEach(q => { if(typeof q !== "string") _dwB3Mt.delete(q); });
  S.root.children.slice().forEach(q => { S.root.remove(q); if(q.isMesh && q.geometry.attributes.position){ const g = q.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } L.push(q); });
  const M = {L, dx, dy, tris, ck:S.ckP}; if(_dsRec) M.sm = _dsRec.filter(t => t.root === S.root);
  return _dwB3Put(mk, {key, M});
}
// How finely each floor is drawn: {k: 2 full, 1 lighter, 0 plain furniture}, and out for what
// stands round the building. About the triangles a phone turns smoothly are given away in turn: first every floor
// its lighter shapes, then the outside, then the floors one looks into, their full ones. The floors under a slab
// show only through their windows, so in a very large building the lowest of them get plain furniture.
const DW_B3_MAX = 800000, DW_B3_T = [560, 1750, 4200];
function _dwB3Dets(F, ks, o, open){
  const all = ks.map(k => o.dev ? dwRlLoad(F[k]) : (F[k].fx || []).length), sp = ks.map(k => (F[k].items || []).filter(it => dwOutdoor(it)).length ? dwRlLoad({items:F[k].items.filter(it => dwOutdoor(it))}) : 0), ou = sp.reduce((a, b) => a + b, 0) * 0.45;
  const l = all.map((a, i) => Math.max(0, a - (o.dev ? sp[i] : 0))), D = {}, sum = () => ks.reduce((a, k, i) => a + l[i] * DW_B3_T[D[k]], ou * DW_B3_T[D.out]);
  ks.forEach(k => { D[k] = 1; }); D.out = 1;
  for(const k of ks.filter(k => !open.has(k))){ if(sum() <= DW_B3_MAX) break; D[k] = 0; }
  for(const k of ks.filter(k => open.has(k))){ if(ks.reduce((a, q, i) => a + (open.has(q) ? l[i] * DW_B3_T[D[q]] : 0), 0) <= DW_B3_MAX * 1.75) break; D[k] = 0; }
  if(ou){ D.out = 2; if(sum() > DW_B3_MAX) D.out = 1; }
  for(const k of ks.filter(k => open.has(k)).concat(ks.filter(k => !open.has(k)))){ if(D[k] !== 1) continue; D[k] = 2; if(sum() > DW_B3_MAX * (open.has(k) ? 1 : 0.45)) D[k] = 1; }
  return D;
}
// v348: what stands round the building (roads, car parks, gardens, trees, fences) in the building's metres: {x0, y0, x1, y1} or null.
function _dwB3Out(d){
  if(!dwUpm(d)) return null; const X = dwBldXf(d), b = {x0:Infinity, y0:Infinity, x1:-Infinity, y1:-Infinity};
  (d.items || []).forEach(it => { if(!dwOutdoor(it)) return; dwItemCorners(it, d).forEach(q => { const x = X.X(q[0]), y = X.Y(q[1]); if(!isFinite(x) || !isFinite(y)) return; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); }); });
  return isFinite(b.x0) ? b : null;
}
// The slabs of the building: [{polys, holes, z0, z1, k}] in metres; k is the floor they carry.
function dwBldSlabs(F){
  const z = dwBldLevels(F), out = [], mp = (d, p) => { const X = dwBldXf(d), o = []; for(let i = 0; i < p.length; i += 2) o.push(X.X(p[i]), X.Y(p[i + 1])); return o; }, out0 = d => dwUpm(d) ? dwBldOutline(d).map(p => mp(d, p)) : [], inAny = (p, L) => { let x = 0, y = 0, n = p.length / 2; for(let i = 0; i < p.length; i += 2){ x += p[i]; y += p[i + 1]; } return L.some(q => _dwaInPoly(x / n, y / n, q)); };
  // rooms of a floor that need a roof of their own at height top
  const cover = (d, skipIn, z0, z1, k) => { const op = dwBldOpenFaces(d), L = []; dwRoomInfo(d).forEach(q => { if(!q.poly || q.dup || q.r.rf || op.has(q.face)) return; const p = mp(d, dwhGrow(q.poly, 0.22 * (dwUpm(d) || 1))); if(!inAny(mp(d, q.poly), skipIn)) L.push(p); }); if(L.length) out.push({polys:L, holes:[], z0, z1, k, roof:1}); };
  F.forEach((d, k) => {
    const st = dwBldSlab(d), own = out0(d), lo = _dwBUnder(F, z, k);
    if(own.length) out.push({polys:own, holes:dwBldHoles(lo, d).map(h => h.p), z0:z[k] - st, z1:z[k] - 0.002, k});
    if(k && !lo){ const q = F[k - 1], p = dwUpm(q) ? out0(q) : [], t = z[k - 1] + dwBldHt(q); if(p.length) out.push({polys:p, holes:[], z0:t - st, z1:t, k, roof:1}); }
    if(lo && dwUpm(lo)) cover(lo, own, z[k] - st, z[k] + 0.012, k);
  });
  const l = F[F.length - 1]; if(l && dwUpm(l)){ const T = z[F.length - 1] + dwBldHt(l) + 0.015, st = dwBldSlab(l); if(!l.bld.rf && !(l.rooms || []).some(r => r.rf)){ const own = out0(l); if(own.length) out.push({polys:own, holes:dwBldHoles(l, null).map(h => h.p), z0:T - st, z1:T, k:F.length, roof:1}); } else cover(l, [], T - st, T, F.length); }
  return out;
}
function _dwB3SlabMesh(T, q, X, Y, mats){
  const L = []; q.polys.forEach(p => {
    const sh = new T.Shape(); sh.moveTo(X(p[0]), Y(p[1])); for(let i = 2; i < p.length; i += 2) sh.lineTo(X(p[i]), Y(p[i + 1])); sh.closePath();
    q.holes.forEach(h => { const cx = (h[0] + h[4]) / 2, cy = (h[1] + h[5]) / 2; if(!_dwaInPoly(cx, cy, p)) return; const pa = new T.Path(); pa.moveTo(X(h[0]), Y(h[1])); for(let i = 2; i < h.length; i += 2) pa.lineTo(X(h[i]), Y(h[i + 1])); pa.closePath(); sh.holes.push(pa); });
    const m = new T.Mesh(new T.ExtrudeGeometry(sh, {depth:q.z1 - q.z0, bevelEnabled:false}), mats); m.castShadow = m.receiveShadow = true; L.push(m);
  });
  return L;
}
window.dwBld3dOpen = async function(id){
  if(typeof dwFlAskFirst === "function" && !await dwFlAskFirst(id, "the 3D view")) return;                    // v351
  const F = dwBldFloors(id).filter(d => dwUpm(d) && ((d.walls || []).length || (d.items || []).length)); if(!F.length) return toast("Draw the walls of a floor first \u2014 the 3D view builds them up from the plans");
  const h = _dwBHead(F, "3D", "3D", {});
  await dw3dOpen({id, d:Object.assign(h, {title:F[0].bld.nm || h.title}), canEdit:dwCanEdit(), F, all:F.map(d => d.id)});
};
// The bar under the 3D view: floors, spread, what is shown, directions.
function dwBld3Bar(S){
  const el = document.getElementById("dw3bar"); if(!el) return; const o = S.opt, F = S.bl.F, b = (k, lb) => `<button type="button" class="${o[k] ? "on" : ""}" onclick="dw3dOpt('${k}')">${lb}</button>`, up = o.fl == null;
  el.innerHTML = `<button type="button" class="${up ? "on" : ""}" onclick="dwBld3Floor(null)">All</button>${F.slice().reverse().map(d => `<button type="button" class="${o.fl === d.id ? "on" : ""}" onclick="dwBld3Floor(${jsArg(d.id)})">${escapeHtml(dwBldLb(d))}</button>`).join("")}
    ${o.fl != null ? `<button type="button" class="${o.only ? "on" : ""}" onclick="dw3dOpt('only')">This floor only</button>` : ""}<span class="dw3-sep"></span>${b("ex", "\u21D5 Spread")}${F.some(d => (d.items || []).length) ? b("dev", "Devices") : ""}${b("slab", "Slabs")}
    <span class="dw3-sep"></span><button type="button" onclick="dw3dView('iso')">\u25C8 Iso</button><button type="button" onclick="dw3dView('top')">\u25A3 Top</button><button type="button" onclick="dw3dView('front')">Front</button><button type="button" onclick="dw3dView('back')">Back</button><button type="button" onclick="dw3dView('side')">Side</button>`;
}
window.dwBld3Floor = function(id){ const S = _dw3; if(!S || !S.bl) return; S.opt.fl = id; if(id == null) S.opt.only = false; dwBld3Bar(S); _dw3Build(); dw3dView("fit"); };
// Builds the stacked model into S.scene.
function dwBld3Build(S){
  const T = THREE, F = S.bl.F, z = dwBldLevels(F), o = S.opt, g = F.findIndex(d => (Number(d.bld.i) || 0) >= 0), G0 = g < 0 ? 0 : g, sel = o.fl == null ? -1 : F.findIndex(d => d.id === o.fl), ex = o.ex ? 3.2 : 0;
  const on = k => sel < 0 ? true : o.only ? k === sel : k <= sel, zo = k => z[k] + (k - G0) * ex;
  if(S.root){ S.scene.remove(S.root); _dw3Dispose(S.root); }
  const root = new T.Group(); S.root = root; S.scene.add(root); S.ckF = [];
  const vis = F.filter((_, k) => on(k)), ids = vis.map(d => d.id), box = dwBldBox(F) || {x0:0, y0:0, x1:10, y1:10}, cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  S.cx = cx; S.cy = cy; S.size = Math.max(4, box.x1 - box.x0, box.y1 - box.y0);
  const ks = F.map((_, k) => k).filter(on), zlo = Math.min(...ks.map(zo)), hi = Math.max(...ks.map(k => zo(k) + (F[k].bld.rf ? 2.8 : dwBldHt(F[k]))));
  S.bb = {x0:box.x0 - cx, x1:box.x1 - cx, y0:box.y0 - cy, y1:box.y1 - cy, z0:Math.min(zlo, ex ? zlo : sel < 0 ? zlo : 0), z1:hi};
  S.size = Math.max(S.size, hi - zlo);
  const mat = (c, a) => new T.MeshLambertMaterial(Object.assign({color:new T.Color(c)}, a || {})), X = x => x - cx, Y = y => y - cy;
  let verts = 0; const mats = new Map(), real = typeof dwRlOk === "function" && dwRlOk() && !(S.R && dwRlLite()), roofOf = k => sel < 0 ? k === F.length - 1 || !!(F[k].rooms || []).some(r => r.rf) : k !== Math.max(...ks) && !o.only;
  if(S.R) S.lite = !real;
  const dets = real ? _dwB3Dets(F, ks, o, new Set(ks.filter(k => ex || !o.slab || (k === Math.max(...ks) && !(sel < 0 && roofOf(k) && !F[k].bld.rf))))) : null;
  ks.forEach(k => {
    if(real){
      const M = _dwB3Floor(F, k, {dev:!!o.dev, hid:o.hid ? 1 : 0, roof:roofOf(k), det:dets[k], out:dets.out, rl:1, vis:ids}), g = new T.Group(); g.position.set(M.dx - cx, M.dy - cy, zo(k)); if(M.ck) S.ckF.push({k, P:M.ck, x:M.dx - cx, y:M.dy - cy, z:zo(k)});      // the ways of its cables (133 dwCkPath)
      M.L.forEach(q => { q.userData.nb = 1; g.add(q); }); root.add(g); verts += M.tris * 3; return;
    }
    const M = _dwB3Floor(F, k, {dev:!!o.dev, hid:o.hid ? 1 : 0, roof:roofOf(k), join:1, vis:ids});
    M.groups.forEach(q => {
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(q.pos, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(q.nrm, 3));
      const key = q.hex + "|" + q.a; let mt = mats.get(key); if(!mt) mats.set(key, mt = mat("#" + q.hex, q.a < 1 ? {transparent:true, opacity:q.a, depthWrite:false, side:T.DoubleSide} : null));
      const m = new T.Mesh(geo, mt); m.position.set(-cx, -cy, zo(k)); m.castShadow = q.a >= 1; m.receiveShadow = true; root.add(m); verts += q.pos.length / 3;
    });
  });
  if(o.slab){
    const po = {polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:3}, sm = [mat("#C9CDD1", po), mat("#9BA3AC", po)], sr = [mat("#AEB4BB", po), sm[1]];      // v382: the edge of a slab lies in the face of the walls and flickered through it: the wall wins
    if(real) [sm[0], sm[1], sr[0]].forEach(q => { q.userData = {rl:{m:"stone", tx:"screed"}}; });
    dwBldSlabs(F).forEach(q => { const k = Math.min(q.k, F.length - 1), e = q.k >= F.length ? zo(F.length - 1) - z[F.length - 1] : q.roof ? zo(q.k - 1) - z[q.k - 1] : zo(q.k) - z[q.k]; if(q.roof ? !on(q.k - 1) || (sel >= 0 && q.k > sel) : !on(k)) return; _dwB3SlabMesh(T, q, X, Y, q.roof || F[k].bld.rf ? sr : sm).forEach(m => { m.position.z = q.z0 + e; root.add(m); }); });
  }
  // cables between the floors, straight up where they leave. v375: each floor draws them itself, down to the ceiling under it (133); here only what is between floors that are pulled apart
  if(o.dev && ex && typeof dwCkXs === "function") F.forEach((d, k) => { if(on(k)) dwCkXs(d, ids).forEach(q => { const a = F.findIndex(f => f.id === q.lo); if(q.hi !== d.id || a < 0 || !on(a)) return; const x = dwBldXf(d), b = zo(k) + q.z, l = (k - a) * ex, m = new T.Mesh(new T.CylinderGeometry(q.r, q.r, l, 8), Object.assign(mat(q.co), {name:"Cable jacket"})); m.material.userData = Object.assign(m.material.userData || {}, {cw:q.r}); m.rotation.x = Math.PI / 2; m.position.set(X(x.X(q.x)), Y(x.Y(q.y)), b - l / 2); root.add(m); }); });
  // the ground: far below the basement a plain plane, at street level a ring round the building
  // v348: with a garden or a road drawn, the street level is where they lie, not under a gap
  const site = !ex && on(G0) ? _dwB3Out(F[G0]) : null, gz = site ? -0.02 : -0.16;
  if(site){ const B = S.bb; B.x0 = Math.min(B.x0, site.x0 - cx); B.x1 = Math.max(B.x1, site.x1 - cx); B.y0 = Math.min(B.y0, site.y0 - cy); B.y1 = Math.max(B.y1, site.y1 - cy); S.size = Math.max(S.size, B.x1 - B.x0, B.y1 - B.y0); }
  const low = Math.min(...ks.map(zo)) - 0.4, G = new T.Mesh(new T.PlaneGeometry(S.size * 40, S.size * 40), mat("#C9D1D9")); G.receiveShadow = true; G.position.z = zlo < -0.5 ? low : ex ? zlo - 0.4 : gz; if(!(zlo < -0.5 && !ex && !o.only)) root.add(G); else G.geometry.dispose();
  S.scene.fog = new T.Fog(0xE9EEF3, S.size * 3, S.size * 14);
  if(zlo < -0.5 && !ex && !o.only){ const m = 0.03, w = S.headless ? S.size * 0.25 : S.size * 20, sh = new T.Shape(); sh.moveTo(X(box.x0) - w, Y(box.y0) - w); sh.lineTo(X(box.x1) + w, Y(box.y0) - w); sh.lineTo(X(box.x1) + w, Y(box.y1) + w); sh.lineTo(X(box.x0) - w, Y(box.y1) + w); sh.closePath(); const h = new T.Path(); h.moveTo(X(box.x0) - m, Y(box.y0) - m); h.lineTo(X(box.x1) + m, Y(box.y0) - m); h.lineTo(X(box.x1) + m, Y(box.y1) + m); h.lineTo(X(box.x0) - m, Y(box.y1) + m); h.closePath(); sh.holes.push(h); const r = new T.Mesh(new T.ShapeGeometry(sh), mat(real ? "#A6A89E" : "#B7C4A8", {transparent:true, opacity:real ? 0.72 : 0.62, depthWrite:false, side:T.DoubleSide})); r.geometry.type = "PlaneGeometry"; r.receiveShadow = true; r.userData.own = 1; r.position.z = site ? gz : -0.1; root.add(r); }
  const sz = S.size, mx = (S.bb.x0 + S.bb.x1) / 2, my = (S.bb.y0 + S.bb.y1) / 2; S.sun.position.set(mx - (real ? 0.8 : 0.45) * sz, my - (real ? 0.62 : 0.75) * sz, (real ? 1.15 : 1.4) * sz + hi); S.sun.target.position.set(mx, my, (zlo + hi) / 2);
  const sc = S.sun.shadow.camera; sc.left = -sz; sc.right = sz; sc.top = sz; sc.bottom = -sz; sc.near = 0.1; sc.far = sz * 5 + hi; sc.updateProjectionMatrix();
  S.verts = verts; if(real && S.R) dwRlFinish(S, S.R); _dw3Need();
}
// The stacked model for export, without opening the view.
function _dwB3Scene(F, opt){
  const T = THREE, S = {E:null, d:_dwBHead(F, "3D", "3D", {}), bl:{F}, scene:new T.Scene(), opt:Object.assign({dev:true, slab:true, ex:false, fl:null, only:false}, opt || {}), tgt:new T.Vector3(), rad:30, th:-Math.PI * 0.62, ph:0.95, ptr:new Map(), headless:true};
  S.scene.background = new T.Color("#FFFFFF"); S.hemi = new T.HemisphereLight(0xffffff, 0xc3cbd3, 0.92); S.scene.add(S.hemi); S.sun = new T.DirectionalLight(0xffffff, 0.34); S.scene.add(S.sun); S.scene.add(S.sun.target);
  dwBld3Build(S); S.scene.fog = null; S.root.updateMatrixWorld(true); return S;
}
async function dwBld3Images(F, views, opt){
  const L = F.filter(d => dwUpm(d) && (d.walls || []).length); if(!L.length || !await needLib("THREE", "the 3D views")) return [];
  const out = []; const S = _dwB3Scene(L, opt);
  try{ for(const v of views){ const url = _dw3xShot(S, v, 1800, 1350); if(url) out.push({url, w:1800, h:1350, lb:DW3X_VIEWS[v].lb}); } }finally{ _dw3xFree(S); }
  return out;
}
// Triangles of the whole building, each floor's in groups of its own.
function dwBld3Tris(F, o){
  // v348: with the real shapes and finishes when the file stays small enough for a phone, else with plainer furniture
  if(o.det == null && typeof dwRlOk === "function" && dwRlOk()){
    const L = F.reduce((a, d) => a + dwRlLoad(d), 0), lim = o.k3 === "glb" ? 2100000 : 1300000; let M = null;
    for(let det = L <= 110 && o.k3 === "glb" ? 2 : 1; det >= 0; det--){ M = dwBld3Tris(F, Object.assign({}, o, {det, max:det ? lim - 200000 : DW3X_MAXV, tx:o.k3 !== "dxf", inst:typeof dwMxTris === "function" && (o.k3 === "glb" || o.k3 === "dxf") ? o.k3 : ""})); if(!M.cut && (!det || M.verts <= lim)) break; }
    return M;
  }
  const T = THREE, z = dwBldLevels(F), g = {groups:[], verts:0, cut:false, inst:o.inst ? [] : null}, id = x => x, add = (q, dz, nm) => { const pos = new Array(q.pos.length); for(let i = 0; i < pos.length; i += 3){ pos[i] = q.pos[i]; pos[i + 1] = q.pos[i + 1]; pos[i + 2] = q.pos[i + 2] + dz; } g.groups.push({hex:q.hex, c:q.c, a:q.a, nm:`${nm} ${q.nm || "Parts"}`.trim(), pos, nrm:q.nrm, uv:q.uv, tex:q.tex, m:q.m}); g.verts += pos.length / 3; };
  F.forEach((d, k) => { if(g.verts > (o.max || DW3X_MAXV)){ g.cut = true; return; } const M = _dwB3Floor(F, k, {dev:o.dev !== false, hid:o.hid ? 2 : 0, roof:true, det:o.det, tx:o.tx, inst:o.inst}), nm = dwBldLb(d); M.groups.forEach(q => add(q, z[k], nm)); if(g.inst) _dwMxJoin(g, M, z[k], nm); });
  if(o.slab !== false){ const root = new T.Group(), m = new T.MeshLambertMaterial({color:new T.Color("#C9CDD1")}); m.name = "Slab"; dwBldSlabs(F).forEach(q => _dwB3SlabMesh(T, q, id, id, [m, m]).forEach(x => { x.position.z = q.z0; root.add(x); })); const M = _dw3xTris({root}); M.groups.forEach(q => add(q, 0, "")); _dw3Dispose(root); }
  return g;
}

// ════ 3 · EXPORT ════
window._dwBx = window._dwBx || {f:"pdf", all:true, plans:true, ceil:true, sec:true, elev:true, v3d:true, riser:true, boq:true, sched:false, rooms:false, bg:true, cov:false, cab:true, lbl:true, dev:true, bw:false, paper:"", per:0, one:"all", dpi:200, dxf:"plans", k3:"glb", cover:true};
window._dwBxFloor = (id, on) => { const S = window._dwBx.skip; if(on) S.delete(id); else S.add(id); };
window.dwBldExportOpen = function(id){
  const F = dwBldRaw(id); if(!F.length) return;
  if(!(dwCanEdit() || (typeof hasCap === "function" && hasCap("canExport")))) return toast("Exporting drawings needs the Export or Edit drawings permission");
  if(typeof dwFlAskDue === "function" && dwFlAskDue(id)) return void dwFlAskFirst(id, "the export").then(ok => { if(ok) dwBldExportOpen(id); });      // v351
  const X = window._dwBx; if(X._id !== id){ X._id = id; X.paper = F[0].paper || "A1"; X.skip = new Set(); if(_dwB && _dwB.id === id && DW_BSH[_dwB.tab]) X.one = _dwB.tab; }
  const FM = [["pdf", "PDF"], ["png", "Picture"], ["dxf", "DXF"], ["xlsx", "Excel"], ["3d", "3D"]], v = x => escapeHtml(String(x == null ? "" : x));
  const ck = (k, lb, em) => `<label class="dw-tg"><input type="checkbox" ${X[k] ? "checked" : ""} onchange="window._dwBx.${k}=this.checked"><span>${lb}${em ? `<em>${em}</em>` : ""}</span></label>`, rd = (k, val, lb, em) => `<label class="dw-tg"><input type="radio" name="bx${k}" ${X[k] === val ? "checked" : ""} onchange="window._dwBx.${k}='${val}'"><span>${lb}${em ? `<em>${em}</em>` : ""}</span></label>`;
  const paper = `<div><label class="dw-lbl" for="bxP">Sheet</label><select id="bxP" onchange="window._dwBx.paper=this.value">${Object.keys(DW_PAPER).map(p => `<option ${p === X.paper ? "selected" : ""}>${p}</option>`).join("")}</select></div>`;
  const per = `<div><label class="dw-lbl" for="bxN">Floors on one sheet</label><select id="bxN" onchange="window._dwBx.per=Number(this.value)">${[[0, "All of them"], [2, "2"], [4, "4"], [6, "6"]].map(([n, lb]) => `<option value="${n}" ${Number(X.per) === n ? "selected" : ""}>${lb}</option>`).join("")}</select></div>`;
  const floors = `<div class="dw-sh">Floors</div><div class="dw-tgs bl-to">${F.slice().reverse().map(d => `<label class="dw-tg"><input type="checkbox" ${X.skip.has(d.id) ? "" : "checked"} onchange="_dwBxFloor(${jsArg(d.id)},this.checked)"><span>${v(dwBldLb(d))}</span></label>`).join("")}</div>`;
  const show = `<div class="dw-sh">Show on the sheets</div><div class="dw-tgs">${ck("dev", "Devices")}${ck("lbl", "Tags")}${ck("cab", "Cables")}${ck("cov", "Camera coverage")}${ck("bg", "Background plans")}${X.f === "pdf" ? ck("bw", "Black and white") : ""}</div>`;
  let h = "";
  if(X.f === "pdf") h = `<div class="dw-2">${paper}${per}</div><div class="dw-sh">Sheets of the building</div><div class="dw-tgs col bl-opt">${ck("cover", "Cover and sheet index")}${ck("all", "All floors on one sheet", "with the floor table and one legend")}${ck("plans", "Each floor on its own sheet", "at its own scale, with its dimensions and revisions")}${ck("ceil", "Ceilings and roofs")}${ck("sec", "Sections A\u2013A and B\u2013B", "where the cut stands in the Section tab")}${ck("elev", "The four elevations")}${ck("v3d", "3D views")}${ck("riser", "Riser of all systems")}${ck("boq", "Quantities by floor")}</div>
      <div class="dw-sh">After each floor</div><div class="dw-tgs">${ck("sched", "Device schedule")}${ck("rooms", "Rooms, doors and windows")}</div>${floors}${show}`;
  else if(X.f === "png") h = `<div class="dw-sh">Sheet</div><div class="dw-tgs col">${["all", "ceil", "sec", "elev", "riser"].map(k => rd("one", k, DW_BSH[k][0])).join("")}</div><div class="dw-2">${paper}<div><label class="dw-lbl" for="bxD">Resolution</label><select id="bxD" onchange="window._dwBx.dpi=Number(this.value)">${[100, 150, 200, 300].map(n => `<option value="${n}" ${n === X.dpi ? "selected" : ""}>${n} dpi</option>`).join("")}</select></div></div>${floors}${show}`;
  else if(X.f === "dxf") h = `<div class="dw-tgs col bl-opt">${rd("dxf", "plans", "All floors, true size", "one drawing, the plans side by side in the drawing\u2019s units, blocks and layers as in a floor\u2019s own DXF")}${rd("dxf", "sec", "Sections, true size", "in metres")}${rd("dxf", "elev", "Elevations, true size", "in metres")}${rd("dxf", "riser", "Riser of all systems", "in millimetres of paper")}${rd("dxf", "zip", "One DXF for each floor", "in a ZIP")}</div>${floors}<div class="dw-tgs">${ck("lbl", "Tags")}${ck("cov", "Camera coverage")}${ck("bg", "AutoCAD background")}</div>`;
  else if(X.f === "xlsx") h = `<div class="dw-note">One workbook for the building: the floors with levels and areas, quantities with a column for each floor, devices, cables, cables between floors, addresses, rooms, doors and windows, each line with its floor.</div>${floors}`;
  else h = `<div class="dw-tgs col bl-opt">${rd("k3", "png", "Pictures of the building", "iso and the four sides, in a ZIP")}${rd("k3", "glb", "3D model", "GLB \u2014 Windows 3D Viewer, Blender, Android and web viewers")}${rd("k3", "obj", "3D model with colours", "OBJ + MTL in a ZIP \u2014 Blender, 3ds Max, Rhino")}${rd("k3", "dxf", "3D for AutoCAD", "DXF 3D faces in metres, the floor\u2019s code in the layer names; repeated things as blocks")}</div><div class="dw-tgs">${ck("dev", "Devices")}${typeof dwHdWords === "function" && dwHdWords(F) ? ck("hid3", `Hidden parts: ${dwHdWords(F)}`) : ""}${typeof dwMxTris === "function" ? ck("anim3", "Doors open and close (animation in the GLB)") : ""}</div>${floors}`;
  dwSheet(`${dwSheetHead("Export the building", [F[0].bld.no, F[0].bld.nm].filter(Boolean).join(" \u00B7 "))}<div class="dw-body"><div class="dw-fmts">${FM.map(q => `<button type="button" class="${X.f === q[0] ? "on" : ""}" onclick="window._dwBx.f='${q[0]}';dwBldExportOpen(${jsArg(id)})">${q[1]}</button>`).join("")}</div>${h}</div>
    <div class="dw-ft"><button class="btn btn-secondary" onclick="dwSheetClose()">Cancel</button><button class="btn btn-primary" onclick="dwBldExportRun(${jsArg(id)})">Export ${FM.find(q => q[0] === X.f)[1]}</button></div>`, {wide:true});
};
function _dwBFile(F){ const b = F[0].bld; return String([b.no, b.nm].filter(Boolean).join(" ")).replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "Building"; }
const _dwBOpt = X => ({paper:X.paper, dev:X.dev !== false, cab:X.cab !== false && X.dev !== false, lbl:X.lbl !== false, cov:!!X.cov && X.dev !== false, names:true, furn:true, view:X.view || {}});
async function _dwBBgs(F){ const M = new Map(); for(const d of F) if(d.bg && d.bg.fid){ const g = await dwBgOr(d); if(g) M.set(d.id, g); } return M; }
// Builds one export of the floors F: {data, name, mime, pages}. say(text) reports progress.
async function dwBldExport(F, X, say){
  const base = _dwBFile(F), msg = say || (() => {}), o = _dwBOpt(X), B = _dwB && _dwB.id === F[0].bld.id ? _dwB : null, rest = () => new Promise(r => setTimeout(r, 0));
  F.forEach(d => { if(typeof dwPvBind === "function") dwPvBind(d); if(typeof dwCbReg === "function") dwCbReg(d); });
  if(X.f === "pdf"){
    const bgs = X.bg !== false ? await _dwBBgs(F) : new Map(); o.bgs = bgs;
    let ims = []; if(X.v3d){ msg("Building the 3D views\u2026"); await rest(); try{ ims = await dwBld3Images(F, ["back", "right", "iso", "front"], {dev:X.dev !== false}); }catch(e){ console.warn("3D views", e); } }
    const own = dwBldPages(F, Object.assign({}, X, {ims}), B), PX = {f:"pdf", paper:"", scale:0, bg:X.bg !== false, cov:!!X.cov, cab:o.cab, lbl:o.lbl, sched:!!X.sched, arch:true, rooms:!!X.rooms, opens:!!X.rooms, view:o.dev ? {} : {sys:Object.fromEntries(DW_SYS_ORDER.map(s => [s, false]))}};
    const pre = own.filter(p => p.k === "all"), post = own.filter(p => p.k !== "all"), L = [], push = (k, pages, d) => { if(pages.length) L.push({k, pages, d}); };
    push("all", pre, _dwBHead(F, DW_BSH.all[0], DW_BSH.all[1], X)); if(X.plans) F.forEach(d => push("floor", dwPdfPlan(d, Object.assign({}, PX, {paper:d.paper || X.paper})).filter(p => p.k !== "riser" && (p.k !== "fds" || X.rooms)), d));
    [...new Set(post.map(p => p.k))].forEach(k => push(k, post.filter(p => p.k === k), _dwBHead(F, DW_BSH[k][0], DW_BSH[k][1], X)));
    if(!L.length) throw new Error("Tick at least one sheet");
    const idx = X.cover ? 1 + Math.ceil(L.length / 26) : 0; let n = idx; L.forEach(q => { q.first = n + 1; n += q.pages.length; q.last = n; }); const total = n, setNo = F[0].bld.no || base, P = new DwPdf();
    if(X.cover){ const R = {project:[F[0].project, F[0].bld.nm].filter(Boolean).join(" \u2014 ")}; /* v347: the building's name stood after "Issued for" */ _dwSetCover(P, L.map(q => q.d), R, total, setNo); _dwSetStamp(P, 420, `${setNo} \u00B7 page 1 / ${total}`); _dwSetIndex(P, L, R, setNo, total); }
    for(const q of L){
      msg(`${q.first} / ${total} \u00B7 ${q.k === "floor" ? dwBldLb(q.d) : DW_BSH[q.k][0]}`); await rest();
      q.pages.forEach((pg, i) => {
        const sheet = `${i + 1} / ${q.pages.length}`;
        if(q.k !== "floor") dwBldCompose(P, F, pg, Object.assign({}, o, {sheet}), B);
        else { const op = {paper:q.d.paper || X.paper, scale:q.d.scale, bg:PX.bg, cov:PX.cov, cab:PX.cab, lbl:PX.lbl, status:false, view:PX.view, arch:true, sheet}; if(pg.k === "plan") dwComposeSheet(P, q.d, bgs.get(q.d.id) || null, op); else dwComposeExtra(P, q.d, pg.k, pg.c, {paper:op.paper, sheet}); }
        if(X.cover) _dwSetStamp(P, P.W || 841, `${setNo} \u00B7 page ${q.first + i} / ${total}`);
      });
    }
    msg("Writing the PDF\u2026"); await rest();
    return {data:await P.end({title:[F[0].bld.no, F[0].bld.nm].filter(Boolean).join(" \u2014 "), author:dwMe(), subject:F[0].project || ""}), name:base + ".pdf", mime:"application/pdf", pages:total};
  }
  if(X.f === "png"){
    o.bgs = X.bg !== false ? await _dwBBgs(F) : new Map(); const pg = dwBldPages(F, {[X.one]:true, paper:X.paper, view:o.view}, B)[0]; if(!pg) throw new Error("There is nothing to show on that sheet yet");
    const P = new DwSvg(), r = dwBldCompose(P, F, pg, Object.assign({}, o, {sheet:"1 / 1"}), B); return {data:await dwRaster(P.end(), r.G.W, r.G.H, Number(X.dpi) || 200, "png"), name:`${base} ${DW_BSH[X.one][0].toLowerCase()}.png`, mime:"image/png"};
  }
  if(X.f === "dxf"){
    const bgs = X.bg !== false && /plans|zip/.test(X.dxf) ? await _dwBBgs(F) : new Map(), od = {cov:!!X.cov, lbl:X.lbl !== false, bg:X.bg !== false, arch:true, view:{}};
    if(X.dxf === "zip") return {data:new Blob([dw3xZip(F.map(d => ({name:dwFileBase(d) + ".dxf", data:dwDxfModel(d, bgs.get(d.id) || null, od)})))], {type:"application/zip"}), name:base + " DXF.zip", mime:"application/zip"};
    if(X.dxf === "plans") return {data:dwBldDxf(F, bgs, od), name:base + ".dxf", mime:"application/dxf"};
    const P = new DwDxfFree(), secs = X.dxf === "sec" ? dwBldSecs(F, B) : [], tl = (t, x, y, h) => { P.style({}); P.text(t, x, y, {size:h, bold:true, al:"c", color:"#1B3A6B"}); }; let x = 0;
    if(X.dxf === "riser"){ dwBldRiserPaint(P, F, {x:0, y:0, w:780, h:Math.max(200, F.length * 60)}, {}, 1); return {data:P.end(), name:base + " riser.dxf", mime:"application/dxf"}; }
    const put = (D, fn, t) => { const N = dwStdScaleUp(Math.max((D.s1 - D.s0) * 1000 / 420, 50)), f = N / 1000, w = D.s1 - D.s0, x0 = x + 26 * f - D.s0; fn(P, D, {k:1, X:s => x0 + s, Y:z => z}, {f, mg:23 * f, dev:X.dev !== false, tags:X.lbl !== false}); tl(t, x0 + (D.s0 + D.s1) / 2, (D.bot != null ? D.bot : 0) - 16 * f, 5 * f); x += w + 75 * f; };
    if(X.dxf === "sec") secs.forEach((s, i) => put(dwBldSection(F, Object.assign({}, s, {dev:X.dev})), dwBldSecPaint, `SECTION ${_dwSecNm(i)} - ${_dwSecNm(i)}`)); else ["front", "right", "back", "left"].forEach(s => put(dwBldFace(F, s), dwBldFacePaint, DW_FACES[s].lb.toUpperCase()));
    return {data:P.end(), name:`${base} ${X.dxf === "sec" ? "sections" : "elevations"}.dxf`, mime:"application/dxf"};
  }
  if(X.f === "3d"){
    if(!await needLib("THREE", "the 3D export")) return null; const L = F.filter(d => dwUpm(d) && ((d.walls || []).length || (d.items || []).length)); if(!L.length) throw new Error("Draw the walls of a floor first"); msg("Building the model\u2026"); await rest();
    if(X.k3 === "png"){ const V = ["iso", "front", "right", "back", "left"], im = await dwBld3Images(L, V, {dev:X.dev !== false, hid:X.hid3 ? 1 : 0}); if(!im.length) throw new Error("This device's browser does not offer WebGL, which the 3D pictures need"); return {data:new Blob([dw3xZip(im.map((q, i) => ({name:`${base} 3D${DW3X_VIEWS[V[i]].f}.png`, data:_dwUnB64(q.url.split(",")[1])})))], {type:"application/zip"}), name:base + " 3D pictures.zip", mime:"application/zip"}; }
    const M = dwBld3Tris(L, {dev:X.dev !== false, hid:!!X.hid3, k3:X.k3}); if(M.cut) toast("The model is very large \u2014 the upper floors were left out", 6000);
    if(X.k3 === "glb") return {data:new Blob([dw3xGlb(M, F[0].bld.nm || base, {anim:!!X.anim3})], {type:"model/gltf-binary"}), name:base + ".glb", mime:"model/gltf-binary"};
    if(X.k3 === "obj"){ const nm = base.replace(/[^\w\- ]+/g, "_").trim() || "model", q = dw3xObj(M, nm); return {data:new Blob([dw3xZip([{name:nm + ".obj", data:q.obj}, {name:nm + ".mtl", data:q.mtl}].concat(q.tex || []))], {type:"application/zip"}), name:base + " OBJ.zip", mime:"application/zip"}; }
    return {data:dw3xDxf(M, {d:{upm:1}, cx:0, cy:0}), name:base + " 3D.dxf", mime:"application/dxf"};
  }
  return null;
}
window.dwBldExportRun = async function(id){
  const X = window._dwBx, F = dwBldFloors(id).filter(d => !X.skip || !X.skip.has(d.id)); if(!F.length) return toast("Tick at least one floor");
  if(X.f === "xlsx"){ dwSheetClose(); return dwBldExcel(id); }
  dwBusy("Export the building", "Preparing\u2026");
  const bw = window._dwBW;
  try{
    await new Promise(r => setTimeout(r, 30)); if(X.f === "pdf" && X.bw) window._dwBW = true;
    const out = await dwBldExport(F, X, dwBusyMsg); dwSheetClose(); if(!out) return;
    const ms = dwBgMissNote(); dwDownload(out.data, out.name, out.mime); toast(`${out.name.split(".").pop().toUpperCase()} exported \u2713${out.pages > 1 ? ` \u2014 ${out.pages} pages` : ""}${ms}`, ms ? 10000 : 0);
  }catch(e){ console.error(e); dwSheet(`${dwSheetHead("Export failed")}<div class="dw-body"><p class="dw-p">${escapeHtml((e && e.message) || String(e))}</p></div><div class="dw-ft"><button class="btn btn-primary" onclick="dwBldExportOpen(${jsArg(id)})">OK</button></div>`); }
  finally{ window._dwBW = bw; }
};
// ── DXF ─────────────────────────────────────────────────────────────────────
// A DXF whose entities are moved and scaled as they are written.
class DwDxfAt extends DwDxf {
  constructor(){ super(); this.at = {k:1, x:0, y:0}; }
  mv(p){ const a = this.at, o = new Array(p.length); for(let i = 0; i < p.length; i += 2){ o[i] = p[i] * a.k + a.x; o[i + 1] = p[i + 1] * a.k + a.y; } return o; }
  poly(p, z, L, o){ if(!p) return; super.poly(this.mv(p), z, L, o); }
  line(a, b, c, d, L, o){ const p = this.mv([a, b, c, d]); super.line(p[0], p[1], p[2], p[3], L, o); }
  circ(x, y, r, L, o){ const p = this.mv([x, y]); super.circ(p[0], p[1], r * this.at.k, L, o); }
  solid(p, L, o){ super.solid(this.mv(p), L, o); }
  text(s, x, y, h, r, al, va, L, o){ const p = this.mv([x, y]); super.text(s, p[0], p[1], h * this.at.k, r, al, va, L, o); }
  insert(n, x, y, sc, r, L){ const p = this.mv([x, y]); super.insert(n, p[0], p[1], sc * this.at.k, r, L); }
}
// The floors side by side, lined up with each other, in the units of the first.
function dwBldDxf(F, bgs, od){
  const L = F.filter(d => dwUpm(d)), W = new DwDxfAt(), box = dwBldBox(L); if(!L.length || !box) throw new Error("No floor has a scale yet: calibrate the drawings first");
  const u = dwUpm(L.find(d => (Number(d.bld.i) || 0) === 0) || L[0]), w = box.x1 - box.x0, step = Math.ceil((w + Math.max(8, w * 0.35)) / 5) * 5, z = dwBldLevels(F);
  L.forEach((d, i) => {
    const X = dwBldXf(d), k = u / X.u; W.at = {k, x:(X.ox + i * step) * u, y:X.oy * u};
    const bg = bgs.get(d.id) || null, own = bg && bg.cad ? Object.assign({}, bg, {cad:null}) : bg;             // an AutoCAD plan goes in line by line: its own blocks cannot be scaled here
    dwDxfModel(d, own && own.layers ? own : null, Object.assign({}, od, {W, bg:!!(own && own.layers) && od.bg}));
    W.at = {k:1, x:i * step * u, y:0}; const T = W.layer("A-ANNO-TTLB", 5), h = Math.max(0.35, w / 60) * u; W.text(_dwBShort(d).toUpperCase(), (box.x0 + box.x1) / 2 * u, (box.y0 - Math.max(5, w * 0.12)) * u, h, 0, "c", "t", T); W.text(`${dwBldLb(d)}   level ${dwLvTxt(z[F.indexOf(d)]).replace("\u2212", "-").replace("\u00B1", "")}`, (box.x0 + box.x1) / 2 * u, (box.y0 - Math.max(5, w * 0.12)) * u - h * 1.6, h * 0.6, 0, "c", "t", T);
  });
  return W.toString();
}
// The sheet painter writing in real metres.
// Only cut walls and slabs are filled: AutoCAD has no pale solids, a room's
// tint or a facade would come out as a black block.
// What a later filled shape covers is taken out, as it is on the PDF: AutoCAD
// would show it through. Lines are cut at the shape's edge.
class DwDxfFree extends DwDxfSheet {
  constructor(){ super(); this.page(0, 0); this.E = []; }
  layerNow(){ const c = this.st.stroke || this.st.fill || "#000000", a = dwNearestAci(c); return this.w.layer("BUILDING-" + a, a); }
  path(subs, closed){ const f = this.st.fill, h = f && /^#[0-9a-f]{6}$/i.test(f) ? parseInt(f.slice(1), 16) : -1, y = h < 0 ? 1 : ((h >> 16) * 0.3 + ((h >> 8) & 255) * 0.59 + (h & 255) * 0.11) / 255; 
    if(!this.st.stroke && !f) return; const L = this.layerNow(), S = subs.filter(p => p && p.length >= 4), z = i => Array.isArray(closed) ? closed[i] : closed;
    if(f && (this.st.op == null || this.st.op > 0.85)) this.cover(S.filter((p, i) => p.length >= 6 && z(i)));
    subs.forEach((p, i) => { if(!p || p.length < 4) return; if(f && y <= 0.4 && z(i) && (p.length === 6 || p.length === 8) && (this.st.op == null || this.st.op > 0.5)) this.E.push({k:"s", p, L, b:_dwBB(p)}); if(this.st.stroke) this.E.push({k:"l", p:z(i) ? p.concat([p[0], p[1]]) : p, L, b:_dwBB(p)}); });
  }
  circle(x, y, r){ if(this.st.stroke || this.st.fill) this.E.push({k:"c", x, y, r, L:this.layerNow(), b:[x - r, y - r, x + r, y + r]}); }
  text(s, x, y, o){ const O = o || {}, a = dwNearestAci(O.color || "#000000"); this.E.push({k:"t", s, x, y, h:(O.size || 2.5) * 0.72, r:O.rot || 0, al:O.al, va:O.va, L:this.w.layer("BUILDING-TEXT-" + a, a), b:[x, y, x, y]}); }
  cover(S){
    if(!S.length) return; const b = _dwBB([].concat(...S)), ed = []; S.forEach(p => { for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) ed.push([p[j], p[j + 1], p[i], p[i + 1]]); });
    const eps = Math.max(1e-6, Math.min(b[2] - b[0], b[3] - b[1]) * 1e-4), inside = (x, y) => { let c = false; for(const e of ed){ if((e[1] > y) !== (e[3] > y) && x < (e[2] - e[0]) * (y - e[1]) / (e[3] - e[1]) + e[0]) c = !c; const dx = e[2] - e[0], dy = e[3] - e[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - e[0]) * dx + (y - e[1]) * dy) / l)) : 0; if(Math.hypot(x - e[0] - t * dx, y - e[1] - t * dy) < eps) return false; } return c; };
    const out = [];
    for(const q of this.E){
      if(q.b[2] < b[0] || q.b[0] > b[2] || q.b[3] < b[1] || q.b[1] > b[3]){ out.push(q); continue; }
      if(q.k !== "l"){ const c = q.k === "s" ? [(q.b[0] + q.b[2]) / 2, (q.b[1] + q.b[3]) / 2] : [q.x, q.y]; if(!inside(c[0], c[1])) out.push(q); continue; }
      let cur = null, cutAny = false; const parts = [], p = q.p;
      for(let i = 0; i + 3 < p.length; i += 2){
        const x0 = p[i], y0 = p[i + 1], dx = p[i + 2] - x0, dy = p[i + 3] - y0, T = [0, 1];
        for(const e of ed){ const ex = e[2] - e[0], ey = e[3] - e[1], D = dx * ey - dy * ex; if(Math.abs(D) < 1e-12) continue; const t = ((e[0] - x0) * ey - (e[1] - y0) * ex) / D, u = ((e[0] - x0) * dy - (e[1] - y0) * dx) / D; if(t > 1e-9 && t < 1 - 1e-9 && u > -1e-9 && u < 1 + 1e-9) T.push(t); }
        T.sort((a, c) => a - c);
        for(let j = 0; j + 1 < T.length; j++){ if(T[j + 1] - T[j] < 1e-9) continue; const m = (T[j] + T[j + 1]) / 2; if(inside(x0 + dx * m, y0 + dy * m)){ cur = null; cutAny = true; continue; } const a = [x0 + dx * T[j], y0 + dy * T[j]], c = [x0 + dx * T[j + 1], y0 + dy * T[j + 1]]; if(!cur){ cur = [a[0], a[1]]; parts.push(cur); } cur.push(c[0], c[1]); }
      }
      if(!cutAny) out.push(q); else parts.forEach(s => out.push({k:"l", p:s, L:q.L, b:_dwBB(s)}));
    }
    this.E = out;
  }
  end(){ this.E.forEach(q => q.k === "l" ? this.w.poly(q.p, false, q.L) : q.k === "s" ? this.w.solid(q.p, q.L) : q.k === "c" ? this.w.circ(q.x, q.y, q.r, q.L) : this.w.text(q.s, q.x, q.y, q.h, q.r, q.al, q.va, q.L)); this.E = []; return this.w.toString(); }
}
const _dwBB = p => { let a = 1e18, b = 1e18, c = -1e18, d = -1e18; for(let i = 0; i < p.length; i += 2){ if(p[i] < a) a = p[i]; if(p[i] > c) c = p[i]; if(p[i + 1] < b) b = p[i + 1]; if(p[i + 1] > d) d = p[i + 1]; } return [a, b, c, d]; };
// ── Excel ───────────────────────────────────────────────────────────────────
window.dwBldExcel = async function(id){
  const X = window._dwBx, F = dwBldFloors(id).filter(d => !X.skip || X._id !== id || !X.skip.has(d.id)); if(!F.length) return toast("Tick at least one floor");
  if(!(dwCanEdit() || (typeof hasCap === "function" && hasCap("canExport")))) return toast("Exporting drawings needs the Export or Edit drawings permission");
  if(!await needLib("XLSX", "Excel export")) return false;
  const wb = dwBldBook(F); if(!wb) return toast("There is nothing to export yet");
  await xlSave(wb, _dwBFile(F) + ".xlsx"); saveToast("Excel exported \u2713"); return true;
};
function dwBldBook(F){
  const wb = XLSX.utils.book_new(), b = F[0].bld; let brand = "EJAF TECHNOLOGY", n = 0; try{ brand = xlBrandName(); }catch(e){}
  const subj = [b.no, b.nm].filter(Boolean).join(" \u00B7 "), where = [F[0].project, F[0].area, F[0].site].filter(Boolean).join(" \u00B7 ");
  const sheet = (name, title, cols, rows) => {
    if(!rows.length) return; const keep = cols.map((c, i) => i === 0 || rows.some(r => r[i] !== "" && r[i] != null)), C = cols.filter((_, i) => keep[i]), R = rows.map(r => r.filter((_, i) => keep[i]));
    const ws = XLSX.utils.aoa_to_sheet([[brand], [title], [subj], [where || " "], [], C].concat(R)); ws["!cols"] = C.map((c, i) => ({wch:Math.max(8, Math.min(46, Math.max(String(c).length, ...R.map(r => String(r[i] == null ? "" : r[i]).length)) + 2))}));
    const w = Math.max(C.length - 1, 1); ws["!merges"] = [0, 1, 2, 3].map(r => ({s:{r, c:0}, e:{r, c:w}})); try{ xlDress(ws, {rows:{0:"title", 1:"subtitle", 2:"subtitle", 3:"subtitle", 5:"header"}, rowsHt:[{hpt:24}, {hpt:18}, {hpt:16}, {hpt:16}]}); }catch(e){}
    XLSX.utils.book_append_sheet(wb, ws, name); n++;
  };
  F.forEach(d => { if(typeof dwPvBind === "function") dwPvBind(d); if(typeof dwCbReg === "function") dwCbReg(d); });
  const T = dwBldFacts(F), lb = F.map(dwBldLb), each = fn => [].concat(...F.map((d, k) => fn(d, lb[k]))), rm = (d, it) => { const r = dwRoomOfItem(it, d); return r ? dwRoomLabel(r) : ""; }, tag = (d, i) => { const it = (d.items || []).find(x => x.id === i); return it ? it.tag || "" : ""; };
  const rows = T.slice().reverse().map(q => [q.lb, q.nm, q.no, q.rev, q.st, q.z, q.h, q.area ? dwRound(q.area, 2) : "", q.rooms || "", q.dev || "", q.dev ? q.pct : ""]); if(T.length > 1) rows.push(["Total", "", "", "", "", "", "", dwRound(T.reduce((a, q) => a + q.area, 0), 2), T.reduce((a, q) => a + q.rooms, 0), T.reduce((a, q) => a + q.dev, 0), ""]);
  sheet("Floors", "Floors of the building", ["Floor", "Name", "Drawing No.", "Rev", "Status", "Level (m)", "Height (m)", "Area (m\u00B2)", "Rooms", "Devices", "Done on site (%)"], rows);
  sheet("BOQ by floor", "Bill of quantities by floor", ["Item", "Description", "Model", "System", "Unit"].concat(lb, ["Total"]), dwBldBoq(F).map((q, i) => [i + 1, q.lb, q.m, q.sys, q.u].concat(q.n.map(v => v || ""), [q.t])));
  const srt = d => (d.items || []).filter(dwCountable).slice().sort((p, q) => DW_SYS_ORDER.indexOf(dwSysOf(p)) - DW_SYS_ORDER.indexOf(dwSysOf(q)) || String(p.tag || "").localeCompare(String(q.tag || ""), undefined, {numeric:true}));
  sheet("Devices", "Device schedule of every floor", ["Floor", "Tag", "System", "Type", "Model", "Room", "IP address", "VLAN", "Switch", "Port", "Loop / address", "Mount height (m)", "Asset serial", "Status on site", "Note"], each((d, l) => srt(d).map(it => { const p = it.p || {}, K = dwKind(it.k), dv = it.dev ? (state.devices || []).find(x => x.id === it.dev) : null; return [l, it.tag || "", DW_SYS[K.sys].lb, K.lb, p.m || "", rm(d, it), p.ip || "", p.vlan || "", p.sw || "", p.port || "", [p.loop, p.addr].filter(Boolean).join(" / "), K.cam && p.h != null ? Number(p.h) : "", dv ? dv.serialNumber || "" : "", DW_MARK[dwStatusOf(d.id, it.id)].lb, p.note || ""]; })));
  sheet("Cables", "Cables of every floor", ["Floor", "Tag", "Type", "From", "To", "Goes to floor", "Route (m)", "Vertical (m)", "Slack %", "To order (m)"], each((d, l) => (d.cables || []).map(c => { const L = dwCableLen(c, d), q = c.xf ? dwBldXfOf(c, d) : null; return [l, c.tag || "", (typeof dwCbNq === "function" && dwCbNq(c) > 1 ? dwCbNq(c) + " × " : "") + (DW_CABLES[c.t] || DW_CABLES.cat6).lb, tag(d, c.from), q && q.it ? q.it.tag || "" : tag(d, c.to), q && q.o ? dwBldLb(q.o) : "", L.ok ? dwRound(L.plan, 1) : "", L.ok ? dwRound(L.vert, 1) : "", dwRound(L.slack, 1), L.ok ? dwRound(L.total * (typeof dwCbNq === "function" ? dwCbNq(c) : 1), 1) : ""]; })));
  sheet("Between floors", "Cables between floors", ["Tag", "Type", "From floor", "From", "To floor", "To", "Between floors (m)", "On the other floor (m)", "To order (m)"], each((d, l) => (d.cables || []).filter(c => c.xf).map(c => { const q = dwBldXfOf(c, d) || {}, L = dwCableLen(c, d), nq = typeof dwCbNq === "function" ? dwCbNq(c) : 1; return [c.tag || "", (nq > 1 ? nq + " × " : "") + (DW_CABLES[c.t] || DW_CABLES.cat6).lb, l, tag(d, c.from), q.o ? dwBldLb(q.o) : "(deleted)", q.it ? q.it.tag || "" : "", q.dz || 0, q.run || 0, L.ok ? dwRound(L.total * nq, 1) : ""]; })));      // v370: a line of several cables, as in the sheet above
  sheet("IP plan", "IP addresses of the building", ["IP address", "Floor", "Tag", "Type", "VLAN", "Switch", "Port", "Note"], (() => { const L = each((d, l) => (d.items || []).filter(it => (it.p || {}).ip).map(it => [it.p.ip, l, it.tag || "", dwKind(it.k) ? dwKind(it.k).lb : "", it.p.vlan || "", it.p.sw || "", it.p.port || "", ""])), S = new Map(); L.forEach(r => S.set(r[0], (S.get(r[0]) || 0) + 1)); L.forEach(r => { if(S.get(r[0]) > 1) r[7] = "Used twice in the building"; }); return L.sort((p, q) => String(p[0]).localeCompare(String(q[0]), undefined, {numeric:true})); })());
  sheet("Rooms", "Rooms of every floor", ["Floor", "No.", "Room", "Area (m\u00B2)", "Perimeter (m)", "Height (m)", "Doors", "ELV devices"], each((d, l) => dwRoomRows(d).map(x => [l, x.r.no || "", x.r.nm || "", x.area != null ? dwRound(x.area, 2) : "", x.perim != null ? dwRound(x.perim, 2) : "", x.h ? dwRound(x.h, 2) : "", x.doors || "", x.dev || ""])));
  sheet("Doors", "Doors of every floor", ["Floor", "Mark", "Type", "Width (mm)", "Height (mm)", "Fire rating", "Rooms", "Access control"], each((d, l) => dwOpenRows(d, "door").map(x => [l, x.tag, x.st, Math.round(x.wd * 1000), Math.round(x.ht * 1000), x.fire || "", x.rooms || "", x.acs || ""])));
  sheet("Windows", "Windows of every floor", ["Floor", "Mark", "Type", "Width (mm)", "Height (mm)", "Sill (mm)", "Rooms"], each((d, l) => dwOpenRows(d, "win").map(x => [l, x.tag, x.st, Math.round(x.wd * 1000), Math.round(x.ht * 1000), Math.round(x.sill * 1000), x.rooms || ""])));
  return n ? wb : null;
}

// Answers when this file has loaded (01-core.js APP_PARTS).
function _dwStackReady(){ return true; }
Object.assign(window, {_dwStackReady, dwBldXfOf, dwBldXfTo, dwBldIncoming, dwBldInPrims, dwBldItemHTML, dwBldCableHTML, dwBldShafts, dwBldSlabs, dwBld3Bar, dwBld3Build, dwBld3Images, dwBld3Tris, dwBldExport, dwBldDxf, dwBldBook});

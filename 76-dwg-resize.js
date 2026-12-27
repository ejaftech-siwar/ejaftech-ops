// ════════════════════════════════════════════════════════════════════════════
//  76 · LENGTH AND WIDTH BY DRAGGING (v348)
//  The selected object shows its own outline with a square on each side that
//  can be pulled, next to the round handle that turns it:
//    • the side that is dragged moves, the side across from it stays put, on
//      objects turned to any angle too; the corners change both sizes at once;
//    • the size shows while it is dragged, snaps to walls, corners, grid lines,
//      the edges of other objects and road ends, else to a clean number;
//    • what is counted follows the drag: bays, trees in a row, solar tables,
//      lanes of a road;
//    • a tap on a square asks for the exact number;
//    • one Undo takes it back; cables, crossings, entrances, cameras on a
//      carport's columns and dimensions follow.
//  Ground areas, pools, hedges, fences, tree rows, gates, planters, parking
//  bays, carports, solar arrays, drive-thru lanes, manholes, the road pieces
//  (75), any device set to a custom size, and in Build: columns, stairs,
//  lifts, shafts, furniture, and the width of doors and windows. A product
//  with its maker's size keeps it: choose "Custom size" in its panel first.
//  Hooks: dwEdHandles, dwEdRenderSel, _dwDown, _dwMove, _dwUp (28),
//  dwArchHandles, dwArchSelSVG (31).
// ════════════════════════════════════════════════════════════════════════════

const DW_RZ_CUS = new Set(["site_planter", "site_fountain", "site_shrub", "site_gate", "ugr_hh", "ugr_mh"]);      // made on site or to order: their list of sizes is only a start
const DW_RZ_HIT = 20, DW_RZ_MIN = 30;      // px: how near a finger must be, and how far a square keeps from the middle of a small object
// The nearest whole number of pieces for a size
function _dwzCount(lo, hi, L, size){ let b = lo, bd = Infinity; for(let n = lo; n <= hi; n++){ const s = size(n), e = Math.abs(s - L); if(e < bd){ bd = e; b = n; } if(s > L + 1e-9 && e > bd) break; } return b; }
// The sizes of an item that are free, along its own x and y: {lb, add, lo, hi, set(L), val(), txt()}
//   L is the whole size on the plan in metres, val the number people read (a pool's water without its coping, a count).
function dwRzAxes(it, d){
  if(!it || (it.p || {}).sz === "sym") return null;
  const k = it.k, P = () => it.p || (it.p = {}), out = {};
  const len = (ax, f, lb, lo, hi, add, val, o) => { add = add || 0; out[ax] = Object.assign({lb:lb + " (m)", add, rnd:0, lo:lo + add, hi:hi + add, set:L => { P()[f] = dwRound(L - add, 3); }, val, txt:() => dwFmtM(val()) + " m"}, o || {}); };
  const cnt = (ax, f, lb, lo, hi, size, val, one, many, o) => { const cp = n => Object.assign({}, it, {p:Object.assign({}, it.p, {[f]:n})}); out[ax] = Object.assign({lb, cnt:1, add:0, lo:0, hi:Infinity, lo0:lo, hi0:hi, set:L => { P()[f] = _dwzCount(lo, hi, L, n => size(cp(n))); }, setN:n => { P()[f] = Math.min(hi, Math.max(lo, Math.round(n))); }, val, txt:() => `${val()} ${val() === 1 ? one : many} \u00B7 ${dwFmtM(size(it))} m`}, o || {}); };
  if(k === "site_area"){ len("x", "len", "Length", 0.5, 2000, 0, () => dwSiteArea(it).len); len("y", "wd", "Width", 0.5, 2000, 0, () => dwSiteArea(it).wd); }
  else if(k === "site_pool"){ const c = 2 * dwSitePool(it).cope; len("x", "len", "Water length", 1, 100, c, () => dwSitePool(it).len); len("y", "wd", "Water width", 1, 60, c, () => dwSitePool(it).wd); }
  else if(k === "site_hedge") len("x", "len", "Length", 0.5, 1000, 0, () => dwSiteHedge(it).len);
  else if(k === "site_fence") len("x", "len", "Length", 1, 2000, 0, () => dwSiteFence(it).len);
  else if(k === "site_tree") cnt("x", "n", "Trees in a row", 1, 200, q => { const R = dwSiteTreeRow(q); return R.len + R.cw; }, () => dwSiteTreeRow(it).n, "tree", "trees");
  else if(k === "pk_bays"){ cnt("y", "n", "Bays in a row", 1, 200, q => dwPkBays(q).W, () => dwPkBays(it).n, "bay", "bays"); const r = dwPkBays(it).rows; len("x", "bd", "Length of a bay", 4.5, 6.5, 0, () => dwPkBays(it).bd); Object.assign(out.x, {lo:4.5 * r, hi:6.5 * r, by:r, set:L => { P().bd = dwRound(L / r, 3); }}); }
  else if(k === "pk_cp"){ cnt("y", "n", dwPkCp(it).rows === 2 ? "Bays on each side" : "Bays", 1, 100, q => dwPkCp(q).W, () => dwPkCp(it).n, "bay", "bays"); len("x", "rd", "Depth of the roof", 3, 16, 0, () => dwPkCp(it).rd); }
  else if(k === "pv_arr"){
    const fl = dwPvLay(it, d).mo === "flush"; cnt("y", "nc", "Modules in a row", 1, 200, q => dwPvLay(q).Wt, () => dwPvLay(it).nc, "module", "modules");
    if(fl) cnt("x", "nr", "Rows of modules", 1, 6, q => dwPvLay(q).Dt, () => dwPvLay(it).nr, "row", "rows"); else cnt("x", "rw", "Rows of tables", 1, 60, q => dwPvLay(q).Dt, () => dwPvLay(it).rw, "row", "rows");
  }
  else if(k === "dt_lane"){ const D = dwDtLane(it), kw = D.W - D.wd; len("x", "len", "Length", 3, 200, 0, () => dwDtLane(it).len); len("y", "wd", "Width between kerbs", 2.4, 6, kw, () => dwDtLane(it).wd); }
  else if(k === "rd_road"){ len("x", "len", "Length", 1, 2000, 0, () => dwRdRun(it).len); cnt("y", "n", "Lanes in all", 1, 8, q => dwRdRun(q).W, () => dwRdRun(it).C.n, "lane", "lanes", {ends:1}); }
  else if(k === "rd_zeb"){ len("x", "zw", "Width of the crossing", 1, 12, 0, () => dwRdZeb(it).zw); if(!dwRdOn(it, d)) len("y", "len", "Across the road", 2, 60, 0, () => dwRdZeb(it).len); }
  else if(k === "rd_ent"){ const Q = dwRdEnt(it); len("y", "wd", "Clear width", 1, 40, 2 * Q.fl, () => dwRdEnt(it).wd); len("x", "ex", "Driveway into the plot", 0, 200, Q.ww, () => dwRdEnt(it).ex, {only:1}); }
  else if(k === "rd_junc"){
    const o = {ends:1, base:() => [0, dwRdJunc(it).oy]}, J = dwRdJunc(it); len("x", "al", "Length of the arms", 0.5, 30, J.hs + J.r, () => dwRdJunc(it).al, o); len("y", "al", "Length of the arms", 0.5, 30, J.hm + J.r, () => dwRdJunc(it).al, Object.assign({}, o, J.X4 ? {} : {only:1}));
  }
  else if(k !== "rd_curve" && typeof DW_MODEL !== "undefined" && DW_MODEL[k] && ((it.p || {}).sz === "c" || DW_RZ_CUS.has(k))){
    const S = dwMdSize(it); if(!S || S.wall || S.sym) return null;
    const o = S.o || {}, rnd = !!o.rd || o.ft === "tier" || o.ft === "jet" || o.ft === "sq" || k === "site_shrub", L1 = !!S.M.len;
    const cus = f => L => { const p = P(); if(p.sz !== "c"){ p.szo = p.sz || S.M.def; p.sz = "c"; } const v = Math.round(L * 1000); if(rnd){ p.mw = v; p.md = v; } else p[f] = v; };
    len("x", "md", rnd ? "Diameter" : L1 ? "Length" : "Depth", 0.1, 60, 0, () => dwMdSize(it).D / 1000, {set:cus("md"), rnd}); len("y", "mw", rnd ? "Diameter" : "Width", 0.1, 60, 0, () => dwMdSize(it).W / 1000, {set:cus("mw"), rnd});
    if(o.ft === "sq" || k === "site_planter" && rnd) out.x.lb = out.y.lb = o.ft === "sq" ? "Side (m)" : "Diameter (m)"; if(k === "site_gate") delete out.x;
  }
  return out.x || out.y ? out : null;
}
// What is selected, with where it lies and what can be pulled: {t, o, d, u, x, y, a, hx, hy, A} or null. hx, hy in drawing units.
function _dwzT(){
  const E = _dwE, o = typeof _dwSelObj === "function" ? _dwSelObj() : null, d = E && E.d, u = d ? dwUpm(d) : 0; if(!o || !u || !E.sel) return null; const t = E.sel.t;
  if(t === "item"){
    const F = typeof dwMdFoot === "function" ? dwMdFoot(o, d) : null; if(!F || !(F.hd > 0) || !(F.hw > 0)) return null;
    return {t, o, d, u, x:F.x, y:F.y, a:(Number(o.a) || 0) * Math.PI / 180, hx:F.hd, hy:F.hw, A:(o.p || {}).host || (o.p || {}).pole ? null : dwRzAxes(o, d)};
  }
  if(t === "col" || t === "fx"){
    const K = t === "fx" ? DW_FX[o.k] || {} : {}, rnd = t === "col" && o.sh === "c", w = () => Number(o.w) || K.w || 0.4, h = () => rnd ? w() : Number(o.dp) || K.dp || (t === "col" ? 0.4 : w()), lo = t === "col" ? 0.1 : 0.2, hi = t === "col" ? 5 : 60;
    const ax = (f, lb, val) => ({lb:lb + (t === "col" ? " (cm)" : " (m)"), cm:t === "col", cap:t === "col" ? 0.05 : 0.1, add:0, lo, hi, set:L => { const v = dwRound(L, 4); if(rnd) o.w = o.dp = v; else o[f] = v; }, rnd, val, txt:() => t === "col" ? `${Math.round(val() * 1000) / 10} cm` : dwFmtM(val()) + " m"});
    return {t, o, d, u, x:Number(o.x) || 0, y:Number(o.y) || 0, a:(Number(o.a) || 0) * Math.PI / 180, hx:w() * u / 2, hy:h() * u / 2, A:{x:ax("w", rnd ? "Diameter" : "Width", w), y:ax("dp", rnd ? "Diameter" : "Depth", h)}};
  }
  return null;
}
const _dwzW = (T, lx, ly) => { const c = Math.cos(T.a), s = Math.sin(T.a); return [T.x + lx * c - ly * s, T.y + lx * s + ly * c]; };      // its own frame → the drawing
// The part of a side that is on the screen: its square sits in the middle of what can be seen
function _dwzView(){ const E = _dwE, z = E.els && E.els.svg && E.els.svg.getBoundingClientRect ? dwEdSize() : null; return z && z[0] > 160 && z[1] > 160 ? z : null; }
function _dwzSeen(p, q){
  const a = dwW2S(p[0], p[1]), b = dwW2S(q[0], q[1]), sz = _dwzView(); let t0 = 0, t1 = 1; if(!sz) return 0.5;
  const m = 34, D = [b[0] - a[0], b[1] - a[1]], cut = (d, lo, hi) => { if(Math.abs(d) < 1e-9){ if(lo > 0 || hi < 0) t1 = -1; return; } const x = lo / d, y = hi / d; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); };
  cut(D[0], m - a[0], sz[0] - m - a[0]); cut(D[1], m - a[1], sz[1] - m - a[1]); return t1 - t0 > 0.02 && (t0 > 0 || t1 < 1) ? (t0 + t1) / 2 : 0.5;
}
// The squares of the selection
function dwRzHandles(){
  const E = _dwE; if(!E || !E.canEdit || !E.sel) return []; const out = [], px = 1 / E.s;
  if(E.sel.t === "open"){
    const o = _dwSelObj(), oi = o && dwArchModel(E.d).O.get(o.id); if(!oi || E.tb !== "arch") return out; const r = oi.r, m = (oi.s0 + oi.s1) / 2, v = (r.L - r.R) / 2, h = Math.max((oi.s1 - oi.s0) / 2, 26 * px), c = _dwaPt(r, m, v), a = Math.atan2(r.dir[1], r.dir[0]);
    [-1, 1].forEach(sg => { const q = _dwaPt(r, m + sg * h, v); out.push({k:"rz", ax:"o", sg, x:q[0], y:q[1], cx:c[0], cy:c[1], r:a}); }); return out;
  }
  const T = _dwzT(); if(!T) return out; if((T.t === "col" || T.t === "fx") && E.tb !== "arch") return out;
  const min = DW_RZ_MIN * px;
  if(T.t === "item" && T.o.k === "rd_curve"){
    const R = dwRdRun(T.o), F = _dwrFr(T.o, T.d), e = R.at(R.len, 0), m = R.at(R.len / 2, 0), ew = F.to(e), mw = F.to(m), at = (q, sp, r) => out.push({k:"rz", ax:sp, sg:1, x:q[0], y:q[1], cx:T.x, cy:T.y, r, far:1});
    at(ew, "an", T.a + R.ang(R.len) * _dwrT); at(mw, "ra", T.a + (R.ang(R.len / 2) + 90) * _dwrT); return out;
  }
  if(!T.A) return out;
  const hx = Math.max(T.hx, min), hy = Math.max(T.hy, min), X = T.A.x, Y = T.A.y;
  const put = (ax, sg) => { const s = ax === "x", c = s ? [[sg * T.hx, -T.hy], [sg * T.hx, T.hy]] : [[-T.hx, sg * T.hy], [T.hx, sg * T.hy]], f = 2 * _dwzSeen(_dwzW(T, ...c[0]), _dwzW(T, ...c[1])) - 1, q = s ? _dwzW(T, sg * hx, f * T.hy) : _dwzW(T, f * T.hx, sg * hy); out.push({k:"rz", ax, sg, x:q[0], y:q[1], cx:T.x, cy:T.y, r:T.a + (s ? 0 : Math.PI / 2)}); };
  if(X) [1, -1].forEach(sg => { if(!X.only || sg > 0) put("x", sg); }); if(Y) [1, -1].forEach(sg => { if(!Y.only || sg > 0) put("y", sg); });
  if(X && Y && !X.only && !Y.only && !X.base && !X.rnd && T.hx * E.s > 44 && T.hy * E.s > 44) [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([p, q]) => { const w = _dwzW(T, p * T.hx, q * T.hy); out.push({k:"rz", ax:"xy", sg:p, sh:q, x:w[0], y:w[1], cx:T.x, cy:T.y, r:T.a, dg:p * q > 0 ? 45 : -45, sm:1}); });
  return out;
}
// How far from the middle the round handle that turns it stands, in drawing units: past the square on that side
function dwRzRot(){
  const E = _dwE, T = _dwzT(); if(!T) return 0; const px = 1 / E.s, A = T.t === "item" && T.o.k === "rd_curve" ? null : T.A;
  return Math.max(40 * px, Math.max(T.hx, A && A.x ? DW_RZ_MIN * px : 0) + (A && A.x ? 36 : 30) * px);
}
// ── What is drawn round the selection ───────────────────────────────────────
function _dwzPath(q, o, z){ return q.map((p, i) => (i ? "L" : "M") + _dwN(p[0] - o[0]) + " " + _dwN(p[1] - o[1])).join("") + (z === false ? "" : "Z"); }
// The object's own outline in place of a circle round its longest side. "" when it is drawn as a symbol or is too small to see.
function dwRzOutline(it){
  const E = _dwE, T = _dwzT(); if(!T || T.t !== "item") return ""; const px = 1 / E.s, o = dwOrigin(E.d), st = `fill="rgba(201,168,76,.12)" stroke="#C9A84C" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke" stroke-linejoin="round"`;
  if(Math.max(T.hx, T.hy) * E.s < 9) return "";
  if(it.k === "rd_curve" || it.k === "rd_junc"){
    const F = _dwrFr(it, T.d), to = L => L.map(q => F.to(q)); if(it.k === "rd_curve"){ const R = dwRdRun(it); return `<path d="${_dwzPath(to(R.strip(0, R.len, R.C.vR, R.C.vL)), o)}" ${st}/>`; }
    const J = dwRdJunc(it); return `<path d="${[J.road].concat(J.walks).map(q => _dwzPath(to(q), o)).join("")}" ${st}/>`;
  }
  const S = dwMdSize(it), op = (S && S.o) || {}, e = 3 * px, hx = Math.max(T.hx + e, 7 * px), hy = Math.max(T.hy + e, 7 * px), one = it.k !== "site_tree" || !(S && S.row);
  if(one && Math.abs(T.hx - T.hy) < 1e-6 && (op.rd || op.ft === "tier" || op.ft === "jet" || it.k === "site_tree" || it.k === "site_shrub")) return `<circle cx="${_dwN(T.x - o[0])}" cy="${_dwN(T.y - o[1])}" r="${_dwN(Math.max(hx, 12 * px))}" ${st}/>`;
  return `<path d="${_dwzPath([[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]].map(q => _dwzW(T, q[0], q[1])), o)}" ${st}/>`;
}
// A square with a double arrow the way it moves
function dwRzHandleSVG(h, o){
  const px = 1 / _dwE.s, w = h.sm ? 7 : 9, a = h.sm ? 4 : 5.6, on = _dwE.rz && _dwE.rz.ax === h.ax && _dwE.rz.sg === h.sg && _dwE.rz.sh === h.sh;
  return `<g transform="translate(${_dwN(h.x - o[0])} ${_dwN(h.y - o[1])}) rotate(${_dwN(h.r * 180 / Math.PI)}) scale(${px})"><rect x="${-w}" y="${-w}" width="${2 * w}" height="${2 * w}" rx="${h.sm ? 3 : 4}" fill="${on ? "#C9A84C" : "#FFFFFF"}" stroke="#C9A84C" stroke-width="2"/><path${h.dg ? ` transform="rotate(${h.dg})"` : ""} d="M${-a} 0H${a}M${-a} 0l2.8 2.8M${-a} 0l2.8 -2.8M${a} 0l-2.8 2.8M${a} 0l-2.8 -2.8" fill="none" stroke="${on ? "#FFFFFF" : "#8A6D1F"}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
// Its sizes beside its sides, and the line it has snapped to
function dwRzTags(){
  const E = _dwE, T = _dwzT(); if(!E || !E.canEdit || !E.sel) return ""; const o = dwOrigin(E.d), px = 1 / E.s, z = E.rz, out = [], tag = (s, p) => out.push(_dwTextSVG(s, p[0] - o[0], p[1] - o[1], 13 * px, 0, "c", "m", "#8A6D1F", true, true));
  if(z && z.q && z.side) out.push(`<path d="M${_dwN(z.side[0] - o[0])} ${_dwN(z.side[1] - o[1])}L${_dwN(z.q[0] - o[0])} ${_dwN(z.q[1] - o[1])}" fill="none" stroke="#1565C0" stroke-width="1.5" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/><circle cx="${_dwN(z.q[0] - o[0])}" cy="${_dwN(z.q[1] - o[1])}" r="${_dwN(4.5 * px)}" fill="none" stroke="#1565C0" stroke-width="2" vector-effect="non-scaling-stroke"/>`);
  if(E.sel.t === "open"){ if(z){ const ob = _dwSelObj(), oi = dwArchModel(E.d).O.get(ob.id); if(oi){ const r = oi.r, side = Number(ob.sw) === -1 ? -1 : 1, v = side > 0 ? r.L + 30 * px : -r.R - 30 * px; tag(dwFmtM(Number(ob.wd) || 0) + " m", _dwaPt(r, (oi.s0 + oi.s1) / 2, v)); } } return out.join(""); }
  if(!T) return out.join("");
  if(T.t === "item" && T.o.k === "rd_curve"){ if(z){ const R = dwRdRun(T.o), q = _dwrFr(T.o, T.d).to(R.at(R.len / 2, R.C.vL)); tag(`${dwRound(R.an, 1)}\u00B0 \u00B7 R ${dwFmtM(R.ra)} m`, q); } return out.join(""); }
  if(!T.A || ((T.t === "col" || T.t === "fx") && E.tb !== "arch")) return out.join("");
  // beside a side, clear of its square: below for the length, left for the width
  const place = (ax, A) => {
    const s = ax === "x"; if(A.rnd && ax !== (z ? z.ax : "x")) return; const L = 2 * (s ? T.hx : T.hy) * E.s, live = z && z.ax.indexOf(ax) >= 0; if(!live && (L < 46 || (z && !live))) return;
    const off = (s ? Math.max(T.hy, T.A.y ? DW_RZ_MIN * px : 0) : Math.max(T.hx, T.A.x ? DW_RZ_MIN * px : 0)), n = s ? [Math.sin(T.a), -Math.cos(T.a)] : [-Math.cos(T.a), -Math.sin(T.a)], sg = n[1] > 0.01 && s ? -1 : 1, txt = A.txt(), half = Math.abs(n[0]) * txt.length * 3.6 + Math.abs(n[1]) * 7, k = off + (14 + half) * px;
    const sz = _dwzView(), w = txt.length * 4 + 6, at = v => { const K = k + (v !== sg && !s ? 46 * px : 0); return dwW2S(T.x + n[0] * K * v, T.y + n[1] * K * v); }, fit = q => !sz || (q[0] >= w && q[0] <= sz[0] - w && q[1] >= 12 && q[1] <= sz[1] - 12), p = !fit(at(sg)) && fit(at(-sg)) ? at(-sg) : at(sg), q = sz ? [Math.max(w, Math.min(sz[0] - w, p[0])), Math.max(12, Math.min(sz[1] - 12, p[1]))] : p;
    if(sz) [1, -1].forEach(v => { const h = dwW2S(T.x + n[0] * off * v, T.y + n[1] * off * v); if(Math.abs(h[0] - q[0]) < w + 12 && Math.abs(h[1] - q[1]) < 20) q[1] = h[1] + (h[1] > 50 ? -30 : 30); });      // pushed in from the edge: above its square, not over it
    tag(txt, dwS2W(q[0], q[1]));      // kept on the screen
  };
  if(T.A.x) place("x", T.A.x); if(T.A.y) place("y", T.A.y); return out.join("");
}
// ── The gesture ─────────────────────────────────────────────────────────────
// What a side may line up with: corners and ends of walls, grid lines, the edges of other objects, open road ends
function _dwzNear(T){
  const E = _dwE, d = T.d, P = [], S = [];
  try{ (typeof dwASnapPts === "function" ? dwASnapPts(T.t === "item" ? null : new Set([T.o.id])) : []).forEach(q => { if(q[2] !== "mid") P.push([q[0], q[1]]); }); }catch(e){}
  (d.items || []).forEach(x => { if(x === T.o) return; const c = dwItemCorners(x, d); if(c.length === 4) c.forEach((p, i) => S.push([p, c[(i + 1) % 4]])); if(typeof dwRdBig === "function" && dwRdBig(x)) dwRdPorts(x, d).forEach(q => P.push([q.x, q.y])); });
  (d.fx || []).concat(d.cols || []).forEach(x => { if(x === T.o) return; const w = (Number(x.w) || (DW_FX[x.k] || {}).w || 0.4) * T.u / 2, h = (Number(x.dp) || (DW_FX[x.k] || {}).dp || 0.4) * T.u / 2, a = (Number(x.a) || 0) * Math.PI / 180, q = {x:Number(x.x) || 0, y:Number(x.y) || 0, a}, c = [[-w, -h], [w, -h], [w, h], [-w, h]].map(z => _dwzW(q, z[0], z[1])); c.forEach((p, i) => S.push([p, c[(i + 1) % 4]])); });
  (d.grids || []).forEach(g => { if(g.a && g.b) S.push([g.a, g.b]); });
  try{ dwArchModel(d).recs.forEach(r => { [r.L, -r.R].forEach(v => S.push([_dwaPt(r, r.cs, v), _dwaPt(r, r.ce, v)])); }); }catch(e){}
  return {P, S};
}
// The sizes at which a side lies on one of them: [L in m, the point], along dir from base
function _dwzCand(N, base, dir, half, u){
  const E = _dwE, nx = -dir[1], ny = dir[0], reach = half + 90 / E.s, out = [], add = p => { const v = (p[0] - base[0]) * nx + (p[1] - base[1]) * ny; if(Math.abs(v) <= reach) out.push([((p[0] - base[0]) * dir[0] + (p[1] - base[1]) * dir[1]) / u, p]); };
  N.P.forEach(add);
  N.S.forEach(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if(!(L > 0)) return; if(Math.abs((dx * dir[0] + dy * dir[1]) / L) > 0.02) return add(a), add(b);
    const va = (a[0] - base[0]) * nx + (a[1] - base[1]) * ny, vb = (b[0] - base[0]) * nx + (b[1] - base[1]) * ny, lo = Math.min(va, vb), hi = Math.max(va, vb); if(lo > reach || hi < -reach) return; const v = Math.max(lo, Math.min(hi, 0)), t = (v - va) / ((vb - va) || 1); out.push([((a[0] - base[0]) * dir[0] + (a[1] - base[1]) * dir[1]) / u, [a[0] + dx * t, a[1] + dy * t]]); });
  return out;
}
function _dwzStep(){ const E = _dwE, px = E.s * (dwUpm(E.d) || 1); return [0.01, 0.05, 0.1, 0.25, 0.5, 1, 5].find(s => s * px >= 5) || 10; }
function dwRzStart(g){
  const E = _dwE, d = E.d, T = _dwzT(), h = g.h, o = _dwSelObj(); if(!o) return; const J = JSON.stringify;
  g.z = {o, was:J(o), at:(d.items || []).map(x => [x, x.x, x.y, x.a, x.p && (x.p.cpcol != null || /^rd_/.test(x.k)) ? Object.assign({}, x.p) : null]), cab:(d.cables || []).map(c => { const p = c.pts || [], n = p.length; return [c, p[0], p[1], p[n - 2], p[n - 1]]; }), dh:E.sel.t !== "item" && typeof _dwADimHold === "function" ? _dwADimHold(d, E.sel) : null};
  if(T && E.sel.t === "item"){ g.z.rd = typeof dwRdBig === "function" && dwRdBig(o) ? {hold:_dwrHold(d, o.id), ends:_dwrEnds(o, d)} : null; }
  if(T && T.A && h.ax !== "o"){ const N = _dwzNear(T); g.z.c = {}; ["x", "y"].forEach(ax => { const A = T.A[ax]; if(h.ax.indexOf(ax) < 0 || !A) return; const B = _dwzBase(T, ax, ax === "x" || h.ax === "y" ? h.sg : h.sh); g.z.c[ax] = Object.assign(B, {cand:A.cnt ? [] : _dwzCand(N, B.w, B.dir, ax === "x" ? T.hy : T.hx, T.u)}); }); }
  E.rz = {ax:h.ax, sg:h.sg, sh:h.sh};
}
// The side that stays: where it is, which way the other one goes, and the size now (m)
function _dwzBase(T, ax, sg){
  const A = T.A[ax], s = ax === "x", c = Math.cos(T.a), n = Math.sin(T.a), dir = s ? [c * sg, n * sg] : [-n * sg, c * sg];
  if(A.base){ const b = A.base().map(v => v * T.u); return {sg, l:b, w:_dwzW(T, b[0], b[1]), dir, L:((s ? T.hx : T.hy) - sg * (s ? b[0] : b[1])) / T.u}; }
  const l = s ? [-sg * T.hx, 0] : [0, -sg * T.hy]; return {sg, l, w:_dwzW(T, l[0], l[1]), dir, L:2 * (s ? T.hx : T.hy) / T.u};
}
// Everything as it was when the finger went down: each step of the drag starts from there, so back is back
function _dwzBack(g){
  const z = g.z, o = z.o, w = JSON.parse(z.was); z.at.forEach(([x, X, Y, a, p]) => { if(x === o) return; if(x.x !== X || x.y !== Y || x.a !== a){ x.x = X; x.y = Y; if(a == null) delete x.a; else x.a = a; } if(p && x.p){ Object.keys(x.p).forEach(k => { delete x.p[k]; }); Object.assign(x.p, p); } });
  Object.keys(o).forEach(k => { delete o[k]; }); Object.assign(o, w); z.cab.forEach(([c, a, b, e, f]) => { const p = c.pts || [], n = p.length; if(n >= 4){ p[0] = a; p[1] = b; p[n - 2] = e; p[n - 1] = f; } });
}
// Gives one axis a new size with the other side where it was
function _dwzApply(z, T0, ax, B, L, exactN){
  const A = _dwzT().A[ax]; if(exactN != null) A.setN(exactN); else A.set(Math.min(A.hi, Math.max(A.lo, L))); const T = _dwzT(), n = _dwzBase(T, ax, B.sg), dx = B.w[0] - n.w[0], dy = B.w[1] - n.w[1]; T.o.x = dwRound(T.x + dx, 4); T.o.y = dwRound(T.y + dy, 4);
}
// What hangs on it: cables, cameras on a carport's columns, crossings and entrances, dimensions
function _dwzAfter(z, sg, ax){
  const E = _dwE, d = E.d, o = z.o;
  if(E.sel.t === "item"){
    const R = z.rd; if(R && R.ends && ax !== "x" && _dwzT().A && _dwzT().A.y && _dwzT().A.y.ends) _dwrEndsBack(o, d, R.ends); else if(R && R.ends && o.k === "rd_junc") _dwrEndsBack(o, d, R.ends);
    if(R && R.hold){ const grow = o.k === "rd_road" && ax === "x" && sg < 0 ? dwRdRun(o).len - R.hold.len : 0; _dwrFollow(d, {id:R.hold.id, len:R.hold.len, L:R.hold.L.map(q => ({x:q.x, s:q.s + grow, side:q.side}))}, o.k === "rd_curve"); }
    if((o.k === "rd_zeb" || o.k === "rd_ent") && (o.p || {}).on) dwRdSeat(o, d, 3 * (dwUpm(d) || 1));
    _dwCabFollow(d, new Set([o.id]), o.x, o.y);
  } else if(typeof _dwADimFollow === "function") _dwADimFollow(d, z.dh);
}
function _dwzPaint(o){ const E = _dwE; if(E.sel.t === "item" && o.k !== "pk_cp" && !/^rd_/.test(o.k)) _dwMovePaint(new Set([o.id])); else dwEdRenderContent(); if(typeof dwEdRenderTmp === "function") dwEdRenderTmp(); }
function dwRzTo(g, w, fine){
  const E = _dwE, z = g.z, h = g.h; if(!z || !E.sel) return; const dx = w[0] - g.w[0], dy = w[1] - g.w[1], o = z.o;
  if(h.ax === "o"){ _dwzOpen(g, w); return; }
  _dwzBack(g); const T0 = _dwzT(); if(!T0) return; E.rz.q = null;
  if(h.ax === "an" || h.ax === "ra"){ _dwzCurve(g, [h.x + dx, h.y + dy], fine); _dwzAfter(z, 1, h.ax); _dwzPaint(o); return; }
  const run = () => {
    ["x", "y"].forEach(ax => {
      const c = z.c && z.c[ax]; if(!c) return; const T = _dwzT(), A = T.A && T.A[ax]; if(!A) return; let L = c.L + (dx * c.dir[0] + dy * c.dir[1]) / T.u; const st = fine ? 0.01 : Math.min(_dwzStep(), A.cap || 10), px = E.s * T.u;
      // the other axis may have moved it already: this one starts from where it is now
      const B = _dwzBase(T, ax, c.sg);
      if(!A.cnt){
        let b = null; if(!fine) c.cand.forEach(q => { const e = Math.abs(q[0] - L); if(e * px <= 9 && q[0] >= A.lo - 1e-9 && q[0] <= A.hi + 1e-9 && (!b || e < b[2])) b = [q[0], q[1], e]; });
        if(b){ L = b[0]; E.rz.q = b[1]; } else { const k = A.by || 1; L = Math.round((L - A.add) / k / st) * st * k + A.add; if(L < A.lo) L = A.lo; }
      }
      _dwzApply(z, T, ax, B, L);
      if(E.rz.q && h.ax !== "xy"){ const N = _dwzT(), s = ax === "x"; E.rz.side = _dwzW(N, s ? c.sg * N.hx : 0, s ? 0 : c.sg * N.hy); }
    });
    if(h.ax === "xy") E.rz.q = null;
    _dwzAfter(z, h.sg, h.ax);
  };
  if(typeof _dwsColWith === "function" && o.k === "pk_cp") _dwsColWith(o.id, true, run); else run();
  _dwzPaint(o);
}
// A road curve: its end sets the angle, the middle of its bend the radius; where it starts stays
function _dwzCurve(g, w, fine){
  const E = _dwE, z = g.z, o = z.o, d = E.d, R = dwRdRun(o), F = _dwrFr(o, d), s = R.at(0, 0), S0 = F.to(s), q = F.back(w[0], w[1]), X = q[0] - s[0], Y = (q[1] - s[1]) * R.sg; o.p = o.p || {};
  if(g.h.ax === "an"){ let a = Math.atan2(X, R.ra - Y) * 180 / Math.PI; if(a < -90) a += 360; const st = fine ? 1 : 5; o.p.an = Math.min(180, Math.max(5, Math.round(a / st) * st)); }
  else { const h = R.an * _dwrT / 2, e = [Math.sin(h), 1 - Math.cos(h)], st = fine ? 0.1 : Math.max(0.5, _dwzStep()); o.p.ra = dwRound(Math.min(1000, Math.max(Math.max(R.C.vL, -R.C.vR) + 0.5, 3, Math.round((X * e[0] + Y * e[1]) / (e[0] * e[0] + e[1] * e[1]) / st) * st)), 3); }
  const N = dwRdRun(o), n = _dwrFr(o, d).to(N.at(0, 0)); o.x = dwRound(Number(o.x) + S0[0] - n[0], 4); o.y = dwRound(Number(o.y) + S0[1] - n[1], 4);
}
// A door or a window: the jamb that is dragged moves, as far as the wall and its other openings let it
function _dwzOpen(g, w){
  const E = _dwE, z = g.z, d = E.d, u = dwUpm(d) || 1; _dwzBack(g); const o = z.o, oi = dwArchModel(d).O.get(o.id); if(!oi) return; const r = oi.r, sg = g.h.sg, fix = sg > 0 ? oi.s0 : oi.s1, L0 = (oi.s1 - oi.s0) / u, dt = (_dwaTof(r, w) - _dwaTof(r, g.w)) * sg / u, st = Math.max(0.05, _dwzStep() > 0.1 ? 0.1 : 0.05); let W = Math.min(20, Math.max(0.3, Math.round((L0 + dt) / st) * st));
  for(; W >= 0.3 - 1e-9; W -= st){ const at = fix + sg * W * u / 2, ok = dwAOpenFit(r, at, W * u, o.id); if(ok != null && Math.abs(ok - at) <= u * 0.0005){ o.wd = dwRound(W, 3); o.at = dwRound(at, 4); break; } }
  if(typeof _dwADimFollow === "function") _dwADimFollow(d, z.dh); dwEdRenderContent();
}
function dwRzEnd(g){ const E = _dwE; if(E){ E.rz = null; E.rzSaid = true; } if(g) g.z = null; }
// A tap on a square: the exact number
async function dwRzAsk(h){
  const E = _dwE, id = E && E.sel && E.sel.id; if(!E || typeof uiPrompt !== "function") return; const o = _dwSelObj(), T = _dwzT(); if(!o) return; let lb = "", v = 0, A = null;
  if(h.ax === "o"){ lb = "Width (m)"; v = Number(o.wd) || 0.9; } else if(h.ax === "an"){ lb = "Angle (\u00B0)"; v = dwRdRun(o).an; } else if(h.ax === "ra"){ lb = "Radius (m)"; v = dwRdRun(o).ra; }
  else if(h.ax === "xy"){ v = [T.A.x, T.A.y].map(q => dwRound(q.val() * (q.cm ? 100 : 1), 3)).join(" x "); lb = `${T.A.x.lb.replace(/ \(.*/, "")} \u00D7 ${T.A.y.lb}`; } else { A = T && T.A && T.A[h.ax]; if(!A) return; lb = A.lb; v = A.val() * (A.cm ? 100 : 1); }
  const r = await uiPrompt(lb, typeof v === "string" ? v : String(dwRound(v, 3)), {title:"Exact size", okText:"Set"}); if(r == null || _dwE !== E || !E.sel || E.sel.id !== id || !E.canEdit) return; const O = _dwSelObj(); if(!O) return;
  const nums = String(r).replace(/[\u0660-\u0669]/g, c => c.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, c => c.charCodeAt(0) - 0x6F0).replace(/\u066B/g, ".").replace(/(\d),(\d)/g, "$1.$2").match(/\d+(\.\d+)?/g); if(!nums) return toast("Type a number"); const n = nums.map(Number);
  dwRzSet(h, n[0], n[1]);
}
// Gives the size of a square a number, as if it had been dragged there
function dwRzSet(h, n, m){
  const E = _dwE, g = {h, w:[h.x, h.y]}; dwEdBegin(); dwRzStart(g); const z = g.z, o = z.o, d = E.d, u = dwUpm(d) || 1;
  if(h.ax === "o"){
    const oi = dwArchModel(d).O.get(o.id), W = n; if(oi && W > 0.1){ const at = h.sg > 0 ? oi.s0 + W * u / 2 : oi.s1 - W * u / 2, ok = dwAOpenFit(oi.r, at, W * u, o.id); if(ok == null) toast(`A ${dwFmtM(W)} m opening does not fit here`); else { o.wd = dwRound(W, 3); o.at = dwRound(ok, 4); } } _dwADimFollow(d, z.dh);
  } else if(h.ax === "an" || h.ax === "ra"){
    const R = dwRdRun(o), S0 = _dwrFr(o, d).to(R.at(0, 0)); o.p = o.p || {}; if(h.ax === "an") o.p.an = Math.min(180, Math.max(5, n)); else o.p.ra = Math.min(1000, Math.max(3, n)); const N = dwRdRun(o), q = _dwrFr(o, d).to(N.at(0, 0)); o.x = dwRound(Number(o.x) + S0[0] - q[0], 4); o.y = dwRound(Number(o.y) + S0[1] - q[1], 4); _dwzAfter(z, 1, h.ax);
  } else {
    const run = () => { [["x", n], ["y", h.ax === "xy" ? (m == null ? null : m) : n]].forEach(([ax, v]) => { const c = z.c && z.c[ax]; if(!c || v == null) return; const T = _dwzT(), A = T.A[ax], B = _dwzBase(T, ax, c.sg); if(A.cm) v = v / 100; if(A.cnt) _dwzApply(z, T, ax, B, 0, v); else _dwzApply(z, T, ax, B, v * (A.by || 1) + A.add); }); _dwzAfter(z, h.sg, h.ax); };
    if(typeof _dwsColWith === "function" && o.k === "pk_cp") _dwsColWith(o.id, true, run); else run();
  }
  dwRzEnd(g); dwEdChanged(); dwEdPanel();
}
// Said once in a sitting, the first time something with squares is chosen
function dwRzHint(){ const E = _dwE; if(!E || E.rzSaid || !E.canEdit || E.mode !== "select" || !E.sel) return; if(!dwRzHandles().length) return; E.rzSaid = true; dwEdHint("Drag a square to change its length or width; tap the square to type the number", 4500); }
if(typeof dwArchHandles === "function"){
  const _dwzArch = dwArchHandles;
  dwArchHandles = function(obj){ const H = _dwzArch(obj), E = _dwE, t = E.sel && E.sel.t; if(t !== "col" && t !== "fx" && t !== "open") return H; const r = dwRzRot(); H.forEach(h => { if(h.k === "arot" && r > 0){ const a = (Number(obj.a) || 0) * Math.PI / 180; h.x = h.cx + r * Math.cos(a); h.y = h.cy + r * Math.sin(a); } }); return H.concat(dwRzHandles()); };
}
if(typeof dwArchSelSVG === "function"){ const _dwzSel = dwArchSelSVG; dwArchSelSVG = function(obj){ const s = _dwzSel(obj), t = _dwE.sel && _dwE.sel.t; return t === "col" || t === "fx" || t === "open" ? s + dwRzTags() : s; }; }

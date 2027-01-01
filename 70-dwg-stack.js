// ═══════════════════════════════════════════════════════════════════════════
//  70-dwg-stack.js — the building as a whole (v345)
//
//  Everything here is read from the floors' own plans (69-dwg-building.js);
//  nothing is drawn twice. One change on a floor shows at once in:
//    · All floors   every plan on one sheet, at one scale, one over the other
//    · Section      the building cut through: slabs, stairs, lifts, light
//                   wells and shafts, ceilings, basement, devices at height
//    · Elevations   the four faces with doors, windows, balconies and roofs
//    · 3D           the floors standing on each other
//    · Riser        what each floor holds of every system, and the cables
//                   that go from floor to floor
//    · Quantities   one bill of quantities with a column for each floor
//  and in the exports: PDF set, DXF, Excel, pictures, 3D models.
//  Heights come from the floor-to-floor height of each floor, its slab and
//  the heights of its walls, doors and windows. Metres throughout.
// ═══════════════════════════════════════════════════════════════════════════
const DSK = {cut:"#3B4552", slab:"#525D6B", line:"#1A1A2E", soft:"#7E8A99", pale:"#F5F7FA", glass:"#CDE5F3", glassL:"#4F8DB8", earth:"#EDE5D6", earthL:"#9A8763", ceil:"#A06A00", room:"#5F6E82"};

// ── Intervals along a line ──────────────────────────────────────────────────
function _ivUnion(L){ const q = L.filter(v => v[1] - v[0] > 1e-6).sort((a, b) => a[0] - b[0]), o = []; q.forEach(v => { const l = o[o.length - 1]; if(l && v[0] <= l[1] + 1e-4) l[1] = Math.max(l[1], v[1]); else o.push([v[0], v[1]]); }); return o; }
function _ivSub(L, M){ let o = L.map(v => v.slice()); M.forEach(m => { const n = []; o.forEach(v => { if(m[1] <= v[0] || m[0] >= v[1]){ n.push(v); return; } if(m[0] > v[0] + 1e-6) n.push([v[0], m[0]]); if(m[1] < v[1] - 1e-6) n.push([m[1], v[1]]); }); o = n; }); return o; }
function _ivAnd(a, b, L){ const o = []; L.forEach(v => { const p = Math.max(a, v[0]), q = Math.min(b, v[1]); if(q - p > 1e-4) o.push([p, q]); }); return o; }

// ── Shared pieces of the floors ─────────────────────────────────────────────
// The outline of a floor: the outer faces of its outside walls, as polygons in
// the drawing's units.
function _dwOutl(m, more){
  const P = _dwaPlanar(more && more.length ? m.bnd.concat(more) : m.bnd, m.tol), min = m.tol * m.tol * 50, neg = P.faces.filter(f => f.area < -min), pos = P.faces.filter(f => f.area > min);
  return neg.filter(h => !pos.some(f => f.comp !== h.comp && _dwaInPoly(h.poly[0], h.poly[1], f.poly))).map(h => { const p = []; for(let i = h.poly.length - 2; i >= 0; i -= 2) p.push(h.poly[i], h.poly[i + 1]); return p; });
}
function dwBldOutline(d){
  const m = dwArchModel(d); if(m._outl) return m._outl;
  let L = [];
  try{ L = _dwOutl(m); if(m.free && m.free.length) L = _dwOutlShut(m, L); }catch(e){ console.warn("outline", e); }
  return (m._outl = L);
}
// v351: where the outside walls are broken (an entrance without its glass, a door that was not read) the outline ran in through the gap
// and round every room: the floor had a slab under its walls only, and an area of nearly nothing. Such gaps are bridged for the outline
// alone, the narrow ones first, and only as far as it takes for the rooms to lie inside. Walls that close need none of it.
function _dwOutlShut(m, L0){
  const u = m.u || 1, all = m.recs.reduce((s, r) => s + r.len, 0); if(!(all > 0)) return L0;
  // walls with the open air on both sides of them
  const bare = L => { let s = 0; m.recs.forEach(r => { [0.2, 0.5, 0.8].forEach(f => { const a = _dwaPt(r, r.len * f, r.L + 0.12 * u), b = _dwaPt(r, r.len * f, -r.R - 0.12 * u); if(!L.some(p => _dwaInPoly(a[0], a[1], p) || _dwaInPoly(b[0], b[1], p))) s += r.len / 3; }); }); return s; };
  const b0 = bare(L0); if(b0 < 0.05 * all) return L0;
  const E = m.free.map(e => ({e, x:(e.a[0] + e.b[0]) / 2, y:(e.a[1] + e.b[1]) / 2, d:e.d, r:e.r})), C = [], S = m.full;
  // straight on to the next wall
  E.forEach(q => {
    const T = []; S.forEach(p => { const P = p.poly; for(let i = 0, j = P.length - 2; i < P.length; j = i, i += 2){ const ex = P[i] - P[j], ey = P[i + 1] - P[j + 1], k = q.d[0] * ey - q.d[1] * ex; if(Math.abs(k) < 1e-9 * Math.hypot(ex, ey)) continue; const fx = P[j] - q.x, fy = P[j + 1] - q.y, a = (fx * ey - fy * ex) / k, b = (fx * q.d[1] - fy * q.d[0]) / k; if(b >= -0.001 && b <= 1.001 && a > 0.004 * u && a < 12 * u) T.push(a); } });
    T.sort((a, b) => a - b); const near = T[0], on = near < 0.45 * u ? T.find(v => v > near + 0.45 * u) : 0;                      // it ends at a corner: also past that corner
    [near, on].forEach(t => { if(!t) return; const z = t + 0.04 * u; C.push({l:t, s:[[q.e.a[0], q.e.a[1], q.e.a[0] + q.d[0] * z, q.e.a[1] + q.d[1] * z], [q.e.b[0], q.e.b[1], q.e.b[0] + q.d[0] * z, q.e.b[1] + q.d[1] * z]]}); });
  });
  // two ends that would meet at a corner; two ends close to each other
  for(let i = 0; i < E.length; i++) for(let j = i + 1; j < E.length; j++){
    const p = E[i], q = E[j], k = p.d[0] * q.d[1] - p.d[1] * q.d[0], fx = q.x - p.x, fy = q.y - p.y, D = Math.hypot(fx, fy); if(D > 14 * u) continue;
    if(Math.abs(k) > 0.4){ const a = (fx * q.d[1] - fy * q.d[0]) / k, b = (fx * p.d[1] - fy * p.d[0]) / k; if(a > -0.3 * u && b > -0.3 * u && a < 9 * u && b < 9 * u){ const X = p.x + p.d[0] * a, Y = p.y + p.d[1] * a; C.push({l:Math.max(a, b, D * 0.7), s:[[p.x, p.y, X, Y], [q.x, q.y, X, Y]]}); continue; } }
    if(D < 1.5 * u) C.push({l:D, s:[[p.x, p.y, q.x, q.y]]});
  }
  if(!C.length) return L0;
  C.sort((a, b) => a.l - b.l); let best = L0, bb = b0, n0 = 0;
  for(const lim of [0.35, 1.3, 2.7, 5, 8, 12]){
    const n = C.filter(c => c.l <= lim * u).length; if(n === n0) continue; n0 = n; const L = _dwOutl(m, [].concat(...C.slice(0, n).map(c => c.s))), b = bare(L); if(b < bb - (lim < 3 ? 0.005 : 0.04) * all){ best = L; bb = b; } if(bb < 0.005 * all) break;
  }
  return best === L0 ? L0 : best.map(p => _dwOutlClean(p, 0.02 * u)).filter(p => p.length > 5);
}
// without points on a straight line, and without spurs that run out and back
function _dwOutlClean(p, e){
  let P = []; for(let i = 0; i < p.length; i += 2) P.push([p[i], p[i + 1]]);
  for(let again = true, k = 0; again && k < 400; k++){ again = false; for(let i = 0; i < P.length && P.length > 3; i++){ const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]), ab = Math.hypot(b[0] - a[0], b[1] - a[1]); if(ab < e * 0.2 || l < e * 0.2 || Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / l < e * 0.1){ P.splice(i, 1); again = true; break; } } }
  return [].concat(...P);
}
// The rectangle of a stair, lift, shaft … as a polygon in drawing units.
function dwFxPoly(f, u){
  const K = DW_FX[f.k] || {}, w = (Number(f.w) > 0 ? Number(f.w) : K.w || 1) / 2 * u, h = (Number(f.dp) > 0 ? Number(f.dp) : K.dp || 1) / 2 * u, a = (Number(f.a) || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), x = Number(f.x) || 0, y = Number(f.y) || 0;
  return [[-w, -h], [w, -h], [w, h], [-w, h]].reduce((o, p) => (o.push(x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c), o), []);
}
function _dwPolyA(p){ let a = 0; for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return a / 2; }
// Spaces open to the sky: the terrace of a roof plan, light wells, a ramp outside.
function dwBldOpenFaces(d){
  const m = dwArchModel(d), key = JSON.stringify([(d.rooms || []).map(r => [r.x, r.y, r.nm]), (d.fx || []).filter(f => /^(well|ramp|shaft)$/.test(f.k)).map(f => [f.x, f.y]), !!(d.bld && d.bld.rf)]);
  if(m._opk === key) return m._open;
  const F = dwArchFaces(d), S = new Set(); m._opk = key; m._open = S;
  (d.fx || []).forEach(f => { if(f.k !== "well" && !(f.k === "ramp" && f.p && f.p.dn)) return; const q = F.find(g => _dwaInPoly(f.x, f.y, g.poly)); if(q) S.add(q); });
  if(d.bld && d.bld.rf){
    (d.fx || []).forEach(f => { if(f.k !== "shaft") return; const q = F.find(g => _dwaInPoly(f.x, f.y, g.poly)); if(q) S.add(q); });      // a shaft ends in a low kerb over the roof
    dwRoomInfo(d).forEach(q => { if(q.face && /roof(?! ?(lobby|room|plant|house|store))|terrace|deck|garden|\u0633\u0637\u062D/i.test(q.r.nm || "")) S.add(q.face); });
    if(![...S].some(q => !(d.fx || []).some(f => /^(well|shaft)$/.test(f.k) && _dwaInPoly(f.x, f.y, q.poly))) && F.length){ const big = F.slice().sort((a, b) => b.area - a.area)[0]; S.add(big); }
  }
  return S;
}
// Where a slab has a hole between floor `lo` and floor `up` above it:
// polygons in the building's metres.
function dwBldHoles(lo, up){
  const out = [], put = (d, f) => { const X = dwBldXf(d), p = dwFxPoly(f, X.u); for(let i = 0; i < p.length; i += 2){ p[i] = X.X(p[i]); p[i + 1] = X.Y(p[i + 1]); } out.push({p, k:f.k}); };
  const cen = (d, f) => { const X = dwBldXf(d); return [X.X(f.x), X.Y(f.y)]; };
  if(lo) (lo.fx || []).forEach(f => {
    if(f.k === "stair" || f.k === "stairU"){ if(up) put(lo, f); return; }                 // its flights come up through the slab
    if(!/^(lift|shaft|well)$/.test(f.k)) return;
    if(!up){ if(f.k === "well") put(lo, f); return; }
    const c = cen(lo, f); if((up.fx || []).some(g => (g.k === f.k || g.k === "void") && (p => Math.hypot(p[0] - c[0], p[1] - c[1]) < 1.2)(cen(up, g)))) put(lo, f);
  });
  if(up) (up.fx || []).forEach(f => { if(f.k === "void" || (lo && f.k === "ramp" && f.p && f.p.dn)) put(up, f); });
  return out;
}
// The floor right under F[k], when it is among the floors shown.
function _dwBUnder(F, z, k){ return k > 0 && Math.abs(z[k - 1] + dwBldHt(F[k - 1]) - z[k]) < 0.01 ? F[k - 1] : null; }
// The clear height of a floor: up to the slab above it.
function _dwSkTop(F, z, k){ const t = z[k] + dwBldHt(F[k]); return k < F.length - 1 && Math.abs(z[k + 1] - t) < 0.01 ? z[k + 1] - dwBldSlab(F[k + 1]) : t - dwBldSlab(F[k]); }
// How high a device hangs above its floor.
function dwBldItZ(it, d, clear){
  const K = dwKind(it.k) || {}, p = it.p || {};
  if(K.cam) return Math.min(clear, dwDgEndH(it, d));
  if(Number(p.mh) > 0) return Math.min(clear, Number(p.mh) / 1000);
  if(DW3_CEIL.has(it.k)){ const r = dwRoomOfPt(d, Number(it.x), Number(it.y)), R = r && r.cl ? dwhRoof(d, r) : null; return R && R.cl ? Math.min(clear, R.ch) : clear; }
  if(DW3_WALL[it.k] != null) return DW3_WALL[it.k];
  if(K.rack || K.panel || K.pole || DW3_FLOOR[it.k] != null) return 0;
  return Math.min(clear, dwDgEndH(it, d));
}
// The body of a rack, a cabinet or a board: width, depth, height in metres.
function _dwSkBody(it, d){
  const K = dwKind(it.k) || {}, p = it.p || {};
  // v370: an outdoor box and a wall cabinet hang where 3D hangs them: a 500 mm box was a cabinet of 2 m on the floor in the sections and elevations
  if(K.rack && dwEnZ(it)){ const Q = dwEnGeo(it), z = dwEnZ(it); return {w:Q.W / 1000, dp:Q.D / 1000, h:z[1] - z[0], z:z[0]}; }
  if(K.rack) return {w:(Number(p.w) || 600) / 1000, dp:(Number(p.d) || 1000) / 1000, h:Math.max(0.3, (Number(p.u) || 42) * 0.04445 + 0.12), z:Number(p.mh) > 0 ? Number(p.mh) / 1000 : 0};
  let S = null; try{ S = dwMdSize(it); }catch(e){}
  if(S && S.H && (K.panel || DW3_FLOOR[it.k] != null || S.H > 500)) return {w:(S.W || 600) / 1000, dp:(S.D || 400) / 1000, h:Math.min(6, S.H / 1000), z:Number(p.mh) > 0 ? Number(p.mh) / 1000 : 0};
  return null;
}

// ── A vertical plane ────────────────────────────────────────────────────────
// ax "x": the cut runs from left to right across the plan (seen from the
// front); "y": from the front to the back (seen from the right). rev: looked
// at from the other side. s runs along the picture, t away from the viewer.
function _dwSkAxis(ax, at, rev){
  const q = rev ? -1 : 1;
  return ax === "y" ? {ax, at, rev:!!rev, dir:[0, q], look:[-q, 0], s:(x, y) => q * y, t:(x, y) => q * (at - x), pt:s => [at, q * s]}
    : {ax:"x", at, rev:!!rev, dir:[q, 0], look:[0, q], s:(x, y) => q * x, t:(x, y) => q * (y - at), pt:s => [q * s, at]};
}
// Where the plane passes through a polygon (drawing units): pairs along s.
function _dwSkCut(p, X, A){
  const n = p.length / 2, xs = []; let s0 = A.s(X.X(p[2 * n - 2]), X.Y(p[2 * n - 1])), t0 = A.t(X.X(p[2 * n - 2]), X.Y(p[2 * n - 1]));
  for(let i = 0; i < n; i++){ const x = X.X(p[2 * i]), y = X.Y(p[2 * i + 1]), s = A.s(x, y), t = A.t(x, y); if((t0 < 0) !== (t < 0)) xs.push(s0 + (s - s0) * (-t0) / (t - t0)); s0 = s; t0 = t; }
  xs.sort((a, b) => a - b); const o = []; for(let i = 0; i + 1 < xs.length; i += 2) if(xs[i + 1] - xs[i] > 1e-4) o.push([xs[i], xs[i + 1]]);
  return o;
}
// The best places to cut: through a flight of the main stair along its run,
// and across the building where the most rooms are met.
function dwBldCutDef(F, ax){
  const box = dwBldBox(F); if(!box) return 0;
  const base = F.find(d => (Number(d.bld.i) || 0) === 0) || F[0], L = [];
  F.forEach(d => (d.fx || []).forEach(f => { if(f.k !== "stairU" && f.k !== "stair") return; const X = dwBldXf(d), a = (Number(f.a) || 0) * Math.PI / 180, U = [-Math.sin(a), Math.cos(a)], K = DW_FX[f.k], w = Number(f.w) > 0 ? Number(f.w) : K.w; if(Math.abs(ax === "x" ? U[0] : U[1]) < 0.9) return; let off = f.k === "stairU" ? w / 4 + 0.02 : 0; if(ax === "x" ? off * Math.sin(a) > 0 : off * Math.cos(a) < 0) off = -off; const x = X.X(f.x) + off * Math.cos(a), y = X.Y(f.y) + off * Math.sin(a); const v0 = ax === "x" ? y : x; [0, 0.25, -0.25, 0.45, -0.45].forEach(e => L.push({v:v0 + e, st:(d === base ? 3 : 1) - Math.abs(e) * 0.2})); }));
  const lo = ax === "x" ? box.y0 : box.x0, hi = ax === "x" ? box.y1 : box.x1, n = 24;
  for(let i = 1; i < n; i++) L.push({v:lo + (hi - lo) * i / n, st:0});
  (base.fx || []).forEach(f => { if(DW_VERT[f.k]) L.push({v:ax === "x" ? dwBldXf(base).Y(f.y) : dwBldXf(base).X(f.x), st:0}); });
  let best = null; const D = [base].concat(F.filter(d => d !== base && !d.bld.rf).slice(-1)).filter(d => dwUpm(d) && (d.walls || []).length);
  // v351: a stair outside, or in a corner that only one floor has, is no place to cut the building
  const O = D.map(d => [dwBldXf(d), dwBldOutline(d)]), len = v => { const A = _dwSkAxis(ax, v + 0.0007, false); return O.reduce((s, q) => s + q[1].reduce((t, p) => t + _dwSkCut(p, q[0], A).reduce((z, i) => z + i[1] - i[0], 0), 0), 0); }; let most = 0; L.forEach(q => { q.l = len(q.v); if(q.l > most) most = q.l; });
  L.forEach(q => {
    const A = _dwSkAxis(ax, q.v + 0.0007, false); let sc = q.st * 40 - (q.l < 0.4 * most ? 1000 : 0);
    D.forEach(d => { const X = dwBldXf(d); dwArchFaces(d).forEach(f => { if(_dwSkCut(f.poly, X, A).length) sc += 4; }); dwArchModel(d).pieces.forEach(p => _dwSkCut(p.poly, X, A).forEach(v => { if(v[1] - v[0] > 1.2) sc -= 25 * Math.min(4, v[1] - v[0]); })); (d.cols || []).forEach(c => { if(_dwSkCut(dwFxPoly({k:"", w:Number(c.w) || 0.4, dp:Number(c.dp) || Number(c.w) || 0.4, a:c.a, x:c.x, y:c.y}, X.u), X, A).length) sc -= 3; }); (d.fx || []).forEach(f => { if(DW_VERT[f.k] && _dwSkCut(dwFxPoly(f, X.u), X, A).length) sc += 5; }); });
    if(!best || sc > best.sc) best = {sc, v:q.v};
  });
  return dwRound(best ? best.v : (lo + hi) / 2, 3);
}

// ── The section ─────────────────────────────────────────────────────────────
function dwBldSection(F, S){
  const A = _dwSkAxis(S.ax, (Number(S.at) || 0) + 0.0007, S.rev), z = dwBldLevels(F), N = F.length, near = S.near == null ? 3 : Number(S.near) || 0;
  const D = {A, z, F, fl:[], slabs:[], roofs:[], top:0, s0:Infinity, s1:-Infinity};
  F.forEach((d, k) => {
    const clear = _dwSkTop(F, z, k) - z[k], fl = {d, k, z:z[k], clear, walls:[], opens:[], sp:[], cols:[], fx:[], beyond:[], items:[], outl:[], ceil:[]};
    D.fl.push(fl);
    if(!dwUpm(d)) return;
    const X = dwBldXf(d), u = X.u, m = dwArchModel(d), cut = p => _dwSkCut(p, X, A);
    fl.outl = _ivUnion([].concat(...dwBldOutline(d).map(cut)));
    fl.outl.forEach(v => { D.s0 = Math.min(D.s0, v[0]); D.s1 = Math.max(D.s1, v[1]); });
    const hw = r => { const h = Number(r.w.h) > 0 ? Number(r.w.h) : 3; return h < clear && clear - h < 0.65 ? clear : h; };      // a wall is built up to the slab
    m.pieces.forEach(p => cut(p.poly).forEach(v => fl.walls.push({a:v[0], b:v[1], h:hw(p.r), ty:p.r.ty})));
    m.O.forEach(oi => oi.slice.forEach(p => cut(p).forEach(v => { const o = oi.o, win = o.k === "win"; fl.opens.push({a:v[0], b:v[1], h:hw(oi.r), ty:oi.r.ty, win, ht:Number(o.ht) > 0 ? Number(o.ht) : win ? 1.2 : 2.1, sill:win ? (o.sill != null && Number(o.sill) >= 0 ? Number(o.sill) : 0.9) : 0}); })));
    const open = dwBldOpenFaces(d), rm = new Map(); dwRoomInfo(d).forEach(q => { if(q.face && !q.dup) rm.set(q.face, q.r); });
    dwArchFaces(d).forEach(fc => { let L = cut(fc.poly); fc.holes.forEach(h => { L = _ivSub(L, cut(h.poly)); }); L.forEach(v => { const r = rm.get(fc) || null; if(!r){ const c = A.pt((v[0] + v[1]) / 2), x = X.IX(c[0]), y = X.IY(c[1]); if(m.full.some(p => _dwaInPoly(x, y, p.poly))) return; } fl.sp.push({a:v[0], b:v[1], fc, r, open:open.has(fc)}); }); });
    // roofs and false ceilings of the rooms that are cut
    fl.sp.forEach(q => {
      const R = q.r && (q.r.rf || q.r.cl) ? dwhRoof(d, q.r) : null; if(!R) return;
      if(R.cl && R.ch < clear + 0.01) fl.ceil.push({a:q.a, b:q.b, h:R.ch, ty:R.cl});
      if(q.r.rf){ q.rf = R; if(R.steel){ const e = 0.001, P = [], n = 40, at = s => { const p = A.pt(s); return dwhRoofZ(d, X.IX(p[0]), X.IY(p[1])); }; for(let i = 0; i <= n; i++){ const s = q.a + e + (q.b - q.a - 2 * e) * i / n, v = at(s); if(v > 0) P.push(s, z[k] + v); } if(P.length >= 4) D.roofs.push({k, P, th:R.th + 0.15, eh:z[k] + R.eh, a:q.a, b:q.b, c:R.T.c}); } else D.slabs.push({a:q.a - R.wallT / 2, b:q.b + R.wallT / 2, z0:z[k] + R.eh, z1:z[k] + R.eh + R.th}); }
    });
    (d.cols || []).forEach(c => { const w = Number(c.w) || 0.4, dp = c.sh === "c" ? w : Number(c.dp) || w; cut(dwFxPoly({k:"", w, dp, a:c.a, x:c.x, y:c.y}, u)).forEach(v => fl.cols.push({a:v[0], b:v[1]})); });
    (d.fx || []).forEach(f => { if(!DW_VERT[f.k] && f.k !== "ramp" && f.k !== "balcony") return; cut(dwFxPoly(f, u)).forEach(v => fl.fx.push({a:v[0], b:v[1], f})); });
    // doors and windows seen behind the cut, in the rooms that are cut
    m.O.forEach(oi => {
      const r = oi.r; if(Math.abs(r.dir[0] * A.dir[0] + r.dir[1] * A.dir[1]) < 0.95) return;
      const c = _dwaPt(r, (oi.s0 + oi.s1) / 2, 0), tt = A.t(X.X(c[0]), X.Y(c[1])); if(tt < 0.05) return;
      const e = 0.08 * u, p1 = _dwaPt(r, (oi.s0 + oi.s1) / 2, r.L + e), p2 = _dwaPt(r, (oi.s0 + oi.s1) / 2, -r.R - e), p = A.t(X.X(p1[0]), X.Y(p1[1])) < A.t(X.X(p2[0]), X.Y(p2[1])) ? p1 : p2;
      const q0 = _dwaPt(r, oi.s0, 0), q1 = _dwaPt(r, oi.s1, 0), a = A.s(X.X(q0[0]), X.Y(q0[1])), b = A.s(X.X(q1[0]), X.Y(q1[1])), lo = Math.min(a, b), hi = Math.max(a, b);
      fl.sp.forEach(q => { if(!_dwaInPoly(p[0], p[1], q.fc.poly)) return; const x0 = Math.max(lo, q.a), x1 = Math.min(hi, q.b); if(x1 - x0 < 0.15) return; const o = oi.o, win = o.k === "win"; fl.beyond.push({a:x0, b:x1, win, ty:r.ty, ht:Number(o.ht) > 0 ? Number(o.ht) : win ? 1.2 : 2.1, sill:win ? (o.sill != null && Number(o.sill) >= 0 ? Number(o.sill) : 0.9) : 0, t:tt, dbl:o.st === "double" || o.st === "slide"}); });
    });
    if(S.dev !== false) (d.items || []).forEach(it => {
      const K = dwKind(it.k); if(!K || K.under || (S.sys && S.sys[dwSysOf(it)] === false)) return;
      const c = dwItemCenter(it, d), x = X.X(c[0]), y = X.Y(c[1]), tt = A.t(x, y), s = A.s(x, y); if(tt < -0.35 || tt > near) return;
      const q = fl.sp.find(q => s > q.a - 0.3 && s < q.b + 0.3 && _dwaInPoly(c[0], c[1], q.fc.poly)); if(!q && tt > 0.35) return;
      const B = _dwSkBody(it, d); let w = 0; if(B){ const a = (Number(it.a) || 0) * Math.PI / 180, l = Math.abs(Math.cos(a) * A.dir[0] + Math.sin(a) * A.dir[1]); w = K.rack ? B.dp * l + B.w * (1 - l) : B.w * l + B.dp * (1 - l); }
      fl.items.push({it, s, t:tt, z:dwBldItZ(it, d, clear), B, w});
    });
  });
  // the slabs: under every floor, and over what stands higher than the floor above it
  const hole = (lo, up, L) => { const H = dwBldHoles(lo, up).map(h => _dwSkCut(h.p, {X:x => x, Y:y => y}, A)); return _ivSub(L, [].concat(...H)); };
  for(let k = 0; k < N; k++){
    const st = dwBldSlab(F[k]), up = D.fl[k], lo = _dwBUnder(F, z, k) ? D.fl[k - 1] : null;
    if(k && !lo){ const q = D.fl[k - 1], t = z[k - 1] + dwBldHt(F[k - 1]); _ivUnion(q.outl.slice()).forEach(v => D.slabs.push({a:v[0], b:v[1], z0:t - st, z1:t, k:k - 1})); }        // a floor left out: the one under it is closed
    const own = lo ? [].concat(...lo.sp.filter(q => (q.r && q.r.rf) || q.open).map(q => [[q.a - 0.3, q.b + 0.3]])) : [], extra = lo ? _ivSub(_ivSub(lo.outl, up.outl), own) : [];
    const L = _ivUnion(up.outl.concat(extra)); up.fx.forEach(q => { if(q.f.k === "balcony") L.push([q.a, q.b]); });
    hole(lo && lo.d, F[k], _ivUnion(L)).forEach(v => D.slabs.push({a:v[0], b:v[1], z0:z[k] - (k ? st : Math.max(st, 0.3)), z1:z[k], k}));
  }
  const l = D.fl[N - 1], T = N ? z[N - 1] + dwBldHt(F[N - 1]) : 0;
  if(l){
    const st = dwBldSlab(l.d);
    if(l.d.bld.rf){ const cov = _ivUnion([].concat(...l.sp.filter(q => !q.open && !(q.r && q.r.rf)).map(q => [[q.a - 0.2, q.b + 0.2]]))); cov.forEach(v => D.slabs.push({a:v[0], b:v[1], z0:T - st, z1:T, k:N})); }
    else hole(l.d, null, _ivSub(l.outl, [].concat(...l.sp.filter(q => q.r && q.r.rf).map(q => [[q.a, q.b]])))).forEach(v => D.slabs.push({a:v[0], b:v[1], z0:T - st, z1:T, k:N}));
  }
  D.top = Math.max(0, ...D.slabs.map(q => q.z1), ...D.roofs.map(r => Math.max(...r.P.filter((_, i) => i % 2))), ...[].concat(...D.fl.map(f => f.walls.map(w => f.z + w.h))));
  D.bot = Math.min(0, ...D.slabs.map(q => q.z0));
  if(!isFinite(D.s0)){ const b = dwBldBox(F) || {x0:0, x1:10, y0:0, y1:10}; const p = A.s(b.x0, b.y0), q = A.s(b.x1, b.y1); D.s0 = Math.min(p, q); D.s1 = Math.max(p, q); }
  return D;
}
// A pen that draws in the picture's metres (s across, z up).
function _dwSkPen(P, xf){
  const mp = a => { const o = new Array(a.length); for(let i = 0; i < a.length; i += 2){ o[i] = xf.X(a[i]); o[i + 1] = xf.Y(a[i + 1]); } return o; };
  const G = {P, xf,
    poly(a, fi, st, lw, o){ P.style(Object.assign({fill:fi || null, stroke:st || null, lw:lw || 0.18}, o || {})); P.path([mp(a)], true); },
    line(a, st, lw, dash){ P.style({stroke:st || DSK.line, lw:lw || 0.18, dash:dash || null}); P.path([mp(a)], false); },
    segs(L, st, lw, dash){ if(!L.length) return; P.style({stroke:st || DSK.line, lw:lw || 0.13, dash:dash || null}); P.path(L.map(mp), false); },
    rect(a, b, c, d, ...r){ G.poly([a, c, b, c, b, d, a, d], ...r); },
    text(s, x, z, o){ P.text(s, xf.X(x), xf.Y(z), o); }};
  return G;
}
// Stairs in the cut. Heights in metres over the floor; H is the full rise.
function _dwSkStair(G, D, fl, q, H){
  const f = q.f, X = dwBldXf(fl.d), K = DW_FX[f.k], w = Number(f.w) > 0 ? Number(f.w) : K.w, dp = Number(f.dp) > 0 ? Number(f.dp) : K.dp, a = (Number(f.a) || 0) * Math.PI / 180, A = D.A, fl1 = f.fl ? -1 : 1;
  const U = [-Math.sin(a), Math.cos(a)], R = [Math.cos(a) * fl1, Math.sin(a) * fl1], cx = X.X(f.x), cy = X.Y(f.y), al = U[0] * A.dir[0] + U[1] * A.dir[1], sc = A.s(cx, cy), z0 = fl.z, p = f.p || {}, T = 0.17;
  const pl = A.pt(sc), lx = (pl[0] - cx) * R[0] + (pl[1] - cy) * R[1], hd = dp / 2, two = f.k === "stairU", ld = two ? Math.min(Math.max(0.6, (w - 0.1) / 2), dp * 0.45) : 0, run = dp - ld, fw = two ? Math.max(0.6, (w - 0.1) / 2) : w;
  const S = ly => sc + ly * al, n = Math.max(3, Math.round(Number(p.n) > 0 ? Number(p.n) / (two ? 2 : 1) : run / 0.28)), t0 = v => A.t(cx + v * R[0], cy + v * R[1]);
  if(Math.abs(al) > 0.7){
    // a flight from ly0 at height h0 to ly1 at height h1: steps above, a sloping soffit below
    const flight = (l0, l1, h0, h1, cut) => {
      const P = [], N = n, dl = (l1 - l0) / N, dh = (h1 - h0) / N; for(let i = 0; i < N; i++) P.push(S(l0 + dl * i), z0 + h0 + dh * i, S(l0 + dl * i), z0 + h0 + dh * (i + 1)); P.push(S(l1), z0 + h1);
      const so = P.concat([S(l1), z0 + h1 - T * 1.35, S(l0 + dl * 0.6), z0 + Math.max(0, h0 - T * 0.2)]);
      G.poly(so, cut ? DSK.slab : "#E9ECF0", cut ? DSK.line : DSK.soft, cut ? 0.3 : 0.15);
      const top = 0.95, ra = [S(l0), z0 + h0 + top, S(l1), z0 + h1 + top], b = []; for(let i = 0; i <= N; i += 2) b.push([S(l0 + dl * i), z0 + h0 + dh * Math.min(N, i + (i < N ? 1 : 0)), S(l0 + dl * i), z0 + h0 + dh * i + top]);
      G.segs([ra].concat(b), cut ? DSK.line : DSK.soft, cut ? 0.18 : 0.12);
    };
    if(!two) return flight(-hd, hd, 0, H, true);
    const m = H / 2, c1 = lx < 0, far1 = t0(-w / 4) > t0(w / 4), F1 = cut => flight(-hd, hd - ld, 0, m, cut), F2 = cut => flight(hd - ld, -hd, m, H, cut);
    if(c1){ if(!far1) F2(false); G.poly([S(hd - ld), z0 + m - T, S(hd), z0 + m - T, S(hd), z0 + m, S(hd - ld), z0 + m], DSK.slab, DSK.line, 0.3); F1(true); }
    else { if(far1) F1(false); G.poly([S(hd - ld), z0 + m - T, S(hd), z0 + m - T, S(hd), z0 + m, S(hd - ld), z0 + m], DSK.slab, DSK.line, 0.3); F2(true); }
    return;
  }
  // cut across the flights
  const ly = (pl[0] - cx) * U[0] + (pl[1] - cy) * U[1], ar = R[0] * A.dir[0] + R[1] * A.dir[1], Sx = v => sc + v * ar, up = U[0] * A.look[0] + U[1] * A.look[1] > 0, m = two ? H / 2 : H;
  const box = (v0, v1, h) => G.rect(Sx(v0), Sx(v1), z0 + h - T, z0 + h, DSK.slab, DSK.line, 0.25), risers = (v0, v1, h0, h1) => { const L = [], dh = m / n; for(let h = Math.ceil(Math.min(h0, h1) / dh) * dh; h <= Math.max(h0, h1) + 1e-6; h += dh) L.push([Sx(v0), z0 + h, Sx(v1), z0 + h]); G.rect(Sx(v0), Sx(v1), z0 + Math.min(h0, h1), z0 + Math.max(h0, h1), "#EEF0F3", DSK.soft, 0.12); G.segs(L, DSK.soft, 0.1); };
  const g = Math.max(0, Math.min(1, (ly + hd) / run));
  if(!two){ const h = H * g; if(up) risers(-hd * 0 - w / 2, w / 2, h, H); box(-w / 2, w / 2, h); return; }
  if(ly > hd - ld){ box(-w / 2, w / 2, m); return; }
  const h1 = m * g, h2 = H - m * g; if(up) risers(-w / 2, -w / 2 + fw, h1, m); else risers(w / 2 - fw, w / 2, h2, H);
  if(up) G.rect(Sx(-w / 2), Sx(w / 2), z0 + m - T, z0 + m, "#E9ECF0", DSK.soft, 0.15);
  box(-w / 2, -w / 2 + fw, h1); box(w / 2 - fw, w / 2, h2);
}
// The level mark at the side of a picture: ▽ +4.20 Name
function _dwSkLevel(G, s, z, nm, f, al){
  const X = G.xf.X(s), Y = G.xf.Y(z), P = G.P, r = 1.5 * f, d = al === "l" ? -1 : 1;
  P.style({stroke:DSK.line, lw:0.18}); P.path([[X - 4 * f * d, Y, X + 13 * f * d, Y]], false);
  P.style({stroke:DSK.line, fill:"#FFFFFF", lw:0.18}); P.path([[X, Y, X - r, Y + r * 1.4, X + r, Y + r * 1.4]], true);
  P.text(dwLvTxt(z), X + 2.6 * f * d, Y + 0.8 * f, {size:2.3 * f, bold:true, al:d > 0 ? "l" : "r", color:DSK.line});
  if(nm) P.text(nm, X + 2.6 * f * d, Y - 3 * f, {size:1.9 * f, al:d > 0 ? "l" : "r", color:DW_MUTE});
}
// A chain of floor heights at the left of a picture.
function _dwSkHeights(G, s, Z, f){
  const P = G.P, X = G.xf.X(s), L = Z.slice().sort((a, b) => a - b);
  P.style({stroke:DSK.soft, lw:0.15}); P.path([[X, G.xf.Y(L[0]), X, G.xf.Y(L[L.length - 1])]], false);
  L.forEach((z, i) => {
    const Y = G.xf.Y(z); P.style({stroke:DSK.line, lw:0.3}); P.path([[X - 1 * f, Y - 1 * f, X + 1 * f, Y + 1 * f]], false); P.style({stroke:DSK.soft, lw:0.12}); P.path([[X - 2 * f, Y, X + 4 * f, Y]], false);
    if(i){ const y0 = G.xf.Y(L[i - 1]); if(Y - y0 > 4.5 * f) P.text((z - L[i - 1]).toFixed(2), X - 1.1 * f, (Y + y0) / 2, {size:2 * f, al:"c", va:"b", rot:90, color:DSK.line}); }
  });
}
// The ground: earth on both sides down to the lowest slab.
function _dwSkGround(G, s0, s1, a, b, bot, f){
  const g = -0.15, lo = bot - 0.55, side = (p, q) => { if(q - p < 0.05) return; G.rect(p, q, lo, g, DSK.earth, null); };
  side(s0, a); side(b, s1); G.rect(a, b, lo, bot, DSK.earth, null);
  const L = [], k = 1 / G.xf.k, step = 3.2 * k, h = 2 * k, hatch = (p, q, z) => { for(let s = p + step * 0.4; s < q - h * 0.6; s += step) L.push([s, z, s + h, z - h], [s + step * 0.3, z, s + step * 0.3 + h * 0.6, z - h * 0.6]); };
  hatch(s0, a, g); hatch(b, s1, g); hatch(a, b, bot);
  G.segs(L, DSK.earthL, 0.13); G.line([s0, g, a, g], DSK.line, 0.6); G.line([b, g, s1, g], DSK.line, 0.6);
}
// Grid bubbles under a picture, where the grid lines cross it.
function _dwSkGrid(G, F, A, z0, z1, f){
  const d = F.find(q => (Number(q.bld.i) || 0) === 0 && (q.grids || []).length) || F.find(q => (q.grids || []).length); if(!d) return;
  const X = dwBldXf(d), R = 3 * f, P = G.P; let last = -Infinity;
  (d.grids || []).map(g => { if(!g.a || !g.b) return null; const s = [A.s(X.X(g.a[0]), X.Y(g.a[1])), A.s(X.X(g.b[0]), X.Y(g.b[1]))]; return Math.abs(s[0] - s[1]) < 0.02 ? {s:s[0], lb:g.lb} : null; }).filter(Boolean).sort((a, b) => a.s - b.s).forEach(q => {
    const x = G.xf.X(q.s), y = G.xf.Y(z0); P.style({stroke:DSK.soft, lw:0.12, dash:[3, 0.8, 0.6, 0.8]}); P.path([[x, y, x, G.xf.Y(z1)]], false);
    if(x - last < 2.1 * R) return; last = x;
    P.style({stroke:DSK.line, fill:"#FFFFFF", lw:0.2}); P.circle(x, y - R, R); P.text(String(q.lb || ""), x, y - R, {size:2.4 * f, bold:true, al:"c", va:"m", color:DSK.line});
  });
}
// Paints a section. o: {names, tags, f}
function dwBldSecPaint(P, D, xf, o){
  const G = _dwSkPen(P, xf), f = o.f || 1, F = D.F, z = D.z, N = F.length, mg = o.mg || 5, sL = D.s0 - mg * 0.55, sR = D.s1 + mg * 0.55, k1 = 1 / xf.k;
  const lowW = (() => { const q = D.fl[0]; return q && q.outl.length ? [q.outl[0][0], q.outl[q.outl.length - 1][1]] : [D.s0, D.s1]; })();
  if(o.grid !== false) _dwSkGrid(G, F, D.A, D.bot - 0.55 - 1.5 * f * k1, D.top + 0.6, f);
  _dwSkGround(G, sL, sR, lowW[0], lowW[1], D.bot, f);
  // rooms behind the cut
  D.fl.forEach(fl => {
    fl.sp.forEach(q => { if(q.open) return; const h = q.rf && q.rf.steel ? q.rf.eh : fl.clear; G.rect(q.a, q.b, fl.z, fl.z + h, (q.r && q.r.c) || DSK.pale, null, 0, {op:q.r && q.r.c ? 0.55 : 1}); });
    D.roofs.filter(r => r.k === fl.k).forEach(r => { const p = [r.a, r.eh].concat(r.P, [r.b, r.eh]); G.poly(p, "#F2F5F8", null); });
    fl.beyond.sort((a, b) => b.t - a.t).forEach(b => {
      if(b.win){ G.rect(b.a, b.b, fl.z + b.sill, fl.z + b.sill + b.ht, DSK.glass, DSK.soft, 0.13); if(b.b - b.a > 1) G.line([(b.a + b.b) / 2, fl.z + b.sill, (b.a + b.b) / 2, fl.z + b.sill + b.ht], DSK.soft, 0.1); }
      else { G.rect(b.a, b.b, fl.z, fl.z + b.ht, b.ty === "glass" ? DSK.glass : "#E6D9C6", DSK.soft, 0.13); if(b.dbl) G.line([(b.a + b.b) / 2, fl.z, (b.a + b.b) / 2, fl.z + b.ht], DSK.soft, 0.1); }
    });
    // shafts, wells and voids: open from floor to floor
    fl.fx.forEach(q => {
      const K = q.f.k; if(!/^(shaft|well|void|lift)$/.test(K)) return;
      const zt = fl.k < N - 1 ? z[fl.k + 1] : fl.z + (fl.d.bld.rf && K !== "lift" ? 1.1 : fl.clear), zb = K === "void" ? fl.z - 0.001 : fl.z; if(K !== "lift") G.rect(q.a, q.b, zb, zt, K === "well" ? "#E8F3FB" : "#FFFFFF", null); else G.rect(q.a, q.b, zb, zt, "#F3F4F6", null);
      G.segs([[q.a, zb, q.b, zt], [q.a, zt, q.b, zb]], K === "well" ? DSK.glassL : DSK.soft, 0.12, [2.2, 1.2]);
    });
    fl.ceil.forEach(q => { G.line([q.a, fl.z + q.h, q.b, fl.z + q.h], DSK.ceil, 0.25, q.ty === "tile" ? [1.8, 0.7] : null); if(q.b - q.a > 1.2){ const L = []; for(let s = q.a + 0.6; s < q.b - 0.2; s += 1.2) L.push([s, fl.z + q.h, s, fl.z + fl.clear]); G.segs(L, "#D6B77A", 0.08); } });
  });
  // what is cut
  D.fl.forEach(fl => {
    const H = fl.k < N - 1 ? z[fl.k + 1] - fl.z : 0;
    fl.fx.forEach(q => { const K = q.f.k;
      if((K === "stair" || K === "stairU") && H > 0) _dwSkStair(G, D, fl, q, H);
      else if(K === "ramp") _dwSkRamp(G, D, fl, q);
      else if(K === "balcony"){ G.rect(q.a, q.b, fl.z - 0.15, fl.z, DSK.slab, DSK.line, 0.25); const e = Math.abs(q.a - D.s0) < 1.2 || q.a < fl.outl[0][0] - 0.05 ? q.a : q.b; G.line([e, fl.z, e, fl.z + 1.05], DSK.line, 0.3); G.line([q.a, fl.z + 1.05, q.b, fl.z + 1.05], DSK.soft, 0.15); }
      else if(K === "lift" && ((Number(fl.d.bld.i) || 0) === 0 || (fl.k === 0 && (Number(fl.d.bld.i) || 0) > 0))){ const e = Math.min(0.22, (q.b - q.a) * 0.14); G.rect(q.a + e, q.b - e, fl.z, fl.z + 2.3, "#D5DBE3", DSK.line, 0.25); G.line([(q.a + q.b) / 2, fl.z + 2.3, (q.a + q.b) / 2, fl.z + fl.clear], DSK.line, 0.15); if((q.b - q.a) * xf.k > 7 * f) G.text("LIFT", (q.a + q.b) / 2, fl.z + 1.15, {size:Math.min(2 * f, (q.b - q.a) * xf.k / 3.4), al:"c", va:"m", bold:true, color:DSK.room}); }
    });
    fl.cols.forEach(q => G.rect(q.a, q.b, fl.z, fl.z + fl.clear, DSK.slab, DSK.line, 0.25));
    fl.walls.forEach(w => { const gl = w.ty === "glass"; G.rect(w.a, w.b, fl.z, fl.z + w.h, gl ? DSK.glass : w.ty === "sand" || w.ty === "steel" ? "#B9C2CB" : DSK.cut, gl ? DSK.glassL : DSK.line, 0.25); });
    fl.opens.forEach(w => {
      const c = w.ty === "glass" ? DSK.glass : w.ty === "sand" || w.ty === "steel" ? "#B9C2CB" : DSK.cut, l = w.ty === "glass" ? DSK.glassL : DSK.line, t = Math.min(w.h, w.sill + w.ht);
      if(w.win && w.sill > 0.02) G.rect(w.a, w.b, fl.z, fl.z + Math.min(w.sill, w.h), c, l, 0.25);
      if(w.h - t > 0.02) G.rect(w.a, w.b, fl.z + t, fl.z + w.h, c, l, 0.25);
      if(w.win){ const m = (w.a + w.b) / 2, e = Math.min(0.03, (w.b - w.a) / 6); G.rect(m - e, m + e, fl.z + w.sill, fl.z + t, DSK.glass, DSK.glassL, 0.2); } else G.segs([[w.a, fl.z, w.a, fl.z + t], [w.b, fl.z, w.b, fl.z + t]], DSK.soft, 0.12);
    });
  });
  D.slabs.forEach(q => G.rect(q.a, q.b, q.z0, q.z1, DSK.slab, DSK.line, 0.25));
  D.roofs.forEach(r => { const lo = []; for(let i = r.P.length - 2; i >= 0; i -= 2) lo.push(r.P[i], r.P[i + 1] - r.th); G.poly(r.P.concat(lo), r.c || "#C7CED6", DSK.line, 0.3); });
  // devices, then the names on top
  if(o.dev !== false) D.fl.forEach(fl => fl.items.sort((a, b) => b.t - a.t).forEach(q => _dwSkItem(G, fl, q, f, o)));
  if(o.names !== false) D.fl.forEach(fl => fl.sp.forEach(q => {
    const s = q.r ? String(q.r.nm || "") : ""; if(!s) return;
    const w = (q.b - q.a) * xf.k * 0.94, e = Math.max(1, dwTextEm(s, true)), sz = Math.min(2.5 * f, w / e), h = fl.clear * xf.k, zc = q.open && fl.d.bld.rf && q.b - q.a < 6 ? fl.z + 0.55 : q.open ? fl.z + 1.6 : fl.z + Math.min(fl.clear, 3) * 0.5;
    if(sz >= 1.25 * f) G.text(s, (q.a + q.b) / 2, zc, {size:sz, bold:true, al:"c", va:"m", color:DSK.line, halo:true});
    else if(h > w){ const s2 = Math.min(2.2 * f, w * 0.8, h * 0.8 / e); if(s2 >= 1.05 * f) G.text(s, (q.a + q.b) / 2, fl.z + fl.clear * 0.5, {size:s2, bold:true, al:"c", va:"m", rot:90, color:DSK.line, halo:true}); }
  }));
  // levels at the right, heights at the left
  const Z = z.slice(); const T = N ? z[N - 1] + dwBldHt(F[N - 1]) : 0; if(!(F[N - 1] && F[N - 1].bld.rf)) Z.push(T);
  F.forEach((d, k) => _dwSkLevel(G, D.s1 + mg * 0.62, z[k], _dwBShort(d), f)); if(Z.length > N) _dwSkLevel(G, D.s1 + mg * 0.62, T, "Top of the roof slab", f);
  if(o.dims !== false) _dwSkHeights(G, D.s0 - mg * 0.72, Z, f);
}
function _dwSkRamp(G, D, fl, q){
  const f = q.f, p = f.p || {}, X = dwBldXf(fl.d), K = DW_FX.ramp, dp = Number(f.dp) > 0 ? Number(f.dp) : K.dp, a = (Number(f.a) || 0) * Math.PI / 180, U = [-Math.sin(a), Math.cos(a)], A = D.A, al = U[0] * A.dir[0] + U[1] * A.dir[1], sc = A.s(X.X(f.x), X.Y(f.y)), rf = p.af && typeof dwAfFxZone === "function" ? dwAfFxZone(f, fl.d) : null, rise = rf ? dwAfHt(rf) : Number(p.rise) > 0 ? Number(p.rise) : 0.5, T = 0.2;      // v378: one that leads onto a raised floor rises as high as that floor
 
  if(p.dn) return;                                                      // drawn from the floor it leads to
  if(Math.abs(al) > 0.7){ const s0 = sc - dp / 2 * al, s1 = sc + dp / 2 * al; G.poly([s0, fl.z, s1, fl.z + rise, s1, fl.z + rise - T, s0 + (s1 - s0) * 0.06, fl.z], DSK.slab, DSK.line, 0.25); }
  else { const pl = A.pt(sc), ly = (pl[0] - X.X(f.x)) * U[0] + (pl[1] - X.Y(f.y)) * U[1], h = rise * Math.max(0, Math.min(1, (ly + dp / 2) / dp)); G.rect(q.a, q.b, fl.z + Math.max(0, h - T), fl.z + Math.max(0.03, h), DSK.slab, DSK.line, 0.25); }
}
// One device in a section or on a face: its own symbol at its height.
function _dwSkItem(G, fl, q, f, o){
  const it = q.it, K = dwKind(it.k), c = DW_SYS[dwSysOf(it)].c, x = G.xf.X(q.s);
  if(q.B && q.w > 0){
    const z = fl.z + (q.B.z || 0); G.rect(q.s - q.w / 2, q.s + q.w / 2, z, z + q.B.h, dwHexMix(c, 0.8), c, 0.3);
    const w = q.w * G.xf.k, h = q.B.h * G.xf.k, t = String(it.tag || K.lb), sz = Math.min(1.9 * f, h * 0.9 / Math.max(1, dwTextEm(t, true)), w * 0.75); if(sz > 0.8 * f) G.text(t, q.s, z + q.B.h / 2, {size:sz, rot:90, al:"c", va:"m", bold:true, color:c});
    return;
  }
  const R = 1.55 * f, y = G.xf.Y(fl.z + q.z), top = q.z > 1.9;
  let pr = []; try{ pr = dwItemPrims({k:it.k, x, y:top ? y - R : y + R * 0.2, a:0, p:{}}, {upm:1, scale:1000, sym:K.door ? R * 2 / 1.9 : R * 2, txt:1, items:[]}, {label:false}); }catch(e){}
  dwPaintPrims(G.P, pr, {k:1, X:v => v, Y:v => v});
  if(o.tags && it.tag) G.P.text(it.tag, x, top ? y - 2.3 * R : y + 1.5 * R, {size:1.5 * f, al:"c", va:top ? "t" : "b", color:c, halo:true});
}

// ── The elevations ──────────────────────────────────────────────────────────
const DW_FACES = {front:{lb:"Front elevation", look:[0, 1]}, right:{lb:"Right side elevation", look:[-1, 0]}, back:{lb:"Back elevation", look:[0, -1]}, left:{lb:"Left side elevation", look:[1, 0]}};
function dwBldFace(F, side){
  const V = DW_FACES[side] || DW_FACES.front, L = V.look, R = [L[1], -L[0]], A = {s:(x, y) => x * R[0] + y * R[1], t:(x, y) => x * L[0] + y * L[1], dir:R, look:L}, z = dwBldLevels(F), N = F.length, Q = [];
  const D = {A, z, F, Q, s0:Infinity, s1:-Infinity, top:0, lb:V.lb};
  const put = (t, fn) => Q.push({t, fn, n:Q.length});
  F.forEach((d, k) => {
    if((Number(d.bld.i) || 0) < 0 || !dwUpm(d)) return;
    const X = dwBldXf(d), u = X.u, m = dwArchModel(d), open = dwBldOpenFaces(d), Fc = dwArchFaces(d), top = z[k] + dwBldHt(d), zk = z[k], eps = 0.06 * u;
    const inside = p => m.full.some(q => _dwaInPoly(p[0], p[1], q.poly)) ? 2 : Fc.some(f => !open.has(f) && _dwaInPoly(p[0], p[1], f.poly) && !f.holes.some(h => _dwaInPoly(p[0], p[1], h.poly))) ? 1 : 0;
    m.recs.forEach(r => {
      for(const sd of [1, -1]){
        const n = [r.nrm[0] * sd, r.nrm[1] * sd]; if(n[0] * L[0] + n[1] * L[1] > -0.3) continue;       // turned away from the viewer
        let o = 0, c = 0; for(const t of [0.2, 0.5, 0.8]){ const v = inside(_dwaPt(r, r.len * t, sd > 0 ? r.L + eps : -r.R - eps)); if(v === 2) continue; c++; if(!v) o++; } if(!c || o * 2 <= c) continue;
        const ta = Number.isFinite(r.ta) ? r.ta : 0, tb = Number.isFinite(r.tb) ? r.tb : r.len, f = sd > 0 ? r.L : -r.R, p = _dwaPt(r, ta, f), q = _dwaPt(r, tb, f), a = A.s(X.X(p[0]), X.Y(p[1])), b = A.s(X.X(q[0]), X.Y(q[1])), t = A.t(X.X((p[0] + q[0]) / 2), X.Y((p[1] + q[1]) / 2)), lo = Math.min(a, b), hi = Math.max(a, b); if(hi - lo < 0.02) continue;
        const h = Number(r.w.h) > 0 ? Number(r.w.h) : 3, zt = d.bld.rf || h > top - zk || h < top - zk - 1.2 ? zk + h : top, ops = [];
        m.O.forEach(oi => { if(oi.r !== r) return; const g = v => { const w = _dwaPt(r, v, f); return A.s(X.X(w[0]), X.Y(w[1])); }, x0 = g(oi.s0), x1 = g(oi.s1), w = oi.o.k === "win"; ops.push({a:Math.min(x0, x1), b:Math.max(x0, x1), win:w, o:oi.o, ht:Number(oi.o.ht) > 0 ? Number(oi.o.ht) : w ? 1.2 : 2.1, sill:w ? (oi.o.sill != null && Number(oi.o.sill) >= 0 ? Number(oi.o.sill) : 0.9) : 0}); });
        D.s0 = Math.min(D.s0, lo); D.s1 = Math.max(D.s1, hi); D.top = Math.max(D.top, zt);
        put(t, G => _dwSkWall(G, lo, hi, zk, zt, r, d, ops, h));
      }
    });
    (d.fx || []).forEach(f => {
      if(f.k !== "balcony") return;
      const p = dwFxPoly(f, u), S = [], T = []; for(let i = 0; i < p.length; i += 2){ S.push(A.s(X.X(p[i]), X.Y(p[i + 1]))); T.push(A.t(X.X(p[i]), X.Y(p[i + 1]))); }
      const a = Math.min(...S), b = Math.max(...S); D.s0 = Math.min(D.s0, a); D.s1 = Math.max(D.s1, b);
      put(Math.min(...T) - 0.01, G => { G.rect(a, b, zk, zk + 1.05, "#FFFFFF", null, 0, {op:0.35}); const B = []; const n = Math.max(2, Math.min(60, Math.round((b - a) / 0.14))); for(let i = 0; i <= n; i++) B.push([a + (b - a) * i / n, zk, a + (b - a) * i / n, zk + 1.05]); G.segs(B, DSK.soft, 0.08); G.line([a, zk + 1.05, b, zk + 1.05], DSK.line, 0.3); G.rect(a, b, zk - 0.15, zk, "#C9CED4", DSK.line, 0.2); });
    });
    // steel roofs: their slopes and gable ends
    (d.rooms || []).forEach(r => { if(!r.rf) return; const Rf = dwhRoof(d, r); if(!Rf || !Rf.steel || !Rf.rc) return; _dwSkRoofQ(D, put, Rf, X, zk); });
    // cameras and other devices on the outside
    (d.items || []).forEach(it => {
      const K = dwKind(it.k); if(!K || K.under || K.rack || K.pole) return;
      const c = dwItemCenter(it, d); if(inside(c) === 1) return;
      const best = m.recs.map(r => { const t = _dwaTof(r, c); if(t < -0.6 * u || t > r.len + 0.6 * u) return null; const v = (c[0] - r.w.a[0]) * r.nrm[0] + (c[1] - r.w.a[1]) * r.nrm[1], e = v > 0 ? v - r.L : -v - r.R; return {e:Math.max(0, e), n:v > 0 ? r.nrm : [-r.nrm[0], -r.nrm[1]]}; }).filter(Boolean).sort((p, q) => p.e - q.e)[0];
      if(!best || best.e > 0.8 * u || best.n[0] * L[0] + best.n[1] * L[1] > -0.3) return;
      const s = A.s(X.X(c[0]), X.Y(c[1])), t = A.t(X.X(c[0]), X.Y(c[1])); put(t - 0.5, (G, o) => { if(o.dev === false || (o.sys && o.sys[dwSysOf(it)] === false)) return; _dwSkItem(G, {z:zk}, {it, s, z:dwBldItZ(it, d, top - zk), B:null, w:0}, o.f || 1, o); });
    });
  });
  // v348: what was drawn round the building on its ground floor, as light outlines
  if(typeof dwOutFace === "function") F.forEach((d, k) => { if((Number(d.bld.i) || 0) === 0 && dwUpm(d)) dwOutFace(d, dwBldXf(d), A, z[k], put, D); });
  if(!isFinite(D.s0)){ const b = dwBldBox(F) || {x0:0, y0:0, x1:10, y1:10}, p = A.s(b.x0, b.y0), q = A.s(b.x1, b.y1); D.s0 = Math.min(p, q); D.s1 = Math.max(p, q); D.top = Math.max(3, ...z); }
  Q.sort((a, b) => b.t - a.t || a.n - b.n);
  return D;
}
function _dwSkRoofQ(D, put, R, X, zk){
  const A = D.A, rc = R.rc, c = Math.cos(rc.ang), s = Math.sin(rc.ang), a = R.W / 2, l = R.L / 2, ov = R.ov, purD = R.frames ? 0.2 : 0.06, rafD = R.frames ? Math.max(0.3, Math.min(0.75, R.W / 40)) : 0, z0 = R.eh + purD + rafD * 0.5, g = R.sh === "gable", zr = t => zk + (g ? z0 + (a - Math.abs(t)) * R.tan : z0 + (t + a) * R.tan) + R.th;
  const pt = (x, y, z) => { const px = rc.cx + x * c - y * s + X.ox, py = rc.cy + x * s + y * c + X.oy; return [A.s(px, py), z, A.t(px, py)]; };
  const add = (P, fi) => { const p = P.map(q => pt(...q)), t = Math.min(...p.map(q => q[2])); let ar = 0; for(let i = 0, j = p.length - 1; i < p.length; j = i++) ar += p[j][0] * p[i][1] - p[i][0] * p[j][1]; p.forEach(q => { D.s0 = Math.min(D.s0, q[0]); D.s1 = Math.max(D.s1, q[0]); D.top = Math.max(D.top, q[1]); }); if(Math.abs(ar) < 0.02) return; put(t + 0.001, G => G.poly(p.reduce((o, q) => (o.push(q[0], q[1]), o), []), fi, DSK.line, 0.25)); };
  const e = R.eh + zk, wall = (typeof dwWallCol === "function" && R.wallTy ? (DW_WALL[R.wallTy] || {}).c3 : "") || "#E4E6E3", b = a + ov, L = l + ov;
  if(g){ add([[-L, -b, zr(-b)], [L, -b, zr(-b)], [L, 0, zr(0)], [-L, 0, zr(0)]], R.T.c); add([[-L, b, zr(b)], [L, b, zr(b)], [L, 0, zr(0)], [-L, 0, zr(0)]], R.T.c); [-l, l].forEach(x => add([[x, -a, e], [x, a, e], [x, a, zr(a)], [x, 0, zr(0)], [x, -a, zr(-a)]], wall)); [-a, a].forEach(y => add([[-l, y, e], [l, y, e], [l, y, zr(y)], [-l, y, zr(y)]], wall)); }
  else { add([[-L, -b, zr(-b)], [L, -b, zr(-b)], [L, b, zr(b)], [-L, b, zr(b)]], R.T.c); [-l, l].forEach(x => add([[x, -a, e], [x, a, e], [x, a, zr(a)], [x, -a, zr(-a)]], wall)); add([[-l, a, e], [l, a, e], [l, a, zr(a)], [-l, a, zr(a)]], wall); }
}
function _dwSkWall(G, a, b, z0, z1, r, d, ops, h){
  const c = (typeof dwWallCol === "function" && dwWallCol(r.w, d)) || (DW_WALL[r.ty] || DW_WALL.ext).c3 || "#EDE7DC", gl = r.ty === "glass", k = G.xf.k;
  G.rect(a, b, z0, z1, gl ? DSK.glass : dwHexMix(c, 0.25), DSK.line, 0.25);
  if(r.ty === "steel" || r.ty === "sand"){ const L = [], st = r.ty === "steel" ? 0.5 : 1; if(st * k > 0.8) for(let s = a + st; s < b - 0.05; s += st) L.push([s, z0, s, z1]); G.segs(L, DSK.soft, 0.07); }
  if(gl){                                                               // aluminium frames: mullions, a transom over the doors, the slab edge
    const n = Math.max(1, Math.ceil((b - a) / 1.2 - 1e-6)), L = [], zt = Math.min(z1, z0 + h); for(let i = 1; i < n; i++) L.push([a + (b - a) * i / n, z0, a + (b - a) * i / n, zt]); L.push([a, z0 + Math.min(2.4, h * 0.75), b, z0 + Math.min(2.4, h * 0.75)]); G.segs(L, DSK.glassL, 0.15);
    if(z1 - zt > 0.05) G.rect(a, b, zt, z1, "#DDE3E8", DSK.line, 0.2);
  } else if(z1 - z0 - h > 0.05 && z1 - z0 - h < 1.2) G.line([a, z1, b, z1], DSK.line, 0.2);
  ops.sort((p, q) => q.b - q.a - (p.b - p.a)).forEach(q => {
    const x0 = Math.max(a, q.a), x1 = Math.min(b, q.b), y0 = z0 + q.sill, y1 = Math.min(z1, y0 + q.ht), w = x1 - x0; if(w < 0.05) return;
    if(q.win){
      G.rect(x0, x1, y0, y1, DSK.glass, DSK.line, 0.25); const e = 0.05; if(w * k > 3) G.rect(x0 + e, x1 - e, y0 + e, y1 - e, null, DSK.glassL, 0.12);
      const n = Math.max(1, Math.round(w / 0.9)), L = []; for(let i = 1; i < n; i++) L.push([x0 + w * i / n, y0, x0 + w * i / n, y1]); G.segs(L, DSK.glassL, 0.15);
      if(!gl) G.rect(x0 - 0.05, x1 + 0.05, y0 - 0.07, y0, "#E7EAED", DSK.soft, 0.12);
    } else {
      const st = q.o.st || "single", lt = st === "slide" || r.ty === "glass"; G.rect(x0, x1, y0, y1, st === "open" ? "#C9D0D8" : lt ? "#B7D8EA" : (typeof dwDoorCol === "function" && dwDoorCol(q.o)) || "#B98A57", DSK.line, 0.25);
      if(st === "double" || st === "slide") G.line([(x0 + x1) / 2, y0, (x0 + x1) / 2, y1], DSK.line, 0.15);
      if(st === "roller"){ const L = []; for(let z = y0 + 0.3; z < y1 - 0.05; z += 0.3) L.push([x0, z, x1, z]); G.segs(L, DSK.soft, 0.08); }
    }
  });
}
function dwBldFacePaint(P, D, xf, o){
  const G = _dwSkPen(P, xf), f = o.f || 1, F = D.F, z = D.z, N = F.length, mg = o.mg || 5, sL = D.s0 - mg * 0.55, sR = D.s1 + mg * 0.55, k1 = 1 / xf.k, g = -0.15;
  if(o.grid !== false) _dwSkGrid(G, F, D.A, g - 5 * f * k1, D.top + 0.6, f);
  D.Q.forEach(q => q.fn(G, o));
  G.rect(sL, sR, g - 0.55, g, DSK.earth, null); { const L = [], st = 3.2 * k1, h = 1.7 * k1; for(let s = sL; s < sR - h; s += st) L.push([s, g, s + h, g - h]); G.segs(L, DSK.earthL, 0.13); }
  G.rect(D.s0, D.s1, g, 0, "#C9CED4", DSK.line, 0.2); G.line([sL, g, sR, g], DSK.line, 0.7);
  const Z = []; F.forEach((d, k) => { if((Number(d.bld.i) || 0) < 0) return; Z.push(z[k]); _dwSkLevel(G, D.s1 + mg * 0.62, z[k], _dwBShort(d), f); });
  const T = D.top; if(T - Z[Z.length - 1] > 0.3){ _dwSkLevel(G, D.s1 + mg * 0.62, T, "Highest point", f); Z.push(T); }
  if(o.dims !== false && Z.length > 1) _dwSkHeights(G, D.s0 - mg * 0.72, Z, f);
}

// ── All floors on one sheet ─────────────────────────────────────────────────
// The heading of a building sheet: a drawing record with nothing on it.
function _dwBHead(F, title, sfx, o){
  const g = F.find(d => (Number(d.bld.i) || 0) === 0) || F[0], b = g.bld, L = F.map(d => String(d.rev || "0")), one = L.every(r => r === L[0]) ? L[0] : L.slice().sort((p, q) => q.localeCompare(p, undefined, {numeric:true}))[0], st = F.every(d => (d.status || "draft") === (F[0].status || "draft")) ? F[0].status || "draft" : "draft";
  const last = F.slice().sort((p, q) => String(q.updatedAt || "").localeCompare(String(p.updatedAt || "")))[0] || g;
  return {id:"", title:`${b.nm || "Building"} \u2014 ${title}`, sheetNo:[b.no, sfx].filter(Boolean).join("-"), rev:one, status:st, project:g.project || "", client:g.client || "", area:g.area || "", site:g.site || "", lvl:"", paper:(o && o.paper) || g.paper || "A1", scale:0, upm:1, north:g.north || 0, sym:6, txt:2.2, items:[], cables:[], zones:[], notes:[], walls:[], opens:[], rooms:[], cols:[], grids:[], dims:[], fx:[], trays:[], revs:[], updatedBy:last.updatedBy || "", updatedAt:last.updatedAt || "", createdBy:g.createdBy || ""};
}
// Every floor at one scale in cells of the same size, the lowest first; the plans lie in their cells exactly as they lie over each
// other in the building. v351: where that would leave the sheet empty (a small basement beside a large ground floor), each plan
// stands in the middle of its own cell instead. What the plan under the walls holds counts too, so that nothing is cut or lies on a title.
function _dwBPlanExt(d, bg){
  const e = dwBldExt(d); if(!e || !bg || !d.bg || !d.bg.ext) return e; const X = dwBldXf(d), q = d.bg.ext, x = [X.X(q.minX), X.X(q.maxX)].sort((a, b) => a - b), y = [X.Y(q.minY), X.Y(q.maxY)].sort((a, b) => a - b), w = e.x1 - e.x0, h = e.y1 - e.y0;
  if(!(d.walls || []).length) return {x0:x[0], y0:y[0], x1:x[1], y1:y[1]}; const m = 0.35 * Math.max(w, h);                  // no more of the surroundings than a third of the building
  return {x0:Math.min(e.x0, Math.max(x[0], e.x0 - m)), y0:Math.min(e.y0, Math.max(y[0], e.y0 - m)), x1:Math.max(e.x1, Math.min(x[1], e.x1 + m)), y1:Math.max(e.y1, Math.min(y[1], e.y1 + m))};
}
function dwBldGrid(F, A, f, one, bgs){                       // one: under each other, the top floor first (a phone held upright)
  const L = F.filter(d => dwUpm(d) && dwBldExt(d)); let box = dwBldBox(L); if(!box) return null; if(one) L.reverse();
  const E = L.map(d => one ? dwBldExt(d) : _dwBPlanExt(d, bgs && bgs.get(d.id))); if(!one) box = {x0:Math.min(...E.map(e => e.x0)), y0:Math.min(...E.map(e => e.y0)), x1:Math.max(...E.map(e => e.x1)), y1:Math.max(...E.map(e => e.y1))};
  const mw = Math.max(...E.map(e => e.x1 - e.x0)), mh = Math.max(...E.map(e => e.y1 - e.y0)), own = !one && ((box.x1 - box.x0) > 1.08 * mw || (box.y1 - box.y0) > 1.08 * mh || E.some(e => (e.x1 - e.x0) < 0.7 * mw));
  const n = L.length, bw = own ? mw : box.x1 - box.x0, bh = own ? mh : box.y1 - box.y0, th = (one ? 13 : 16) * f, pad = 5 * f; let best = null;
  for(let c = 1; c <= (one ? 1 : n); c++){ const r = Math.ceil(n / c), k = Math.min((A.w / c - 2 * pad) / bw, (A.h / r - th - pad) / bh); if(k > 0 && (!best || k > best.k * 1.02)) best = {c, r, k}; }
  if(!best) return null;
  const N = one ? Math.ceil(1000 / best.k) : dwStdScaleUp(1000 / best.k);
  return {L, E, own, bh, box, c:best.c, r:best.r, N, k:1000 / N, cw:A.w / best.c, ch:A.h / best.r, th};
}
// o: {mode:"plan"|"ceil", names, dev, cab, furn, grid, cov, lbl, sys, bgs:Map}
function dwBldAllPaint(P, F, A, o, f){
  const R = dwBldGrid(F, A, f, o.one, o.bgs), hits = []; if(!R) return {N:0, hits};
  const z = dwBldLevels(F), ce = o.mode === "ceil";
  R.L.forEach((d, i) => {
    const c = i % R.c, r = Math.floor(i / R.c), x = A.x + c * R.cw, y = A.y + A.h - (r + 1) * R.ch, cx = x + R.cw / 2, cy = y + R.th + (R.ch - R.th) / 2, X = dwBldXf(d), u = X.u, ee = R.E[i], eb = R.own ? ee : R.box, bx = (eb.x0 + eb.x1) / 2, by = (eb.y0 + eb.y1) / 2;
    const xf = {k:R.k / u, X:v => cx + (X.X(v) - bx) * R.k, Y:v => cy + (X.Y(v) - by) * R.k, IX:v => X.IX(bx + (v - cx) / R.k), IY:v => X.IY(by + (v - cy) / R.k)}, cell = {x:x + 1, y:y + R.th * 0.8, w:R.cw - 2, h:R.ch - R.th * 0.8 - 1};
    const own = dwPlotN(d) || R.N, q = Math.max(0.42, Math.min(1, own / R.N)), dd = Object.assign({}, d, {scale:R.N, sym:Math.max(2.3, (Number(d.sym) || 6) * q), txt:Math.max(1.3, (Number(d.txt) || 2.2) * q)});
    const V = {sys:o.sys || {}, zones:false, notes:false, arch:{dims:false, grid:!!o.grid, otag:false, rooms:true, rtag:false, furn:!ce && o.furn !== false, san:!ce && o.furn !== false, rfill:!ce}};
    if(ce){ if(typeof dwArchSync === "function") dwArchSync(dd); P.clip(cell.x, cell.y, cell.w, cell.h); dwBldCeilPaint(P, dd, xf, f); if(o.dev !== false) (dd.items || []).forEach(it => { if(!_dwCeilDev(it, dd) || V.sys[dwSysOf(it)] === false) return; dwPaintPrims(P, dwItemPrims(it, dd, {label:!!o.lbl}), xf); }); P.unclip(); }
    else dwPaintPlan(P, dd, (o.bgs && o.bgs.get(d.id)) || null, xf, cell, {bg:!!(o.bgs && o.bgs.get(d.id)), cov:!!o.cov, cab:o.cab !== false && o.dev !== false, lbl:!!o.lbl, view:o.dev === false ? Object.assign({}, V, {sys:Object.fromEntries(DW_SYS_ORDER.map(s => [s, false]))}) : V});
    if(o.names !== false && !ce) dwRoomNames(P, dd, xf, {txt:2.6 * f, min:1.05 * f});
    const k = F.indexOf(d), t = `${_dwBShort(d).toUpperCase()}${ce ? " \u2014 CEILINGS" : ""}`, s = `${dwBldLb(d)} \u00B7 level ${dwLvTxt(z[k])} \u00B7 ${dwBldHt(d).toFixed(2)} m high${o.one ? "" : ` \u00B7 1:${R.N}`}`, tw = Math.min(R.cw - 6 * f, Math.max(dwTextEm(t, true) * 3.6 * f, dwTextEm(s, false) * 2.1 * f));
    const ty = Math.max(y, cy + (ee.y0 - by) * R.k - (o.one ? 14 : 15) * f), tx = Math.max(x + tw / 2 + 2 * f, Math.min(x + R.cw - tw / 2 - 2 * f, cx + ((ee.x0 + ee.x1) / 2 - bx) * R.k));      // v351: each plan stands over its own title
    P.text(dwFitText(t, R.cw - 6 * f, 3.6 * f, true), tx, ty + 6.4 * f, {size:3.6 * f, bold:true, al:"c", color:DW_NAVY});
    P.style({stroke:DW_NAVY, lw:0.45}); P.path([[tx - tw / 2, ty + 5.2 * f, tx + tw / 2, ty + 5.2 * f]], false);
    P.text(dwFitText(s, R.cw - 6 * f, 2.1 * f, false), tx, ty + 2.2 * f, {size:2.1 * f, al:"c", color:DW_MUTE});
    hits.push({id:d.id, x0:x, y0:y, x1:x + R.cw, y1:y + R.ch});
  });
  return {N:R.N, hits, R};
}
// ── Ceilings and roofs ──────────────────────────────────────────────────────
function _dwCeilDev(it, d){ const K = dwKind(it.k); if(!K || K.under || K.rack || K.panel || K.door || K.pole) return false; return DW3_CEIL.has(it.k) || (K.cam && dwCamParams(it).type === "fish") || (Number((it.p || {}).mh) || 0) >= 2300 || dwBldItZ(it, d, 99) >= 2.3; }
// A reflected ceiling plan: walls, the ceiling of each room with its height,
// slab and steel roofs, and what hangs there.
function dwBldCeilPaint(P, d, xf, f){
  const u = dwUpm(d) || 1, C = {tile:"#B98B3A", gyp:"#9AA7B8", metal:"#6E8FB2"};
  dwRoomInfo(d).forEach(q => {
    if(!q.poly || q.dup) return;
    const r = q.r, R = r.rf || r.cl ? dwhRoof(d, r) : null, mp = p => { const o = []; for(let i = 0; i < p.length; i += 2) o.push(xf.X(p[i]), xf.Y(p[i + 1])); return o; };
    let nm = "", lb = "";
    if(R && R.cl){
      P.style({fill:R.cl === "gyp" ? "#F1F4F8" : R.cl === "tile" ? "#FFFBF2" : "#EFF5FB", eo:true}); P.path([mp(q.poly)].concat(q.holes.map(mp)), true);
      const seg = [], cg = R.cl === "tile" && typeof ceGrid === "function" ? ceGrid(d, r) : null;      // v382: the tiles as they lie in 3D, whole ones from the middle of the room (155)
      if(cg && !cg.big){ if(Math.min(cg.w, cg.l) * u * xf.k > 0.7){ const has = new Set(); cg.C.forEach(c => c.p.forEach((p, i) => { const e = c.p[(i + 1) % c.p.length], k = [p, e].map(v => Math.round(v[0] * 500) + "," + Math.round(v[1] * 500)).sort().join("|"); if(has.has(k)) return; has.add(k); const a = cg.from(p[0], p[1]), b = cg.from(e[0], e[1]); seg.push(a[0] * u, a[1] * u, b[0] * u, b[1] * u); })); } }
      else if(R.cl === "tile" && 0.6 * u * xf.k > 0.7){ dwHatchSegs(q.poly, 0, 0.6 * u, seg); dwHatchSegs(q.poly, 90, 0.6 * u, seg); } else if(R.cl === "metal" && 0.2 * u * xf.k > 0.5) dwHatchSegs(q.poly, 0, 0.2 * u, seg);
      const S = []; for(let i = 0; i + 3 < seg.length; i += 4) S.push([xf.X(seg[i]), xf.Y(seg[i + 1]), xf.X(seg[i + 2]), xf.Y(seg[i + 3])]); if(S.length){ P.style({stroke:C[R.cl], lw:0.07}); P.path(S, false); }
      nm = R.cl === "tile" ? "Tiles " + ceMm(r) : R.cl === "gyp" ? "Gypsum board" : "Metal strips"; lb = `+${dwFmtM(R.ch)}`;
    } else if(R && r.rf){ nm = R.steel ? (r.rf === "sand" ? "Sandwich roof" : "Steel sheet roof") : "Concrete roof"; lb = R.steel && R.ridge ? `+${dwFmtM(R.eh)} to +${dwFmtM(R.ridge)}` : `+${dwFmtM(R.eh)}`; }
    if(!nm) return;
    const a = [Infinity, -Infinity, Infinity, -Infinity]; for(let i = 0; i < q.poly.length; i += 2){ a[0] = Math.min(a[0], q.poly[i]); a[1] = Math.max(a[1], q.poly[i]); a[2] = Math.min(a[2], q.poly[i + 1]); a[3] = Math.max(a[3], q.poly[i + 1]); }
    const w = 2 * Math.min(r.x - a[0], a[1] - r.x) * xf.k * 0.94, h = (a[3] - a[2]) * xf.k, sz = Math.min(2 * f, w / Math.max(dwTextEm(nm, true), dwTextEm(lb, true)), h / 3); if(sz < 0.85 * f) return;
    P.text(nm, xf.X(r.x), xf.Y(r.y) + sz * 0.25, {size:sz, al:"c", va:"b", bold:true, color:DSK.line, halo:true}); P.text(lb, xf.X(r.x), xf.Y(r.y) - sz * 0.25, {size:sz, al:"c", va:"t", color:DW_MUTE, halo:true});
  });
  dwPaintPrims(P, dwArchPrims(d, {view:{arch:{dims:false, grid:false, otag:false, rooms:false, furn:false, san:false}}, hatch:false}), xf);
}
// The legend of several floors together.
function dwBldLegend(F, o){
  const M = new Map();
  F.forEach(d => dwLegendRows(d, o).forEach(r => {
    const k = [r.t, r.k || r.c || r.z || "", r.sy ? "" : r.lb].join("|"), q = M.get(k); if(!q){ M.set(k, Object.assign({}, r)); return; }
    if(r.sy){ q.sy = [...new Set(q.sy.concat(r.sy))]; q.lb = q.nm + (q.sy.length ? " \u00B7 " + q.sy.join(", ") : ""); }      // v347: one line for a cable type, with its systems on all the floors
    const a = parseFloat(String(q.n).replace(/,/g, "")), b = parseFloat(String(r.n).replace(/,/g, "")); if(isFinite(a) && isFinite(b)) q.n = typeof q.n === "string" ? String(q.n).replace(/^[\d.,]+/, String(dwRound(a + b, 1))) : a + b;
  }));
  const ord = {sym:0, cab:1, tray:2, zone:3, head:4, cov:5}; return [...M.values()].map((r, i) => [r, i]).sort((a, b) => (ord[a[0].t] || 0) - (ord[b[0].t] || 0) || a[1] - b[1]).map(q => q[0]);
}
// Facts of a floor, for the table and Excel.
function dwBldFacts(F){
  const z = dwBldLevels(F);
  return F.map((d, k) => { const u = dwUpm(d) || 1, area = dwUpm(d) ? dwBldOutline(d).reduce((s, p) => s + Math.abs(_dwPolyA(p)), 0) / (u * u) : 0, nd = (d.items || []).filter(dwCountable).length; return {d, lb:dwBldLb(d), nm:_dwBShort(d), z:z[k], h:dwBldHt(d), area, rooms:(d.rooms || []).length, dev:nd, no:d.sheetNo || "", rev:d.rev || "0", st:(DW_STATUS[d.status || "draft"] || DW_STATUS.draft).lb, pct:dwProgress(d).pct}; });
}
function _dwBStripTable(P, F, S, G){
  const f = G.tf || G.f, x = S.x0 + 2.5 * f, w = G.strip - 5 * f, T = dwBldFacts(F).reverse(); let y = S.legendTop - 1.5 * f;
  P.text("FLOORS", x, y - 3.2 * f, {size:1.8 * f, bold:true, color:DW_NAVY}); y -= 5.2 * f;
  const co = [["", 0.17, "l"], ["LEVEL", 0.24, "r"], ["HEIGHT", 0.2, "r"], ["AREA m\u00B2", 0.24, "r"], ["DEV.", 0.15, "r"]], rh = Math.min(4.6 * f, Math.max(2.8 * f, (y - S.legendBottom) * 0.45 / (T.length + 1))), row = (v, b) => { let xx = x; v.forEach((t, i) => { const cw = co[i][1] * w; P.text(dwFitText(String(t), cw - 1, 2 * f, b), co[i][2] === "r" ? xx + cw - 0.5 : xx, y - rh * 0.72, {size:b ? 1.5 * f : 2 * f, bold:b || i === 0, al:co[i][2], color:b ? DW_MUTE : DW_INK}); xx += cw; }); y -= rh; P.style({stroke:"#D5DCE4", lw:0.1}); P.path([[x, y, x + w, y]], false); };
  row(co.map(c => c[0]), true); T.forEach(t => row([t.lb, dwLvTxt(t.z), t.h.toFixed(2), t.area ? dwFmtM(t.area) : "\u2014", t.dev || ""]));
  const s = T.reduce((q, t) => q + t.area, 0); P.text(`Total ${dwFmtM(s)} m\u00B2 \u00B7 ${T.reduce((q, t) => q + t.dev, 0)} devices`, x, y - rh * 0.75, {size:1.9 * f, bold:true, color:DW_INK}); y -= rh * 1.2;
  return y;
}
// ── Pictures at a standard scale ────────────────────────────────────────────
// v351: what stands round the picture is measured: the heights at its left, the levels with the floors' names at its right, the earth and the
// letters of the grid under it. The level of a basement ran over the title below and over the frame. N0: a scale that is given.
function _dwBFit(D, A, f, exact, N0){
  const sec = D.bot != null, bot = sec ? D.bot : -0.15, w = Math.max(1, D.s1 - D.s0), h = Math.max(1, D.top - bot + 0.55), gr = D.F.some(d => (d.grids || []).length), nm = D.F.map(_dwBShort).concat(sec ? ["Top of the roof slab"] : ["Highest point"]);
  const l = 24 * f, r = 14.3 * f + Math.max(13 * f, 2.6 * f + 1.05 * 1.9 * f * Math.max(...nm.map(t => dwTextEm(t, false)))) + 1.5 * f, t = 4.5 * f, b = (gr ? 9.5 : 3) * f, W = Math.max(10, A.w - l - r), H = Math.max(8, A.h - t - b);
  const k0 = Math.min(W / w, H / h), N = N0 || (exact ? 0 : dwStdScaleUp(1000 / k0)), k = N ? 1000 / N : k0, sm = (D.s0 + D.s1) / 2, zm = (D.top + bot - 0.55) / 2;
  return {xf:{k, X:s => A.x + l + W / 2 + (s - sm) * k, Y:z => A.y + b + H / 2 + (z - zm) * k}, N, mg:23 * f / k};
}
// Pictures side by side or under each other, whichever draws them larger: {c, r, N}
function _dwBCells(L, A, f, cap, C){ let best = null; C.forEach(([c, r]) => { const N = Math.max(...L.map(d => _dwBFit(d, {x:0, y:0, w:A.w / c, h:A.h / r - cap}, f).N)); if(!best || N < best.N) best = {c, r, N}; }); return best; }
function _dwBCap(P, x, y, t, s, f){ P.text(t, x, y, {size:4 * f, bold:true, color:DW_NAVY}); if(s) P.text(s, x + dwTextEm(t, true) * 4 * f + 4 * f, y, {size:2.3 * f, color:DW_MUTE}); }
const _dwSecNm = i => String.fromCharCode(65 + i);
// The two sections drawn when none was chosen: along the building and across it.
function dwBldSecs(F, B){ const S = (B && B.sec) || {}, at = ax => S["at" + ax] != null ? S["at" + ax] : dwBldCutDef(F, ax); return [{ax:"x", at:at("x"), rev:!!S.revx}, {ax:"y", at:at("y"), rev:!!S.revy}]; }
// Where the sections pass, on a small plan of the ground floor.
function _dwBKeyPlan(P, F, L, R, f){
  const g = F.find(d => (Number(d.bld.i) || 0) === 0) || F[0], b = dwBldBox([g]); if(!b) return;
  const k = Math.min((R.w - 14 * f) / (b.x1 - b.x0), (R.h - 14 * f) / (b.y1 - b.y0)), X = dwBldXf(g), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, xf = {k:k / X.u, X:v => R.x + R.w / 2 + (X.X(v) - cx) * k, Y:v => R.y + R.h / 2 + (X.Y(v) - cy) * k};
  const dd = Object.assign({}, g, {scale:1000 / k, txt:1, sym:2, wallFill:"solid"}); dwPaintPrims(P, dwArchPrims(dd, {view:{arch:{dims:false, grid:false, otag:false, rooms:false, furn:false, san:false}}, hatch:false}), xf);
  const mx = v => R.x + R.w / 2 + (v - cx) * k, my = v => R.y + R.h / 2 + (v - cy) * k;
  L.forEach((s, i) => {
    const A = _dwSkAxis(s.ax, s.at, s.rev), p = s.ax === "y" ? [mx(s.at), my(b.y0) - 5 * f, mx(s.at), my(b.y1) + 5 * f] : [mx(b.x0) - 5 * f, my(s.at), mx(b.x1) + 5 * f, my(s.at)];
    P.style({stroke:"#C62828", lw:0.35, dash:[4, 1, 0.8, 1]}); P.path([p], false);
    [[p[0], p[1]], [p[2], p[3]]].forEach(q => { P.style({stroke:"#C62828", fill:"#C62828", lw:0.2}); const e = 1.7 * f, lx = A.look[0], ly = A.look[1]; P.path([[q[0] + lx * e * 1.5, q[1] + ly * e * 1.5, q[0] - ly * e * 0.8, q[1] + lx * e * 0.8, q[0] + ly * e * 0.8, q[1] - lx * e * 0.8]], true); P.text(s.nm || _dwSecNm(i), q[0] - lx * e * 1.6, q[1] - ly * e * 1.6, {size:2.6 * f, bold:true, al:"c", va:"m", color:"#C62828", halo:true}); });
  });
}
// ── Riser of all systems ────────────────────────────────────────────────────
const _DWB_HUB = /(^|_)(rack|panel|nvr|srv|core|facp|ctl|ctrl|amp|mdb|smdb|ups|ats|gen|tx|odf|olt|mdf|idf|cab)(_|$)/;
function dwBldRiser(F, o){
  const cnt = it => { const K = dwKind(it.k); return !!K && !K.under; };
  const sys = DW_SYS_ORDER.filter(s => !(o && o.sys && o.sys[s] === false) && F.some(d => (d.items || []).some(it => dwSysOf(it) === s && cnt(it))));
  const cells = F.map(d => { const M = {}; (d.items || []).forEach(it => { if(!cnt(it)) return; const s = dwSysOf(it), K = dwKind(it.k), c = M[s] = M[s] || {n:0, by:new Map(), hub:[]}; c.n++; c.by.set(K.lb, (c.by.get(K.lb) || 0) + 1); if(K.rack || K.panel || _DWB_HUB.test(it.k)) c.hub.push(it.tag || K.lb); }); return M; });
  const links = new Map();
  F.forEach((d, k) => (d.cables || []).forEach(c => { if(!c.xf) return; const j = F.findIndex(q => q.id === c.xf.d); if(j < 0) return; const fr = (d.items || []).find(i => i.id === c.from), s = c.sys && DW_SYS[c.sys] ? c.sys : fr ? dwSysOf(fr) : dwCbSysOf(c, d), key = [s, Math.min(k, j), Math.max(k, j), c.t].join("|"), L = links.get(key) || {s, a:Math.min(k, j), b:Math.max(k, j), t:c.t, n:0, m:0}; const l = dwCableLen(c, d), nq = typeof dwCbNq === "function" ? dwCbNq(c) : 1; L.n += nq; L.m += l.ok ? l.total * nq : 0; links.set(key, L);      // v370: a line of several cables is that many
  }));
  return {sys, cells, links:[...links.values()]};
}
function dwBldRiserPaint(P, F, A, o, f0){
  const f = Math.max(f0, Math.min(f0 * 2, (A.h - 13 * f0) / F.length / 40));                 // few floors on a large sheet: larger type
  const D = dwBldRiser(F, o), z = dwBldLevels(F), n = F.length, hits = [], lw = 32 * f, hh = 9 * f, S = D.sys.concat([...new Set(D.links.map(l => l.s))].filter(s => D.sys.indexOf(s) < 0 && !(o.sys && o.sys[s] === false))), rh = (A.h - hh - 4 * f) / n, y0 = A.y + 4 * f, yOf = k => y0 + k * rh;
  F.forEach((d, k) => {
    P.style({stroke:"#D5DCE4", fill:k % 2 ? "#FAFBFD" : "#FFFFFF", lw:0.12}); P.path([[A.x, yOf(k), A.x + A.w, yOf(k), A.x + A.w, yOf(k) + rh, A.x, yOf(k) + rh]], true);
    P.style({stroke:DSK.slab, lw:0.7}); P.path([[A.x, yOf(k), A.x + A.w, yOf(k)]], false);
    P.text(dwBldLb(d), A.x + 3 * f, yOf(k) + rh / 2 + 0.8 * f, {size:Math.min(5 * f, rh * 0.3), bold:true, color:DW_NAVY}); P.text(dwFitText(`${_dwBShort(d)} \u00B7 ${dwLvTxt(z[k])}`, lw - 4 * f, 1.9 * f), A.x + 3 * f, yOf(k) + rh / 2 - 2.6 * f, {size:1.9 * f, color:DW_MUTE});
    hits.push({id:d.id, x0:A.x, y0:yOf(k), x1:A.x + A.w, y1:yOf(k) + rh});
  });
  if(!S.length){ P.text("No devices on any floor yet", A.x + A.w / 2, yOf(n - 1) + rh / 2, {size:4 * f, al:"c", color:DW_MUTE}); return {hits}; }
  const cw = (A.w - lw) / S.length;
  S.forEach((s, i) => {
    const x = A.x + lw + i * cw, col = DW_SYS[s].c, bx = x + 4.5 * f, on = F.map((_, k) => !!D.cells[k][s]), L = D.links.filter(l => l.s === s), st = L.length ? Math.min(3 * f, (cw * 0.45 - 3 * f) / L.length) : 0, bw = Math.min(cw - 9 * f - st * L.length, 62 * f);
    P.text(dwFitText(DW_SYS[s].lb.toUpperCase(), cw - 3 * f, 2.6 * f, true), bx, A.y + A.h - 6 * f, {size:2.6 * f, bold:true, color:col});
    const ks = on.map((v, k) => v ? k : -1).filter(k => k >= 0);
    if(ks.length > 1){ P.style({stroke:col, lw:L.length ? 0.9 : 0.45, dash:L.length ? null : [2, 1.2]}); P.path([[bx - 2.4 * f, yOf(ks[0]) + rh / 2, bx - 2.4 * f, yOf(ks[ks.length - 1]) + rh / 2]], false); }
    ks.forEach(k => {
      const c = D.cells[k][s], ls = [...c.by.entries()].sort((a, b) => b[1] - a[1]), rowH = 2.75 * f, mx = Math.max(1, Math.floor((rh - 4 * f - (c.hub.length ? 3 * f : 0)) / rowH)), sh = ls.length > mx ? ls.slice(0, Math.max(0, mx - 1)) : ls, bh = Math.min(rh - 2 * f, (sh.length + (ls.length > sh.length ? 1 : 0)) * rowH + 2 * f + (c.hub.length ? 3 * f : 0)), y = yOf(k) + (rh - bh) / 2;
      if(ks.length > 1){ P.style({stroke:col, lw:0.45}); P.path([[bx - 2.4 * f, yOf(k) + rh / 2, bx, yOf(k) + rh / 2]], false); P.style({fill:col}); P.circle(bx - 2.4 * f, yOf(k) + rh / 2, 0.7 * f); }
      P.style({stroke:col, fill:c.hub.length ? dwHexMix(col, 0.88) : "#FFFFFF", lw:c.hub.length ? 0.5 : 0.25}); P.path([[bx, y, bx + bw, y, bx + bw, y + bh, bx, y + bh]], true);
      let yy = y + bh - 1 * f; if(c.hub.length){ yy -= 2.4 * f; P.text(dwFitText(c.hub.slice(0, 4).join(", ") + (c.hub.length > 4 ? ` + ${c.hub.length - 4}` : ""), bw - 2 * f, 2.1 * f, true), bx + 1 * f, yy, {size:2.1 * f, bold:true, color:col}); yy -= 0.6 * f; }
      sh.forEach(q => { yy -= rowH; P.text(dwFitText(`${q[1]} \u00D7 ${q[0]}`, bw - 2 * f, 2 * f), bx + 1 * f, yy + 0.7 * f, {size:2 * f, color:DW_INK}); }); if(ls.length > sh.length){ yy -= rowH; P.text(`+ ${ls.slice(sh.length).reduce((a, q) => a + q[1], 0)} more`, bx + 1 * f, yy + 0.7 * f, {size:1.9 * f, color:DW_MUTE}); }
    });
    // the riser cables drawn between the floors
    L.forEach((l, j) => { const xx = bx + bw + 3 * f + j * st, T = DW_CABLES[l.t] || DW_CABLES.cat6, ya = yOf(l.a) + rh / 2, yb = yOf(l.b) + rh / 2; P.style({stroke:T.c, lw:0.6}); P.path([[bx + bw, ya, xx, ya, xx, yb, bx + bw, yb]], false); P.text(dwFitText(`${l.n} \u00D7 ${T.lb}${l.m ? ` \u00B7 ${dwCeilM(l.m)} m` : ""}`, Math.max(rh * 0.9, yb - ya - 2 * f), 1.7 * f), xx - 0.5 * f, (ya + yb) / 2, {size:1.7 * f, al:"c", va:"b", rot:90, color:T.c, halo:true}); });
  });
  return {hits, D};
}
// ── Quantities with a column for each floor ─────────────────────────────────
function dwBldBoq(F, sys){
  const M = new Map(), on = sys ? DW_SYS[sys] && DW_SYS[sys].lb : ""; let ord = 0;
  F.forEach((d, k) => { let R = []; try{ if(typeof dwPvBind === "function") dwPvBind(d); R = dwBoqRows(d); }catch(e){ console.warn("boq", e); } R.forEach(r => { if(!Array.isArray(r) || (on && r[3] !== on)) return; const key = [r[1], r[2], r[3], r[4]].join("|"); let q = M.get(key); if(!q) M.set(key, q = {lb:r[1], m:r[2] || "", sys:r[3], u:r[4], n:F.map(() => 0), t:0, o:ord++}); const v = Number(r[5]) || 0; q.n[k] = dwRound(q.n[k] + v, 3); q.t = dwRound(q.t + v, 3); }); });
  const so = DW_SYS_ORDER.map(s => DW_SYS[s].lb), si = s => { const i = so.indexOf(s); return i < 0 ? 99 : i; };
  return [...M.values()].sort((a, b) => si(a.sys) - si(b.sys) || String(a.sys).localeCompare(String(b.sys)) || a.o - b.o);
}
// ── The building's own sheets ───────────────────────────────────────────────
const DW_BSH = {all:["All floors", "00"], ceil:["Ceilings and roofs", "RCP"], sec:["Sections", "SEC"], elev:["Elevations", "ELE"], riser:["Riser of all systems", "RSR"], table:["Floors", "TAB"], boq:["Quantities by floor", "BOQ"], v3d:["3D views", "3D"]};
// Which pages the ticked sheets need. X: {all, ceil, sec, elev, riser, table, boq, v3d, paper, per}
function dwBldPages(F, X, B){
  const out = [], G = dwSheetGeom({}, X.paper || F[0].paper || "A1"), per = Math.max(5, Math.floor((G.area.h - 22) / (5.2 * G.f)) - 1), split = L => { const n = Number(X.per) || L.length, o = []; for(let i = 0; i < L.length; i += n) o.push(L.slice(i, i + n)); return o; };
  const L = F.filter(d => dwUpm(d) && dwBldExt(d));
  if(X.all && L.length) split(L).forEach(q => out.push({k:"all", fl:q}));
  if(X.ceil && L.some(d => (d.rooms || []).some(r => r.cl || r.rf))) split(L.filter(d => (d.rooms || []).some(r => r.cl || r.rf))).forEach(q => out.push({k:"ceil", fl:q}));
  if(X.sec && L.length) out.push({k:"sec", L:dwBldSecs(F, B)});
  if(X.elev && L.length) out.push({k:"elev"});
  if(X.v3d && X.ims && X.ims.length) out.push({k:"v3d", ims:X.ims});
  if(X.riser && dwBldRiser(F, {sys:(X.view || {}).sys}).sys.length) out.push({k:"riser"});
  if(X.boq){
    const cols = [["NO.", 0.05], ["DESCRIPTION", 0.34], ["MODEL", 0.14], ["UNIT", 0.05]].concat(F.map(d => [dwBldLb(d), 0.36 / F.length]), [["TOTAL", 0.06]]), rows = []; let was = "", n = 0;
    dwBldBoq(F).forEach(q => { if(q.sys !== was){ rows.push({sec:String(q.sys).toUpperCase()}); was = q.sys; } rows.push([String(++n), q.lb, q.m, q.u].concat(q.n.map(v => v ? String(v) : ""), [String(q.t)])); });
    for(let i = 0; i < rows.length; i += per) out.push({k:"boq", cols, rows:rows.slice(i, i + per)});
  }
  return out;
}
function _dwBLeg(F, pg, o){
  if(o.dev === false) return []; const lo = Object.assign({}, o, {cov:o.cov && pg.k === "all", cab:o.cab !== false && pg.k === "all" && o.dev !== false, view:Object.assign({}, o.view, {tray:o.cab !== false && pg.k === "all"})});
  return dwBldLegend(pg.k === "ceil" ? pg.fl.map(d => Object.assign({}, d, {items:(d.items || []).filter(it => _dwCeilDev(it, d)), zones:[], trays:[]})) : pg.fl.map(d => Object.assign({}, d, {zones:[]})), lo);
}
function dwBldCompose(P, F, pg, o, B){
  const S = DW_BSH[pg.k], h = _dwBHead(F, S[0], S[1], o), G = dwSheetGeom(h, h.paper), f = G.f, A = G.area; P.page(G.W, G.H);
  let st = "\u2014", res = null, secs = null; const big = G.strip >= 180 ? 1.25 : 1.1;                // v351: on a large sheet the letters of its pictures are larger
  if(pg.k === "all" || pg.k === "ceil"){ res = dwBldAllPaint(P, pg.fl.length === F.length ? F : F.filter(d => pg.fl.indexOf(d) >= 0), {x:A.x + 2, y:A.y + 2, w:A.w - 4, h:A.h - 4}, Object.assign({}, o, {mode:pg.k === "ceil" ? "ceil" : "plan"}), f); st = `1:${res.N} @ ${h.paper}`; }
  else if(pg.k === "sec"){
    secs = pg.L; secs.forEach(s => { s.D = dwBldSection(F, Object.assign({}, s, {dev:o.dev, sys:(o.view || {}).sys, near:o.near})); }); const g = f * big, Q = _dwBCells(secs.map(s => s.D), A, g, 12 * g, [[1, 2], [2, 1]]), w = A.w / Q.c, H = A.h / Q.r; st = `1:${Q.N} @ ${h.paper}`;
    secs.forEach((s, i) => { const x = A.x + (i % Q.c) * w, y = A.y + A.h - (Math.floor(i / Q.c) + 1) * H, q = _dwBFit(s.D, {x, y, w, h:H - 12 * g}, g, false, Q.N); dwBldSecPaint(P, s.D, q.xf, {f:g, mg:q.mg, dev:o.dev, tags:o.lbl}); _dwBCap(P, x + 4, y + H - 8 * g, `SECTION ${_dwSecNm(i)} \u2013 ${_dwSecNm(i)}`, `1:${Q.N}`, g); });
  }
  else if(pg.k === "elev"){
    const sd = ["front", "right", "back", "left"], D = sd.map(s => dwBldFace(F, s)), g = f * big * 0.9, Q = _dwBCells(D, A, g, 11 * g, [[2, 2], [1, 4], [4, 1]]), w = A.w / Q.c, H = A.h / Q.r; st = `1:${Q.N} @ ${h.paper}`;
    D.forEach((d, i) => { const x = A.x + (i % Q.c) * w, y = A.y + A.h - (Math.floor(i / Q.c) + 1) * H, q = _dwBFit(d, {x, y, w, h:H - 11 * g}, g, false, Q.N); dwBldFacePaint(P, d, q.xf, {f:g, mg:q.mg, dev:o.dev, sys:(o.view || {}).sys, tags:o.lbl}); _dwBCap(P, x + 4, y + H - 7.5 * g, d.lb.toUpperCase(), `1:${Q.N}`, g); });
  }
  else if(pg.k === "riser"){ P.text("RISER OF ALL SYSTEMS", A.x + 4, A.y + A.h - 7, {size:4.2 * f, bold:true, color:DW_NAVY}); dwBldRiserPaint(P, F, {x:A.x + 3, y:A.y + 2, w:A.w - 6, h:A.h - 12 * f}, {sys:(o.view || {}).sys}, f); st = "NOT TO SCALE"; }
  else if(pg.k === "boq"){ P.text("QUANTITIES BY FLOOR", A.x + 4, A.y + A.h - 7, {size:4.2 * f, bold:true, color:DW_NAVY}); dwPaintTable(P, pg.cols, pg.rows, A, f * Math.max(1, Math.min(1.7, (A.h - 22) / (5.2 * f * (pg.rows.length + 2))))); }
  else if(pg.k === "v3d"){ P.text("3D VIEWS", A.x + 4, A.y + A.h - 7, {size:4.2 * f, bold:true, color:DW_NAVY}); dw3xPaint(P, pg.ims, A, f); st = "NOT TO SCALE"; }
  const Ll = pg.k === "all" || pg.k === "ceil" ? _dwBLeg(F, pg, o) : [], T = dwFrame(P, h, G, {sheet:o.sheet, scaleText:st, title:h.title, revs:false, notes:false, rows:pg.k === "boq" ? 0 : F.length + 3 + Ll.length, room:pg.k === "sec" ? 0.95 : 0});
  if(pg.k === "all" || pg.k === "ceil"){
    dwNorthArrow(P, A.x + A.w - 12 * f, A.y + A.h - 14 * f, 7 * f, h.north);
    const y = _dwBStripTable(P, F, T, G); dwPaintLegend(P, h, Ll, Object.assign({}, T, {legendTop:y - 2 * (G.tf || f)}), G);
  } else if(pg.k === "sec"){
    const y = _dwBStripTable(P, F, T, G), x = T.x0 + 2.5 * f, w = G.strip - 5 * f, hh = Math.min(w * 0.9, y - T.legendBottom - 8 * f); if(hh > 20 * f){ P.text("KEY PLAN", x, y - 5 * f, {size:1.8 * (G.tf || f), bold:true, color:DW_NAVY}); _dwBKeyPlan(P, F, secs, {x, y:y - 6 * f - hh, w, h:hh}, f); }
  } else if(pg.k !== "boq") _dwBStripTable(P, F, T, G);
  return {G, hits:res ? res.hits : []};
}
Object.assign(window, {dwBldOutline, dwFxPoly, dwBldHoles, dwBldOpenFaces, dwBldItZ, dwBldCutDef, dwBldSection, dwBldSecPaint, dwBldFace, dwBldFacePaint, DW_FACES, dwBldGrid, dwBldAllPaint, dwBldCeilPaint, dwBldLegend, dwBldFacts, dwBldSecs, dwBldRiser, dwBldRiserPaint, dwBldBoq, dwBldPages, dwBldCompose});

// ── The pictures in the window ──────────────────────────────────────────────
let _dwBPic = null;                                // {W, H, k, hits} of the picture shown
const _dwBChk = (k, on, lb) => `<button type="button" class="bl-ch${on ? " on" : ""}" aria-pressed="${!!on}" onclick="dwBldOpt('${k}')">${lb}</button>`;
function _dwBSysSel(F, cur){ const L = DW_SYS_ORDER.filter(s => F.some(d => (d.items || []).some(it => dwSysOf(it) === s))); return L.length > 1 ? `<select class="bl-sel" aria-label="System" onchange="dwBldOpt('sys',this.value)"><option value="">All systems</option>${L.map(s => `<option value="${s}" ${s === cur ? "selected" : ""}>${DW_SYS[s].lb}</option>`).join("")}</select>` : ""; }
const _dwBSysMap = s => s ? Object.fromEntries(DW_SYS_ORDER.map(k => [k, k === s])) : {};
window.dwBldOpt = function(k, v){
  const B = _dwB; if(!B) return; const T = B[B.tab] = B[B.tab] || {};
  if(v === undefined) T[k] = !_dwBOn(B.tab, k); else T[k] = v;
  if(B.tab === "sec" && k === "ax") T.moved = false;
  dwBldDraw(true);
};
const _DWB_DEF = {all:{names:true, dev:true, furn:true, cab:true}, sec:{names:true, dev:true}, elev:{dev:true}, riser:{}, qty:{}};
function _dwBOn(tab, k){ const T = (_dwB && _dwB[tab]) || {}; return T[k] === undefined ? !!(_DWB_DEF[tab] || {})[k] : !!T[k]; }
// The options over a picture and the picture itself.
function dwBldPane(B, F, ctl, stage, keep){
  const t = B.tab, T = B[t] = B[t] || {}, on = k => _dwBOn(t, k), dev = F.some(d => (d.items || []).length);
  if(t === "qty"){ ctl.innerHTML = _dwBQtyHTML(F, T); return; }
  const seg = (k, cur, L) => `<span class="bl-seg" role="group">${L.map(([v, lb]) => `<button type="button" class="${cur === v ? "on" : ""}" onclick="dwBldOpt('${k}','${v}')">${lb}</button>`).join("")}</span>`;
  let h = "";
  if(t === "all") h = seg("mode", T.mode || "plan", [["plan", "Plans"], ["ceil", "Ceilings"]]) + _dwBSysSel(F, T.sys) + _dwBChk("names", on("names"), "Names") + (dev ? _dwBChk("dev", on("dev"), "Devices") + _dwBChk("lbl", on("lbl"), "Tags") : "") + (F.some(d => (d.cables || []).length) ? _dwBChk("cab", on("cab"), "Cables") : "") + _dwBChk("furn", on("furn"), "Furniture") + (F.some(d => (d.grids || []).length) ? _dwBChk("grid", on("grid"), "Grid") : "");
  else if(t === "sec"){
    const ax = T.ax || "y", box = dwBldBox(F) || {x0:0, x1:1, y0:0, y1:1}, lo = ax === "x" ? box.y0 : box.x0, hi = ax === "x" ? box.y1 : box.x1, at = T["at" + ax] != null ? T["at" + ax] : (T["def" + ax] = dwBldCutDef(F, ax));
    h = seg("ax", ax, [["y", "Front to back"], ["x", "Left to right"]]) + `<button type="button" class="bl-ch${T["rev" + ax] ? " on" : ""}" onclick="dwBldOpt('rev${ax}')">\u21C4 Look the other way</button>` + _dwBSysSel(F, T.sys) + _dwBChk("names", on("names"), "Names") + (dev ? _dwBChk("dev", on("dev"), "Devices") + _dwBChk("lbl", on("lbl"), "Tags") : "")
      + `<label class="bl-sl"><span>Cut at <b id="blAt">${dwRound(at - lo, 2)} m</b> from the ${ax === "x" ? "front" : "left"}</span><input type="range" min="${dwRound(lo, 2)}" max="${dwRound(hi, 2)}" step="0.05" value="${at}" oninput="dwBldCut(this.value,1)" onchange="dwBldCut(this.value)" aria-label="Position of the cut"><button type="button" class="bl-ch" onclick="dwBldCut(null)">Through the stair</button></label>`;
  }
  else if(t === "elev") h = seg("side", T.side || "front", [["front", "Front"], ["right", "Right"], ["back", "Back"], ["left", "Left"]]) + (dev ? _dwBChk("dev", on("dev"), "Outside devices") + _dwBChk("lbl", on("lbl"), "Tags") : "") + (F.some(d => (d.grids || []).length) ? _dwBChk("nogrid", on("nogrid"), "Hide the grid") : "");
  else if(t === "riser") h = _dwBSysSel(F, T.sys) + "";
  const row = ctl.querySelector(".bl-opts"), at0 = row && keep ? row.scrollLeft : 0;
  ctl.innerHTML = `${h ? `<div class="bl-opts no-swipe">${h}</div>` : ""}${t === "riser" ? `<div class="dwx-n">Dashed: the same system on several floors. Solid: a cable between them is drawn (a device\u2019s panel \u203A Cable to another floor).</div>` : ""}`; { const r = ctl.querySelector(".bl-opts"); if(r) r.scrollLeft = at0; }
  if(!stage.querySelector("#blView")){ stage.innerHTML = `<div class="bl-view no-swipe" id="blView"><div class="bl-sheet" id="blSheet"></div></div><div class="dw-zm"><button type="button" aria-label="Zoom in" onclick="dwBldZoom(1.5)">+</button><button type="button" aria-label="Zoom out" onclick="dwBldZoom(1/1.5)">\u2212</button><button type="button" aria-label="Fit" onclick="_dwBFitView(true)">\u2922</button></div>`; _dwBBind(); }
  _dwBPaintPic(B, F, keep && _dwBPic && _dwBPic.tab === t);
}
// Paints the picture of the tab, as wide and as high as the space it has.
// On a phone held upright the floors stand under each other, each as wide as
// the screen, and the page is as long as they need (0: the page fills the window).
function _dwBTall(t, F, W, f, r){
  if(t !== "all" || !(r.width < 600 && r.height > r.width)) return 0; const L = F.filter(d => dwUpm(d) && dwBldExt(d)), b = dwBldBox(L); if(!b || L.length < 2) return 0;
  const k = (W - 6 - 10 * f) / (b.x1 - b.x0), H = 6 + L.length * ((b.y1 - b.y0) * k + 18.5 * f); return H > W * r.height / r.width ? H : 0;
}
function _dwBPaintPic(B, F, keep){
  const v = document.getElementById("blView"), sh = document.getElementById("blSheet"); if(!v || !sh) return;
  const t = B.tab, T = B[t] || {}, r = v.getBoundingClientRect(), ar = Math.max(0.45, Math.min(3.2, (r.width || 360) / Math.max(120, r.height || 400))), W = Math.max(180, Math.min(520, (r.width || 360) / 1.9)), f = W < 260 ? 0.95 : 1.1, P = new DwSvg(), H = _dwBTall(t, F, W, f, r) || W / ar, one = H > W / ar + 0.01, A = {x:3, y:3, w:W - 6, h:H - 6}; P.page(W, H);
  P.style({fill:"#FFFFFF"}); P.path([[0, 0, W, 0, W, H, 0, H]], true);
  let hits = [], err = "";
  const on = k => _dwBOn(t, k), sys = _dwBSysMap(T.sys);
  try{
    if(t === "all"){ const q = dwBldAllPaint(P, F, A, {one, mode:T.mode, names:on("names"), dev:on("dev"), cab:on("cab"), furn:on("furn"), grid:on("grid"), lbl:on("lbl"), sys, bgs:B.bgs}, f); hits = q.hits; if(!q.N) err = "Draw the walls of a floor, or calibrate it, to see it here."; _dwBLoadBg(B, F); }
    else if(t === "sec"){ const ax = T.ax || "y", at = T["at" + ax] != null ? T["at" + ax] : T["def" + ax] != null ? T["def" + ax] : dwBldCutDef(F, ax), D = dwBldSection(F, {ax, at, rev:!!T["rev" + ax], dev:on("dev"), sys}), q = _dwBFit(D, A, f, true); dwBldSecPaint(P, D, q.xf, {f, mg:q.mg, names:on("names"), dev:on("dev"), tags:on("lbl")}); const z = D.z; hits = F.map((d, k) => ({id:d.id, x0:0, x1:W, y0:q.xf.Y(z[k]), y1:q.xf.Y(z[k] + dwBldHt(d))})); }
    else if(t === "elev"){ const D = dwBldFace(F, T.side || "front"), q = _dwBFit(D, A, f, true); dwBldFacePaint(P, D, q.xf, {f, mg:q.mg, dev:on("dev"), tags:on("lbl"), grid:!on("nogrid")}); }
    else if(t === "riser") hits = dwBldRiserPaint(P, F, A, {sys}, f * 0.9).hits;
  }catch(e){ console.error(e); err = "This picture could not be drawn: " + ((e && e.message) || e); }
  sh.innerHTML = err ? `<div class="bl-err">${escapeHtml(err)}</div>` : P.end({px:10}).replace(/ width="10" height="\d+"/, "");
  const old = _dwBPic; _dwBPic = {tab:t, W, H, hits, tall:one, k:keep && old ? old.k : 1};
  _dwBSize(keep);
}
function _dwBSize(keep){ const v = document.getElementById("blView"), sh = document.getElementById("blSheet"), q = _dwBPic; if(!v || !sh || !q) return; const w = v.clientWidth, h = v.clientHeight, b = q.tall ? w : Math.min(w, h * q.W / q.H); q.w0 = b; sh.style.width = Math.round(b * q.k) + "px"; if(!keep && q.k === 1){ v.scrollLeft = v.scrollTop = 0; } }
function _dwBFitView(all){ if(_dwBPic){ _dwBPic.k = 1; _dwBSize(); } }
window.dwBldZoom = function(m, cx, cy){
  const v = document.getElementById("blView"), q = _dwBPic; if(!v || !q) return; const k = Math.max(1, Math.min(14, q.k * m)), r = k / q.k; if(r === 1) return;
  const x = cx == null ? v.clientWidth / 2 : cx, y = cy == null ? v.clientHeight / 2 : cy, sx = (v.scrollLeft + x) * r - x, sy = (v.scrollTop + y) * r - y; q.k = k; _dwBSize(true); v.scrollLeft = sx; v.scrollTop = sy;
};
function _dwBBind(){
  const v = document.getElementById("blView"); if(!v) return; let g = null, moved = false;
  v.addEventListener("touchstart", e => { if(e.touches.length === 2){ const a = e.touches[0], b = e.touches[1]; g = {d:Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1}; moved = true; } else if(e.touches.length === 1) moved = false; }, {passive:true});
  v.addEventListener("touchmove", e => { if(!g || e.touches.length !== 2) return; e.preventDefault(); const a = e.touches[0], b = e.touches[1], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, r = v.getBoundingClientRect(); dwBldZoom(d / g.d, (a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top); g.d = d; }, {passive:false});
  v.addEventListener("touchend", e => { if(e.touches.length < 2) g = null; }, {passive:true});
  v.addEventListener("wheel", e => { e.preventDefault(); const r = v.getBoundingClientRect(); dwBldZoom(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0016)), e.clientX - r.left, e.clientY - r.top); }, {passive:false});
  // dragging with a mouse moves the picture, as a finger does
  let dr = null; v.addEventListener("pointerdown", e => { if(e.pointerType !== "mouse" || e.button) return; dr = {x:e.clientX, y:e.clientY, l:v.scrollLeft, t:v.scrollTop}; moved = false; });
  v.addEventListener("pointermove", e => { if(!dr) return; const x = e.clientX - dr.x, y = e.clientY - dr.y; if(Math.hypot(x, y) > 4) moved = true; if(moved){ v.scrollLeft = dr.l - x; v.scrollTop = dr.t - y; } });
  ["pointerup", "pointerleave", "pointercancel"].forEach(n => v.addEventListener(n, () => { dr = null; }));
  v.addEventListener("click", e => {
    if(moved){ moved = false; return; } const q = _dwBPic, sh = document.getElementById("blSheet"); if(!q || !q.hits.length || !sh) return;
    const r = sh.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * q.W, y = q.H - (e.clientY - r.top) / r.height * q.H, h = q.hits.find(h => x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1); if(h) dwBldAskFloor(h.id);
  });
}
window.dwBldAskFloor = async function(id){ const d = (state.drawings || []).find(x => x.id === id); if(!d) return; const v = await uiChoose(dwTitleOf(d), [{v:"open", label:`Open ${dwBldLb(d)}`, primary:true}], {title:"Floor"}); if(v === "open") dwBldGoFloor(id); };
function _dwBRedraw(){ const B = _dwB; if(!B || !document.getElementById("dwBld")) return; const F = dwBldFloors(B.id); if(F.length && B.tab !== "floors" && B.tab !== "qty") _dwBPaintPic(B, F, true); }
let _dwBcT = 0;
window.dwBldCut = function(v, live){
  const B = _dwB; if(!B || B.tab !== "sec") return; const T = B.sec, ax = T.ax || "y";
  if(v == null){ delete T["at" + ax]; delete T["def" + ax]; return dwBldDraw(true); }
  T["at" + ax] = Number(v); const b = document.getElementById("blAt"), box = dwBldBox(dwBldFloors(B.id)); if(b && box) b.textContent = dwRound(Number(v) - (ax === "x" ? box.y0 : box.x0), 2) + " m";
  clearTimeout(_dwBcT); _dwBcT = setTimeout(_dwBRedraw, live ? 90 : 0);
};
// AutoCAD, PDF and picture plans under the floors: read once, then drawn.
async function _dwBLoadBg(B, F){
  const L = F.filter(d => d.bg && d.bg.fid && !(B.bgs && B.bgs.has(d.id))); if(!L.length || B.bgBusy) return;
  B.bgBusy = true; B.bgs = B.bgs || new Map();
  for(const d of L){ let bg = null; try{ bg = await dwBgLoad(d); }catch(e){} B.bgs.set(d.id, bg); if(_dwB !== B) break; }
  B.bgBusy = false; if(_dwB === B && B.tab === "all") _dwBRedraw();
}
function _dwBQtyHTML(F, T){
  const R = dwBldBoq(F, T.sys), facts = dwBldFacts(F), ed = dwCanEdit() || (typeof hasCap === "function" && hasCap("canExport")), id = jsArg(F[0].bld.id); let was = "";
  const n = v => v ? (Math.round(v * 100) / 100).toLocaleString("en-GB") : "";
  return `<div class="bl-opts no-swipe">${_dwBSysSel(F, T.sys)}${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwBldExcel(${id})">\u2B07 Excel</button>` : ""}${typeof mrFromBoq === "function" && R.length ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwBldMatReq(${id})">\u{1F4E6} Request materials</button>` : ""}</div>
    <div class="bl-tw no-swipe"><table class="bl-t"><thead><tr><th>Floor</th>${facts.map(q => `<th class="n">${escapeHtml(q.lb)}</th>`).join("")}<th class="n">Total</th></tr></thead><tbody>
      <tr><td>Level (m)</td>${facts.map(q => `<td class="n">${dwLvTxt(q.z)}</td>`).join("")}<td></td></tr><tr><td>Area (m\u00B2)</td>${facts.map(q => `<td class="n">${n(q.area)}</td>`).join("")}<td class="n"><b>${n(facts.reduce((a, q) => a + q.area, 0))}</b></td></tr>
      <tr><td>Rooms</td>${facts.map(q => `<td class="n">${q.rooms || ""}</td>`).join("")}<td class="n"><b>${facts.reduce((a, q) => a + q.rooms, 0)}</b></td></tr>
      ${R.map(q => { const s = q.sys !== was ? `<tr class="s"><td colspan="${F.length + 2}">${escapeHtml(q.sys)}</td></tr>` : ""; was = q.sys; return `${s}<tr><td>${escapeHtml(q.lb)}${q.m ? ` <small>${escapeHtml(q.m)}</small>` : ""} <small>${escapeHtml(q.u || "")}</small></td>${q.n.map(v => `<td class="n">${n(v)}</td>`).join("")}<td class="n"><b>${n(q.t)}</b></td></tr>`; }).join("")}</tbody></table></div>
    ${R.length ? "" : `<div class="dw-note">No devices or cables on the floors yet.</div>`}`;
}
window.dwBldMatReq = function(id){
  if(typeof mrIsStaff === "function" && !mrIsStaff()) return toast("Material requests are for staff accounts");
  const F = dwBldFloors(id); if(!F.length) return; const T = (_dwB && _dwB.qty) || {}, rows = dwBldBoq(F, T.sys).filter(q => q.t > 0).map((q, i) => [i + 1, q.lb, q.m, q.sys, q.u, q.t]);
  if(!rows.length) return toast("The building has no quantities yet \u2014 place devices first");
  const h = _dwBHead(F, "All floors", "", {}); h.id = F[0].id; h.title = F[0].bld.nm || h.title; h.sheetNo = F[0].bld.no || "";
  window._mrNew = {d:h, rows, pick:rows.map(() => true), qty:rows.map(r => Number(r[5]) || 0), src:"store", need:"", notes:"", pri:"normal"}; mrNewPaint();
};

// ════════════════════════════════════════════════════════════════════════════
//  85 · STEEL CABLE TRAY WITH ITS REAL PIECES (v352)
//  A run of tray, ladder, basket or trunking drawn from v352 on is made of
//  straight lengths and real fittings: bends with their radius, equal and
//  unequal tees, crosses, reducers and risers where it changes level, each
//  with its finish, sheet thickness, supports and covers. The plan, the 3D
//  view, the schedule and the bill of quantities all read the same list of
//  pieces (dwTsNet), so they always agree.
//
//  t.rad (mm) says that a run has real fittings. A run drawn before v352 has
//  no t.rad: it looks, counts and prints as it did until "Use real fittings".
//
//  Sources. Tray: side heights 35, 60, 85, 110 mm, widths 50 to 600 mm, sheet
//  0.75 mm to 200 wide, 0.88 at 300, 1.0 from 400 (PohlCon RG, tested to
//  EN 61537); bends of 45° and 90°, equal and unequal tees, crosses, risers of
//  30°, 45°, 60°, 90°, straight, left and right reducers, fittings of 125 mm
//  radius, a support within 600 mm of every joint and one of its own for each
//  fitting (Metsec cable tray and ladder data). Ladder: sides 50, 100, 125,
//  150 mm, 1.5 mm steel, 2.0 mm from 125, rungs at 300 mm, radius 300, 450,
//  600, 750, 900 mm (Metsec). Basket: 54 mm sides, widths 50 to 600 mm, wires
//  3.9 to 5.9 mm, bends formed on site (Legrand Cablofil CF54). Finishes:
//  EN 10346, EN ISO 1461, EN ISO 2081, EN 13438. "Typical" sizes follow these
//  makers; the chosen maker's sheet decides.
//
//  Hooks: DW_TRAY, dwMepTrayPrims, dwMepTrayParts, dwMepTrayRows, dwMepBoq,
//  dwMepTrayHTML, dwMepNewTray, dw3MepTrays (33, 73), dwGsSheets (46).
// ════════════════════════════════════════════════════════════════════════════
const DW_TS_FIN = {
  pg: {lb:"Pre-galvanised steel",                sh:"PG",   std:"EN 10346",    c:"#B3BABF", m:"galv"},
  hdg:{lb:"Hot-dip galvanised steel",            sh:"HDG",  std:"EN ISO 1461", c:"#9CA4A9", m:"galv"},
  ez: {lb:"Electro-zinc plated steel",           sh:"EZ",   std:"EN ISO 2081", c:"#C6CCD0", m:"galv"},
  ss4:{lb:"Stainless steel 304",                 sh:"SS 304",  std:"1.4301",   c:"#C9CED2", m:"steel"},
  ss6:{lb:"Stainless steel 316L",                sh:"SS 316L", std:"1.4404",   c:"#CDD2D5", m:"steel"},
  pc: {lb:"Powder-coated steel",                 sh:"PC",   std:"EN 13438",    c:"#CBD0CC", m:"paint"}
};
const DW_TS_RAL = {"7035":["RAL 7035 light grey", "#CBD0CC"], "9016":["RAL 9016 white", "#F1F0EA"], "9005":["RAL 9005 black", "#1B1D1F"], "3000":["RAL 3000 red", "#A72920"], "5015":["RAL 5015 blue", "#2874B2"], "2003":["RAL 2003 orange", "#F67828"], "1021":["RAL 1021 yellow", "#EEC900"], "6018":["RAL 6018 green", "#57A639"]};
const DW_TS_SUP = {tr:"Trapeze hanger, two rods", cs:"C hanger, one side open", wb:"Wall bracket", fs:"Floor stand", dw:"Fixed straight to the surface", no:"None"};
const DW_TS_FL = {st:"Standard flange", rf:"Return flange, heavy duty"};
// what each kind starts with, and the radii its fittings are made in (mm)
const DW_TS_DEF = {
  tray:  {rad:125, fin:"pg",  sk:"tr", rads:[50, 75, 125, 150, 300, 450, 600]},
  ladder:{rad:300, fin:"hdg", sk:"tr", rads:[300, 450, 600, 750, 900]},
  basket:{rad:150, fin:"ez",  sk:"tr", rads:[100, 150, 200, 300]},
  trunk: {rad:0,   fin:"pg",  sk:"dw", rads:[0]}
};
const DW_TS_RUNG = [150, 200, 225, 250, 300];
// more of the sizes makers have; the old ones keep their place in the lists
if(typeof DW_TRAY !== "undefined"){
  const more = (k, f, L) => { const a = DW_TRAY[k] && DW_TRAY[k][f]; if(a) L.forEach(v => { if(!a.includes(v)) a.push(v); }); if(a) a.sort((x, y) => x - y); };
  more("tray", "W", [225, 250]); more("tray", "H", [35, 60, 85, 110]); more("ladder", "H", [50, 60]); more("basket", "W", [450]);
}
function dwTsOn(t, d){ return !!(t && t.rad != null && t.t !== "conduit" && DW_TRAY[t.t] && (!d || dwUpm(d))); }
function dwTsAny(d){ return !!dwUpm(d) && (d.trays || []).some(t => dwTsOn(t)); }
function dwTsFin(t){ const k = DW_TS_FIN[t.fin] ? t.fin : (DW_TS_DEF[t.t] || {}).fin || "pg", F = DW_TS_FIN[k]; return k === "pc" ? Object.assign({}, F, {k, c:(DW_TS_RAL[t.ral] || DW_TS_RAL["7035"])[1], std:F.std + ", " + (DW_TS_RAL[t.ral] ? "RAL " + t.ral : "RAL 7035")}) : Object.assign({k}, F); }
// sheet thickness: chosen, else what makers use for that size (mm); a basket's is its wire
function dwTsTh(t){
  const v = Number(t.th), T = DW_TRAY[t.t], w = Number(t.w) || T.dw, h = Number(t.h) || T.dh; if(v > 0) return {v, typ:false};
  return {v:t.t === "basket" ? (w <= 100 ? 3.9 : w <= 200 ? 4.4 : w <= 300 ? 5.5 : 5.9) : t.t === "ladder" ? (h >= 125 ? 2 : 1.5) : t.t === "trunk" ? (w <= 100 ? 1 : 1.2) : w <= 200 ? 0.75 : w <= 300 ? 0.9 : w <= 600 ? 1 : 1.5, typ:true};
}
function dwTsSp(t){ const v = Number(t.sp); return v > 0 ? Math.max(0.3, Math.min(6, v)) : (DW_TRAY[t.t] || DW_TRAY.tray).sup; }
function dwTsSk(t){ return DW_TS_SUP[t.sk] ? t.sk : (DW_TS_DEF[t.t] || {}).sk || "tr"; }
function dwTsZ(t){ return dwTrayZ(t); }

// ── The net: runs, legs and the pieces where they meet ──────────────────────
// Everything in metres on the plan. minHalf: half of the narrowest band the
// paper shows (plan only); 0 gives the real sizes (3D, counts).
const _dwTsC = [];
function _dwTsSig(d, mh){
  let a = 17, b = 91; const n = v => { const x = Math.round((Number(v) || 0) * 1e4) | 0; a = Math.imul(a ^ x, 0x01000193); b = (Math.imul(b, 31) + x) | 0; }, s = v => { const q = String(v == null ? "" : v); for(let i = 0; i < q.length; i++) n(q.charCodeAt(i) + 0.5); n(7); };
  n(dwUpm(d)); n(mh); (d.trays || []).forEach(t => { if(!dwTsOn(t)) return; s(t.id); s(t.t); n(t.w); n(t.h); n(dwTsZ(t)); n(t.vert); n(t.rad); n(t.ed ? 1 : 0); (t.pts || []).forEach(n); n(9.9); });
  return a + "," + b;
}
function dwTsNet(d, plan){
  const u = dwUpm(d); if(!u) return {runs:[], legs:[], nodes:[], by:{}};
  const mh = plan ? dwWpm(d) * 0.45 / u : 0, k = _dwTsSig(d, mh), hit = _dwTsC.find(q => q.k === k);
  // v370: a kept net holds the runs of the drawing it was made from: after undo, or in a copy, they are other objects with another finish, spacing or cover
  if(hit){ (d.trays || []).forEach(t => { const r = hit.N.by[t.id]; if(r) r.t = t; }); return hit.N; }
  const N = _dwTsBuild(d, u, mh); _dwTsC.unshift({k, N}); if(_dwTsC.length > 8) _dwTsC.pop(); return N;
}
function _dwTsBuild(d, u, mh){
  const runs = [], nodes = [], legs = [], by = {};
  (d.trays || []).forEach(t => {
    if(!dwTsOn(t)) return; const T = DW_TRAY[t.t], p = [], q = t.pts || [];
    for(let i = 0; i < q.length; i += 2){ const x = q[i] / u, y = q[i + 1] / u, l = p[p.length - 1]; if(!l || Math.hypot(x - l[0], y - l[1]) > 1e-3) p.push([x, y]); }
    if(p.length < 2) return; let w = (Number(t.w) || T.dw) / 1000, h = (Number(t.h) || T.dh) / 1000; if(t.t === "trunk" && t.ed){ const s = w; w = h; h = s; }
    const r = {t, id:t.id, ty:t.t, p, w, h, hw:Math.max(w / 2, mh), z:dwTsZ(t), rad:Math.max(0, Number(t.rad) || 0) / 1000, pins:[], legs:[]};
    let s = 0; r.s = [0]; for(let i = 1; i < p.length; i++){ s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); r.s.push(s); }
    runs.push(r); by[t.id] = r;
  });
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), mk = (x, y, ty) => { const n = {x, y, ty, arms:[]}; nodes.push(n); return n; };
  const pin = (r, s, n) => { if(!r.pins.some(q => q.n === n)) r.pins.push({s, n}); };
  // corners of each run, then its ends: on another run's corner or end, on its side, or free
  runs.forEach(r => { for(let i = 1; i < r.p.length - 1; i++){ let n = nodes.find(q => q.ty === r.ty && Math.hypot(q.x - r.p[i][0], q.y - r.p[i][1]) < 0.05 && !r.pins.some(z => z.n === q)); if(!n) n = mk(r.p[i][0], r.p[i][1], r.ty); pin(r, r.s[i], n); } });
  const free = [];
  runs.forEach(r => [0, r.p.length - 1].forEach(i => {
    const P = r.p[i], s0 = i && r.p.length > 3 && D(P, r.p[0]) < 0.05 && r.pins.find(z => !z.s); if(s0){ r.pins.push({s:r.s[i], n:s0.n}); return; }      // v370: a ring closed on its own start has a corner there too, not two open ends
    let b = null; nodes.forEach(q => { if(q.ty !== r.ty || r.pins.some(z => z.n === q)) return; const e = Math.hypot(q.x - P[0], q.y - P[1]); if(e <= Math.max(r.hw, q.hw || 0, 0.05) + 0.02 && (!b || e < b.e)) b = {q, e}; });
    if(b){ pin(r, r.s[i], b.q); b.q.hw = Math.max(b.q.hw || 0, r.hw); return; }
    const n = mk(P[0], P[1], r.ty); n.hw = r.hw; pin(r, r.s[i], n); free.push([r, i, n]);
  }));
  free.forEach(([r, i, n]) => {
    if(runs.some(o => o !== r && o.pins.some(q => q.n === n))) return; let b = null;
    runs.forEach(o => { if(o === r || o.ty !== r.ty) return; for(let j = 1; j < o.p.length; j++){ const A = o.p[j - 1], B = o.p[j], L = D(A, B), ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, t = (n.x - A[0]) * ux + (n.y - A[1]) * uy, e = Math.abs((n.x - A[0]) * -uy + (n.y - A[1]) * ux); if(t < -0.01 || t > L + 0.01 || e > o.hw + 0.06) continue; if(!b || e < b.e) b = {o, e, s:o.s[j - 1] + t, x:A[0] + ux * t, y:A[1] + uy * t}; } });
    if(!b) return; const near = b.o.pins.find(q => Math.abs(q.s - b.s) < Math.max(0.05, r.hw * 0.8)); if(near && near.n !== n){ r.pins.forEach(q => { if(q.n === n) q.n = near.n; }); n.gone = 1; return; }
    n.x = b.x; n.y = b.y; pin(b.o, b.s, n); void i;
  });
  // two runs that cross at the same level
  for(let a = 0; a < runs.length; a++) for(let c = a + 1; c < runs.length; c++){
    const A = runs[a], B = runs[c]; if(A.ty !== B.ty || Math.abs(A.z - B.z) > 0.03) continue;
    for(let i = 1; i < A.p.length; i++) for(let j = 1; j < B.p.length; j++){
      const p = A.p[i - 1], q = A.p[i], r = B.p[j - 1], s = B.p[j], x1 = q[0] - p[0], y1 = q[1] - p[1], x2 = s[0] - r[0], y2 = s[1] - r[1], den = x1 * y2 - y1 * x2; if(Math.abs(den) < 1e-9) continue;
      const k1 = ((r[0] - p[0]) * y2 - (r[1] - p[1]) * x2) / den, k2 = ((r[0] - p[0]) * y1 - (r[1] - p[1]) * x1) / den; if(k1 <= 0 || k1 >= 1 || k2 <= 0 || k2 >= 1) continue;
      const sa = A.s[i - 1] + k1 * Math.hypot(x1, y1), sb = B.s[j - 1] + k2 * Math.hypot(x2, y2), tol = Math.max(A.hw, B.hw) * 1.2; if(A.pins.some(v => Math.abs(v.s - sa) < tol) || B.pins.some(v => Math.abs(v.s - sb) < tol)) continue;
      const n = mk(p[0] + k1 * x1, p[1] + k1 * y1, A.ty); pin(A, sa, n); pin(B, sb, n);
    }
  }
  // the legs between pins, and the arms each node has
  runs.forEach(r => {
    r.pins.sort((a, b) => a.s - b.s);
    for(let i = 1; i < r.pins.length; i++){
      const a = r.pins[i - 1].n, b = r.pins[i].n; let A = [a.x, a.y], B = [b.x, b.y]; const ends = [i === 1 ? r.p[0] : null, i === r.pins.length - 1 ? r.p[r.p.length - 1] : null];
      // an end beside another run's end, in line with it, keeps its own line: a left or right reducer
      const dx = B[0] - A[0], dy = B[1] - A[1], L0 = Math.hypot(dx, dy); if(L0 < 1e-3) continue;
      if(r.pins.length === 2 && ends[0] && ends[1]){ const e0 = D(ends[0], A), e1 = D(ends[1], B); if((e0 > 0.004 || e1 > 0.004) && Math.max(e0, e1) <= r.hw + 0.2){ const o0 = (ends[0][0] - A[0]) * -dy / L0 + (ends[0][1] - A[1]) * dx / L0, o1 = (ends[1][0] - B[0]) * -dy / L0 + (ends[1][1] - B[1]) * dx / L0; const f = Math.abs(o0) > Math.abs(o1) ? o0 : o1; if(_dwTsLine(runs, a, r, dx / L0, dy / L0, f) || _dwTsLine(runs, b, r, dx / L0, dy / L0, f)){ A = [A[0] - dy / L0 * f, A[1] + dx / L0 * f]; B = [B[0] - dy / L0 * f, B[1] + dx / L0 * f]; } } }
      const L = D(A, B), ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, g = {r, a:A, b:B, L, ux, uy, c0:0, c1:0, n0:a, n1:b}; legs.push(g); r.legs.push(g);
      a.arms.push({g, e:0, ux, uy, an:Math.atan2(uy, ux), w:r.w, hw:r.hw, h:r.h, z:r.z, P:A}); b.arms.push({g, e:1, ux:-ux, uy:-uy, an:Math.atan2(-uy, -ux), w:r.w, hw:r.hw, h:r.h, z:r.z, P:B});
    }
  });
  const fit = []; nodes.forEach(n => { if(!n.gone && n.arms.length) _dwTsNode(n, fit); });
  // the run's own drop at its last end (Drops and risers)
  // v370: with that end on another run, the drop is at its first end; with both ends joined it still counts in the length (up0)
  runs.forEach(r => {
    const v = Number(r.t.vert) || 0; if(!(v > 0) || !r.legs.length) return; let g = r.legs[r.legs.length - 1], a = g.n1.arms[0], last = 1; if(g.n1.arms.length > 1){ g = r.legs[0]; a = g.n0.arms[0]; last = 0; if(g.n0.arms.length > 1){ r.up0 = v; return; } }
    const R = Math.min(r.rad, g.L * 0.4, v * 0.9); _dwTsCut(a, R); const P = last ? g.b : g.a; fit.push({ty:r.ty, kind:"riser", deg:90, dir:"out", R, dz:v, drop:1, arms:[a], own:r, x:P[0], y:P[1], z:r.z, zt:Math.max(0, r.z - v), cuts:[R]});
  });
  legs.forEach(g => { g.len = Math.max(0, g.L - g.c0 - g.c1); });
  return {runs, legs, nodes:nodes.filter(n => !n.gone), fit, by};
}
// Does another run of another width go on from this node in line with this one, beside its middle by f?
function _dwTsLine(runs, n, r, ux, uy, f){
  return runs.some(o => { if(o === r || Math.abs(o.w - r.w) < 0.001 || Math.abs(f) > Math.abs(o.w - r.w) / 2 + 0.03) return false; const q = o.pins.find(z => z.n === n); if(!q) return false;
    for(let i = 1; i < o.p.length; i++){ if(q.s < o.s[i - 1] - 1e-6 || q.s > o.s[i] + 1e-6) continue; const L = o.s[i] - o.s[i - 1], x = (o.p[i][0] - o.p[i - 1][0]) / L, y = (o.p[i][1] - o.p[i - 1][1]) / L; if(Math.abs(x * uy - y * ux) < 0.05) return true; } return false; });
}
const _dwTsA2 = a => { while(a < 0) a += Math.PI * 2; while(a >= Math.PI * 2) a -= Math.PI * 2; return a; };
// The pieces of one node: by level, then what joins the levels
function _dwTsNode(n, fit){
  const lv = []; n.arms.slice().sort((a, b) => b.z - a.z).forEach(a => { const L = lv[lv.length - 1]; if(L && Math.abs(L.z - a.z) < 0.03) L.arms.push(a); else lv.push({z:a.z, arms:[a]}); });
  if(lv.length === 1){ _dwTsPlane(n, lv[0].arms, fit); return; }
  for(let i = 0; i + 1 < lv.length; i++){
    const A = lv[i], B = lv[i + 1], dz = A.z - B.z, a = A.arms[0], b = B.arms[0];
    // a small step in a straight run: two 45° risers and a slope
    if(lv.length === 2 && A.arms.length === 1 && B.arms.length === 1 && a.ux * b.ux + a.uy * b.uy < -0.9 && dz <= 0.6){
      const R = Math.min(a.g.r.rad, b.g.r.rad), c = dz / 2 + (R + a.h / 2) * Math.tan(Math.PI / 8); [a, b].forEach(q => _dwTsCut(q, Math.min(c, q.g.L * 0.45)));
      fit.push({ty:n.ty, kind:"riser", deg:45, dir:"pair", R, dz, arms:[a, b], own:a.g.r, x:n.x, y:n.y, z:A.z, zt:B.z, cuts:[Math.min(c, a.g.L * 0.45), Math.min(c, b.g.L * 0.45)]}); continue;
    }
    const turn = A.arms.length === 1 && B.arms.length === 1 && Math.abs(a.ux * b.uy - a.uy * b.ux) > 0.3 ? 1 : 0;      // turning and changing level at one point
    if(A.arms.length === 1){ const R = Math.min(a.g.r.rad, a.g.L * 0.45, dz * 0.5); _dwTsCut(a, R); fit.push({ty:n.ty, kind:"riser", turn, deg:90, dir:"out", R, dz, arms:[a], own:a.g.r, x:n.x, y:n.y, z:A.z, zt:B.z + (B.arms.length === 1 ? dz / 2 : 0), cuts:[R]}); }
    else fit.push({ty:n.ty, kind:"vtee", dir:"down", dz, arms:A.arms, own:A.arms[0].g.r, x:n.x, y:n.y, z:A.z, zt:A.z, cuts:[]});
    if(B.arms.length === 1){ const R = Math.min(b.g.r.rad + b.h, b.g.L * 0.45, dz * 0.5); _dwTsCut(b, R); fit.push({ty:n.ty, kind:"riser", turn, deg:90, dir:"in", R, dz, arms:[b], own:b.g.r, x:n.x, y:n.y, z:B.z, zt:A.arms.length === 1 ? B.z + dz / 2 : A.z, cuts:[R]}); }
    else fit.push({ty:n.ty, kind:"vtee", dir:"up", dz, arms:B.arms, own:B.arms[0].g.r, x:n.x, y:n.y, z:B.z, zt:B.z, cuts:[]});
  }
  lv.forEach(L => { if(L.arms.length > 1) _dwTsPlane(n, L.arms, fit); });
}
function _dwTsCut(a, c){ if(a.e) a.g.c1 = Math.max(a.g.c1, c); else a.g.c0 = Math.max(a.g.c0, c); }
// A piece on one level: bend, reducer, tee, cross or a special one, with its outline
function _dwTsPlane(n, all, fit){
  // a run drawn back over itself, or two runs on one line: no piece joins arms that go the same way
  const arms = all.slice().sort((a, b) => b.w - a.w).filter((a, i, L) => !L.slice(0, i).some(b => a.ux * b.ux + a.uy * b.uy > 0.985)), k = arms.length; if(k < 2) return;
  const S = arms.slice().sort((a, b) => _dwTsA2(a.an) - _dwTsA2(b.an)), own = S.slice().sort((a, b) => b.w - a.w || (a.g.r.id < b.g.r.id ? -1 : 1))[0].g.r;
  const deg = (a, b) => Math.abs(Math.PI - Math.abs(Math.PI - _dwTsA2(b.an - a.an))) * 180 / Math.PI, F = {ty:n.ty, arms:S, own, x:n.x, y:n.y, z:S[0].z, cuts:[], w:Math.max(...S.map(a => a.w))};
  if(k === 2){
    const turn = 180 - deg(S[0], S[1]);
    if(turn < 3){
      if(Math.abs(S[0].w - S[1].w) < 0.001 && Math.abs(S[0].h - S[1].h) < 0.001){ if(S[0].g.r !== S[1].g.r) n.jo = own; return; }             // the run goes on; v370: two runs end to end still have one coupler between them
      const big = S[0].w >= S[1].w ? S[0] : S[1], sm = big === S[0] ? S[1] : S[0], L = Math.min(Math.max(0.15, Math.min(0.3, big.w - sm.w)), sm.g.L * 0.45), off = (sm.P[0] - big.P[0]) * -sm.uy + (sm.P[1] - big.P[1]) * sm.ux;
      _dwTsCut(sm, L); const e = (a, c, s) => [a.P[0] + a.ux * c - a.uy * s, a.P[1] + a.uy * c + a.ux * s];
      Object.assign(F, {kind:"red", deg:0, R:0, side:Math.abs(off) < 0.01 ? "s" : off > 0 ? "l" : "r", big, sm, cuts:S.map(a => a === sm ? L : 0)});
      const s1 = e(sm, L, sm.hw), s2 = e(sm, L, -sm.hw), o = [big.P[0] - big.uy * -big.hw, big.P[1] + big.ux * -big.hw], o2 = [big.P[0] - big.uy * big.hw, big.P[1] + big.ux * big.hw]; F.pa = [[o, s1], [o2, s2]]; F.poly = [o, s1, s2, o2]; fit.push(F); return;
    }
    F.kind = "bend"; F.deg = turn;
  } else {
    let pr = null; for(let i = 0; i < k; i++) for(let j = i + 1; j < k; j++) if(180 - deg(S[i], S[j]) < 6 && !pr) pr = [S[i], S[j]];
    F.kind = k === 3 ? (pr ? "tee" : "wye") : k === 4 ? "cross" : "spec"; F.main = pr; if(k === 3 && pr){ F.br = S.find(a => !pr.includes(a)); F.deg = Math.min(deg(pr[0], F.br), deg(pr[1], F.br)); }
  }
  // the radius, made smaller where the legs are too short for it
  const cor = S.map((a, i) => { const b = S[(i + 1) % k], g = _dwTsA2(b.an - a.an) || Math.PI * 2, th = Math.abs(Math.PI - g); if(th < 0.05) return {a, b, g, th:0};
    const la = [n.x - a.uy * a.hw, n.y + a.ux * a.hw], rb = [n.x + b.uy * b.hw, n.y - b.ux * b.hw], den = a.ux * b.uy - a.uy * b.ux, s = ((rb[0] - la[0]) * b.uy - (rb[1] - la[1]) * b.ux) / den; return {a, b, g, th, P:[la[0] + a.ux * s, la[1] + a.uy * s], out:g > Math.PI}; });
  const rad = Math.max(...S.map(a => a.g.r.rad)); let R = rad; const al = (a, P) => (P[0] - n.x) * a.ux + (P[1] - n.y) * a.uy;
  const RR = (c, r) => !rad ? 0 : c.out ? (k === 2 ? r + c.a.hw + c.b.hw : r) : r;
  cor.forEach(c => { if(!c.th) return; [c.a, c.b].forEach(a => { const av = a.g.L * ((a.e ? a.g.n0 : a.g.n1).arms.length > 1 ? 0.49 : 0.92), t = Math.tan(c.th / 2), x = av - al(a, c.P) - (c.out && k === 2 && rad ? (c.a.hw + c.b.hw) * t : 0); if(R * t > x) R = Math.max(0, x / t); }); });
  F.R = R; F.tight = R < rad - 0.002; F.rad = rad;
  const cut = new Map(S.map(a => [a, 0])); F.pa = [];
  cor.forEach(c => { if(!c.th){ c.pts = null; return; } const r = RR(c, R), t = r * Math.tan(c.th / 2), T1 = [c.P[0] + c.a.ux * t, c.P[1] + c.a.uy * t], T2 = [c.P[0] + c.b.ux * t, c.P[1] + c.b.uy * t]; c.pts = r > 1e-4 ? _dwTsArc(T1, T2, c.a, c.th, r, c.out) : Array.from({length:13}, () => c.P.slice()); [[c.a, T1], [c.b, T2]].forEach(([a, T]) => { if(al(a, T) > cut.get(a)) cut.set(a, al(a, T)); }); });
  S.forEach(a => { const c = Math.min(cut.get(a), a.g.L * 0.5); cut.set(a, c); F.cuts.push(c); _dwTsCut(a, c); });
  const L = a => [n.x + a.ux * cut.get(a) - a.uy * a.hw, n.y + a.uy * cut.get(a) + a.ux * a.hw], Q = a => [n.x + a.ux * cut.get(a) + a.uy * a.hw, n.y + a.uy * cut.get(a) - a.ux * a.hw];
  cor.forEach(c => { F.pa.push([L(c.a)].concat(c.pts || [], [Q(c.b)])); }); F.poly = [].concat(...F.pa); fit.push(F);
}
function _dwTsArc(A, B, a, th, r, out){
  // centre: square to the edge at A, on the side the edge turns to
  const s = out ? 1 : -1, nx = a.uy * s, ny = -a.ux * s, cx = A[0] + nx * r, cy = A[1] + ny * r, a0 = Math.atan2(A[1] - cy, A[0] - cx); let da = Math.atan2(B[1] - cy, B[0] - cx) - a0; while(da > Math.PI) da -= Math.PI * 2; while(da < -Math.PI) da += Math.PI * 2;
  const m = 12, o = []; for(let i = 0; i <= m; i++){ const q = a0 + da * i / m; o.push([cx + r * Math.cos(q), cy + r * Math.sin(q)]); } void th; return o;
}

// ── Words and counts ────────────────────────────────────────────────────────
const _dwTsMm = v => Math.round(v * 1000);
function _dwTsDeg(v){ const s = [30, 45, 60, 90].find(q => Math.abs(q - v) <= 4); return s ? {v:s, std:true} : {v:Math.round(v), std:false}; }
function _dwTsShort(ty){ return {tray:"cable tray", ladder:"cable ladder", basket:"wire basket", trunk:"trunking"}[ty] || "cable tray"; }
function dwTsFitLb(F, long){
  const a = F.arms[0], w = r => _dwTsMm(r.w), H = _dwTsMm(F.own.h), W = F.arms.map(w), rd = F.R != null && F.ty !== "trunk" && F.rad !== 0 && F.own.rad ? `, R ${_dwTsMm(F.own.rad)} mm` : ""; let s;
  if(F.kind === "bend"){ const g = _dwTsDeg(F.deg), same = W[0] === W[1]; s = `${g.v}° ${F.ty === "trunk" ? "elbow" : "flat bend"} ${same ? W[0] : Math.max(...W) + "/" + Math.min(...W)} × ${H} mm${rd}${g.std ? "" : ", made to angle"}`; }
  else if(F.kind === "red") s = `${{s:"Straight", l:"Left-hand", r:"Right-hand"}[F.side]} reducer ${w(F.big)} to ${w(F.sm)} × ${H} mm`;
  else if(F.kind === "tee"){ const m = Math.max(w(F.main[0]), w(F.main[1])), b = w(F.br), g = _dwTsDeg(F.deg), m2 = Math.min(w(F.main[0]), w(F.main[1])); s = `${b === m && m2 === m ? "Equal" : "Unequal"} tee ${m}${m2 !== m ? "/" + m2 : ""}${b === m && m2 === m ? "" : "/" + b} × ${H} mm${rd}${g.v === 90 ? "" : `, branch at ${g.v}°`}`; }
  else if(F.kind === "cross"){ const q = [...new Set(W)].sort((x, y) => y - x); s = `${q.length > 1 ? "Unequal cross " : "Cross "}${q.join("/")} × ${H} mm${rd}`; }
  else if(F.kind === "riser") s = F.dir === "pair" ? `45° riser ${w(a)} × ${H} mm${rd}` : `90° ${F.dir === "in" ? "inside" : "outside"} riser ${w(a)} × ${H} mm${rd}`;
  else if(F.kind === "vtee") s = `Vertical tee ${Math.max(...W)} × ${H} mm`;
  else s = `Special ${F.arms.length}-way piece ${Math.max(...W)} × ${H} mm`;
  return long ? `${s}, ${_dwTsShort(F.ty)}, ${dwTsFin(F.own.t).sh}${F.ty === "basket" && F.kind !== "red" ? ", formed on site" : ""}` : s;
}
function _dwTsFitN(F){ return F.kind === "riser" && F.dir === "pair" ? 2 : 1; }
// Where the supports stand: along each leg, and one under each piece. {x, y, ux, uy, r}
function dwTsSupports(N, r){
  const o = [], sp = dwTsSp(r.t); if(dwTsSk(r.t) === "no") return o;
  r.legs.forEach(g => { if(g.len < 0.05) return; const n = Math.max(1, Math.ceil(dwRound(g.len / sp, 4))); for(let i = 0; i < n; i++){ const s = g.c0 + g.len * (i + 0.5) / n; o.push({x:g.a[0] + g.ux * s, y:g.a[1] + g.uy * s, ux:g.ux, uy:g.uy, w:r.w}); } });
  N.fit.forEach(F => { if(F.own !== r || F.kind === "red" || F.kind === "riser" || F.kind === "vtee") return; const a = F.kind === "bend" ? _dwTsMid(F) : null; const q = F.main ? F.main[0] : F.arms[0]; o.push(a ? {x:a.x, y:a.y, ux:a.ux, uy:a.uy, w:F.w, f:1} : {x:F.x, y:F.y, ux:q.ux, uy:q.uy, w:F.w, f:1}); });
  return o;
}
function _dwTsMid(F){ const A = F.pa[0], B = F.pa[1]; if(!B || A.length !== B.length) return null; const m = A.length >> 1, p = A[m], q = B[B.length - 1 - m], L = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return {x:(p[0] + q[0]) / 2, y:(p[1] + q[1]) / 2, ux:(p[1] - q[1]) / L, uy:-(p[0] - q[0]) / L}; }
// The pieces of one run: {len (straight, with its drop), legs, fits, couplers, supports}
function dwTsRun(t, d){
  const N = dwTsNet(d), r = N.by[t.id], T = DW_TRAY[t.t]; if(!r) return null;
  const fits = N.fit.filter(F => F.own === r), arms = N.fit.reduce((s, F) => s + F.arms.filter(a => a.g.r === r).length, 0);
  let up = r.up0 || 0; N.fit.forEach(F => { if(F.kind !== "riser" || F.own !== r) return; up += F.dir === "pair" ? Math.max(0, F.dz * Math.SQRT2 - F.dz * 0.4) : Math.max(0, Math.abs(F.z - F.zt) - F.R); });
  const flat = r.legs.reduce((s, g) => s + g.len, 0), len = flat + up, pcs = r.legs.reduce((s, g) => s + (g.len > 0.02 ? Math.ceil(dwRound(g.len / T.piece, 3)) - 1 : 0), 0);
  const lone = r.legs.length ? [r.legs[0].n0, r.legs[r.legs.length - 1].n1].filter(n => n.arms.length === 1).length : 0;
  return {N, r, len, flat, up, fits, couplers:pcs + arms + N.nodes.filter(n => n.jo === r).length, pieces:Math.max(len > 0.01 ? 1 : 0, Math.ceil(dwRound(len / T.piece, 3))), supports:dwTsSupports(N, r).length, free:lone};
}
if(typeof dwMepTrayParts === "function"){
  const _dwTsParts = dwMepTrayParts;
  dwMepTrayParts = function(t, d){
    if(!dwTsOn(t, d)) return _dwTsParts(t, d); const Q = dwTsRun(t, d), L = dwMepTrayLen(t, d); if(!Q) return _dwTsParts(t, d);
    const n = k => Q.fits.reduce((s, F) => s + (k.includes(F.kind) ? _dwTsFitN(F) : 0), 0);
    return {len:L.total, ok:L.ok, pieces:Q.pieces, couplers:Q.couplers, bends:n(["bend", "riser"]), tees:n(["tee", "wye", "cross", "vtee", "spec"]), supports:Q.supports, covers:t.t === "trunk" || t.lid ? Q.pieces : 0, ts:Q};
  };
}
function _dwTsFitList(Q){ const o = {}; Q.fits.forEach(F => { const k = dwTsFitLb(F); o[k] = (o[k] || 0) + _dwTsFitN(F); }); return Object.keys(o).map(k => `${o[k]} × ${k}`); }
// Warnings of one run
function dwTsChecks(t, d){
  const out = [], Q = dwTsRun(t, d); if(!Q) return out; const rad = Q.r.rad * 1000;
  if(Q.fits.some(F => F.tight)) out.push(`A leg is too short for a ${Math.round(rad)} mm radius: the piece is drawn smaller. Use a smaller radius or move the corner.`);
  if(Q.fits.some(F => F.turn)) out.push("A run turns and changes level at one point: standard risers don't do both. Turn first, then change level a little further on.");
  if(rad > 0){ let w = null; dwMepTrayFill(t, d).cabs.forEach(c => { const C = DW_CABLES[c.t] || {}, od = _dwmOd(c), m = od * (C.fib ? 10 : C.pw ? 8 : C.cu ? 4 : 6); if(m > rad + 0.5 && (!w || m > w.m)) w = {c, m}; }); if(w) out.push(`Radius ${Math.round(rad)} mm is tight for ${w.c.tag || "a cable"}: about ${Math.round(w.m)} mm is needed for its diameter.`); }
  return out;
}

// ── Plan ────────────────────────────────────────────────────────────────────
if(typeof dwMepTrayPrims === "function"){
  const _dwTsPrims = dwMepTrayPrims;
  dwMepTrayPrims = function(t, d, opt){
    if(!dwTsOn(t, d)) return _dwTsPrims(t, d, opt);
    const N = dwTsNet(d, true), r = N.by[t.id], u = dwUpm(d), o = opt || {}, T = DW_TRAY[t.t]; if(!r) return _dwTsPrims(t, d, opt);
    const F0 = dwMepTrayFill(t, d), col = o.color || (F0.over ? "#D50000" : T.c), out = [], ty = t.t, wpm = dwWpm(d) / u, fill = ty === "ladder" ? null : dwHexMix(col, ty === "trunk" ? 0.7 : 0.82);
    const flat = P => P.reduce((a, q) => (a.push(q[0] * u, q[1] * u), a), []), ring = P => out.push({t:"p", pts:flat(P), z:true, st:col, fi:fill, op:fill ? 0.55 : 1, lw:0.25}), segs = [], line = (a, b) => segs.push(a[0] * u, a[1] * u, b[0] * u, b[1] * u);
    const step = ty === "ladder" ? Math.max((Number(t.rs) || 300) / 1000, wpm * 1.2) : Math.max(0.15, wpm * 0.8), mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    r.legs.forEach(g => {
      if(g.len < 1e-3) return; const h = r.hw, at = (s, w) => [g.a[0] + g.ux * s - g.uy * w, g.a[1] + g.uy * s + g.ux * w], s0 = g.c0, s1 = g.L - g.c1; ring([at(s0, h), at(s1, h), at(s1, -h), at(s0, -h)]);
      if(ty === "ladder"){ const n = Math.max(1, Math.round(g.len / step)); for(let i = 0; i < n; i++){ const s = s0 + g.len * (i + 0.5) / n; line(at(s, h), at(s, -h)); } }
      else if(ty === "basket") for(let s = s0 + step / 2; s < s1; s += step) line(at(Math.max(s0, s - step / 2), h), at(Math.min(s1, s + step / 2), -h));
      else if(ty === "tray") out.push({t:"p", pts:flat([at(s0, 0), at(s1, 0)]), z:false, st:col, lw:0.12, dash:[0.6, 0.8]});
    });
    N.fit.forEach(F => {
      if(F.own !== r) return;
      if(F.kind === "riser"){
        const a = F.arms[0], h = a.hw, e = Math.max(a.h, wpm * 0.8) / 2, at = (q, s, w) => [q.P[0] + q.ux * s - q.uy * w, q.P[1] + q.uy * s + q.ux * w];
        F.arms.forEach((q, i) => ring([at(q, 0, h), at(q, F.cuts[i], h), at(q, F.cuts[i], -h), at(q, 0, -h)]));
        const x = (s, w) => [F.x + a.ux * s - a.uy * w, F.y + a.uy * s + a.ux * w]; if(F.dir !== "pair"){ ring([x(-e, h), x(e, h), x(e, -h), x(-e, -h)]); line(x(-e, h), x(e, -h)); if(F.dir === "in") line(x(-e, -h), x(e, h)); }
        else { const s = F.dz / 2; line(x(-s, h), x(-s, -h)); line(x(s, h), x(s, -h)); line(x(-s, 0), x(s, 0)); }
        if(o.label !== false && (F.drop || F.dir !== "in")){ const s = `${F.drop || F.dir === "out" ? "drop" : "step"} ${dwRound(F.dz, 2)} m`; let an = a.an * 180 / Math.PI + 90; if(an > 90) an -= 180; if(an <= -90) an += 180; const p = x(-e - dwTxtH(d) / u * 0.5, 0); out.push({t:"x", s, x:p[0] * u, y:p[1] * u, h:dwTxtH(d) * 0.6, r:an, al:"c", va:"m", co:col, b:false, halo:true, lb:{p:5}}); }
        return;
      }
      if(!F.poly) return; ring(F.poly);
      const A = F.pa[0], B = F.pa[1] && F.pa[1].slice().reverse(), two = F.arms.length === 2 && B && A.length === B.length;
      if(ty === "ladder" || ty === "basket"){
        if(two){ const m = Math.max(1, Math.round(Math.max(_dwTsPl(A), _dwTsPl(B)) / step)); for(let i = 0; i < m; i++){ const k = (i + 0.5) / m; line(_dwTsAt(A, k), _dwTsAt(B, k)); } }
        else F.arms.forEach((a, i) => { const c = F.cuts[i]; for(let s = c - step / 2; s > 0; s -= step) line([F.x + a.ux * s - a.uy * a.hw, F.y + a.uy * s + a.ux * a.hw], [F.x + a.ux * s + a.uy * a.hw, F.y + a.uy * s - a.ux * a.hw]); });
      } else if(ty === "tray"){ if(two) out.push({t:"p", pts:flat(A.map((q, i) => mix(q, B[i], 0.5))), z:false, st:col, lw:0.12, dash:[0.6, 0.8]}); else F.arms.forEach((a, i) => out.push({t:"p", pts:flat([[F.x, F.y], [F.x + a.ux * F.cuts[i], F.y + a.uy * F.cuts[i]]]), z:false, st:col, lw:0.12, dash:[0.6, 0.8]})); }
    });
    if(segs.length) out.push({t:"l", segs, st:col, lw:0.15});
    if(t.div && ty !== "trunk") r.legs.forEach(g => { if(g.len > 0.01) out.push({t:"p", pts:flat([[g.a[0] + g.ux * g.c0 - g.uy * r.hw * 0.3, g.a[1] + g.uy * g.c0 + g.ux * r.hw * 0.3], [g.a[0] + g.ux * (g.L - g.c1) - g.uy * r.hw * 0.3, g.a[1] + g.uy * (g.L - g.c1) + g.ux * r.hw * 0.3]]), z:false, st:col, lw:0.2}); });
    if(o.label !== false){      // beside its longest straight length, clear of the fittings and of the devices with their numbers
      const words = [(F0.over ? "⚠ " : "") + (t.tag || ""), dwMepTraySize(t), dwTrayAt(t), F0.n ? Math.round(F0.pct) + "% fill" : ""].filter(Boolean).join(" · ");
      const q = _dwTsSpot(r, d, words, dwTxtH(d) * 0.8, u); if(q) out.push({t:"x", s:words, x:q.x, y:q.y, h:dwTxtH(d) * 0.8, r:q.r, al:"c", va:q.va, co:col, b:true, halo:true, lb:{p:4.5, fb:q.fb, o:q.o}});
    }
    return out;
  };
}
// Where the words of a run stand: the middle of its longest leg if nothing is there, else the next free place along it, on
// its other side or on its next legs. With no free place, the one with the least under it.
function _dwTsSpot(r, d, words, h, u){
  const L = r.legs.filter(g => g.len > 0).sort((a, b) => b.len - a.len).slice(0, 4); if(!L.length) return null;
  const R = dwSymR(d), H = dwTxtH(d), em = typeof dwTextEm === "function" ? dwTextEm(words, true) : words.length * 0.6, w = em * h, box = typeof _dwLbBox === "function" ? _dwLbBox : null;
  const P = r.p, x0 = Math.min(...P.map(q => q[0])) * u - w, x1 = Math.max(...P.map(q => q[0])) * u + w, y0 = Math.min(...P.map(q => q[1])) * u - w, y1 = Math.max(...P.map(q => q[1])) * u + w, B = [];
  if(box) (d.items || []).forEach(it => { const x = Number(it.x) || 0, y = Number(it.y) || 0; if(x < x0 || x > x1 || y < y0 || y > y1) return; B.push([x - R, y - R, x + R, y + R]); if(it.tag){ const l = DW_LABEL_POS[it.lp] || DW_LABEL_POS.br; B.push(box(x + l[0] * R, y + l[1] * R, H, 0, l[2], l[3], typeof dwTextEm === "function" ? dwTextEm(it.tag, true) : it.tag.length * 0.6)); } });
  const Wl = (d.walls || []).filter(q => q && q.a && q.b && Math.min(q.a[0], q.b[0]) < x1 && Math.max(q.a[0], q.b[0]) > x0 && Math.min(q.a[1], q.b[1]) < y1 && Math.max(q.a[1], q.b[1]) > y0), inW = (x, y) => Wl.some(q => { const dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], m = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - q.a[0]) * dx + (y - q.a[1]) * dy) / m)); return Math.hypot(x - q.a[0] - dx * k, y - q.a[1] - dy * k) < (Number(q.t) || 0.2) * u / 2 + h * 0.3; });
  let best = null;
  L.forEach((g, i) => { let an = Math.atan2(g.uy, g.ux) * 180 / Math.PI; if(an > 90) an -= 180; if(an <= -90) an += 180; const q = an * Math.PI / 180, off = r.hw * u + dwTxtH(d) * 0.35, free = Math.max(0, g.len * u - w) / 2;
    for(const side of [1, -1]) for(const k of free > 0 ? [0, 0.5, -0.5, 1, -1] : [0]){
      const s = g.c0 + g.len / 2 + k * free / u, x = (g.a[0] + g.ux * s) * u - Math.sin(q) * off * side, y = (g.a[1] + g.uy * s) * u + Math.cos(q) * off * side, va = side > 0 ? "b" : "t";
      let n = i && !(free > 0) ? 3 : 0; if(B.length){ const b = box(x, y, h, an, "c", va, em); B.forEach(c => { if(c[0] < b[2] && c[2] > b[0] && c[1] < b[3] && c[3] > b[1]) n++; }); }
      if(Wl.length) for(const j of [-0.5, -0.25, 0, 0.25, 0.5]) if(inW(x + g.ux * w * j - Math.sin(q) * h * 0.5 * side, y + g.uy * w * j + Math.cos(q) * h * 0.5 * side)) n += 0.4;
      if(!best || n < best.n) best = {n, x, y, r:an, va, fb:Math.cos(q) * g.ux + Math.sin(q) * g.uy > 0 ? [free * (1 - k), free * (1 + k)] : [free * (1 + k), free * (1 - k)], o:off * side}; if(!n) return; } });
  return best;
}
// A cable that lies in a run has its words where it is alone, on its way to the run: in the run all of them would stand on one line
if(typeof dwCablePrims === "function"){
  const _dwTsCbPrims = dwCablePrims;
  dwCablePrims = function(c, d, opt){
    const out = _dwTsCbPrims(c, d, opt); if(!d || !(c.tr || []).length || opt && opt.label === false) return out;
    const P = out.find(p => p.t === "x" && p.lb), u = dwUpm(d); if(!P || !u || !(d.trays || []).some(t => c.tr.includes(t.id) && dwTsOn(t, d))) return out;
    try{
      const D = Object.assign({}, d, {cables:[c]}), q = _dwTsLaid(D, dwTsNet(d))[0]; if(!q || !q.parts.length) return out; let b = null;
      _dwTsRest(c, q, u).forEach(r => { const p = r.pts; for(let i = 2; i < p.length; i += 2){ const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if(!b || l > b.l) b = {l, x:(p[i] + p[i - 2]) / 2, y:(p[i + 1] + p[i - 1]) / 2, a:Math.atan2(p[i + 1] - p[i - 1], p[i] - p[i - 2]) * 180 / Math.PI}; } });
      if(!b || b.l < 0.7 * P.h * (typeof dwTextEm === "function" ? dwTextEm(P.s, false) : P.s.length * 0.55)) return out; if(b.a > 90.01) b.a -= 180; if(b.a < -89.99) b.a += 180; { const q = b.a * Math.PI / 180, o = P.lb.o || 0; P.x = b.x - Math.sin(q) * o; P.y = b.y + Math.cos(q) * o; } P.r = b.a; P.lb = Object.assign({}, P.lb, {L:b.l});
    }catch(e){ console.warn("cable words", e); }
    return out;
  };
}
function _dwTsPl(p){ let s = 0; for(let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
// The point a share k along a line, by its points (both edges of a bend have as many)
function _dwTsAt(p, k){ const L = _dwTsPl(p) * k; let s = 0; for(let i = 1; i < p.length; i++){ const q = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if(s + q >= L && q > 0){ const f = (L - s) / q; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]; } s += q; } return p[p.length - 1].slice(); }

// ── 3D ──────────────────────────────────────────────────────────────────────
// Everything of one finish goes into one or two meshes, so a floor full of
// tray costs the phone a few draw calls and not thousands.
function _dwTsSoup(){
  const M = new Map(), at = k => { let s = M.get(k); if(!s) M.set(k, s = {p:[], n:[], u:[], i:[]}); return s; };
  const S = {M};
  S.quad = (k, a, b, c, d, ua, ub, uc, ud) => {
    const s = at(k), o = s.p.length / 3, x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2]; let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2, L = Math.hypot(nx, ny, nz);
    if(L < 1e-12){ const x3 = c[0] - a[0], y3 = c[1] - a[1], z3 = c[2] - a[2]; nx = y1 * z3 - z1 * y3; ny = z1 * x3 - x1 * z3; nz = x1 * y3 - y1 * x3; L = Math.hypot(nx, ny, nz) || 1; } nx /= L; ny /= L; nz /= L;
    s.p.push(...a, ...b, ...c, ...d); for(let i = 0; i < 4; i++) s.n.push(nx, ny, nz); s.u.push(...(ua || [0, 0]), ...(ub || [0, 0]), ...(uc || [0, 0]), ...(ud || [0, 0])); s.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  // a bar from p to q, sides a × b (a along the given side vector)
  S.bar = (k, p, q, a, b, sd) => {
    let t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; const L = Math.hypot(...t); if(L < 1e-5) return; t = t.map(v => v / L); let v = sd || (Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [-t[1], t[0], 0]); const dt = v[0] * t[0] + v[1] * t[1] + v[2] * t[2]; v = [v[0] - dt * t[0], v[1] - dt * t[1], v[2] - dt * t[2]]; const vl = Math.hypot(...v) || 1; v = v.map(x => x / vl); const w = [t[1] * v[2] - t[2] * v[1], t[2] * v[0] - t[0] * v[2], t[0] * v[1] - t[1] * v[0]];
    const c = (o, i, j) => [0, 1, 2].map(n => o[n] + v[n] * a / 2 * i + w[n] * b / 2 * j), A = [c(p, -1, -1), c(p, 1, -1), c(p, 1, 1), c(p, -1, 1)], B = [c(q, -1, -1), c(q, 1, -1), c(q, 1, 1), c(q, -1, 1)];
    for(let i = 0; i < 4; i++){ const j = (i + 1) % 4; S.quad(k, A[i], A[j], B[j], B[i]); } S.quad(k, A[3], A[2], A[1], A[0]); S.quad(k, B[0], B[1], B[2], B[3]);
  };
  S.build = (root, K, matOf) => { M.forEach((s, k) => { if(!s.i.length) return; const m = K.put ? K.put(root, _dwTsGeo(s), matOf(k)) : null; if(m){ m.userData.ts = 1; } else { const q = new THREE.Mesh(_dwTsGeo(s), matOf(k)); q.castShadow = true; root.add(q); } }); };
  return S;
}
function _dwTsGeo(s){ const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(s.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(s.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(s.u, 2)); g.setIndex(s.i); return g; }
function _dwTsAdd(a, b, k){ return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
function _dwTsMix(a, b, k){ return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
// The section carried along stations {L, R (its two bottom edges), U (up)}
function _dwTsSweep(S, st, o){
  const k = o.k, h = o.h, n = st.length, len = [0]; if(n < 2) return; for(let i = 1; i < n; i++){ const a = _dwTsMix(st[i - 1].L, st[i - 1].R, 0.5), b = _dwTsMix(st[i].L, st[i].R, 0.5); len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
  const tot = len[n - 1]; if(tot < 1e-4) return; const top = (s, e, v) => _dwTsAdd(e ? s.R : s.L, s.U, v == null ? h : v), W = s => Math.hypot(s.L[0] - s.R[0], s.L[1] - s.R[1], s.L[2] - s.R[2]) || 1, inn = (s, e, p, v) => _dwTsMix(p, _dwTsAdd(p, e ? [s.L[0] - s.R[0], s.L[1] - s.R[1], s.L[2] - s.R[2]] : [s.R[0] - s.L[0], s.R[1] - s.L[1], s.R[2] - s.L[2]], 1), v / W(s));
  const at = v => { let i = 1; while(i < n - 1 && len[i] < v) i++; const f = (v - len[i - 1]) / ((len[i] - len[i - 1]) || 1), a = st[i - 1], b = st[i]; return {L:_dwTsMix(a.L, b.L, f), R:_dwTsMix(a.R, b.R, f), U:_dwTsMix(a.U, b.U, f)}; };
  const uv = (s, i, e) => [len[i] + (o.s0 || 0), e * W(s)], strip = (kk, f, g, u) => { for(let i = 1; i < n; i++){ const a = st[i - 1], b = st[i]; S.quad(kk, f(a), g(a), g(b), f(b), u ? uv(a, i - 1, 0) : null, u ? uv(a, i - 1, 1) : null, u ? uv(b, i, 1) : null, u ? uv(b, i, 0) : null); } };
  if(o.ty === "trunk"){
    strip(k, s => s.L, s => s.R); [0, 1].forEach(e => strip(k, s => e ? s.R : s.L, s => top(s, e, h * 0.86)));
    const e2 = 0.0015; strip(k, s => inn(s, 0, top(s, 0, h), -e2), s => inn(s, 1, top(s, 1, h), -e2)); [0, 1].forEach(e => strip(k, s => inn(s, e, top(s, e, h), -e2), s => inn(s, e, top(s, e, h * 0.82), -e2)));      // the lid, a little wider, over the sides
  } else if(o.ty === "ladder"){
    [0, 1].forEach(e => { const p = s => e ? s.R : s.L; strip(k, p, s => top(s, e)); strip(k, p, s => inn(s, e, p(s), 0.02)); strip(k, s => top(s, e), s => inn(s, e, top(s, e), 0.02)); });
    const m = Math.max(1, Math.round(tot / o.rs)); for(let i = 0; i < m; i++){ const s = at(tot * (i + 0.5) / m); S.bar(k, inn(s, 0, _dwTsAdd(s.L, s.U, 0.022), 0.002), inn(s, 1, _dwTsAdd(s.R, s.U, 0.022), 0.002), 0.041, 0.021, null); }
  } else if(o.ty === "basket"){
    const q = o.wire, w0 = W(st[0]), nl = Math.max(2, Math.min(14, Math.round(w0 / 0.05))), nz = Math.max(1, Math.round(h / 0.027)); for(let j = 0; j <= nl; j++) for(let i = 1; i < n; i++) S.bar(k, _dwTsMix(st[i - 1].L, st[i - 1].R, j / nl), _dwTsMix(st[i].L, st[i].R, j / nl), q, q); [0, 1].forEach(e => { for(let j = 1; j <= nz; j++) for(let i = 1; i < n; i++) S.bar(k, top(st[i - 1], e, h * j / nz), top(st[i], e, h * j / nz), q, q); });
    const m = Math.max(1, Math.round(tot / o.step)); for(let i = 0; i <= m; i++){ const s = at(Math.min(tot, tot * i / m)); S.bar(k, s.L, s.R, q, q, s.U); [0, 1].forEach(e => S.bar(k, e ? s.R : s.L, top(s, e), q, q)); }
  } else {
    strip(o.kp, s => s.L, s => s.R, true); const lip = o.fl === "rf" ? 0.022 : 0.012; [0, 1].forEach(e => { const p = s => e ? s.R : s.L; strip(k, p, s => top(s, e)); strip(k, s => top(s, e), s => inn(s, e, top(s, e), lip)); if(o.fl === "rf") strip(k, s => inn(s, e, top(s, e), lip), s => inn(s, e, top(s, e, h - 0.012), lip)); });
  }
  if(o.lid && o.ty !== "trunk"){ strip(o.lid === "v" ? o.kp : k, s => inn(s, 0, top(s, 0, h + 0.002), -0.002), s => inn(s, 1, top(s, 1, h + 0.002), -0.002), true); [0, 1].forEach(e => strip(k, s => inn(s, e, top(s, e, h + 0.002), -0.002), s => inn(s, e, top(s, e, h - 0.013), -0.002))); }
  if(o.div) strip(k, s => _dwTsMix(s.L, s.R, 0.35), s => _dwTsAdd(_dwTsMix(s.L, s.R, 0.35), s.U, h * 0.92));
}
// A tee, a cross or a special piece: its floor, its curved sides and what crosses it
function _dwTsPlate(S, F, o, z){
  const P = q => [q[0], q[1], z], up = [0, 0, 1], k = o.k, h = o.h, c = [F.x, F.y];
  const wall = (p, q, h0, h1, kk) => S.quad(kk || k, [p[0], p[1], z + h0], [q[0], q[1], z + h0], [q[0], q[1], z + h1], [p[0], p[1], z + h1]), fan = (zz, kk) => { for(let i = 0; i < F.poly.length; i++){ const a = F.poly[i], b = F.poly[(i + 1) % F.poly.length]; S.quad(kk, [c[0], c[1], zz], [a[0], a[1], zz], [b[0], b[1], zz], [b[0], b[1], zz], c, a, b, b); } };
  const lip = (p, q, w, zz) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if(L < 1e-5) return; const nx = (q[1] - p[1]) / L * -1, ny = (q[0] - p[0]) / L, s = (c[0] - p[0]) * nx + (c[1] - p[1]) * ny > 0 ? 1 : -1; S.quad(k, [p[0], p[1], zz], [q[0], q[1], zz], [q[0] + nx * w * s, q[1] + ny * w * s, zz], [p[0] + nx * w * s, p[1] + ny * w * s, zz]); };
  if(o.ty === "tray") fan(z, o.kp); if(o.ty === "trunk"){ fan(z, k); fan(z + h, k); } if(o.lid && o.ty !== "trunk") fan(z + h + 0.002, o.lid === "v" ? o.kp : k);
  F.pa.forEach(p => { for(let i = 1; i < p.length; i++){ const a = p[i - 1], b = p[i]; if(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5) continue; if(o.ty === "basket"){ const nz = Math.max(1, Math.round(h / 0.027)); for(let j = 0; j <= nz; j++) S.bar(k, [a[0], a[1], z + h * j / nz], [b[0], b[1], z + h * j / nz], o.wire, o.wire); } else { wall(a, b, 0, h); lip(a, b, o.ty === "ladder" ? 0.02 : 0.012, z + h); if(o.ty === "ladder") lip(a, b, 0.02, z); } } });
  if(o.ty === "ladder" || o.ty === "basket") F.arms.forEach((a, i) => {
    const cu = F.cuts[i], e = (s, w) => [F.x + a.ux * s - a.uy * w, F.y + a.uy * s + a.ux * w, z + (o.ty === "ladder" ? 0.022 : 0)], hw = a.w / 2, in0 = o.ty === "ladder" ? Math.max(0.02, cu - 0.6 * cu) : 0, st = o.ty === "ladder" ? Math.min(0.3, Math.max(0.15, cu / 2.2)) : 0.1;
    for(let s = cu - st / 2; s > in0; s -= st) o.ty === "ladder" ? S.bar(k, e(s, hw), e(s, -hw), 0.041, 0.021) : S.bar(k, e(s, hw), e(s, -hw), o.wire, o.wire);
    if(o.ty === "basket"){ const nl = Math.max(2, Math.round(a.w / 0.05)); for(let j = 0; j <= nl; j++){ const w = -hw + a.w * j / nl; S.bar(k, e(cu, w), e(0, w), o.wire, o.wire); } }
  });
  if(o.ty === "ladder" && F.main){ const m = F.main[0], e = (s, w) => [F.x + m.ux * s - m.uy * w, F.y + m.uy * s + m.ux * w, z + 0.022]; S.bar(k, e(0, m.w / 2), e(0, -m.w / 2), 0.041, 0.021); }
  void P; void up;
}
function dwTs3D(root, X, Y, mat, list){
  const Sc = _dw3, d = Sc.d, N = dwTsNet(d), K = _dw3MdKit(mat), S = _dwTsSoup(), cut = dw3CutH(), u = dwUpm(d) || 1, x0 = X(0), y0 = Y(0), kx = X(u) - x0, ky = Y(u) - y0, rich = K.rl && K.det && K.det() >= 1, col = {};
  const P = (p, z) => [x0 + p[0] * kx, y0 + p[1] * ky, z], tot = N.legs.reduce((s, g) => s + (g.r.ty === "basket" ? g.len : 0), 0), opt = r => { const F = dwTsFin(r.t), k = F.c + "|" + F.m + "|" + F.lb; col[k] = F; return {ty:r.ty, h:r.h, k, kp:k + "|p", fl:r.t.fl, lid:r.t.lid ? (r.t.lvt ? "v" : "s") : "", div:!!r.t.div && r.ty !== "trunk", rs:Math.max(0.1, (Number(r.t.rs) || 300) / 1000), wire:Math.max(0.0039, dwTsTh(r.t).v / 1000) * (rich ? 1 : 1.5), step:(rich ? 0.1 : 0.2) * Math.max(1, tot / 250)}; };
  const U = [0, 0, 1], ids = new Set(list.map(t => t.id));
  N.runs.forEach(r => {
    if(!ids.has(r.id) || r.z > cut) return; const o = opt(r), z = r.z, hw = r.w / 2, big = N.runs.length > 60;
    r.legs.forEach(g => {
      if(g.len < 1e-3) return; const e = (s, w) => P([g.a[0] + g.ux * s - g.uy * w, g.a[1] + g.uy * s + g.ux * w], z), s0 = g.c0, s1 = g.L - g.c1;
      _dwTsSweep(S, [{L:e(s0, hw), R:e(s0, -hw), U}, {L:e(s1, hw), R:e(s1, -hw), U}], Object.assign({s0}, o));
      // couplers: a plate on each side where two lengths meet, and where a piece starts
      if(rich && !big && r.ty !== "trunk"){ const pc = (DW_TRAY[r.ty] || {}).piece || 3, J = []; for(let s = pc; s < g.len - 0.05; s += pc) J.push(s0 + s); if(s0 > 0.01 && g.n0.arms.length > 1) J.push(s0); if(g.c1 > 0.01 && g.n1.arms.length > 1) J.push(s1); J.forEach(s => [-1, 1].forEach(q => { const w = q * (hw + 0.002), a = e(s - 0.075, w), b = e(s + 0.075, w); a[2] += r.h * 0.5; b[2] += r.h * 0.5; S.bar(o.k, a, b, 0.003, r.ty === "basket" ? 0.02 : r.h * 0.62, [-g.uy, g.ux, 0]); if(r.ty !== "basket") [-0.045, 0.045].forEach(v => { const c = e(s + v, w + q * 0.0015), c2 = e(s + v, w + q * 0.0065); c[2] += r.h * 0.5; c2[2] += r.h * 0.5; S.bar("bolt", c, c2, 0.011, 0.011); }); })); }
    });
  });
  N.fit.forEach(F => {
    const r = F.own; if(!ids.has(r.id) || F.z > cut) return; const o = opt(r), z = F.z;
    if(F.kind === "red"){ const a = F.pa; o.h = r.h; _dwTsSweep(S, [{L:P(a[0][0], z), R:P(a[1][0], z), U}, {L:P(a[0][1], z), R:P(a[1][1], z), U}], o); return; }
    if(F.kind === "bend"){ const A = F.pa[0], B = F.pa[1].slice().reverse(), n = A.length, st = []; for(let i = 0; i < n; i++){ if(i && Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]) + Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1]) < 1e-5) continue; st.push({L:P(A[i], z), R:P(B[i], z), U}); } _dwTsSweep(S, st, o); return; }
    if(F.kind === "riser"){
      const one = (a, c, zEnd, sgn, dir) => { // sgn 1: the run turns down, -1: it turns up; the bottom follows an arc
        const hw = a.w / 2, u2 = [a.ux, a.uy], R = Math.max(0.004, Math.min(F.R || 0.004, c)), st = [], m = 8, pt = (s, zz, w, U2) => ({p:[a.P[0] + u2[0] * s - u2[1] * w, a.P[1] + u2[1] * s + u2[0] * w], z:zz, U:U2});
        const add = (s, zz, us, uz) => { const l = pt(s, zz, hw), q = pt(s, zz, -hw); st.push({L:P(l.p, zz), R:P(q.p, zz), U:[u2[0] * us, u2[1] * us, uz]}); };
        for(let i = 0; i <= m; i++){ const t = i / m * dir * Math.PI / 180, s = c - R * Math.sin(t), zz = z0(a) - sgn * R * (1 - Math.cos(t)); add(s, zz, sgn > 0 ? -Math.sin(t) : Math.sin(t), Math.cos(t)); }
        if(zEnd != null) add(c - R, zEnd, sgn > 0 ? -1 : 1, 0); return st; };
      const z0 = a => a.z;
      if(F.dir === "pair"){ const a = F.arms[0], b = F.arms[1], A = one(a, F.cuts[0], null, 1, 45), B = one(b, F.cuts[1], null, -1, 45).reverse().map(s => ({L:s.R, R:s.L, U:s.U})); _dwTsSweep(S, A.concat(B), o); return; }
      _dwTsSweep(S, one(F.arms[0], F.cuts[0], F.zt, F.dir === "out" ? 1 : -1, 90), o); return;
    }
    if(F.kind === "vtee") return; if(F.poly) _dwTsPlate(S, Object.assign({}, F, {x:x0 + F.x * kx, y:y0 + F.y * ky, poly:F.poly.map(p => P(p, 0)), pa:F.pa.map(q => q.map(p => P(p, 0)))}), o, z);
  });
  if(!isFinite(cut)) N.runs.forEach(r => { if(ids.has(r.id)) _dwTsSup3(S, N, r, d, P); });
  const mk = k => { if(k === "bolt") return K.F ? K.F("steel") : mat("#C6CBCF"); if(k === "sup") return K.F ? K.F("galv") : mat("#AEB4B9"); const p = k.endsWith("|p"), F = col[p ? k.slice(0, -2) : k], m = K.F ? K.F(F.c, F.m, p ? "perf" : "", F.lb + (p ? ", perforated" : "")) : mat(F.c); m.side = THREE.DoubleSide; return m; };
  S.build(root, K, mk);
}
// The supports of one run
function _dwTsSup3(S, N, r, d, P){
  const sk = dwTsSk(r.t), z = r.z, u = dwUpm(d) || 1; if(sk === "no" || sk === "dw") return; const k = "sup", ch = 0.041;
  dwTsSupports(N, r).slice(0, 900).forEach(s => {
    const n = [-s.uy, s.ux], w = s.w / 2 + 0.04, at = (v, zz) => P([s.x + n[0] * v, s.y + n[1] * v], zz), ce = typeof dwHdTop === "function" ? dwHdTop(d, s.x * u, s.y * u, z) : typeof dw3pCeil === "function" ? dw3pCeil(d, s.x * u, s.y * u) : 3, lift = typeof dw3pRfAt === "function" ? 0 : 0;
    if(sk === "fs"){      // a channel across, on two feet; v375: close to the slab under a raised floor the channel lies on its feet
      const lo = z < 0.16, c2 = lo ? Math.min(ch, Math.max(0.008, z - 0.008)) : ch, f = q => at(q * (lo ? s.w / 2 + 0.005 : w - 0.03), lift + 0.003); S.bar(k, at(-w, z - c2 / 2), at(w, z - c2 / 2), ch, c2, null);
      [-1, 1].forEach(q => { const b = f(q), h1 = z - c2; if(h1 - lift > 0.012) S.bar(k, [b[0], b[1], lift], [b[0], b[1], h1], lo ? 0.012 : ch, lo ? 0.012 : ch); const e = lo ? 0.035 : 0.06; S.bar(k, [b[0] - s.ux * e, b[1] - s.uy * e, b[2]], [b[0] + s.ux * e, b[1] + s.uy * e, b[2]], lo ? 0.05 : 0.12, 0.006); }); return;
    }
    if(sk === "wb"){ // v375: an arm to the wall, its plate with two anchors, and the web under the arm
      const W = _dwTsWall(d, s.x, s.y, n, u); if(W){
        const q = W.s, x = W.m, e = -s.w / 2 - 0.012, sd = [s.ux, s.uy, 0], hp = Math.min(0.2, Math.max(0.12, (x - e) * 0.55)), pw = x - 0.004, web = (v, zz, o) => { const p = at(q * v, zz); return [p[0] + s.ux * o, p[1] + s.uy * o, p[2]]; };
        S.bar(k, at(q * e, z - 0.0125), at(q * pw, z - 0.0125), ch, 0.025, sd); S.bar(k, at(q * pw, z - hp), at(q * pw, z + 0.045), 0.05, 0.008, sd);
        [-1, 1].forEach(o => { const a = web(pw, z - 0.025, o * 0.018), b = web(pw, z - hp + 0.02, o * 0.018), c = web(e + (pw - e) * 0.22, z - 0.025, o * 0.018); S.quad(k, a, b, c, c); });
        [z + 0.028, z - hp + 0.03].forEach(v => S.bar("bolt", at(q * (pw - 0.004), v), at(q * (pw - 0.013), v), 0.017, 0.017, sd)); return; } }
    if(!(ce > z + r.h + 0.08) || ce - z > 6) return;
    if(sk === "cs"){ const q = 1; S.bar(k, at(-w, z - 0.021), at(q * w, z - 0.021), ch, ch); S.bar(k, at(q * w, z - 0.04), at(q * w, ce), ch, ch); const b = at(q * w, ce - 0.003); S.bar(k, [b[0] - 0.05, b[1], b[2]], [b[0] + 0.05, b[1], b[2]], 0.1, 0.006); return; }
    S.bar(k, at(-w - 0.02, z - 0.0125), at(w + 0.02, z - 0.0125), ch, 0.021); [-1, 1].forEach(q => { S.bar(k, at(q * w, z - 0.04), at(q * w, ce), 0.009, 0.009); S.bar(k, at(q * w, z - 0.032), at(q * w, z - 0.024), 0.017, 0.017); S.bar(k, at(q * w, z + 0.0), at(q * w, z + 0.008), 0.017, 0.017); });
  });
}
// The nearest wall face across a run, up to 0.8 m from its middle: {m, s: side}
function _dwTsWall(d, x, y, n, u){
  if(typeof dwArchModel !== "function" || !(d.walls || []).length) return null; let b = null;
  dwArchModel(d).recs.forEach(r => { const wx = x * u - r.w.a[0], wy = y * u - r.w.a[1], t = wx * r.dir[0] + wy * r.dir[1], s = wx * r.nrm[0] + wy * r.nrm[1]; if(t < r.ta || t > r.tb) return; const side = s >= (r.L - r.R) / 2 ? 1 : -1, m = (side > 0 ? s - r.L : -r.R - s) / u, dot = -(r.nrm[0] * n[0] + r.nrm[1] * n[1]) * side; if(m < 0 || m > 0.8 || Math.abs(dot) < 0.7) return; if(!b || m < b.m) b = {m, s:dot > 0 ? 1 : -1}; });
  return b;
}
if(typeof dw3MepTrays === "function"){
  const _dwTs3 = dw3MepTrays;
  dw3MepTrays = function(root, X, Y, mat){
    const S = _dw3, d = S && S.d; if(!d || !dwTsAny(d) || typeof _dw3MdKit !== "function") return _dwTs3(root, X, Y, mat);
    const all = d.trays, nw = all.filter(t => dwTsOn(t)); d.trays = all.filter(t => !nw.includes(t)); try{ _dwTs3(root, X, Y, mat); } finally { d.trays = all; }
    try{ dwTs3D(root, X, Y, mat, nw); }catch(e){ console.warn("3d tray", e); }
  };
}

// ── The cables lying in the tray ────────────────────────────────────────────
// Along a run with real pieces a cable is drawn as what it is: each one at its
// own diameter, side by side on the tray's floor, turning with its bends and
// into its branches. Off the tray it stays the thicker line that can be seen
// from afar. Under a cover, and in trunking, it is not to be seen.
// The run's middle line with its bends: [{s, p, n}], s along the drawn line
function _dwTsStations(r){
  const out = []; let s0 = 0;
  r.legs.forEach((g, i) => {
    const n = [-g.uy, g.ux], at = v => [g.a[0] + g.ux * v, g.a[1] + g.uy * v]; out.push({s:s0 + g.c0, p:at(g.c0), n}, {s:s0 + g.L - g.c1, p:at(g.L - g.c1), n});
    const h = r.legs[i + 1]; if(h){ const cr = g.ux * h.uy - g.uy * h.ux, th = Math.atan2(cr, g.ux * h.ux + g.uy * h.uy), c = g.c1; if(Math.abs(th) > 0.05 && c > 0.005){ const R = c / Math.tan(Math.abs(th) / 2), sd = th > 0 ? 1 : -1, P = at(g.L - c), C = [P[0] + n[0] * sd * R, P[1] + n[1] * sd * R], m = Math.max(3, Math.ceil(Math.abs(th) / 0.2)); for(let k = 1; k < m; k++){ const a = th * k / m, q = [n[0] * Math.cos(a) - n[1] * Math.sin(a), n[0] * Math.sin(a) + n[1] * Math.cos(a)]; out.push({s:s0 + g.L - c + (c + h.c0) * k / m, p:[C[0] - q[0] * sd * R, C[1] - q[1] * sd * R], n:q}); } } }
    s0 += g.L;
  });
  return out;
}
function _dwTsAlong(St, sa, sb, o){
  const lo = Math.min(sa, sb), hi = Math.max(sa, sb), out = [], at = s => { let i = 1; while(i < St.length - 1 && St[i].s < s) i++; const a = St[i - 1], b = St[i], k = (s - a.s) / ((b.s - a.s) || 1); return [a.p[0] + (b.p[0] - a.p[0]) * k + (a.n[0] + (b.n[0] - a.n[0]) * Math.max(0, Math.min(1, k))) * o, a.p[1] + (b.p[1] - a.p[1]) * k + (a.n[1] + (b.n[1] - a.n[1]) * Math.max(0, Math.min(1, k))) * o]; };
  out.push(at(lo)); St.forEach(q => { if(q.s > lo + 0.004 && q.s < hi - 0.004) out.push([q.p[0] + q.n[0] * o, q.p[1] + q.n[1] * o]); }); out.push(at(hi)); return sa <= sb ? out : out.reverse();
}
// Which stretches of each cable lie in which runs: {c, parts:[{r, sa, sb, ta, tb}], len}
function _dwTsLaid(d, N){
  const u = dwUpm(d), out = [];
  (d.cables || []).forEach(c => {
    const T = DW_CABLES[c.t] || {}, uf = c.lv === "uf", L = (c.tr || []).map(id => N.by[id]).filter(r => r && (!uf || r.t.lv === "uf")), q = c.pts || []; if(!L.length || T.pipe || c.z != null && c.z !== "" && Number(c.z) !== 0) return; const parts = []; let t0 = 0;
    for(let i = 2; i < q.length; i += 2){
      const A = [q[i - 2] / u, q[i - 1] / u], B = [q[i] / u, q[i + 1] / u], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if(l < 1e-3) continue; const ux = (B[0] - A[0]) / l, uy = (B[1] - A[1]) / l, here = [];
      L.forEach(r => { let s0 = 0; r.legs.forEach(g => { const g0 = s0; s0 += g.L; if(Math.abs(ux * g.uy - uy * g.ux) > 0.03) return; const e = Math.abs((A[0] - g.a[0]) * -g.uy + (A[1] - g.a[1]) * g.ux); if(e > r.w / 2 + 0.05) return; const a = (A[0] - g.a[0]) * g.ux + (A[1] - g.a[1]) * g.uy, f = ux * g.ux + uy * g.uy > 0 ? 1 : -1, b = a + f * l, x = Math.max(0, Math.min(g.L, a)), y = Math.max(0, Math.min(g.L, b)); if(Math.abs(y - x) < 0.12) return; here.push({r, sa:g0 + x, sb:g0 + y, ta:t0 + Math.abs(x - a), tb:t0 + Math.abs(y - a)}); }); });
      here.sort((a, b) => a.ta - b.ta).forEach(p => { const w = parts[parts.length - 1]; if(w && p.ta < w.tb - 0.02){ if(p.tb <= w.tb + 0.02) return; const k = w.tb - p.ta; p.sa += Math.sign(p.sb - p.sa) * k; p.ta = w.tb; } if(w && w.r === p.r && Math.abs(w.sb - p.sa) < 0.35 && p.ta - w.tb < 0.35 && (w.sb - w.sa) * (p.sb - p.sa) > 0){ w.sb = p.sb; w.tb = p.tb; } else parts.push(p); }); t0 += l;
    }
    if(parts.length) out.push({c, parts, len:t0});
  });
  return out;
}
const _dwTsHid = r => r.ty === "trunk" || r.ty !== "trunk" && !!r.t.lid;
// Every cable's own line: [{col, od, P:[[x, y, z] …]}]
function dwTsCableLines(d, N, L){
  const use = {}, St = {}, out = []; L.forEach(q => q.parts.forEach(p => { const r = p.r; if(!St[r.id]) St[r.id] = _dwTsStations(r); }));
  const slot = (r, od) => { const o = use[r.id] || (use[r.id] = {x:0, z:0, m:0}), W = r.w - (r.ty === "tray" ? Math.min(0.034, r.w * 0.4) : 0.02); if(o.x + od > W && o.x > 0){ o.z += o.m; o.x = 0; o.m = 0; } const at = [-W / 2 + o.x + od / 2, o.z + od / 2]; o.x += od + 0.001; o.m = Math.max(o.m, od); return o.z + od > r.h * 1.3 ? null : at; };
  const base = r => r.z + (r.ty === "ladder" ? 0.033 : r.ty === "basket" ? 0.003 : 0.001);
  L.forEach(({c, parts}) => {
    const T = DW_CABLES[c.t] || DW_CABLES.cat6, od = Math.max(0.005, (Number(c.od) > 0 ? Number(c.od) : T.od || 6) / 1000), nq = typeof dwCbNq === "function" ? dwCbNq(c) : 1;
    for(let j = 0; j < nq && out.length < 1500; j++){
      let run = [], prev = null; const end = () => { if(run.length > 1) out.push({col:T.c, od, P:run, c, j}); run = []; };
      parts.forEach(p => {
        const at = slot(p.r, od); if(!at || _dwTsHid(p.r)){ end(); prev = null; return; } const z = base(p.r) + at[1]; let P = _dwTsAlong(St[p.r.id], p.sa, p.sb, at[0]).map(q => [q[0], q[1], z]); if(p.in0) P = _dwTsOver(P, p.in0, (j - (nq - 1) / 2) * (od + 0.001)); if(p.in1) P = _dwTsOver(P.reverse(), p.in1, (j - (nq - 1) / 2) * (od + 0.001)).reverse();
        if(prev && run.length > 1 && P.length > 1 && p.ta - prev.tb < 0.4){      // round the corner, where this line meets the one before
          const a = run[run.length - 2], b = run[run.length - 1], e = P[0], f = P[1], x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = f[0] - e[0], y2 = f[1] - e[1], den = x1 * y2 - y1 * x2;
          if(Math.abs(den) > 1e-6){ const k = ((e[0] - a[0]) * y2 - (e[1] - a[1]) * x2) / den, X = [a[0] + x1 * k, a[1] + y1 * k]; if(k > 0 && Math.hypot(X[0] - b[0], X[1] - b[1]) < 0.6 && Math.hypot(X[0] - e[0], X[1] - e[1]) < 0.6){ const l1 = Math.hypot(X[0] - a[0], X[1] - a[1]), l2 = Math.hypot(f[0] - X[0], f[1] - X[1]), R = Math.min(0.09, l1 * 0.45, l2 * 0.45), v1 = [(X[0] - a[0]) / l1, (X[1] - a[1]) / l1], v2 = [(f[0] - X[0]) / l2, (f[1] - X[1]) / l2]; run.pop(); [0, 0.25, 0.5, 0.75, 1].forEach(t => { const q0 = [X[0] - v1[0] * R, X[1] - v1[1] * R], q2 = [X[0] + v2[0] * R, X[1] + v2[1] * R], m = 1 - t; run.push([m * m * q0[0] + 2 * m * t * X[0] + t * t * q2[0], m * m * q0[1] + 2 * m * t * X[1] + t * t * q2[1], b[2] + (z - b[2]) * t]); }); P.shift(); } else end(); } else end();
        } else end();
        run.push(...P); prev = p;
      });
      end();
    }
  });
  return out;
}
// v375: a cable comes to a run over its rail and bends down to its place; the thick line of its way there ended in the middle of the run, through its side.
// How far from the run's middle line its rail is, along the cable (m); 0: it comes in along the run. s: where on the run, b: the way it goes on
function _dwTsRail(r, s, b, v){ let s0 = 0, g = null; r.legs.forEach(q => { if(s >= s0 - 1e-6 && s <= s0 + q.L + 1e-6 && (!g || b > s)) g = q; s0 += q.L; }); if(!g) return 0; const k = Math.abs(v[0] * g.uy - v[1] * g.ux); return k > 0.5 ? r.w / 2 / k : 0; }
function _dwTsOver(P, e, x){
  if(P.length < 2 || !(e.o.rzAt > P[0][2] + 0.01)) return P; const a = P[0], b = P[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = Math.min(0.16, l * 0.5), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, A = [e.E[0] + ux * x, e.E[1] + uy * x, e.o.rzAt], C = [a[0] + ux * m, a[1] + uy * m, a[2]], B = [a[0] + ux * x, a[1] + uy * x, e.o.rzAt];
  return [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => [0, 1, 2].map(i => (1 - t) * (1 - t) * A[i] + 2 * t * (1 - t) * B[i] + t * t * C[i])).concat(P.slice(1));
}
// A round cable along a line, into the soup
function _dwTsTube(S, k, P, r, sd){
  let s = S.M.get(k); if(!s) S.M.set(k, s = {p:[], n:[], u:[], i:[]}); const o = s.p.length / 3, n = P.length;
  P.forEach((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; for(let j = 0; j < sd; j++){ const t = j / sd * Math.PI * 2, c = Math.cos(t), v = Math.sin(t); s.p.push(q[0] + nx * c * r, q[1] + ny * c * r, q[2] + v * r); s.n.push(nx * c, ny * c, v); s.u.push(0, 0); } });
  for(let i = 1; i < n; i++) for(let j = 0; j < sd; j++){ const a = o + (i - 1) * sd + j, b = o + (i - 1) * sd + (j + 1) % sd, c = o + i * sd + j, e = o + i * sd + (j + 1) % sd; s.i.push(a, c, e, a, e, b); }
}
if(typeof dw3RtCables === "function"){
  const _dwTsCab0 = dw3RtCables;
  dw3RtCables = function(root, X, Y, mat, ceilOf){
    const d = _dw3 && _dw3.d; if(!d || typeof _dw3MdKit !== "function" || !dwTsAny(d) || (_dw3.opt && _dw3.opt.cab === false)) return _dwTsCab0(root, X, Y, mat, ceilOf); let L = [], N = null; try{ N = dwTsNet(d); L = _dwTsLaid(d, N).filter(q => q.parts.every(p => p.r.z <= dw3CutH())); }catch(e){ console.warn("3d cables in tray", e); L = []; }
    if(!L.length) return _dwTsCab0(root, X, Y, mat, ceilOf);
    const all = d.cables, by = new Map(L.map(q => [q.c, q])), u = dwUpm(d) || 1; const rest = []; all.forEach(c => { const q = by.get(c); if(!q) rest.push(c); else rest.push(..._dwTsRest(c, q, u, 1)); });
    d.cables = rest; try{ _dwTsCab0(root, X, Y, mat, ceilOf); } finally { d.cables = all; }
    try{
      const K = _dw3MdKit(mat), S = _dwTsSoup(), Z = dwTsCableLines(d, N, L), sd = Z.length > 500 ? 4 : 6, x0 = X(0), y0 = Y(0), kx = X(u) - x0, ky = Y(u) - y0; const way = _dw3.ckP || (_dw3.ckP = new Map()); Z.forEach(q => { const P = q.P.map(p => [x0 + p[0] * kx, y0 + p[1] * ky, p[2]]); _dwTsTube(S, q.col, P, q.od / 2, sd); if(!q.j){ if(!way.has(q.c.id)) way.set(q.c.id, []); way.get(q.c.id).push(P); } }); S.build(root, K, k => K.F ? K.F(k, "plastic", "", "Cable jacket") : mat(k));
    }catch(e){ console.warn("3d cables in tray", e); }
  };
}
// What of a cable is not in a tray, as pieces of the cable (its ends keep what they are joined to)
// over: for 3D: each piece ends at the rail of the run, a little higher than it (rz), and the run knows where (in0, in1)
function _dwTsRest(c, q, u, over){
  const p = c.pts, gaps = []; let t = 0; q.parts.forEach(z => { gaps.push([t, z.ta]); t = Math.max(t, z.tb); }); gaps.push([t, q.len]); const out = [];
  const way = (s, back) => { let k0 = 0, v = [1, 0]; for(let k = 2; k < p.length; k += 2){ const l = Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]) / u; if(l < 1e-6) continue; if(back ? s > k0 + 1e-6 : s >= k0 - 1e-6) v = [(p[k] - p[k - 2]) / u / l, (p[k + 1] - p[k - 1]) / u / l]; k0 += l; } return v; };
  gaps.forEach(([a, b], i) => {
    const first = i === 0, last = i === gaps.length - 1, A = over && !first && q.parts[i - 1], B = over && !last && q.parts[i], ca = A ? _dwTsRail(A.r, A.sb, A.sa, way(a)) : 0, cb = B ? _dwTsRail(B.r, B.sa, B.sb, way(b, 1)) : 0, trim = b - a > ca + cb + 0.03; if(trim){ a += ca; b -= cb; }
    if(b - a < 0.02 && !(first && c.from) && !(last && c.to)) return; const P = []; let s = 0;
    for(let k = 2; k < p.length; k += 2){ const l = Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]) / u; if(l > 1e-6){ const x = Math.max(0, Math.min(1, (a - s) / l)), y = Math.max(0, Math.min(1, (b - s) / l)); if(b >= s - 1e-9 && a <= s + l + 1e-9 && (y > x || !P.length && k === p.length - 2)){ if(!P.length) P.push(p[k - 2] + (p[k] - p[k - 2]) * x, p[k - 1] + (p[k + 1] - p[k - 1]) * x); P.push(p[k - 2] + (p[k] - p[k - 2]) * y, p[k - 1] + (p[k + 1] - p[k - 1]) * y); } } s += l; }
    if(P.length === 2) P.push(P[0], P[1]); if(P.length < 4) return; const o = Object.assign({}, c, {pts:P, from:first ? c.from : "", to:last ? c.to : "", rp:(first ? 0 : 1) + (last ? 0 : 2)}); if(c.gr) o.gr = c.gr & (first ? 1 : 0) + (last ? 2 : 0); out.push(o); if(!over || !trim) return;
    const up = [ca && A, cb && B].filter(x => x && !_dwTsHid(x.r)).map(x => x.r.z + x.r.h + 0.022); if(up.length) o.rz = Math.max(...up); if(ca && A && !_dwTsHid(A.r)) A.in1 = {E:[P[0] / u, P[1] / u], o}; if(cb && B && !_dwTsHid(B.r)) B.in0 = {E:[P[P.length - 2] / u, P[P.length - 1] / u], o};
  });
  return out;
}

// ── Quantities, schedule, legend ────────────────────────────────────────────
// Rows: {k, lb, u, q, run: [tags]}; straight lengths in metres, pieces by number
function dwTsQty(d){
  const N = dwTsNet(d), o = {}, put = (k, lb, u, q, t) => { if(!(q > 0)) return; const r = o[k] || (o[k] = {k, lb, u, q:0, run:[]}); r.q += q; const g = t.tag || ""; if(g && !r.run.includes(g)) r.run.push(g); };
  (d.trays || []).forEach(t => {
    if(!dwTsOn(t)) return; const Q = dwTsRun(t, d); if(!Q) return;
    const T = DW_TRAY[t.t], F = dwTsFin(t), th = dwTsTh(t), sz = dwMepTraySize(t), ty = t.t, nm = _dwTsShort(ty), fin = `${F.lb.toLowerCase()} (${F.std})`, id = [ty, sz, F.k + (t.ral || ""), th.v, t.fl || "", ty === "ladder" ? Number(t.rs) || 300 : ""].join("|");
    const what = ty === "ladder" ? `, rungs at ${Number(t.rs) || 300} mm` : ty === "basket" ? `, wire ${th.v} mm` : "", sheet = ty === "basket" ? "" : `, ${th.v} mm sheet`;
    put("tr2|" + id, `${ty === "trunk" ? "Steel trunking with lid" : T.lb} ${sz} mm${what}${sheet}, ${fin}${t.fl === "rf" ? ", return flange" : ""}, ${T.piece} m lengths`, "m", Q.len, t);
    Q.fits.forEach(f => { const l = dwTsFitLb(f, true); put("tf2|" + ty + "|" + l, l, "No.", _dwTsFitN(f), t); if(t.lid && ty !== "trunk" && !(f.kind === "vtee")) put("tl2|" + ty + "|" + l, `Cover for ${l.charAt(0).toLowerCase() + l.slice(1)}`, "No.", _dwTsFitN(f), t); });
    put("tc2|" + id, `Coupler set with bolts for ${nm} ${sz} mm, ${F.sh}`, "No.", Q.couplers, t);
    if(t.lid && ty !== "trunk") put("tv2|" + id, `${t.lvt ? "Ventilated cover" : "Cover"} for ${nm} ${Number(t.w) || T.dw} mm, ${F.sh}`, "m", Q.len, t);
    if(t.div) put("td2|" + ty + "|" + (Number(t.h) || T.dh) + F.k, `Divider strip for ${nm}, ${Number(t.h) || T.dh} mm high, ${F.sh}`, "m", Q.len, t);
    if(ty === "trunk") put("te2|" + id, `End cap for trunking ${sz} mm, ${F.sh}`, "No.", Q.free, t);
    const sk = dwTsSk(t); if(sk !== "no") put("ts2|" + sk + "|" + ty + "|" + (Number(t.w) || T.dw), `${{tr:"Trapeze hanger: channel 41 × 21 mm, two M10 rods, nuts and washers", cs:"C hanger from the ceiling, channel 41 × 41 mm", wb:"Wall bracket with fixings", fs:"Floor stand, channel 41 × 41 mm, with base plates", dw:"Fixing set, screws and plugs"}[sk]}, for ${nm} ${Number(t.w) || T.dw} mm`, "No.", Q.supports, t);
  });
  void N; return Object.values(o);
}
if(typeof dwMepBoq === "function"){
  const _dwTsBoq = dwMepBoq;
  dwMepBoq = function(d, add){
    if(!dwTsAny(d)) return _dwTsBoq(d, add);
    _dwTsBoq(Object.assign({}, d, {trays:(d.trays || []).filter(t => !dwTsOn(t))}), add);
    dwTsQty(d).forEach(r => add(r.k, ["", r.lb, ((d.cat || {})[r.k] || {}).m || "", "Containment", r.u, r.u === "m" ? dwCeilM(r.q) : r.q]));
  };
}
// "2 bends, 1 tee": the fittings of a run in a few words
function _dwTsFitSum(Q){
  const g = {}, nm = {bend:["bend", "bends"], red:["reducer", "reducers"], tee:["tee", "tees"], wye:["wye", "wyes"], cross:["cross", "crosses"], spec:["special piece", "special pieces"], riser:["riser", "risers"], vtee:["vertical tee", "vertical tees"]};
  Q.fits.forEach(F => { const k = nm[F.kind] ? F.kind : "spec"; g[k] = (g[k] || 0) + _dwTsFitN(F); }); return Object.keys(nm).filter(k => g[k]).map(k => `${g[k]} ${nm[k][g[k] === 1 ? 0 : 1]}`);
}
if(typeof dwMepTrayRows === "function"){
  const _dwTsRows = dwMepTrayRows;
  dwMepTrayRows = function(d){
    const R = _dwTsRows(d); if(!dwTsAny(d) || !R.rows.length) return R; const by = {}; (d.trays || []).forEach(t => { by[t.tag || ""] = by[t.tag || ""] || []; by[t.tag || ""].push(t); });
    const L = (d.trays || []).slice().sort((a, b) => String(a.tag || "").localeCompare(String(b.tag || ""), undefined, {numeric:true})); void by;
    R.rows[0].hd = R.rows[0].hd.concat(["FINISH", "FITTINGS", "SUPPORTS"]);
    L.forEach((t, i) => { const r = R.rows[i + 1]; if(!Array.isArray(r)) return; if(!dwTsOn(t)){ r.push("", "", ""); return; } const Q = dwTsRun(t, d), F = dwTsFin(t), sk = dwTsSk(t), w = dwTsChecks(t, d);
      r.push(`${F.sh}${t.t === "basket" ? "" : ", " + dwTsTh(t).v + " mm"}`, Q ? _dwTsFitSum(Q).concat(t.lid && t.t !== "trunk" ? ["cover"] : [], t.div ? ["divider"] : []).join(", ") : "", Q && sk !== "no" ? `${Q.supports} ${{tr:"trapeze", cs:"C hanger", wb:"wall bracket", fs:"floor stand", dw:"fixing set"}[sk]}${Q.supports === 1 || sk === "tr" ? "" : "s"}` : ""); if(w.length) r[9] = [r[9] === "OK" ? "" : r[9], w.join(" ")].filter(Boolean).join("; "); });
    R.w = [0.08, 0.12, 0.08, 0.07, 0.06, 0.08, 0.05, 0.05, 0.05, 0.14, 0.08, 0.2, 0.1]; return R;
  };
}
// Every piece to order, on a sheet of its own
if(typeof DW_MEP_SHEETS !== "undefined") DW_MEP_SHEETS.ctp = {lb:"Containment pieces", table:true, ck:"Containment pieces", off:true};
function dwTsPieceRows(d){ const L = dwTsQty(d), rows = L.length ? [{hd:["ITEM", "PIECE", "MODEL", "UNIT", "QTY", "RUNS"]}] : []; L.forEach((r, i) => rows.push([i + 1, r.lb, ((d.cat || {})[r.k] || {}).m || "", r.u, r.u === "m" ? dwCeilM(r.q) : r.q, r.run.join(", ")])); return {w:[0.05, 0.52, 0.13, 0.05, 0.06, 0.19], rows}; }
if(typeof dwGsSheetPages === "function"){
  const pg = dwGsSheetPages, pt = dwGsPaint, em = dwGsEmptyNote, mi = dwGsMenuItems;
  dwGsSheetPages = function(d, kind, per){ return kind === "ctp" ? dwMepChunks(dwTsPieceRows(d).rows, per) : pg(d, kind, per); };
  dwGsPaint = function(P, d, kind, chunk, A, f){ if(kind === "ctp") dwMepTable(P, dwTsPieceRows(d).w, chunk, A, f); else pt(P, d, kind, chunk, A, f); };
  dwGsEmptyNote = function(kind){ return kind === "ctp" ? "No tray with real fittings yet. Draw a run with Tray, or press Use real fittings on an old one." : em(kind); };
  dwGsMenuItems = function(d, ed){ const out = mi(d, ed); if(dwTsAny(d)) out.push({v:"cb_ctp", label:`▤ Containment pieces (${(d.trays || []).filter(t => dwTsOn(t, d)).length} runs)`}); return out; };
}
if(typeof dwGsSheets === "function"){
  const _dwTsSheets = dwGsSheets;
  dwGsSheets = function(d, sheet){
    _dwTsSheets(d, sheet); if(!dwTsAny(d)) return;
    sheet("Containment pieces", "Containment: lengths, fittings, covers and supports", ["Item", "Piece", "Model", "Unit", "Qty", "Runs"], dwTsQty(d).map((r, i) => [i + 1, r.lb, ((d.cat || {})[r.k] || {}).m || "", r.u, r.u === "m" ? dwRound(r.q, 1) : r.q, r.run.join(", ")]));
    sheet("Containment make", "Containment: make of each run", ["Run", "Type", "Size (mm)", "Finish", "Standard", "Sheet / wire (mm)", "Radius (mm)", "Rung spacing (mm)", "Cover", "Divider", "Supports", "Spacing (m)", "Maker / model"], (d.trays || []).filter(t => dwTsOn(t)).map(t => { const F = dwTsFin(t), th = dwTsTh(t); return [t.tag || "", DW_TRAY[t.t].lb, dwMepTraySize(t), F.lb, F.std, th.v + (th.typ ? " (typical)" : ""), t.t === "trunk" ? "" : Number(t.rad) || 0, t.t === "ladder" ? Number(t.rs) || 300 : "", t.t === "trunk" ? "Lid" : t.lid ? (t.lvt ? "Ventilated" : "Closed") : "", t.div ? "Yes" : "", DW_TS_SUP[dwTsSk(t)], dwTsSp(t), t.m || ""]; }));
  };
}

// ── Editor ──────────────────────────────────────────────────────────────────
// A new run is made as the last one of its kind on the drawing, else as usual for the kind.
function _dwTsNew(t, d){
  const D = DW_TS_DEF[t.t]; if(!D || t.rad != null) return; const L = (d.trays || []).filter(x => x !== t && x.t === t.t && x.rad != null).pop();
  t.rad = L ? L.rad : D.rad; if(L) ["fin", "ral", "th", "rs", "sk", "sp", "fl", "lvt", "h", "m"].forEach(k => { if(L[k] != null && (k !== "sk" || !L.lv && !t.lv)) t[k] = L[k]; });
}
if(typeof dwMepNewTray === "function"){
  const _dwTsNewTray = dwMepNewTray;
  dwMepNewTray = function(pts){
    const d = _dwE.d, n0 = (d.trays || []).length, r = _dwTsNewTray(pts), t = (d.trays || [])[n0]; if(!t || (d.trays || []).length !== n0 + 1 || !dwUpm(d) || t.t === "conduit" || t.t === "trench") return r;
    _dwTsNew(t, d); dwEdChanged(); const Q = dwTsRun(t, d), L = Q ? _dwTsFitList(Q) : [], L0 = dwMepTrayLen(t, d);
    dwEdHint(`${_dwEsc(t.tag)} added${L0.ok ? ` — ${dwFmtLen(L0.total)} m` : ""}${L.length ? `, ${_dwEsc(L.slice(0, 2).join(", "))}` : ""}. Tap to start the next run.`, 3500); return r;
  };
}
window.dwTsUse = function(on, all){
  const E = _dwE, o = typeof _dwSelObj === "function" ? _dwSelObj() : null; if(!E || !E.canEdit || !o || !o.pts || !DW_TRAY[o.t]) return; dwEdBegin();
  (all ? E.d.trays || [] : [o]).forEach(t => { if(t.t === "conduit") return; if(on) _dwTsNew(t, E.d); else ["rad", "fin", "ral", "th", "rs", "sk", "sp", "fl", "lvt", "ed"].forEach(k => delete t[k]); }); dwEdChanged(); dwEdPanel();
};
function dwTsHTML(t){
  const E = _dwE, d = E.d, ed = E.canEdit; if(t.t === "conduit" || !DW_TS_DEF[t.t]) return "";
  if(t.rad == null) return `<div class="dw-sec"><div class="dw-sh">Fittings</div><div class="dw-note">Drawn as a plain band, with bends and tees estimated.</div>${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwTsUse(1)">Use real fittings</button>${(d.trays || []).filter(x => DW_TS_DEF[x.t] && x.rad == null).length > 1 ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwTsUse(1,1)">Use them on every run</button>` : ""}</div>` : ""}</div>`;
  const D = DW_TS_DEF[t.t], F = dwTsFin(t), th = dwTsTh(t), g = [], rad = Number(t.rad) || 0, Q = dwTsRun(t, d), W = dwTsChecks(t, d), opt = (a, v, f) => { const o = a.map(x => [x, f(x)]); if(!a.includes(v)) o.push([v, f(v)]); return o; };
  g.push(_dwFld("Finish", _dwSel("fin", F.k, Object.keys(DW_TS_FIN).map(k => [k, `${DW_TS_FIN[k].lb} (${DW_TS_FIN[k].std})`]), true), "w"));
  if(F.k === "pc") g.push(_dwFld("Colour", _dwSel("ral", DW_TS_RAL[t.ral] ? t.ral : "7035", Object.keys(DW_TS_RAL).map(k => [k, DW_TS_RAL[k][0]]), true)));
  if(t.t !== "trunk") g.push(_dwFld("Bend radius", _dwSel("rad", rad, opt(D.rads, rad, v => v + " mm"), true)));
  if(t.t === "ladder") g.push(_dwFld("Rung spacing", _dwSel("rs", Number(t.rs) || 300, opt(DW_TS_RUNG, Number(t.rs) || 300, v => v + " mm"), true)));
  g.push(_dwFld(t.t === "basket" ? "Wire (mm)" : "Sheet (mm)", _dwInp("th", t.th, "number", `placeholder="${th.v}${th.typ ? " typical" : ""}"`)));
  if(t.t === "tray") g.push(_dwFld("Flange", _dwSel("fl", t.fl || "st", Object.keys(DW_TS_FL).map(k => [k, DW_TS_FL[k]]), true)));
  if(t.lid && t.t !== "trunk") g.push(_dwFld("Cover", _dwSel("lvt", t.lvt ? "1" : "", [["", "Closed"], ["1", "Ventilated"]], true)));
  if(t.t === "trunk") g.push(_dwFld("Laid", _dwSel("ed", t.ed ? "1" : "", [["", "Flat"], ["1", "On its edge, along a wall"]], true)));
  g.push(_dwFld("Supports", _dwSel("sk", dwTsSk(t), Object.keys(DW_TS_SUP).map(k => [k, DW_TS_SUP[k]]), true))); if(dwTsSk(t) !== "no") g.push(_dwFld("Spacing (m)", _dwInp("sp", t.sp, "number", `placeholder="${dwTsSp(t)}"`)));
  g.push(_dwFld("Maker and model", _dwInp("m", t.m, "text", `placeholder="e.g. maker and code"`), "w"));
  const L = Q ? _dwTsFitList(Q) : [];
  return `<div class="dw-sec"><div class="dw-sh">Make and fittings</div><div class="dw-grid2">${g.join("")}</div>
    ${Q ? `<div class="dw-ts-l">${L.map(x => `<div>${_dwEsc(x)}</div>`).join("") || `<div>No fitting: a straight run</div>`}<div>${dwFmtLen(Q.len)} m of straight lengths, ${Q.couplers} coupler set${Q.couplers === 1 ? "" : "s"}${dwTsSk(t) === "no" ? "" : `, ${Q.supports} support${Q.supports === 1 ? "" : "s"}`}</div></div>` : `<div class="dw-note">Calibrate the drawing to work out the fittings.</div>`}
    ${W.length ? `<div class="dw-warn">${W.map(w => "⚠ " + _dwEsc(w)).join("<br>")}</div>` : ""}
    ${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwTsUse(0)">Back to a plain band</button>` : ""}</div>`;
}
if(typeof dwMepTrayHTML === "function"){
  const _dwTsHTML0 = dwMepTrayHTML;
  dwMepTrayHTML = function(t){
    let h = _dwTsHTML0(t); const mark = `<div class="dw-sec"><div class="dw-sh">Fill</div>`; h = h.replace(mark, () => dwTsHTML(t) + mark);
    if(dwTsOn(t, _dwE.d)) h = h.replace(/<div class="dw-note">About \d+ bends?, \d+ tees?, \d+ couplers? and \d+ supports \(every [\d.]+ m\)\.<\/div>/, ""); return h;
  };
}
if(typeof dwGsOnSet === "function"){
  const _dwTsOnSet = dwGsOnSet;
  dwGsOnSet = function(f, obj, val){
    _dwTsOnSet(f, obj, val); if(!obj || !obj.pts || !DW_TRAY[obj.t] || DW_CABLES[obj.t]) return;
    ["rad", "rs"].forEach(k => { if(f === k) obj[k] = Math.max(0, Number(val) || 0); }); if(f === "ral" && val === "7035") delete obj.ral; if(f === "fl" && val === "st") delete obj.fl; if((f === "lvt" || f === "ed") && obj[f]) obj[f] = 1;
    if(f === "sp" && !(Number(obj.sp) > 0)) delete obj.sp; if(f === "th" && !(Number(obj.th) > 0)) delete obj.th;
    if(f === "t" && obj.rad != null){ const D = DW_TS_DEF[obj.t]; ["fin", "ral", "th", "rs", "sk", "sp", "fl", "ed", "lvt"].forEach(k => delete obj[k]); if(D) obj.rad = D.rad; else delete obj.rad; }
  };
}
Object.assign(window, {dwTsNet, dwTsRun, dwTsQty, dwTsChecks, dwTsFitLb, dwTsOn});

// ═══════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — where a run of containment is (v375)
//
//  A tray, a ladder, a basket, a trunking or a conduit hangs at the ceiling,
//  stands on the slab under a raised floor, or is fixed to a wall. Until v374
//  every run was put at 2.7 m, whatever was drawn round it: a run of a room
//  with a raised floor hung in the air over it.
//
//  t.lv says where: nothing = at the ceiling (every run drawn before v375),
//  "uf" = under the raised floor, "wl" = on the wall. v376: "vw" = in view under
//  a false ceiling, "sl" = cast in the slab, and dn "in" with "wl": in the wall,
//  under the plaster. The same words as for a cable (51). Putting a run in a place sets its height, what carries it and
//  its line: against the wall, or between the pedestals of the floor. What lies
//  in it or ends on it goes with it. A height typed afterwards counts.
//
//  A new run finds its place by itself (dwTpAuto) and says which one it took,
//  with a button for each of the others. One that comes off another run stays
//  with it, at its height (dwTpJoin).
//
//  Read by 33 (label, legend, schedule, panel, tool bar), 47 and 73 (3D), 52
//  (clashes), 58 (lengths), 85 (pieces, supports). dwTrayZ and dwTrayAt are in 33.
// ═══════════════════════════════════════════════════════════════════════════
const DW_TP = {"":"At the ceiling", vw:"Under the false ceiling", sl:"In the slab", uf:"Under the raised floor", wl:"On the wall", wi:"In the wall"};
// v376: the word for the place of a run; with d also that of an older one which lies in view under a false ceiling, by its height
function dwTpKey(t, d){ const lv = t && t.lv || ""; if(lv === "wl") return t.dn === "in" ? "wi" : "wl"; if(lv || !d || !(d.rooms || []).some(r => r.cl) || !dwUpm(d)) return lv; const c = t.t === "conduit"; if(c && !(Number(t.z) > 0)) return ""; const L = _dwTpLids(t, d); return L.ch && dwTrayZ(t) + (c ? 0 : _dwTpH(t)) <= L.ch + 0.01 ? "vw" : ""; }
// The false ceilings over a run: {ch: the highest of them with room over it, eh: the lowest slab or ceiling on its way, no: one without room over it}
function _dwTpLids(t, d){
  const u = dwUpm(d), R = new Set(), L = {ch:0, eh:0, no:null}; if(!u || typeof dwHdRoom !== "function") return L; _dwTpLegs(_dwTpPts(t, u)).forEach(g => { const n = Math.min(200, Math.max(1, Math.round(g.L / 0.4))); for(let i = 0; i < n; i++){ const s = g.L * (i + 0.5) / n, r = dwRoomOfPt(d, (g.a[0] + g.ux * s) * u, (g.a[1] + g.uy * s) * u); if(r) R.add(r); } });
  R.forEach(r => { const q = dwHdRoom(d, r), cl = dwHdCl(r), e = cl && q.e ? q.e : q.h; if(cl && q.e) L.ch = Math.max(L.ch, q.h); else if(cl) L.no = r; L.eh = L.eh ? Math.min(L.eh, e) : e; }); return L;
}
// The height of a tray over the false ceilings on its way, 0 where there is none or no room for it
function dwTpOver(t, d){ const L = _dwTpLids(t, d), h = _dwTpH(t); if(!L.ch) return 0; const z = Math.max(L.ch + 0.1, Math.min(L.eh - h - 0.2, L.ch + 0.25)); return z + h <= L.eh - 0.05 ? dwRound(z, 2) : 0; }
// The places a run can have: a conduit all of them, a tray those where it hangs or stands; under a false ceiling only where one is drawn
function dwTpKeys(t, d){ const c = t.t === "conduit", p = (t.pts || []).length >= 4, v = dwTpKey(t) === "vw" || (p ? _dwTpLids(t, d).ch > 0 : (d.rooms || []).some(r => dwHdCl(r) && dwHdRoom(d, r).e)); return Object.keys(DW_TP).filter(k => (c || k !== "sl" && k !== "wi") && (k !== "vw" || v)).map(k => [k, !k && v ? "Over the false ceiling" : DW_TP[k]]); }
const DW_TP_GAP = 0.025;       // a tray on brackets stands so far off the wall, for its couplers (m)
const DW_TP_PED = 0.07;        // from the side of a run to the middle of a pedestal: its base plate and the foot of the run's stand (m)
const DW_TP_DECK = 0.045;      // the tiles and the heads of the pedestals (m)
const DW_TP_REACH = 0.8;       // a wall so near is the wall of the run (m)

// The size of a run across and up, as it lies (m)
function _dwTpW(t){ const T = DW_TRAY[t.t] || DW_TRAY.tray; return (t.t === "trunk" && t.ed ? Number(t.h) || T.dh : Number(t.w) || T.dw) / 1000; }
function _dwTpH(t){ const T = DW_TRAY[t.t] || DW_TRAY.tray; return (t.t === "conduit" || t.t === "trunk" && t.ed ? Number(t.w) || T.dw : Number(t.h) || T.dh) / 1000; }
function _dwTpGap(t){ return t.t === "conduit" ? 0.008 : t.t === "trunk" ? 0 : DW_TP_GAP; }
// The line of a run in metres, and its legs
function _dwTpPts(t, u){ const p = [], q = t.pts || []; for(let i = 0; i < q.length; i += 2){ const x = q[i] / u, y = q[i + 1] / u, l = p[p.length - 1]; if(!l || Math.hypot(x - l[0], y - l[1]) > 1e-3) p.push([x, y]); } return p; }
function _dwTpLegs(P){ const o = []; for(let i = 1; i < P.length; i++){ const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); o.push({a, b, L, ux:(b[0] - a[0]) / L, uy:(b[1] - a[1]) / L}); } return o; }
function _dwTpRing(P){ return P.length > 3 && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 0.05; }
// What is over and under a run: {G: its legs, len, uf: metres of it over a raised floor, fh: the lowest of these floors, ce: the lowest ceiling}
function dwTpAlong(t, d){
  const u = dwUpm(d), G = u ? _dwTpLegs(_dwTpPts(t, u)) : [], A = {G, len:G.reduce((s, g) => s + g.L, 0), uf:0, fh:0, ce:0};
  G.forEach(g => { const n = Math.min(400, Math.max(1, Math.round(g.L / 0.3))); for(let i = 0; i < n; i++){ const s = g.L * (i + 0.5) / n, x = (g.a[0] + g.ux * s) * u, y = (g.a[1] + g.uy * s) * u, v = dw3pVoid(d, x, y), c = dw3pCeil(d, x, y); if(v > 0){ A.uf += g.L / n; if(!A.fh || v < A.fh) A.fh = v; } if(c > 0 && (!A.ce || c < A.ce)) A.ce = c; } });
  A.ce = A.ce || 3; return A;
}
// The raised floors with their pedestals, in metres; worked out again only when a floor changed
const _dwTpF = {k:"", L:[]};
function _dwTpFloors(d){
  const u = dwUpm(d), Z = (d.zones || []).filter(z => z.t === "rf" && (z.pts || []).length >= 6), k = u + JSON.stringify(Z.map(z => [z.pts, z.ts, z.ox, z.oy, z.fh]));
  if(_dwTpF.k !== k){ _dwTpF.k = k; _dwTpF.L = u ? Z.map(z => { const F = dwMepFloor(z, d) || {}; return {ts:(Number(z.ts) || 600) / 1000, nodes:(F.nodes || []).map(q => [q[0] / u, q[1] / u])}; }) : []; } return _dwTpF.L;
}
// The pedestals beside a leg, by how far they stand from its line (m), up to 0.9 m
function _dwTpPeds(d, g, more){ const S = []; _dwTpFloors(d).forEach(F => F.nodes.forEach(n => { const x = n[0] - g.a[0], y = n[1] - g.a[1], t = x * g.ux + y * g.uy; if(t < -more || t > g.L + more) return; const s = y * g.ux - x * g.uy; if(Math.abs(s) < 0.9) S.push(s); })); return S; }
// How far a leg moves aside to stand clear of the pedestals: as little as will do; with no such place, to the middle between two of them
function _dwTpPedOff(d, g, w){
  const c = w / 2 + DW_TP_PED, S = [...new Set(_dwTpPeds(d, g, c * 0.7).map(s => dwRound(s, 4)))].sort((a, b) => a - b); if(!S.length) return 0; const u = dwUpm(d), ok = (x, m) => !S.some(s => Math.abs(s - x) < m - 1e-4);
  const inn = x => [0.1, 0.5, 0.9].every(k => [-1, 0, 1].every(q => dw3pVoid(d, (g.a[0] + g.ux * g.L * k - g.uy * (x + q * w / 2)) * u, (g.a[1] + g.uy * g.L * k + g.ux * (x + q * w / 2)) * u) > 0));
  const C = [0].concat(...S.map(s => [s - c, s + c])).filter(x => Math.abs(x) <= 0.35 && ok(x, c)).sort((a, b) => Math.abs(a) - Math.abs(b)), q = C.find((x, i) => !i && !x || inn(x)); if(q != null) return q;
  let b = null; for(let i = 1; i < S.length; i++){ const x = (S[i] + S[i - 1]) / 2, m = (S[i] - S[i - 1]) / 2; if(Math.abs(x) <= 0.35 && m > w / 2 + 0.013 && inn(x) && (!b || Math.abs(x) < Math.abs(b))) b = x; } return b || 0;
}
// The wall beside a leg: {p, ux, uy: the line the leg has beside it, off: how far that is, dist: from the wall's face to the leg now, s: the side of the wall (1: on the left of the leg), k: metres of the leg along it}
function _dwTpWall(d, g, w, gap, mid){
  if(typeof dwArchModel !== "function" || !(d.walls || []).length) return null; const u = dwUpm(d), by = {};
  dwArchModel(d).recs.forEach(r => {
    const dt = g.ux * r.dir[0] + g.uy * r.dir[1]; if(Math.abs(dt) < 0.996) return; const at = p => { const x = p[0] * u - r.w.a[0], y = p[1] * u - r.w.a[1]; return [(x * r.dir[0] + y * r.dir[1]) / u, (x * r.nrm[0] + y * r.nrm[1]) / u]; }, A = at(g.a), B = at(g.b), s = (A[1] + B[1]) / 2, L = r.L / u, R = r.R / u, c = (L - R) / 2;
    const k = Math.min(Math.max(A[0], B[0]), r.tb / u) - Math.max(Math.min(A[0], B[0]), r.ta / u); if(k < 0.1) return; let sd = s >= c ? 1 : -1;
    if(Math.abs(s - c) < (L + R) / 2 && mid){ const m = at(mid)[1] - c; if(Math.abs(m) > 0.05) sd = m > 0 ? 1 : -1; else { const q = (g.a[0] + g.b[0]) / 2 * u, v = (g.a[1] + g.b[1]) / 2 * u, e = (L + R + 0.3) * u; if(!dwRoomOfPt(d, q + r.nrm[0] * e, v + r.nrm[1] * e) && dwRoomOfPt(d, q - r.nrm[0] * e, v - r.nrm[1] * e)) sd = -1; else sd = 1; } }      // drawn on the wall itself: to the side where the rest of the run is, else into the room
    const f = sd > 0 ? L : -R, dist = (s - f) * sd; if(dist > DW_TP_REACH) return; const nn = r.nrm[0] * -g.uy + r.nrm[1] * g.ux > 0 ? 1 : -1, off = (f + sd * (gap + w / 2) - s) * nn, key = Math.round(off / 0.02), h = f + sd * (gap + w / 2);
    const q = by[key] || (by[key] = {off, dist, s:-sd * nn, k:0, p:[r.w.a[0] / u + r.nrm[0] * h, r.w.a[1] / u + r.nrm[1] * h], ux:r.dir[0] * Math.sign(dt), uy:r.dir[1] * Math.sign(dt)}); q.k += k; q.th = Math.min(q.th || 9, L + R);
  });
  return Object.values(by).filter(q => q.k >= Math.min(1, g.L * 0.4)).sort((a, b) => Math.abs(a.off) - Math.abs(b.off))[0] || null;
}
function _dwTpMid(G){ let x = 0, y = 0, L = 0; G.forEach(g => { x += (g.a[0] + g.b[0]) / 2 * g.L; y += (g.a[1] + g.b[1]) / 2 * g.L; L += g.L; }); return L ? [x / L, y / L] : null; }
function dwTpWalls(t, d, G){ const m = _dwTpMid(G), w = _dwTpW(t), e = _dwTpGap(t); return G.map(g => _dwTpWall(d, g, w, e, m)); }

// ── The line of a run in its place ──────────────────────────────────────────
// Every leg on its line: the corners where two lines meet, the ends square to where they were
function _dwTpLay(P, L, ring){
  const n = L.length, foot = (l, p) => { const k = (p[0] - l.p[0]) * l.ux + (p[1] - l.p[1]) * l.uy; return [l.p[0] + l.ux * k, l.p[1] + l.uy * k]; };
  const cor = (a, b, p) => { const m = a.ux * b.uy - a.uy * b.ux; if(Math.abs(m) < 0.06) return foot(a, p); const k = ((b.p[0] - a.p[0]) * b.uy - (b.p[1] - a.p[1]) * b.ux) / m; return [a.p[0] + a.ux * k, a.p[1] + a.uy * k]; };
  const Q = [ring ? cor(L[n - 1], L[0], P[0]) : foot(L[0], P[0])]; for(let i = 1; i < n; i++) Q.push(cor(L[i - 1], L[i], P[i])); Q.push(ring ? Q[0].slice() : foot(L[n - 1], P[n])); return Q;
}
// The line a run would have against its walls or between the pedestals: {P, max: the longest move of a leg} or null
function dwTpFit(t, d){
  const u = dwUpm(d); if(!u || t.lv !== "uf" && t.lv !== "wl") return null; const P = _dwTpPts(t, u), G = _dwTpLegs(P); if(!G.length) return null;
  const W = t.lv === "wl" ? dwTpWalls(t, d, G) : null, w = _dwTpW(t), off = (g, x) => ({p:[g.a[0] - g.uy * x, g.a[1] + g.ux * x], ux:g.ux, uy:g.uy, x});
  const L = G.map((g, i) => W ? (W[i] ? Object.assign({x:W[i].off}, W[i]) : Object.assign(off(g, 0), {no:1})) : off(g, _dwTpPedOff(d, g, w)));
  for(let k = 0; k < 2; k++) for(let i = 1; i < L.length; i++){ if(Math.abs(G[i - 1].ux * G[i].uy - G[i - 1].uy * G[i].ux) > 0.06) continue; const a = L[i - 1], b = L[i]; if(a.no && b.no) continue; const s = b.no || !a.no && G[i - 1].L >= G[i].L ? a : b; L[i - 1] = L[i] = s; }      // legs in one line stay in one line
  const Q = _dwTpLay(P, L, _dwTpRing(P)), N = _dwTpLegs(Q); if(N.length !== G.length || N.some((g, i) => g.L < 0.04 || g.ux * G[i].ux + g.uy * G[i].uy < 0.9)) return null;      // a leg too short for its move would turn round
  return {P0:P, P:Q, max:Math.max(...L.map(l => Math.abs(l.x || 0)))};
}
// Moves the run to that line, with what is joined to it
function dwTpLine(t, d){
  const F = dwTpFit(t, d); if(!F || F.max < 0.002) return 0; const u = dwUpm(d), out = P => P.flatMap(q => [dwRound(q[0] * u, 4), dwRound(q[1] * u, 4)]), P0 = F.P0, P1 = F.P, G = _dwTpLegs(P0), n = G.length, w = _dwTpW(t);
  // where a point that was on the run is now; null: it was not on it
  const to = (x, y, tol) => {
    for(let i = 1; i < n; i++) if(Math.hypot(x - P0[i][0], y - P0[i][1]) <= tol) return [x + P1[i][0] - P0[i][0], y + P1[i][1] - P0[i][1], i];
    let b = null; G.forEach((g, i) => { const vx = x - g.a[0], vy = y - g.a[1], s = vx * g.ux + vy * g.uy, e = Math.abs(vy * g.ux - vx * g.uy); if(s < -tol || s > g.L + tol || e > tol) return; if(!b || e < b.e) b = {e, i, s}; }); if(!b) return null;
    const g = G[b.i], A = P1[b.i], B = P1[b.i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, vx = (B[0] - A[0]) / l, vy = (B[1] - A[1]) / l, px = g.a[0] + g.ux * b.s, py = g.a[1] + g.uy * b.s, k = (px - A[0]) * vx + (py - A[1]) * vy; return [x + A[0] + vx * k - px, y + A[1] + vy * k - py, -1 - b.i];
  };
  t.pts = out(P1);
  (d.cables || []).forEach(c => {      // the cables in it, but for their ends at a device
    if(!(c.tr || []).includes(t.id) || (c.pts || []).length < 4) return; const p = c.pts, m = p.length / 2, R = []; let any = 0;
    for(let i = 0; i < m; i++){ const x = p[2 * i] / u, y = p[2 * i + 1] / u, q = to(x, y, w / 2 + 0.06), end = i === 0 && c.from || i === m - 1 && c.to; if(!q){ R.push([x, y]); continue; } if(!end){ R.push(q); any = 1; continue; } const far = Math.hypot(q[0] - x, q[1] - y) > 0.01; if(i === 0){ R.push([x, y]); if(far) R.push(q); } else { if(far) R.push(q); R.push([x, y]); } if(far) any = 1; }
    if(any) c.pts = out(R.filter((q, i) => !i || Math.hypot(q[0] - R[i - 1][0], q[1] - R[i - 1][1]) > 1e-3 || i === R.length - 1));
  });
  (d.trays || []).forEach(o => {      // and the runs that end on it
    if(o === t || (o.pts || []).length < 4) return; [0, 1].forEach(e => {
      const p = o.pts, m = p.length, i = e ? m - 2 : 0, j = e ? m - 4 : 2, x = p[i] / u, y = p[i + 1] / u, q = to(x, y, w / 2 + 0.06); if(!q || Math.hypot(q[0] - x, q[1] - y) < 0.002) return; const gx = x - p[j] / u, gy = y - p[j + 1] / u, l = Math.hypot(gx, gy) || 1, k = q[2] > 0 ? null : -1 - q[2];
      if(k != null){ const A = P1[k], B = P1[k + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, vx = (B[0] - A[0]) / L, vy = (B[1] - A[1]) / L, den = gx / l * vy - gy / l * vx; if(Math.abs(den) > 0.3){ const s = ((A[0] - x) * vy - (A[1] - y) * vx) / den; p[i] = dwRound((x + gx / l * s) * u, 4); p[i + 1] = dwRound((y + gy / l * s) * u, 4); return; } }      // along its own line, to where the run is now
      const v = [dwRound(q[0] * u, 4), dwRound(q[1] * u, 4)]; if(e) p.push(v[0], v[1]); else p.unshift(v[0], v[1]);
    });
  });
  return F.max;
}

// ── A run in its place ──────────────────────────────────────────────────────
// The height a place gives (m), 0: the usual 2.7 m. Conduits go by their middle line.
function dwTpZ(t, d, lv){
  const h = _dwTpH(t), c = t.t === "conduit"; if(c && lv !== "uf" && lv !== "wl") return 0; const o = !lv ? dwTpOver(t, d) : 0; if(o) return o; const A = dwTpAlong(t, d);      // v376: a conduit follows the slab, a tray goes over a false ceiling
  if(lv === "uf") return c ? dwRound(h / 2 + 0.01, 3) : t.t === "trunk" ? 0.01 : A.fh && A.fh - DW_TP_DECK - h < 0.17 ? 0.05 : 0.1;
  if(lv === "wl") return Math.max(0.3, Math.min(dwRound(2.4 + (A.uf > A.len / 2 ? A.fh : 0), 2), dwRound(A.ce - h - 0.15, 2)));
  const z = dwRound(A.ce - h - 0.15, 2); return z < 2.7 ? Math.max(1.8, z) : 0;
}
// o.move, o.z, o.sup = false: the line, the height or the supports stay as they are
function dwTpPlace(t, d, lv, o){
  o = o || {}; const was = t.lv || "", bur = t.t === "conduit" && (t.mat === "hdpe" || Number(t.z) < 0), inn = lv === "wi" && t.t === "conduit"; if(lv === "wi") lv = "wl"; lv = !bur && (lv === "uf" || lv === "wl" || lv === "vw" || lv === "sl" && t.t === "conduit") ? lv : ""; if(lv) t.lv = lv; else delete t.lv; if(inn && lv) t.dn = "in"; else if(bur || lv === "wl" || lv === "sl" || t.t !== "conduit") delete t.dn; if(bur) return t; const u = dwUpm(d);
  if(t.t !== "conduit" && (lv === "uf" || lv === "wl") && u && t.rad == null && typeof _dwTsNew === "function") _dwTsNew(t, d);      // brackets and stands are drawn with the real pieces only
  if(t.t !== "conduit" && o.sup !== false){ delete t.ed; if(lv === "uf"){ if(t.t === "trunk") delete t.sk; else t.sk = "fs"; } else if(lv === "wl"){ if(t.t === "trunk"){ delete t.sk; t.ed = 1; } else t.sk = "wb"; } else if(was || t.sk === "fs" || t.sk === "wb") delete t.sk; }
  if(o.z !== false){ const z = dwTpZ(t, d, lv); if(z) t.z = z; else if(was || Number(t.z) > 0) delete t.z; }
  if(u && lv && o.move !== false) dwTpLine(t, d); return t;
}
// The run that this one comes off, or else the one it ends on
function dwTpJoin(t, d){
  const u = dwUpm(d), P = u ? _dwTpPts(t, u) : []; if(P.length < 2 || t.t === "conduit") return null; let b = null;
  (d.trays || []).forEach(o => { if(o === t || o.t === "conduit" || o.t === "trench" || !DW_TRAY[o.t]) return; const m = _dwTpW(o) / 2 + 0.06; _dwTpLegs(_dwTpPts(o, u)).forEach(g => [P[0], P[P.length - 1]].forEach((p, i) => { const x = p[0] - g.a[0], y = p[1] - g.a[1], s = Math.max(0, Math.min(g.L, x * g.ux + y * g.uy)), e = Math.hypot(x - g.ux * s, y - g.uy * s); if(e <= m && (!b || i < b.i || i === b.i && e < b.e)) b = {o, i, e}; })); });
  return b && b.o;
}
// Two runs that meet have their bottoms at one height, where the ceiling or the floor over this one allows it: a flat tee, not a drop that nobody drew
function dwTpLevel(t, d, J){
  if(!J || (t.lv === "uf") !== (J.lv === "uf")) return false; const z = dwTrayZ(J), A = dwTpAlong(t, d); if(z + _dwTpH(t) > (t.lv === "uf" ? A.fh - DW_TP_DECK : A.ce) + 0.005) return false;
  if(Math.abs(z - dwTrayZ(t)) > 0.001){ if(t.lv || J.lv || Number(J.z) > 0) t.z = z; else delete t.z; } return true;
}
// Where a run that has just been drawn belongs: where the run is that it comes off; over a raised floor all the way, under it; along the walls for most of its way, on them; else at the ceiling. alone: whatever it is joined to
function dwTpAuto(t, d, alone){
  if(!dwUpm(d) || (t.pts || []).length < 4 || t.t === "conduit" || t.t === "trench") return ""; const A = dwTpAlong(t, d); if(A.len < 0.3) return ""; const J = alone ? null : dwTpJoin(t, d); if(J && !J.lv) return ""; if(A.uf >= A.len * 0.95 && !(J && J.lv === "wl")) return "uf";
  const w = _dwTpW(t), n = dwTpWalls(t, d, A.G).reduce((s, q, i) => s + (q && q.dist <= w / 2 + 0.35 ? Math.min(A.G[i].L, q.k) : 0), 0); return n >= A.len * 0.7 ? "wl" : "";
}
// What does not fit in its place
function dwTpChecks(t, d){
  const out = [], u = dwUpm(d), lv = t.lv || ""; if(!u || !lv || (t.pts || []).length < 4) return out;
  if(lv === "sl"){ const s = dwBldSlab(d) * 1000, w = Number(t.w) || DW_TRAY.conduit.dw; if(w > s / 3) out.push(`\u00D8${w} mm is more than a third of the slab of ${Math.round(s)} mm.`); return out; }
  const A = dwTpAlong(t, d), w = _dwTpW(t), h = _dwTpH(t), c = t.t === "conduit", z = dwTrayZ(t) - (c ? h / 2 : 0), mm = v => Math.round(v * 1000);
  if(lv === "uf"){
    if(A.uf < Math.min(0.3, A.len / 2)) out.push("No raised floor is drawn here."); else if(A.len - A.uf > 0.3) out.push(`${dwFmtLen(A.len - A.uf)} m of it is outside the raised floor.`);
    if(A.fh){ const f = A.fh - DW_TP_DECK - z - h; if(f < 0) out.push(`Its top, ${mm(z + h)} mm over the slab, is higher than the underside of the floor at ${mm(A.fh - DW_TP_DECK)} mm.`); else if(f < 0.05 && !c) out.push(`Only ${mm(f)} mm are left between its sides and the floor: too little to lay a cable in.`); }
    let hit = 0, ts = 0; A.G.forEach(g => { hit += _dwTpPeds(d, g, 0).filter(s => Math.abs(s) < w / 2 + 0.0105).length; }); if(hit){ ts = Math.min(..._dwTpFloors(d).map(F => F.ts), 9); const mx = mm(ts) - 2 * mm(0.013); out.push(mm(w) > mx ? `${mm(w)} mm is too wide between pedestals ${mm(ts)} mm apart: up to ${Math.floor(mx / 50) * 50} mm fits.` : `It runs into ${hit} pedestal${hit === 1 ? "" : "s"} of the floor.`); }
  } else {
    if(lv === "vw"){ if(z + h > A.ce + 0.005) out.push(`Its top, at ${dwRound(z + h, 2)} m, is higher than the ceiling at ${dwRound(A.ce, 2)} m.`); return out; }
    const W = dwTpWalls(t, d, A.G), th = Math.min(9, ...W.filter(Boolean).map(q => q.th)), no = A.G.reduce((s, g, i) => s + (W[i] ? Math.max(0, g.L - W[i].k - 0.6) : g.L), 0); if(no > 0.5) out.push(`${dwFmtLen(no)} m of it has no wall beside it${c ? "" : ": it hangs from the ceiling there"}.`);
    if(t.dn === "in" && w + 0.01 > th / 3) out.push(`Its chase, ${mm(w + 0.01)} mm deep, is more than a third of the wall of ${mm(th)} mm.`);
    if(z + h > A.ce + 0.005) out.push(`Its top, at ${dwRound(z + h, 2)} m, is higher than the ceiling at ${dwRound(A.ce, 2)} m.`);
  }
  return out;
}

// ── Plan, schedule ──────────────────────────────────────────────────────────
if(typeof dwMepTrayPrims === "function"){
  const _dwTpPrims = dwMepTrayPrims;
  dwMepTrayPrims = function(t, d, opt){
    const out = _dwTpPrims(t, d, opt); if(!t.lv || t.lv === "vw" || !out.length) return out; const u = dwUpm(d);
    if(t.lv === "sl" || t.dn === "in"){ out.forEach(p => { if(p.t === "p" && !p.z) p.dash = [4, 1, 0.7, 1]; }); return out; }      // v376: in the slab or in a wall: dashes and dots
    if(t.lv === "uf"){ out.forEach(p => { if(p.t !== "p") return; if(p.z){ p.dash = [1.4, 0.9]; if(p.fi) p.op = 0.3; } else if(t.t === "conduit") p.dash = [1.6, 1.2]; }); return out; }      // under something: broken lines, as every hidden edge
    if(!dwTsOn(t, d)) return out; const N = dwTsNet(d, true), r = N.by[t.id], st = (out.find(p => p.st) || {}).st || DW_TRAY[t.t].c; if(!r) return out;      // on a wall: a heavy line on the wall's side, and its brackets
    const W = r.legs.map(g => _dwTpWall(d, g, _dwTpW(t), _dwTpGap(t), _dwTpMid(r.legs))), E = [], B = []; r.legs.forEach((g, i) => { const q = W[i]; if(!q || g.len < 0.01) return; const at = (s, v) => [(g.a[0] + g.ux * s - g.uy * v) * u, (g.a[1] + g.uy * s + g.ux * v) * u], a = at(g.c0, q.s * r.hw), b = at(g.L - g.c1, q.s * r.hw); E.push(a[0], a[1], b[0], b[1]); });
    if(dwTsSk(t) === "wb") dwTsSupports(N, r).slice(0, 400).forEach(s => { const i = r.legs.findIndex(g => { const x = s.x - g.a[0], y = s.y - g.a[1], k = x * g.ux + y * g.uy; return k > -0.01 && k < g.L + 0.01 && Math.abs(y * g.ux - x * g.uy) < 0.05; }), q = W[i]; if(!q || s.f) return; const g = r.legs[i], f = v => [(s.x - g.uy * v) * u, (s.y + g.ux * v) * u], a = f(q.s * (r.hw + _dwTpGap(t))), b = f(-q.s * r.hw); B.push(a[0], a[1], b[0], b[1]); });
    const k = out.findIndex(p => p.t === "x"), L = []; if(E.length) L.push({t:"l", segs:E, st, lw:0.55}); if(B.length) L.push({t:"l", segs:B, st, lw:0.3}); if(k < 0) out.push(...L); else out.splice(k, 0, ...L); return out;
  };
}
if(typeof dwMepTrayRows === "function"){
  const _dwTpRows = dwMepTrayRows;
  dwMepTrayRows = function(d){
    const R = _dwTpRows(d), T = d.trays || []; if(!R.rows.length || !T.some(t => t.lv)) return R; const L = T.filter(t => t.t !== "trench").sort((a, b) => String(a.tag || "").localeCompare(String(b.tag || ""), undefined, {numeric:true}));
    if(R.rows[0].hd.length < 13){ R.rows[0].hd = R.rows[0].hd.concat(["FINISH", "FITTINGS", "SUPPORTS"]); R.w = R.w.concat([0.08, 0.2, 0.1]); } R.rows[0].hd = R.rows[0].hd.concat(["PLACE"]); R.w = R.w.concat([0.09]);
    L.forEach((t, i) => { const r = R.rows[i + 1]; if(!Array.isArray(r)) return; while(r.length < 13) r.push(""); r.push(Number(t.z) < 0 ? "Buried" : {uf:"Under the floor", wl:"Wall", wi:"In the wall", sl:"In the slab", vw:"Ceiling, in view"}[dwTpKey(t)] || "Ceiling"); const w = dwTpChecks(t, d); if(w.length) r[9] = [r[9] === "OK" ? "" : r[9], w.join(" ")].filter(Boolean).join("; "); }); return R;
  };
}

// ── Editor ──────────────────────────────────────────────────────────────────
function dwTpFld(t){ return t.t === "conduit" && (t.mat === "hdpe" || Number(t.z) < 0) ? "" : _dwFld("Runs", _dwSel("lv", dwTpKey(t, _dwE.d), dwTpKeys(t, _dwE.d), true)) + (t.t === "conduit" && !/^(sl|wl)$/.test(t.lv || "") ? _dwFld("Down to the devices", _dwSel("dn", t.dn || "", [["", "On the wall"], ["in", "In the wall, plastered"]], true)) : ""); }
// Under the fields of a run: what its place means here, what does not fit, and what can be done about it
function dwTpHTML(t){
  const E = _dwE, d = E.d, ed = E.canEdit, u = dwUpm(d), lv = t.lv || ""; if(!u || (t.pts || []).length < 4 || t.t === "conduit" && (t.mat === "hdpe" || Number(t.z) < 0)) return ""; const A = dwTpAlong(t, d), h = _dwTpH(t), c = t.t === "conduit", z = dwTrayZ(t) - (c ? h / 2 : 0), mm = v => Math.round(v * 1000), b = (lb, fn) => `<button type="button" class="btn btn-sm btn-secondary" onclick="${fn}">${lb}</button>`, B = [], id = jsArg(t.id); let s = "";
  if(!lv || lv === "vw" || lv === "sl"){
    const k = dwTpKey(t, d), L = _dwTpLids(t, d), N = [], q = [];
    if(lv === "sl") N.push(`Cast in the slab before the concrete: broken lines with dots on the plan. A usual rule: at most a third of the slab, that is Ø${DW_TRAY.conduit.D.filter(v => v <= dwBldSlab(d) * 1000 / 3).pop() || 16} mm in ${Math.round(dwBldSlab(d) * 1000)} mm, and three diameters from the next conduit.`);
    else if(!k && L.ch) N.push(`Over the false ceiling of ${dwRound(L.ch, 2)} m, ${c ? "clipped to the slab" : `${dwRound(z, 2)} m up, hung from the slab`}: hidden in 3D until Hidden parts is on.`);
    else if(k === "vw" && lv !== "vw" && L.ch){ N.push(`Its height, ${dwRound(z + (c ? h / 2 : 0), 2)} m, is under the false ceiling of ${dwRound(L.ch, 2)} m: it stays in view.`); if(ed && (c || dwTpOver(t, d))) q.push(b("Put it over the false ceiling", `dwTpSetOf(${id},'')`)); }
    if(!L.ch && L.no) N.push(`The false ceiling of ${dwRoomLabel(L.no) || "the room"} is as high as its walls, so there is no room over it. Type the height of the ceiling in the room, or make its walls higher.`);
    const W = dwTpChecks(t, d), out = N.length || W.length || q.length ? `<div class="dw-sec">${N.map(x => `<div class="dw-note">${_dwEsc(x)}</div>`).join("")}${W.length ? `<div class="dw-warn">${W.map(x => "⚠ " + _dwEsc(x)).join("<br>")}</div>` : ""}${q.length ? `<div class="dw-acts">${q.join("")}</div>` : ""}</div>` : ""; if(lv || A.uf < A.len * 0.95 || A.len < 0.3) return out; const all = (d.trays || []).filter(q => q !== t && !q.lv && q.t !== "conduit" && dwTpAuto(q, d, 1) === "uf").length;
    return out + `<div class="dw-sec"><div class="dw-note">A raised floor of ${mm(A.fh)} mm is drawn under all of this run.</div>${ed ? `<div class="dw-acts">${b("↧ Put it under the floor", `dwTpSetOf(${id},'uf')`)}${all && !c ? b(`↧ All ${all + 1} runs over raised floors`, "dwTpAllUf()") : ""}</div>` : ""}</div>`;
  }
  const f = A.fh - DW_TP_DECK - z - h; if(lv === "uf") s = `${z < 0.03 ? "Fixed to the slab" : `On stands, ${mm(z)} mm over the slab`}${A.fh && f > 0 ? `, with ${mm(f)} mm free up to the tiles` : ""}. Broken lines on the plan.`;
  else s = `${t.dn === "in" ? "In a chase of the wall, under the plaster" : c ? "Clipped to the wall" : t.t === "trunk" ? "Screwed to the wall on its edge" : `On brackets, ${mm(DW_TP_GAP)} mm off the wall`}, ${dwRound(z, 2)} m up${A.uf > A.len / 2 && z > A.fh ? `, that is ${dwRound(z - A.fh, 2)} m over the raised floor` : ""}.${t.dn === "in" ? " A usual rule for masonry: a level chase takes up to a sixth of the wall, an upright one up to a third." : ""}`;
  const F = dwTpFit(t, d), W = dwTpChecks(t, d); if(ed && F && F.max > 0.01) B.push(b(lv === "uf" ? "Set it between the pedestals" : "Set it against the wall", `dwTpFitOf(${id})`));
  if(ed && lv === "uf" && A.uf < A.len - 0.3 && _dwTpRooms(t, d).length) B.push(b("▦ Draw the raised floor of the room", `dwTpAddRf(${id})`));
  return `<div class="dw-sec"><div class="dw-note">${_dwEsc(s)}</div>${W.length ? `<div class="dw-warn">${W.map(x => "⚠ " + _dwEsc(x)).join("<br>")}</div>` : ""}${B.length ? `<div class="dw-acts">${B.join("")}</div>` : ""}</div>`;
}
// The rooms a run goes through that have no raised floor yet, with their outline
function _dwTpRooms(t, d){
  if(typeof dwRoomInfo !== "function" || !(d.rooms || []).length) return []; const u = dwUpm(d), I = dwRoomInfo(d), n = new Map();
  _dwTpLegs(_dwTpPts(t, u)).forEach(g => { for(let s = 0.15; s < g.L; s += 0.3){ const x = (g.a[0] + g.ux * s) * u, y = (g.a[1] + g.uy * s) * u; if(dw3pVoid(d, x, y) > 0) continue; const r = dwRoomOfPt(d, x, y); if(r) n.set(r, (n.get(r) || 0) + 0.3); } });
  return [...n.keys()].filter(r => n.get(r) >= 0.5 && I.get(r.id) && (I.get(r.id).poly || []).length >= 6).map(r => ({r, poly:I.get(r.id).poly.slice()}));
}
// The next run: found by itself, or a place chosen on the tool bar (E.trayLv; a conduit has its own, E.condLv)
function dwTpHint(){
  const E = _dwE, c = E.trayType === "conduit"; if(c && E.condMat === "hdpe") return ""; const cur = c ? dwTpCondLv(E.d) : E.trayLv == null ? "auto" : E.trayLv, L = (c ? [] : [["auto", "Auto place"]]).concat(dwTpKeys({t:E.trayType}, E.d).map(([k, lb]) => [k, {uf:"Under the floor", vw:"In view, under it"}[k] || lb]));
  return `<select class="sc-w" aria-label="Where it runs" onchange="dwTpTool(this.value)">${L.map(o => `<option value="${o[0]}" ${o[0] === cur ? "selected" : ""}>${o[1]}</option>`).join("")}</select>`;
}
// Where the next conduit goes: as chosen, else as its system is installed (138)
function dwTpCondLv(d){ const E = _dwE; if(E.condLv != null) return E.condLv; const w = typeof dwHdDesign === "function" && E.condSys ? dwHdDesign(d, E.condSys) : null; return w && w.lv || ""; }
window.dwTpTool = function(v){ const E = _dwE; if(!E) return; if(E.trayType === "conduit") E.condLv = v; else if(v === "auto") delete E.trayLv; else E.trayLv = v; };
function dwTpSay(t, J, say, btn){
  const E = _dwE, d = E.d, L = dwMepTrayLen(t, d), K = dwTpKeys(t, d), key = dwTpKey(t, d), lv = (K.find(q => q[0] === key) || K[0])[1], W = dwTpChecks(t, d), Q = typeof dwTsRun === "function" && dwTsOn(t, d) ? dwTsRun(t, d) : null, F = Q ? _dwTsFitList(Q) : [];
  dwEdHint(`<b>${_dwEsc(t.tag)}</b> ${_dwEsc(lv.charAt(0).toLowerCase() + lv.slice(1))}${J && J.tag ? `, level with ${_dwEsc(J.tag)}` : ""}${L.ok ? `, ${dwFmtLen(L.total)} m` : ""}${F.length ? `, ${_dwEsc(F[0])}${F.length > 1 ? " and more" : ""}` : ""}. ${W.length ? "⚠ " + _dwEsc(W[0]) + " " : ""}${_dwEsc(say || "")}${btn || ""}Tap to start the next run. ${K.length > 4 ? `<select aria-label="Where it runs" onchange="dwTpSetOf(${jsArg(t.id)},this.value)">${K.map(([k, lb]) => `<option value="${k}" ${k === key ? "selected" : ""}>${lb}</option>`).join("")}</select>` : K.filter(q => q[0] !== key).map(([k, lb]) => `<button type="button" onclick="dwTpSetOf(${jsArg(t.id)},'${k}')">${lb}</button>`).join("")}`, 9000);
}
function _dwTpOf(id){ const E = _dwE; return E && E.canEdit ? (E.d.trays || []).find(t => t.id === id) : null; }
window.dwTpSetOf = function(id, lv){ const E = _dwE, t = _dwTpOf(id); if(!t) return; dwEdBegin(); dwTpPlace(t, E.d, lv); dwEdChanged(); if(E.sel && E.sel.id === id) dwEdPanel(); if(E.mode === "tray") dwTpSay(t); else toast(`${t.tag || "Run"}: ${(dwTpKeys(t, E.d).find(q => q[0] === dwTpKey(t, E.d)) || ["", DW_TP[""]])[1].toLowerCase()}`); };
window.dwTpFitOf = function(id){ const E = _dwE, t = _dwTpOf(id); if(!t) return; dwEdBegin(); const m = dwTpLine(t, E.d); if(!m){ E.undo.pop(); return toast("It is in its place already"); } dwEdChanged(); dwEdPanel(); };
window.dwTpAllUf = function(){ const E = _dwE; if(!E || !E.canEdit) return; const L = (E.d.trays || []).filter(t => !t.lv && t.t !== "conduit" && dwTpAuto(t, E.d, 1) === "uf"); if(!L.length) return toast("No other run is over a raised floor"); dwEdBegin(); L.forEach(t => dwTpPlace(t, E.d, "uf")); dwEdChanged(); dwEdPanel(); toast(`${L.length} run${L.length === 1 ? "" : "s"} put under the raised floor`); };
window.dwTpAddRf = function(id){
  const E = _dwE, t = _dwTpOf(id); if(!t) return; const L = _dwTpRooms(t, E.d); if(!L.length) return toast("Draw the area with Area, Raised floor"); dwEdBegin(); (E.d.zones = E.d.zones || []); L.forEach(q => { const z = {id:dwId("z"), t:"rf", pts:q.poly, ts:600, fh:600, lb:""}; if(typeof dwAfNew === "function") dwAfNew(z); E.d.zones.unshift(z); });
  if(t.lv === "uf") dwTpPlace(t, E.d, "uf"); dwEdChanged(); dwEdPanel(); toast(`Raised floor drawn in ${L.map(q => dwRoomLabel(q.r) || "the room").join(", ")}, 600 mm high`);
};
if(typeof dwMepNewTray === "function"){
  const _dwTpNew = dwMepNewTray;
  dwMepNewTray = function(pts){
    const E = _dwE, d = E.d, n = (d.trays || []).length, r = _dwTpNew(pts), t = (d.trays || [])[n]; if(!t || d.trays.length !== n + 1 || !dwUpm(d) || Number(t.z) < 0) return r;
    const lv = t.t === "conduit" ? dwTpCondLv(d) : E.trayLv == null ? dwTpAuto(t, d) : E.trayLv; if(lv || t.t !== "conduit" && dwTpZ(t, d, "")){ dwTpPlace(t, d, lv); dwEdChanged(); } const J = dwTpJoin(t, d), z = t.z, on = dwTpLevel(t, d, J); if(z !== t.z) dwEdChanged(); dwTpSay(t, on && J); return r;
  };
}
if(typeof dwGsOnSet === "function"){
  const _dwTpOnSet = dwGsOnSet;
  dwGsOnSet = function(f, obj, val){
    _dwTpOnSet(f, obj, val); if(!obj || !obj.pts || !DW_TRAY[obj.t] || DW_CABLES[obj.t] || !_dwE) return; const d = _dwE.d;
    if(f === "lv") dwTpPlace(obj, d, val); else if(f === "t" && obj.lv) dwTpPlace(obj, d, dwTpKey(obj)); else if(f === "mat" && val === "hdpe"){ delete obj.lv; delete obj.dn; }
    else if((f === "w" || f === "h" || f === "ed") && obj.lv === "wl") dwTpPlace(obj, d, dwTpKey(obj), {z:false, sup:false}); else if(f === "w" && obj.lv === "uf") dwTpPlace(obj, d, "uf", {z:obj.t === "conduit", sup:false});      // its back stays at the wall, its sides clear of the pedestals
  };
}
Object.assign(window, {DW_TP, dwTpKey, dwTpKeys, dwTpOver, dwTpCondLv, dwTpPlace, dwTpAuto, dwTpJoin, dwTpLevel, dwTpFit, dwTpLine, dwTpChecks, dwTpAlong, dwTpWalls, dwTpZ, dwTpFld, dwTpHTML, dwTpHint});

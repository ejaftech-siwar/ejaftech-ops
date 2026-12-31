// ═══════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — cables and conduits as they are fixed (v375)
//
//  In 3D a cable of 7 mm was a pipe of 36 mm that hung 15 cm under the ceiling,
//  and a conduit went through the air at 2.7 m. Nothing held them. Here they
//  are built as a good fitter leaves them:
//   · a cable has its own thickness. From far away it is drawn a little wider
//     than it is, so that it does not get lost (DW_FX_ADD.cw, in the shader);
//     what goes into a file keeps the true size;
//   · it lies against the ceiling of every room it goes through, or over a
//     false ceiling, beside the others and never through them, and goes down
//     the face of the wall to a call point or to the panel;
//   · it has a clip as often as the BOQ counts one, and a sleeve closed with
//     fire stop where it goes through a wall;
//   · a conduit has bends, couplers and saddles, and goes down to what it serves;
//   · a detector sits on its round box, and the cable goes into that box.
//   · a cable to another floor goes down through the shaft on its cable ladder,
//     or along the wall, and on to its device there. It was a thick pipe that
//     ended in the air.
//  A height typed for a cable or a conduit counts as before.
//
//  Used by 47 (dw3RtCables, dw3RtConduit), 71 (the building in 3D) and 96 (the way of a cable in the walk).
// ═══════════════════════════════════════════════════════════════════════════
// gap: from one cable to the next · air: between a cable and what it lies on · roof: the ceiling one sees in the walk hangs so far
// under the height of the room · box: the box of a detector · lid: how thick a false ceiling is · max: more clips than this are not drawn one by one
const DW_CK = {gap:0.022, air:0.002, roof:0.012, box:0.028, lid:0.02, max:2600, seal:"#A33A2C", grey:"#C9CED2"};

// ── Never too thin to be seen ───────────────────────────────────────────────
// userData.cw: the radius. Every point goes out along its normal until the cable is as wide as 0.24 % of the picture
DW_FX_ADD.cw = {on:m => !!(m.userData && m.userData.cw), go(sh, m){
  sh.uniforms.dwCw = {value:m.userData.cw};
  sh.vertexShader = "uniform float dwCw;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
	{
		vec4 dwQ = modelViewMatrix * vec4( position, 1.0 );
		float dwW = abs( projectionMatrix[ 2 ][ 3 ] * dwQ.z + projectionMatrix[ 3 ][ 3 ] );
		transformed += objectNormal * clamp( dwW * 0.0012 * max( 1.0 / projectionMatrix[ 0 ][ 0 ], 1.0 / projectionMatrix[ 1 ][ 1 ] ) - dwCw, 0.0, 0.09 );
	}`);
}};
// Two cables of one colour and different thickness keep a material each
const _ckConv0 = _dwRlConv;
_dwRlConv = function(mt, C){
  const w = mt && mt.userData && mt.userData.cw; if(!w || mt.isMeshStandardMaterial) return _ckConv0(mt, C); if(C.has(mt)) return C.get(mt);
  const k = "cw" + mt.color.getHexString() + "|" + w; let m = C.get(k); if(!m){ m = _ckConv0(mt, new Map()); m.userData = Object.assign({}, m.userData, {cw:w}); C.set(k, m); } C.set(mt, m); return m;
};

// ── Shapes, all of one colour in one mesh ───────────────────────────────────
const _ckX = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const _ckU = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const _ckTo = (a, b) => _ckU([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
const _ckAt = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k];
// A round bar along P with N sides. Its normals look straight out from its middle: the shader moves it along them
function _ckTube(S, key, P, r, N, cap){
  const n = P.length; if(n < 2) return; let s = S.M.get(key); if(!s) S.M.set(key, s = {p:[], n:[], u:[], i:[]}); const o = s.p.length / 3; let a = null;
  for(let i = 0; i < n; i++){
    const p0 = P[Math.max(0, i - 1)], p1 = P[Math.min(n - 1, i + 1)], t = _ckTo(p0, p1); if(!a) a = _ckU(_ckX(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); const q = a[0] * t[0] + a[1] * t[1] + a[2] * t[2]; a = _ckU([a[0] - q * t[0], a[1] - q * t[1], a[2] - q * t[2]]); const b = _ckX(t, a);
    let k = 1; if(i && i < n - 1){ const v = _ckTo(p0, P[i]), w = _ckTo(P[i], p1); k = Math.min(1.25, 1 / Math.sqrt(Math.max(0.3, (1 + v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / 2))); }      // the outer side of a corner keeps its thickness
    for(let j = 0; j < N; j++){ const w = j / N * Math.PI * 2, c = Math.cos(w), e = Math.sin(w), x = a[0] * c + b[0] * e, y = a[1] * c + b[1] * e, z = a[2] * c + b[2] * e; s.p.push(P[i][0] + x * r * k, P[i][1] + y * r * k, P[i][2] + z * r * k); s.n.push(x, y, z); s.u.push(0, 0); }
  }
  for(let i = 1; i < n; i++) for(let j = 0; j < N; j++){ const c = o + (i - 1) * N + j, d = o + (i - 1) * N + (j + 1) % N, e = o + i * N + j, f = o + i * N + (j + 1) % N; s.i.push(c, d, f, c, f, e); }
  if(cap) [[0, P[1], P[0]], [n - 1, P[n - 2], P[n - 1]]].forEach(([i, q0, q1], h) => { const t = _ckTo(q0, q1), c = s.p.length / 3; s.p.push(...P[i]); s.n.push(...t); s.u.push(0, 0); for(let j = 0; j < N; j++){ const v = (o + i * N + j) * 3; s.p.push(s.p[v], s.p[v + 1], s.p[v + 2]); s.n.push(...t); s.u.push(0, 0); } for(let j = 0; j < N; j++){ const x = c + 1 + j, y = c + 1 + (j + 1) % N; if(h) s.i.push(c, x, y); else s.i.push(c, y, x); } });
}
// A flat ring round q that looks along t: from radius r0 to r1
function _ckRing(S, key, q, t, r0, r1, N){ const a = _ckU(_ckX(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), b = _ckX(t, a), at = (r, j) => { const w = j / N * Math.PI * 2, c = Math.cos(w) * r, s = Math.sin(w) * r; return [q[0] + a[0] * c + b[0] * s, q[1] + a[1] * c + b[1] * s, q[2] + a[2] * c + b[2] * s]; }; for(let j = 0; j < N; j++) S.quad(key, at(r0, j), at(r1, j), at(r1, j + 1), at(r0, j + 1)); }
// What holds it: a strap round it with a foot on the surface and a screw through the foot. q: the middle of the cable, t: its way, up: toward the surface, two: a foot on each side
function _ckClip(S, key, q, t, up, r, o){
  const sd = _ckX(t, up), w = o.w / 2, e = r + 0.0009, c = r + DW_CK.air + (o.lift || 0), h0 = 0.0014, f = o.f, at = (x, h, v) => [0, 1, 2].map(i => q[i] + sd[i] * x + up[i] * (c - h) + t[i] * v), L = [[e + f, h0], [e, h0], [e, c]];
  [1, 2, 3].forEach(i => { const a = Math.PI * i / 4; L.push([e * Math.cos(a), c + e * Math.sin(a)]); }); L.push([-e, c]); if(o.two) L.push([-e, h0], [-e - f, h0]); else L.push([-e, 0]);
  for(let i = 1; i < L.length; i++) S.quad(key, at(L[i - 1][0], L[i - 1][1], -w), at(L[i][0], L[i][1], -w), at(L[i][0], L[i][1], w), at(L[i - 1][0], L[i - 1][1], w));
  (o.two ? [1, -1] : [1]).forEach(s => S.bar("screw", at(s * (e + f * 0.55), h0, 0), at(s * (e + f * 0.55), h0 + 0.0018, 0), 0.005, 0.005, t));
}

// ── Where it goes ───────────────────────────────────────────────────────────
function dwCkStart(d, K, X, Y, mat, ceilOf, cut, root){
  if(typeof _dwTsSoup !== "function" || typeof dwArchModel !== "function") return null; const u = dwUpm(d) || 1, x0 = X(0), y0 = Y(0), M = dwArchModel(d), W = [];
  M.recs.forEach(r => { const c = (r.L - r.R) / 2; W.push({x:X(r.w.a[0] + r.nrm[0] * c), y:Y(r.w.a[1] + r.nrm[1] * c), dx:r.dir[0], dy:r.dir[1], T:(r.T || 0.2 * u) / u, L:Math.hypot(r.w.b[0] - r.w.a[0], r.w.b[1] - r.w.a[1]) / u, h:Number(r.w.h) > 0 ? Number(r.w.h) : 3, glass:r.ty === "glass", O:[...M.O.values()].filter(o => o.r === r).map(o => [o.s0 / u, o.s1 / u, (o.o.k === "win" ? Number(o.o.sill) || 0 : 0) + (Number(o.o.ht) || 2.1)])}); });
  return {d, K, X, Y, mat, u, cut, ceilOf, W, root, det:K.det ? K.det() : 1, hid:typeof dwHdOn === "function" ? dwHdOn(_dw3) : 1, S:_dwTsSoup(), lw:[], rm:new Map(), nE:new Map(), mt:new Map(), clip:[], box:new Map(), path:new Map(), tr:new Map((d.trays || []).map(t => [t.id, t])), ix:x => (x - x0) * u, iy:y => (y - y0) * u};
}
// The ceiling over a place (metres): {h, cl: a false ceiling, e: the underside of the slab over it (138), 0: the drawing has no room between the two, no: in no room, there is nothing to fix to}
function _ckRoom(J, x, y){ const a = J.ix(x), b = J.iy(y), r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(J.d, a, b) : null; let q = r && J.rm.get(r.id); if(!q){ q = {h:J.ceilOf(a, b), cl:!!(r && r.cl && DW_CEIL_TY[r.cl]), no:!r, e:0}; if(q.cl && typeof dwHdRoom === "function"){ const s = dwHdRoom(J.d, r); q.h = s.h; q.e = s.e; } if(r) J.rm.set(r.id, q); } return q; }
// Where the middle of a line lies there. v376: on the slab, not in the air over the false ceiling. lv (138): "vw" under the ceiling one sees, "sl" in the slab, in: so deep in it
function _ckTop(q){ return q.cl ? q.e || q.h + 0.3 : q.h; }
function _ckZ(q, r, lv, inn){ return lv === "sl" ? (q.cl && q.e ? q.e : q.h) - DW_CK.roof + (inn || 0) : !q.cl || lv === "vw" ? q.h - DW_CK.roof - DW_CK.air - r : q.e ? q.e - DW_CK.roof - DW_CK.air - r : q.h + DW_CK.lid + DW_CK.air + r; }
// The walls between A and B: [{t: how far along, w, k: half the way inside the wall, s: along the wall}]
function _ckCross(J, A, B){
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), o = []; if(L < 0.06) return o;
  J.W.forEach(w => { const k = dx * w.dy - dy * w.dx; if(Math.abs(k) < 0.15 * L) return; const vx = w.x - A[0], vy = w.y - A[1], t = (vx * w.dy - vy * w.dx) / k, s = (vx * dy - vy * dx) / k; if(t * L < 0.03 || (1 - t) * L < 0.03 || s < -0.02 || s > w.L + 0.02) return; o.push({t, w, s, k:w.T / 2 * L / Math.abs(k)}); });
  return o.sort((a, b) => a.t - b.t);
}
// The wall beside a leg, within `reach` of its face: {n: the way to it, e: how far}; both: on each side
function _ckBeside(J, A, B, reach, both){
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); if(L < 0.05) return both ? [] : null; const ux = dx / L, uy = dy / L, out = [];
  J.W.forEach(w => { if(Math.abs(w.dx * uy - w.dy * ux) > 0.05) return; const vx = w.x - A[0], vy = w.y - A[1], s = vx * -uy + vy * ux, e = Math.abs(s) - w.T / 2; if(e > reach || e < -0.03) return; const a = vx * ux + vy * uy, b = a + (w.dx * ux + w.dy * uy) * w.L; if(Math.min(Math.max(a, b), L) - Math.max(Math.min(a, b), 0) < Math.min(0.5, L * 0.5)) return; const g = s > 0 ? 1 : -1; out.push({n:[-uy * g, ux * g, 0], e, g}); });
  out.sort((a, b) => a.e - b.e); return both ? out : out[0] || null;
}
// How wide each lane is: a thick cable, or a conduit with the feet of its saddles, needs more room beside it than a thin cable
function dwCkLanes(J, way){ way.forEach((w, c) => { const T = DW_CABLES[c.t] || {}; if(T.pipe) return; const q = c.cd && typeof dwCdOf === "function" ? dwCdOf(c) : null, n = c.hdT ? c.hdL : w.n; J.lw[n] = Math.max(J.lw[n] || 0, q ? 2 * q.r + 0.028 : ((Number(c.od) > 0 ? Number(c.od) : T.od || 6) + 8) / 1000); }); }
function _ckAtLane(J, k, st){ const W = i => Math.max(DW_CK.gap, J.lw[i] || 0); let s = 0; for(let i = k; i > 0; i -= st){ const b = Math.max(0, i - st); s += (W(i) + W(b)) / 2; } return s; }      // st 1: all to one side, 2: left and right in turn
// Moves a line to its lane, each leg to the side that is free: the same side for every cable that lies on that line
function _ckLane(J, P, lane){
  if(!lane || P.length < 2) return P;
  return _ckAside(P, (a, b, ux, uy) => { const f = ux < -1e-6 || Math.abs(ux) <= 1e-6 && uy < 0 ? -1 : 1, B = _ckBeside(J, a, b, 0.3, 1), l = B.some(q => q.g * f > 0), r = B.some(q => q.g * f < 0); return (l && !r ? -_ckAtLane(J, lane, 1) : r && !l ? _ckAtLane(J, lane, 1) : (lane % 2 ? 1 : -1) * _ckAtLane(J, lane, 2)) * f; });
}
// A line whose legs move aside, each as far to its left as f(a, b, ux, uy) says; the corners go along
function _ckAside(P, f){
  const G = []; for(let i = 1; i < P.length; i++){ const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if(L < 1e-4) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, o = f(a, b, ux, uy); G.push({a:[a[0] - uy * o, a[1] + ux * o], b:[b[0] - uy * o, b[1] + ux * o], ux, uy}); }
  if(!G.length) return P; const Q = [G[0].a];
  for(let i = 1; i < G.length; i++){ const p = G[i - 1], q = G[i], k = p.ux * q.uy - p.uy * q.ux; if(Math.abs(k) < 0.08){ Q.push(p.b, q.a); continue; } const t = ((q.a[0] - p.a[0]) * q.uy - (q.a[1] - p.a[1]) * q.ux) / k; Q.push([p.a[0] + p.ux * t, p.a[1] + p.uy * t]); }
  Q.push(G[G.length - 1].b); return Q;
}
// The line in space: Q its corners, K[i] what the piece that ends at Q[i] lies on ("c" the ceiling, "s" in the slab, a vector: the way to that surface, with .in: in the wall behind it, "" nothing), X the walls it goes through.
// o.z: a height for all of it; o.rz: it leaves a run at this height, at its start (o.r0) or its end (o.r1); o.E: what is at its two ends; o.lv, o.dn (138): in the slab, in the walls
function _ckIn(n){ const v = [n[0], n[1], n[2] || 0]; v.in = 1; return v; }
function _ckWay(J, P, r, o){
  const G = [], Q = [], K = [], C = [], inn = J.hid === 2 ? r + 0.02 : 0, put = (x, y, z, k) => { const l = Q[Q.length - 1]; if(l && Math.hypot(x - l[0], y - l[1], z - l[2]) < 0.002) return; Q.push([x, y, z]); K.push(k || ""); }, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for(let i = 1; i < P.length; i++){
    const A = P[i - 1], B = P[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]), c = _ckCross(J, A, B), t = [0, ...c.map(q => q.t), 1], wl = o.z == null || o.z > 0.4 ? _ckBeside(J, A, B, r + 0.05) : null, by = wl && (o.dn && o.lv === "wl" ? _ckIn(wl.n) : wl.n);
    for(let k = 1; k < t.length; k++){
      const m = mix(A, B, (t[k - 1] + t[k]) / 2), q = o.z != null && o.z < 0.4 ? null : _ckRoom(J, m[0], m[1]), up = q && o.z != null && !q.no ? _ckTop(q) - DW_CK.roof - DW_CK.air - r : 9e9, z = o.z == null ? _ckZ(q, r, o.lv, inn) : Math.min(o.z, up);      // a height typed over the slab ends under it
      G.push({a:mix(A, B, t[k - 1]), b:mix(A, B, t[k]), z, k:o.z == null ? o.lv === "sl" ? "s" : !q.no ? (q.cl && !q.e && o.lv !== "vw" ? "" : "c") : by || "" : z > up - 0.012 ? "c" : by || (z - r < 0.03 ? [0, 0, -1] : ""), x:k < t.length - 1 ? c[k - 1] : null, L:L * (t[k] - t[k - 1])});
    }
  }
  if(!G.length) return null;
  const cutAt = (g, s, z0, z1) => { const m = mix(g.a, g.b, s / g.L); return [Object.assign({}, g, {b:m, z:z0, k:z0 === o.rz ? "" : g.k, x:null, L:s}), Object.assign({}, g, {a:m, z:z1, k:z1 === o.rz ? "" : g.k, L:g.L - s})]; };
  if(o.rz > 0){ const L = G.reduce((s, g) => s + g.L, 0); if(L < (o.r0 && o.r1 ? 1.2 : 0.45)) G.forEach(g => { g.z = o.rz; g.k = ""; }); else { if(o.r0){ const g = G[0], s = Math.min(0.13, g.L * 0.4); G.splice(0, 1, ...cutAt(g, s, o.rz, g.z)); } if(o.r1){ const g = G[G.length - 1], s = Math.min(0.13, g.L * 0.4); G.splice(G.length - 1, 1, ...cutAt(g, g.L - s, g.z, o.rz)); } } }
  const E = o.E || [], end = (e, z) => e && (e.c ? z > e.z + 0.06 : Math.abs(z - e.z) >= 0.04), wall = e => e && e.n ? o.dn ? _ckIn([-e.n[0], -e.n[1], 0]) : [-e.n[0], -e.n[1], 0] : "", g0 = G[0], g1 = G[G.length - 1];
  if(E[0] && end(E[0], g0.z)) put(E[0].x, E[0].y, E[0].z); if(E[0] && !E[0].c) put(E[0].x, E[0].y, g0.z, wall(E[0]));
  G.forEach((g, i) => { put(g.a[0], g.a[1], g.z, i ? "" : E[0] && !E[0].c ? g.k : ""); put(g.b[0], g.b[1], g.z, g.k); if(g.x) C.push({p:g.b, z0:g.z, z1:G[i + 1].z, w:g.x.w, s:g.x.s, k:g.x.k, u:_ckTo([...g.a, 0], [...g.b, 0])}); });
  if(E[1] && !E[1].c) put(E[1].x, E[1].y, g1.z, g1.k); if(E[1] && end(E[1], g1.z)) put(E[1].x, E[1].y, E[1].z, wall(E[1]));
  for(let i = Q.length - 2; i > 0; i--){ const v = _ckTo(Q[i - 1], Q[i]), w = _ckTo(Q[i], Q[i + 1]); if(v[0] * w[0] + v[1] * w[1] + v[2] * w[2] > 0.9994 && (K[i] === K[i + 1] || Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]) < 0.05)){ Q.splice(i, 1); K.splice(i, 1); } }      // a point in the middle of a straight piece
  return Q.length > 1 ? {Q, K, X:C} : null;
}
// The first and the last leg come to the face of the wall their device hangs on, not 2 cm before it; dn: into it
function _ckSeat(P, E, r, dn, J){
  P = P.map(p => p.slice()); const n = P.length;
  [0, 1].forEach(s => { const e = E[s]; if(!e || !e.n || e.xf) return; const m = dn ? 0.02 + (J && J.hid === 2 ? r + 0.02 : 0) : 0.02 - r - DW_CK.air; e.x -= e.n[0] * m; e.y -= e.n[1] * m; const i = s ? n - 1 : 0, j = s ? n - 2 : 1, dx = e.x - P[i][0], dy = e.y - P[i][1], l = Math.hypot(dx, dy); if(l < 1e-5 || l > 0.06) return; const vx = P[j][0] - P[i][0], vy = P[j][1] - P[i][1], v = Math.hypot(vx, vy) || 1; P[i][0] += dx; P[i][1] += dy; if(n > 2 && Math.abs(vx * dx + vy * dy) < 0.3 * v * l){ P[j][0] += dx; P[j][1] += dy; } });
  return P;
}
// The pieces of a line that are outside the conduits L ([{Q, r}]); such a piece begins where its conduit ends, or on the line of the conduit where it leaves it on the way: at a box (box(c, p))
function _ckOut(W, L, box){
  if(!L.length) return [W]; let end = null, foot = null; const near = p => L.some(c => { const n = c.Q.length; for(let i = 1; i < n; i++){ const a = c.Q[i - 1], b = c.Q[i], v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = v[0] * v[0] + v[1] * v[1] + v[2] * v[2] || 1, k = ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1] + (p[2] - a[2]) * v[2]) / l; if(k < 0 && i === 1 || k > 1 && i === n - 1) continue; const q = _ckAt(a, v, Math.max(0, Math.min(1, k))); if(Math.abs(p[2] - q[2]) < c.r + 0.06 && Math.hypot(p[0] - q[0], p[1] - q[1]) < c.r + 0.16){ end = c; foot = q; return true; } } return false; });
  const mouth = p => { let b = null; if(end) [end.Q[0], end.Q[end.Q.length - 1]].forEach(q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if(l < 0.25 && (!b || l < b.l)) b = {q, l}; }); return b ? {q:b.q} : foot && Math.hypot(foot[0] - p[0], foot[1] - p[1], foot[2] - p[2]) < 0.3 ? {q:foot, c:end} : null; };
  const out = []; let cur = null; const shut = to => { if(cur && cur.Q.length > 1 && cur.len > 0.08){ const m = to && mouth(cur.Q[cur.Q.length - 1]); if(m){ cur.Q.push(m.q); cur.K.push(""); } if(box) [cur.m, m].forEach(e => e && e.c && box(e.c, e.q)); out.push(cur); } cur = null; };
  for(let i = 1; i < W.Q.length; i++){ const a = W.Q[i - 1], b = W.Q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.ceil(l / 0.05)), at = k => [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k / n); for(let k = 0; k < n; k++){ if(near(at(k + 0.5))){ shut(1); continue; } if(!cur){ const m = mouth(at(k)); cur = {Q:m ? [m.q, at(k)] : [at(k)], K:m ? ["", ""] : [""], X:W.X, len:0, m}; } const e = at(k + 1), m = cur.Q.length; if(m > 1 && cur.s === i){ cur.Q[m - 1] = e; } else { cur.Q.push(e); cur.K.push(W.K[i]); cur.s = i; } cur.len += l / n; } }
  shut(); return out;
}

// v376: what of a line one sees. The parts in the slab and behind plaster are left out; with the hidden parts shown each lies in its open chase (138)
const _ckHid = k => k === "s" || !!(k && k.in);
function _ckShown(J, W, r){
  if(J.hid === 2 || !W.K.some(_ckHid)) return [W]; if(J.hid){ if(typeof dwHdChase === "function") dwHdChase(J, W, r); return [W]; }
  const out = []; let cur = null; for(let i = 1; i < W.Q.length; i++){ if(_ckHid(W.K[i])){ cur = null; continue; } if(!cur) out.push(cur = {Q:[W.Q[i - 1]], K:[""], X:W.X}); cur.Q.push(W.Q[i]); cur.K.push(W.K[i]); } return out;
}

// ── One cable ───────────────────────────────────────────────────────────────
// o: {c, T, w: its lay (113), p: its points, z: the height 47 gives it, E: its two ends}. Answers true when it took the cable
function dwCkTake(J, o){
  const c = o.c, T = o.T, bur = Number(c.z) < 0, own = c.cd && typeof dwCdOf === "function" ? Object.assign(dwCdOf(c) || {}, {bur}) : null, r = own && own.r ? own.r : Math.max(0.0015, (Number(c.od) > 0 ? Number(c.od) : T.od || 6) / 2000), tr = (c.tr || []).map(id => J.tr.get(id)).filter(Boolean), cd = tr.filter(t => t.t === "conduit"), typed = c.z != null && c.z !== "" && Number(c.z) !== 0, way = c.lv || !cd.length ? c : cd[0], lv = way.lv || "", dn = lv === "sl" || way.dn === "in";      // v376: in a conduit it goes where that goes
  let P = []; for(let i = 0; i < o.p.length; i += 2) P.push([J.X(o.p[i]), J.Y(o.p[i + 1])]);
  let z = o.z; const uf = c.lv === "uf", rz = c.rp ? c.rz > 0 ? c.rz : o.z : 0;      // c.rp: a piece that comes out of a tray (1: at its start, 2: at its end), at the height rz
  if(c.rp){ const far = o.E.find(Boolean); z = uf || rz < 1 && dw3pVoid(J.d, o.p[0], o.p[1]) > rz ? r + DW_CK.air : rz >= 1.8 && !typed || far && far.c ? null : rz; }
  else if(!typed && uf && tr.length === cd.length) z = r + DW_CK.air;
  else if(!typed && !uf && z >= 1 && tr.length === cd.length) z = cd.length && (cd[0].lv === "sl" ? 0 : Number(cd[0].z) > 0 || cd[0].lv === "uf" || cd[0].lv === "wl") ? dwTrayZ(cd[0]) : null;
  else if(z < 0.05) z = Math.max(z, r + DW_CK.air);
  const E = o.E.map(e => { if(!e) return null; const q = Object.assign({}, e); if(!q.n && !q.c && q.it && dwKind(q.it.k).rack){ const i = J.nE.get(q.it.id) || 0, s = 2 * r + 0.0015; J.nE.set(q.it.id, i + 1); q.x += (i % 6 - 2.5) * s; q.y += (Math.floor(i / 6) - 1) * s; } return q; });      // into a rack they go down as a bundle
  const xf = _ckXs && _ckXs.get(c.id), xi = xf && xf.p ? 0 : 1; if(xf && !(c.rp & xi + 1) && !(c.gr & xi + 1)) E[xi] = {it:null, x:J.X(xf.x), y:J.Y(xf.y), z:xf.z, n:xf.n, c:false, xf};      // it goes to another floor, or comes from one
  if(z == null && Math.min(...P.map(q => _ckZ(_ckRoom(J, q[0], q[1]), r, lv))) > J.cut) return true;
  P = _ckLane(J, P, c.hdT ? c.hdL : o.w ? o.w.n : c.gl || 0); if(c.gr) [0, 1].forEach(i => { const q = P[i ? P.length - 1 : 0]; if(c.gr & i + 1) E[i] = {it:null, x:q[0], y:q[1], z:c.gz[i], n:c.gn[i], c:false}; });      // v376: it comes out of the ground there (139)
  if(c.gx){ P = P.map(q => [q[0] + c.gx[0], q[1] + c.gx[1]]); E.forEach(e => { if(e){ e.x += c.gx[0]; e.y += c.gx[1]; } }); } E.forEach((e, i) => { if(!e) return; const q = P[i ? P.length - 1 : 0]; if(e.c){ if(Math.hypot(q[0] - e.x, q[1] - e.y) > 0.03) i ? P.push([e.x, e.y]) : P.unshift([e.x, e.y]); } else if(e.n && e.it){ const h = dwCkEdge(e.it, J.d); if(h) e.z = Math.min((z == null ? _ckZ(_ckRoom(J, q[0], q[1]), r, lv) : z) < h[0] ? h[0] : h[1], J.cut); }
    else if(e.xf) _ckMeet(P, i, e); });      // to the edge of its device: the upper one, or the lower one when it comes from the floor
  P = _ckSeat(P, E, r, dn, J);
  const W = _ckWay(J, P, r, {z, rz, r0:c.rp & 1, r1:c.rp & 2, E, lv, dn}); if(!W) return true; const L = cd.length && _dw3.ckC && _dw3.ckC.root === J.root ? _dw3.ckC.L.filter(q => cd.some(t => t.id === q.id)) : [];
  _ckOut(W, L, (k, p) => _ckBoxAt(J, k, p)).flatMap(q => _ckShown(J, q, r)).forEach(q => { if(own && own.r) return _ckPipe(J, q, own); _ckTube(J.S, _ckKey(J, T.c, r), _rlBend(q.Q, Math.max(0.03, r * 12), J.det > 1 ? 5 : 2), r, J.det > 1 ? 8 : 5); if(!bur) _ckHold(J, q, r, T.fr ? {k:"cl|#C3C8CB|Metal cable clip", w:0.009, f:0.011, step:dwCbPar(J.d, "clip") || 0.4} : {k:"cl|#E9EBEC|Cable clip", w:0.006, f:0.008, step:0.6}); _ckSleeves(J, q, r, T.fr); }); if(T.fr && !own && !L.length) [0, 1].forEach(i => _ckGland(J, W, E[i], i, r));
  if(xf && E[xi] && E[xi].xf) xf.s.forEach(s => _ckSlab(J, E[xi].x, E[xi].y, s, own && own.r ? own.r : r, T.fr || own));
  const k = c.id; if(!J.path.has(k)) J.path.set(k, []); J.path.get(k).push(W.Q); return true;
}
// The line begins (i 0) or ends (1) beside the place e where it goes up or down, not at the point of the plan: no way there and back
function _ckMeet(P, i, e){
  for(;;){ const n = P.length, a = P[i ? n - 1 : 0], v = P[i ? n - 2 : 1], x = v[0] - a[0], y = v[1] - a[1], L = Math.hypot(x, y), s = L > 1e-6 ? ((e.x - a[0]) * x + (e.y - a[1]) * y) / L : 1; if(s >= L && n > 2){ P.splice(i ? n - 1 : 0, 1); continue; } if(L > 1e-6){ const k = Math.min(s, L) / L; P[i ? n - 1 : 0] = [a[0] + x * k, a[1] + y * k]; } return; }
}
// Where a fire cable goes into its device: a gland, on the side of the round box or on the edge of the panel
function _ckGland(J, W, e, i, r){
  if(J.det < 2 || !e || !e.it) return; const Q = i ? W.Q.slice().reverse() : W.Q, n = Q.length; let p = null, t = null;
  if(e.c){ if(!DW_CK_BOX.test(e.it.k)) return; const m = _ckRoom(J, e.x, e.y); if(m.cl) return; for(let k = 1; k < n && !p; k++){ const a = Q[k - 1], b = Q[k], l1 = Math.hypot(b[0] - e.x, b[1] - e.y); if(l1 < 0.049) continue; const v = _ckTo(a, b), vx = a[0] - e.x, vy = a[1] - e.y, h = vx * v[0] + vy * v[1], c = vx * vx + vy * vy - 0.0476 * 0.0476; if(c > 0 || Math.abs(v[2]) > 0.1) return; p = _ckAt(a, v, -h + Math.sqrt(h * h - c)); t = v; } }
  else if(e.n && /^fa_/.test(e.it.k)){ p = Q[0]; t = _ckTo(Q[0], Q[1]); }
  if(!p) return; const R = Math.max(0.0068, r + 0.003); _ckTube(J.S, "gland", [_ckAt(p, t, -0.002), _ckAt(p, t, 0.014)], R, 12, 1); _ckTube(J.S, "gland", [_ckAt(p, t, 0.002), _ckAt(p, t, 0.007)], R + 0.0024, 6, 1);
}
function _ckKey(J, col, r){ return "cw|" + col + "|" + Math.round(r * 1e5) / 1e5; }
// The places of the clips along the pieces that lie on something; what bends softly is one run
function _ckHold(J, W, r, o){
  if(J.det < 2) return; const X = W.X || [], n = W.Q.length, len = i => Math.hypot(W.Q[i][0] - W.Q[i - 1][0], W.Q[i][1] - W.Q[i - 1][1], W.Q[i][2] - W.Q[i - 1][2]), dir = i => _ckTo(W.Q[i - 1], W.Q[i]);
  for(let i = 1; i < n; i++){
    const s = W.K[i]; if(!s || _ckHid(s)) continue; let L = len(i), e = i; while(e + 1 < n && W.K[e + 1] === s){ const a = dir(e), b = dir(e + 1); if(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0.9) break; e++; L += len(e); }
    const up = s === "c" ? [0, 0, 1] : s, m = 0.075, c = Math.max(1, Math.round((L - 2 * m) / o.step)), st = (L - 2 * m) / c, one = L < 0.3; if(L >= 0.16) for(let k = 0, j = i, l0 = 0; k <= (one ? 0 : c); k++){
      const w = one ? L / 2 : m + st * k; while(j < e && w > l0 + len(j)) l0 += len(j++); const t = dir(j), q = _ckAt(W.Q[j - 1], t, w - l0); if(X.some(x => Math.hypot(x.p[0] - q[0], x.p[1] - q[1]) < x.k + 0.035)) continue; J.clip.push([q, t, up, r, o]); }
    i = e;
  }
}
// Through a wall: a sleeve, closed with fire stop on both faces
function _ckSleeves(J, W, r, fr){
  if(J.det < 2) return; (W.X || []).forEach(x => {
    if(x.w.glass) return; const on = W.Q.some((q, i) => i && W.K[i] !== "s" && Math.abs(q[2] - W.Q[i - 1][2]) < 1e-6 && Math.hypot(q[0] - W.Q[i - 1][0], q[1] - W.Q[i - 1][1]) > 0.01 && _ckOn(W.Q[i - 1], q, x.p)); if(!on) return;
    [[-1, x.z0], [1, x.z1]].forEach(([g, z]) => { if(z > x.w.h - 0.005 || x.w.O.some(o => x.s > o[0] && x.s < o[1] && o[2] > z)) return; const c = [x.p[0], x.p[1], z], u = [x.u[0] * g, x.u[1] * g, 0], e = _ckAt(c, u, x.k + 0.012), R = Math.max(0.0095, r + 0.005); _ckTube(J.S, fr ? "galv" : "pvc", [_ckAt(c, u, x.k - 0.01), e], R, 12); _ckRing(J.S, fr ? "seal" : "mastic", _ckAt(c, u, x.k + 0.009), u, r * 0.9, R, 12); _ckRing(J.S, fr ? "seal" : "mastic", _ckAt(c, u, x.k + 0.0012), u, R, R + 0.006, 12); });
  });
}
function _ckOn(a, b, p){ const vx = b[0] - a[0], vy = b[1] - a[1], l = Math.hypot(vx, vy) || 1, t = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l; return t > -0.01 && t < l + 0.01 && Math.abs((p[0] - a[0]) * vy - (p[1] - a[1]) * vx) / l < 0.02; }

// ── From one floor of a building to another ─────────────────────────────────
// What comes to floor d or leaves it, for each such cable: x, y: where it goes up (in the units of d) · z: how high it goes there, over the floor of d ·
// n: the way to the wall or the ladder it is fixed to · p: on the floor it comes to, the rest of its way to the device, as a cable of that floor ·
// s: the slabs it goes through, [level, 1: seen from above | -1: from below] · lo, hi: its lower and its upper floor.
// The upper floor draws the piece between the two ceilings. bl: the floors that are shown (their ids, 1: all of them); where the lower one is not, a cable goes only as far as into its slab.
let _ckXs = null;
function dwCkXs(d, bl){
  if(!d || !d.bld || !d.bld.id || typeof dwBldFloors !== "function" || !dwUpm(d)) return []; const F = dwBldFloors(d.bld.id).map(o => o.id === d.id ? d : o), me = F.findIndex(o => o.id === d.id); if(me < 0 || F.length < 2) return [];
  const L = [], G = []; F.forEach((o, k) => (o.cables || []).forEach(c => {
    if(!c.xf || (DW_CABLES[c.t] || {}).pipe || (c.pts || []).length < 4) return; const j = F.findIndex(q => q.id === c.xf.d), n = c.pts.length, B = dwBldXf(o); if(j < 0 || j === k || !dwUpm(o) || !dwUpm(F[j])) return;
    L.push({c, k, j, a:Math.min(k, j), b:Math.max(k, j), x:B.X(c.pts[n - 2]), y:B.Y(c.pts[n - 1]), r:_ckR(c)});
  })); if(!L.some(q => q.k === me || q.j === me)) return [];
  // those that go up at one place lie side by side
  const mem = new Map(); L.forEach(q => { const s = _ckSeatUp(F[q.b], F[q.a], q.x, q.y, mem); let g = G.find(g => g.s.k === s.k && (s.t == null ? Math.hypot(g.s.x - s.x, g.s.y - s.y) < 0.3 : Math.abs(g.s.t - s.t) < 0.5)); if(!g) G.push(g = {s, L:[]}); q.g = g; g.L.push(q); });
  // the one that leaves first is the outer one on the side it goes to, so that it crosses none of the others
  const way = q => { const o = F[q.a], B = dwBldXf(o), p = q.c.pts, n = p.length, i = q.k === q.a ? null : (o.items || []).find(v => v.id === q.c.xf.it), t = i ? dwItemCenter(i, o) : q.k === q.a ? [p[n - 4], p[n - 3]] : null; if(!t) return 0; const x = B.X(t[0]) - q.x, y = B.Y(t[1]) - q.y, u = q.g.s.u, v = i && Math.abs(x) > 0.3 ? x * u[0] : x * u[0] + y * u[1]; return Math.abs(v) > 0.3 ? Math.sign(v) * (q.a + 1) : 0; };
  G.forEach(g => { g.L.forEach(q => { q.w = way(q); }); g.L.sort((a, b) => a.w - b.w); g.L.forEach((q, i) => { q.i = i; }); });
  const Z = dwBldLevels(F), lv = (o, q, x, y) => { const B = dwBldXf(o), c = q.c, z = o === F[q.k] ? c.lv === "uf" ? q.r + DW_CK.air : Number(c.z) > 0 ? Number(c.z) : 0 : 0; if(z) return z; const px = B.IX(x), py = B.IY(y), rm = dwRoomOfPt(o, px, py), cl = !!(rm && rm.cl && DW_CEIL_TY[rm.cl]), s = cl && typeof dwHdRoom === "function" ? dwHdRoom(o, rm) : null; return _ckZ({h:s ? s.h : dw3pCeil(o, px, py), cl, e:s ? s.e : 0}, q.r, c.lv); }, out = [];
  L.forEach(q => {
    if(q.k !== me && q.j !== me) return; const S = q.g.s, n = q.g.L.length, full = bl === 1 || Array.isArray(bl) && bl.includes(F[q.a].id), w = Math.max(...q.g.L.map(v => 2 * v.r)) + (S.lad ? 0.004 : 0.016), row = S.lad ? Math.max(1, Math.floor(S.lad / w)) : n, m = Math.min(row, n - Math.floor(q.i / row) * row), e = (q.i % row - (m - 1) / 2) * w, up = S.n ? S.off - q.r - DW_CK.air - Math.floor(q.i / row) * w : 0;
    const x = S.x + S.u[0] * e + (S.n ? S.n[0] * up : 0), y = S.y + S.u[1] * e + (S.n ? S.n[1] * up : 0), B = dwBldXf(d), top = me === q.b, zl = Z[q.a] + lv(F[q.a], q, x, y) - Z[me] + Math.max(0.06, q.r * 12 + 0.02), Q = {id:q.k === me ? q.c.id : q.c.id + "~" + F[q.k].id, x:B.IX(x), y:B.IY(y), z:top && !full ? -0.05 : zl, n:S.n, r:q.r, co:(DW_CABLES[q.c.t] || DW_CABLES.cat6).c, s:[], lo:F[q.a].id, hi:F[q.b].id};
    if(!S.hole){ if(top) for(let f = q.b; f > (full ? q.a : q.b - 1); f--){ Q.s.push([Z[f] - Z[me], 1]); if(full) Q.s.push([Z[f] - dwBldSlab(F[f]) - Z[me], -1]); } else if(!bl) Q.s.push([dw3pCeil(d, Q.x, Q.y) - DW_CK.roof, -1]); }      // in the building both faces of each slab, by the upper floor; the drawing of one floor alone shows the face it sees
    if(q.j === me){ const i = (d.items || []).find(v => v.id === q.c.xf.it), X = B.IX(q.x), Y = B.IY(q.y), t = i ? dwItemCenter(i, d) : [X + 0.02 * dwUpm(d), Y], c = Q.p = Object.assign({}, q.c, {id:Q.id, from:"", to:i ? i.id : "", tag:"", pts:[X, Y, t[0], Y, t[0], t[1]]}); ["xf", "fl", "tr", "lm", "cv", "acc", "lv", "z", "rp", "rz"].forEach(k => { delete c[k]; }); }
    out.push(Q);
  }); return out;
}
function _ckR(c){ const T = DW_CABLES[c.t] || DW_CABLES.cat6, q = c.cd && typeof dwCdOf === "function" ? dwCdOf(c) : null; return q && q.r ? q.r : Math.max(0.0015, (Number(c.od) > 0 ? Number(c.od) : T.od || 6) / 2000); }
// Where cables go up near x, y (metres of the building): {k: what it is, x, y, u: the way they lie side by side, n: the way to what they are fixed to, off: how far that is, lad: how much room its ladder has, hole: there is no slab, t: how far along a wall}
function _ckSeatUp(o, lo, x, y, mem){
  const kept = (k, f) => { if(!mem) return f(); if(!mem.has(k)) mem.set(k, f()); return mem.get(k); };
  const B = dwBldXf(o), px = B.IX(x), py = B.IY(y), u = B.u, inn = (f, q, X) => _dwaInPoly(X.IX(x), X.IY(y), dwFxPoly(f, X.u)), hole = typeof dwBldHoles === "function" && kept(lo.id + "|" + o.id, () => dwBldHoles(lo, o)).some(h => _dwaInPoly(x, y, h.p));
  const f = (o.fx || []).find(f => f.k === "shaft" && inn(f, o, B)), A = f ? null : dwBldXf(lo), f2 = f || (lo.fx || []).find(f => f.k === "shaft" && inn(f, lo, A)), M = f ? B : A;
  if(f2){      // on the cable ladder of the shaft (73), in front of what lies there already; a small shaft has none: on its wall
    const K = DW_FX.shaft || {}, w = Number(f2.w) > 0 ? Number(f2.w) : K.w || 1, dp = Number(f2.dp) > 0 ? Number(f2.dp) : K.dp || 1, bare = w < 0.35 || dp < 0.3 || (f2.p || {}).bare, lay = w >= dp, g = ((Number(f2.a) || 0) + (lay || bare ? 0 : 90)) * Math.PI / 180, c = Math.cos(g), s = Math.sin(g), l = Math.max(w, dp) - 0.16, D = Math.min(w, dp) - 0.14, lx = bare ? 0 : l * 0.08, ly = bare ? dp / 2 - 0.03 : D / 2 - 0.067;
    return {k:"s" + f2.id, x:M.X(f2.x) + lx * c, y:M.Y(f2.y) + lx * s, u:[c, s], n:[-s, c], off:ly, lad:bare ? Math.max(0.05, w - 0.1) : Math.min(0.3, l * 0.22) * 0.8, hole:true};
  }
  let b = null; (typeof _cwWalls === "function" ? kept(o.id, () => _cwWalls(o)) : []).forEach((w, i) => { const t = (px - w[0]) * w[4] + (py - w[1]) * w[5], e = -(px - w[0]) * w[5] + (py - w[1]) * w[4], g = Math.abs(e) - w[6]; if(t < 0 || t > w[7] || g > 0.6 * u || b && g >= b.g) return; b = {g, w, i, t, s:e < 0 ? 1 : -1}; });
  if(!b) return {k:"f", x, y, u:[1, 0], n:null, hole}; const w = b.w, n = [-w[5] * b.s, w[4] * b.s]; return {k:"w" + b.i, t:b.t / u, x:B.X(w[0] + w[4] * b.t), y:B.Y(w[1] + w[5] * b.t), u:[w[4], w[5]], n, off:-w[6] / u, hole};
}
// Through a slab: a sleeve closed with fire stop, seen on one of its faces. s: [its level, 1 from above | -1 from below]
function _ckSlab(J, x, y, s, r, fr){ if(J.det < 2) return; const u = [0, 0, s[1]], c = [x, y, s[0]], R = Math.max(0.0095, r + 0.005); _ckTube(J.S, fr ? "galv" : "pvc", [_ckAt(c, u, -0.01), _ckAt(c, u, 0.03)], R, 12); _ckRing(J.S, fr ? "seal" : "mastic", _ckAt(c, u, 0.026), u, r * 0.9, R, 12); _ckRing(J.S, fr ? "seal" : "mastic", _ckAt(c, u, 0.0014), u, R, R + 0.008, 12); }
// The way a cable has in the model that is shown, for the walk (96): its pieces, each [[x, y, z], …] in the metres of the scene; null: nothing is drawn of it. k: the floor, in a building
function dwCkPath(S, id, k){ const B = S.bl ? (S.ckF || []).find(q => q.k === k) : null, M = S.bl ? B && B.P : S.ckP, L = M && M.get(id); return !L || !L.length ? null : B ? L.map(Q => Q.map(p => [p[0] + B.x, p[1] + B.y, p[2] + B.z])) : L; }
if(typeof dw3RtCables === "function"){
  const _ckRt0 = dw3RtCables;
  dw3RtCables = function(root, X, Y, mat, ceilOf){
    const S = _dw3, d = S && S.d; if(S) S.ckP = null; let L = []; if(d && d.bld && !(S.opt && S.opt.cab === false)) try{ L = dwCkXs(d, S.opt && S.opt.bl); }catch(e){ console.warn("cables between floors", e); } if(!L.length) return _ckRt0(root, X, Y, mat, ceilOf);
    const all = d.cables || [], was = _ckXs; _ckXs = new Map(L.map(q => [q.id, q])); d.cables = all.concat(L.filter(q => q.p).map(q => q.p)); try{ return _ckRt0(root, X, Y, mat, ceilOf); } finally { d.cables = all; _ckXs = was; }
  };
}

// ── One conduit ─────────────────────────────────────────────────────────────
// How a conduit looks: {r, c: colour, m: what it is made of, stiff: it comes in lengths of 3 m}
function dwCkSkin(t){
  const M = DW_RT_CMAT[t.mat], r = (Number(t.w) || DW_TRAY.conduit.dw) / 2000, st = /^(gi|emt|imc)$/.test(t.mat || ""), col = typeof dwCdCol === "function" ? dwCdCol(t) : "", c = col || (st ? "#AEB4B9" : t.mat === "flex" ? "#8F969B" : t.mat === "pvcf" ? "#BFC4C7" : t.mat === "hdpe" ? "#2B2E31" : M ? "#CDD2D5" : dwRtCondCol(t));
  return {r, c, m:st && !col ? "galv" : t.mat === "flex" ? "galv" : st ? "paint" : "plastic", stiff:!/^(flex|pvcf|hdpe)$/.test(t.mat || ""), nm:"Conduit " + (M ? M.sh : "")};
}
function _ckPipe(J, W, S){
  const key = `cd|${S.c}|${S.r}|${S.m}|${S.nm}`, R = Math.max(0.05, S.r * (S.stiff ? 7 : 5)); _ckTube(J.S, key, _rlBend(W.Q, R, J.det > 1 ? 7 : 3), S.r, J.det > 1 ? 14 : 7, 1);
  if(S.stiff && J.det > 1) for(let i = 1; i < W.Q.length; i++){ const a = W.Q[i - 1], b = W.Q[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = _ckTo(a, b), n = Math.floor((L - 0.3) / 3); for(let k = 1; k <= n; k++){ const q = _ckAt(a, t, k * L / (n + 1)); _ckTube(J.S, key, [_ckAt(q, t, -0.028), _ckAt(q, t, 0.028)], S.r + 0.0022, 14, 1); } }      // a coupler every 3 m
  if(!S.bur) _ckHold(J, W, S.r, {k:`cl|${S.m === "galv" ? "#C3C8CB" : S.c}|Saddle`, w:0.014, f:0.013, two:1, step:1.2}); if(J.det > 1) _ckSleeves(J, W, S.r, 1);
}
// t: a conduit of the drawing that is not in the ground
function dwCkConduit(J, t){
  const S = dwCkSkin(t), r = S.r, lv = t.lv || "", dn = lv === "sl" || t.dn === "in", z = lv !== "sl" && Number(t.z) > 0 || lv === "uf" || lv === "wl" ? dwTrayZ(t) : null, p = t.pts, d = J.d, at = []; for(let i = 0; i < p.length; i += 2) at.push([J.X(p[i]), J.Y(p[i + 1])]);
  const lvl = z != null ? z : Math.min(...at.map(q => _ckZ(_ckRoom(J, q[0], q[1]), r, lv))); if(lvl > J.cut) return true; const R = dwCkRun(d, t, it => _dw3RtEndAt(it, J.ceilOf, lvl) != null);
  const ends = R.E.map(e => e && {it:e.it, x:J.X(e.x), y:J.Y(e.y), z:Math.min(_dw3RtEndAt(e.it, J.ceilOf, lvl), J.cut), n:e.n, c:e.c}); let P = R.P.map(q => [J.X(q[0]), J.Y(q[1])]);
  if(lv === "wl" && dn && J.hid !== 2) P = _ckAside(P, (a, b) => { const w = _ckBeside(J, [...a, 0], [...b, 0], 0.3); return w ? w.g * w.e : 0; });      // in the wall: its middle on the face, as an open chase shows it
  const vt = Math.max(0, Number(t.vert) || 0), W = _ckWay(J, _ckSeat(P, ends, r, dn, J), r, {z, E:ends, lv, dn}); if(!W) return true;
  if(vt > 0 && !(ends[1] && !ends[1].c)){ const q = W.Q[W.Q.length - 1]; if(q[2] > 0.1){ W.Q.push([q[0], q[1], Math.max(0, q[2] - vt)]); W.K.push(dn ? _ckIn([0, 0, 0]) : ""); } }
  _ckShown(J, W, r).forEach(q => _ckPipe(J, q, S)); if(!_dw3.ckC || _dw3.ckC.root !== J.root) _dw3.ckC = {root:J.root, L:[]}; _dw3.ckC.L.push({id:t.id, Q:W.Q, r, S, K:W.K}); if(z != null) _ckHang(J, W, r); return true;
}
// v376: the way of a conduit on the plan, and what stands at its start and at its end: {P: [[x, y]…], E: [{it, x, y, n: out of the wall, c: on the ceiling} | null, the same]}, in the units of the drawing.
// It keeps its own line; to a device beside its end it goes square off it. ok(it): can the device be reached
function dwCkRun(d, t, ok){
  const p = t.pts, n = p.length, u = dwUpm(d) || 1, tol = Math.max(0.3 * u, Math.min(0.6 * u, dwSymR(d))), P = []; for(let i = 0; i < n; i += 2) P.push([p[i], p[i + 1]]); if(P.length < 2) return {P, E:[null, null]};
  const E = [[p[0], p[1]], [p[n - 2], p[n - 1]]].map(q => {
    let b = null; (d.items || []).forEach(it => { const x = Number(it.x) || 0, y = Number(it.y) || 0; if(Math.abs(x - q[0]) > 3 * u + tol || Math.abs(y - q[1]) > 3 * u + tol) return; const K = dwKind(it.k); if(!K || K.under || K.pole || K.door) return; const e = typeof _cwEnd === "function" ? _cwEnd(it, d) : null, c = e || [x, y], l = Math.min(Math.hypot(c[0] - q[0], c[1] - q[1]), Math.hypot(x - q[0], y - q[1])); if(l < tol && (!b || l < b.l)) b = {it, e, l, x, y}; });
    if(!b) return null; const c = DW3_CEIL.has(b.it.k); if(!c && !b.e && (!dwKind(b.it.k).rack || b.l > 0.25 * u) || ok && !ok(b.it)) return null; return {it:b.it, x:b.e ? b.e[0] : b.x, y:b.e ? b.e[1] : b.y, n:b.e && b.e.length > 3 ? [b.e[2], b.e[3]] : null, c};
  });
  E.forEach((e, i) => { if(e) _ckNear(P, i, [e.x, e.y], u); }); return {P, E};
}
// v376: a round box on a conduit, where a cable leaves it on the way: on the side one sees, with its lid. k: the conduit, p: the place on its line
function _ckBoxAt(J, k, p){
  const at = p.map(v => Math.round(v / 0.05)).join(), Q = k.Q, i = Math.max(1, Q.findIndex((q, i) => i && _ckOn3(Q[i - 1], q, p))), s = k.K && k.K[i]; if(J.det < 1 || J.box.has(at) || _ckHid(s) && !J.hid) return; J.box.set(at, 1);
  const n = s && s !== "c" && !_ckHid(s) ? s : [0, 0, 1], S = k.S, R = Math.max(0.033, k.r * 2.1), h = k.r + DW_CK.air, key = `cd|${S.c}|${S.r}|${S.m}|${S.nm}`; _ckTube(J.S, key, [_ckAt(p, n, h), _ckAt(p, n, -k.r - 0.004)], R, 20, 1); _ckTube(J.S, key, [_ckAt(p, n, -k.r - 0.003), _ckAt(p, n, -k.r - 0.0065)], R + 0.0025, 20, 1);
}
function _ckOn3(a, b, p){ const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = v[0] * v[0] + v[1] * v[1] + v[2] * v[2] || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1] + (p[2] - a[2]) * v[2]) / l)), q = _ckAt(a, v, t); return Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.01; }
// The start (i 0) or the end (1) of a line goes to its device q: straight on, where the device is in line with it but for a few centimetres, else along its line to the foot of the device and square off it
function _ckNear(P, i, q, u){
  const n = P.length, e = i ? n - 1 : 0, a = P[e], b = P[i ? n - 2 : 1], vx = a[0] - b[0], vy = a[1] - b[1], l = Math.hypot(vx, vy); if(l < 1e-6 * u) return P[e] = q; const s = ((q[0] - b[0]) * vx + (q[1] - b[1]) * vy) / l, o = ((q[1] - b[1]) * vx - (q[0] - b[0]) * vy) / l, near = Math.abs(o) <= 0.06 * u && s > 0;
  if(near){ if(n > 2){ b[0] -= vy / l * o; b[1] += vx / l * o; } P[e] = q; return; } if(s > 0.06 * u) P[e] = [b[0] + vx / l * s, b[1] + vy / l * s]; if(Math.hypot(P[e][0] - q[0], P[e][1] - q[1]) > 0.004 * u) i ? P.push(q) : P.unshift(q);
}
// A conduit that is neither on the ceiling nor on a wall hangs on rods, or stands on feet when it is near the slab
function _ckHang(J, W, r){
  if(J.det < 2) return; for(let i = 1; i < W.Q.length; i++){
    if(W.K[i]) continue; const a = W.Q[i - 1], b = W.Q[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if(L < 0.3 || Math.abs(a[2] - b[2]) > 0.01) continue; const t = _ckTo(a, b), n = Math.max(1, Math.round((L - 0.3) / 1.5));
    for(let k = 0; k <= n; k++){ const q = _ckAt(a, t, 0.15 + (L - 0.3) * k / n), c = _ckRoom(J, q[0], q[1]), top = (c.cl && q[2] > c.h ? _ckTop(c) : c.h) - DW_CK.roof; if(q[2] < 0.4){ J.S.bar("galv", [q[0], q[1], 0], [q[0], q[1], q[2] - r], 0.03, 0.02, t); J.S.bar("galv", _ckAt([q[0], q[1], 0.002], t, -0.03), _ckAt([q[0], q[1], 0.002], t, 0.03), 0.05, 0.004); } else if(top - q[2] < 1.6 && top > q[2] + r) _ckTube(J.S, "galv", [[q[0], q[1], top], [q[0], q[1], q[2] + r]], 0.003, 6); _ckTube(J.S, "galv", [_ckAt(q, t, -0.009), _ckAt(q, t, 0.009)], r + 0.0018, 12, 1); }
  }
}

// ── All of them into the model ──────────────────────────────────────────────
function dwCkMat(J, key){
  const K = J.K; if(J.mt.has(key)) return J.mt.get(key); let m; const f = (c, cls, nm) => K.F ? K.F(c, cls, "", nm) : J.mat(c);
  if(key.slice(0, 3) === "cw|"){ const [, c, r] = key.split("|"); m = K.F ? K.F(c, "plastic", "", `Cable jacket \u00D8${dwRound(Number(r) * 2000, 1)}`) : J.mat(c, {}); m.userData = Object.assign(m.userData || {}, {cw:Number(r)}); }
  else if(key.slice(0, 3) === "cd|"){ const [, c, r, cls, nm] = key.split("|"); m = K.F ? K.F(c, cls, "", `${nm} \u00D8${dwRound(Number(r) * 2000, 1)}`) : J.mat(c, {}); m.userData = Object.assign(m.userData || {}, {cw:Number(r)}); }
  else if(key.slice(0, 3) === "cl|"){ const [, c, nm] = key.split("|"); m = f(c, "paint", nm); m.side = THREE.DoubleSide; }      // a thin strap: one sees its inside too
  else if(key.slice(0, 3) === "ch|"){ const [, c, nm] = key.split("|"); m = f(c, "matt", nm); m.side = THREE.DoubleSide; m.emissive = new THREE.Color("#C9BBAC"); m.emissiveIntensity = 0.1; m.userData = Object.assign(m.userData || {}, {em:0.22}); }      // v376: raw masonry in the shade of a ceiling is not black
  else m = key === "galv" ? f("#AEB4B9", "galv", "Galvanised steel") : key === "screw" ? f("#7F868B", "matt", "Screw") : key === "gland" ? f("#4A5056", "plastic", "Cable gland") : key === "pvc" ? f(DW_CK.grey, "plastic", "Sleeve") : key === "seal" ? f(DW_CK.seal, "matt", "Fire stop") : key === "mastic" ? f("#E4E2DC", "matt", "Sealant") : f("#F0F0EC", "paint", "White paint");
  J.mt.set(key, m); return m;
}
function dwCkEnd(J){
  const root = J.root;   const n = J.clip.length, st = Math.max(1, Math.ceil(n / DW_CK.max)); for(let i = 0; i < n; i += st){ const [q, t, up, r, o] = J.clip[i]; _ckClip(J.S, o.k, q, t, up, r, o); }
  const n0 = root.children.length; J.S.build(root, J.K, k => dwCkMat(J, k)); for(let i = n0; i < root.children.length; i++) root.children[i].castShadow = false;      // too thin for a shadow one could see
  if(_dw3 && J.path.size) _dw3.ckP = J.path;
}

// ── Where a device hangs ────────────────────────────────────────────────────
// The way out of the wall on which a device hangs, null when it hangs on none
function dwCkFace(it, d){ const K = it && dwKind(it.k); if(!K || typeof dwOwFit !== "function") return null; const W = K.cam ? dwOwCam(it, d) : null, F = W ? null : dwOwFit(it, d); if(W || F && F.W) return W ? W.n : F.W.n; const o = typeof _cwOutlet === "function" ? _cwOutlet(it, d) : null; return o ? [o[2], o[3]] : null; }
// From the middle of a device on a wall to its lower and its upper edge (m); the others are plates of 86 mm
const DW_CK_EDGE = {acs_reader:0.06, acs_bio:0.085, acs_icom:0.095, ids_kp:0.05, pa_wall:0.14, net_tel:[0.156, 0.106], ids_siren:0.15, fa_snd:0.05, ids_beam:0.125, mon:0.3, pw_sind:[0.081, 0.06], pw_fcu:[0.055, 0.043], pw_iso:[0.096, 0.075], pw_ac:0.152,
  lt_exit:0.08, lt_lcp:[0.369, 0.35], lt_flood:0.1, nc_bed:[0.515, 0.07], nc_pull:[1.083, 0.041], nc_light:0.04, bms_dp:[0.09, 0.06], bms_ddc:[0.269, 0.25], lk_panel:[0.169, 0.15], lk_gas:0.069, lk_bcn:0.04, er_met:[0.161, 0.018], er_tj:0.11, er_spd:[0.194, 0.175], dc_epo:0.08, net_mu:0.085,
  acs_ctrl:[0.219, 0.2], ids_panel:[0.199, 0.18], fa_panel:[0.294, 0.275], fa_mod:[0.074, 0.06], pa_horn:0.11, pw_ev:[0.499, 0.225], tv_amp:[0.09, 0.07], tv_spl:[0.06, 0.04], tv_tap:[0.06, 0.04], nc_ctrl:[0.149, 0.13], bms_io:[0.141, 0.125], bms_mtr:[0.089, 0.075], er_bond:[0.121, 0.02], lp_cnt:[0.089, 0.075], ftth_fdb:[0.218, 0.2], ftth_fat:[0.178, 0.15], ftth_atb:0.06, ftth_ont:[0.065, 0.06]};
// The lower and the upper edge of a device on a wall, over the floor; null: it has none that a cable could come to
function dwCkEdge(it, d){
  const K = it && dwKind(it.k); if(!K || K.cam || K.door || K.rack) return null; const F = typeof dwOwFit === "function" ? dwOwFit(it, d) : null; if(F && F.door) return null; const S = typeof dwMdSize === "function" ? dwMdSize(it) : null; let c, h;
  if(typeof DW_NT !== "undefined" && DW_NT[it.k] && dwNtOn(it)){ if(it.k !== "net_dp") return null; c = dwNtH(it, d); const y = dwNtPlO(it).H / 2000 + 0.002; h = [y, y]; if(c == null) return null; }
  else if(S && !S.sym){ if(!(S.wall || S.custom && S.o.wall && S.H <= 1200 && S.D <= 400)) return null; const y = S.H / 2000; c = Math.max(0.3 + y, DW3_WALL[it.k] != null ? DW3_WALL[it.k] : 1.6); h = [y, y]; }
  else { h = DW_CK_EDGE[it.k]; if(h == null && DW3_WALL[it.k] == null) return null; h = h == null ? [0.043, 0.043] : typeof h === "number" ? [h, h] : h; c = DW3_WALL[it.k] != null ? DW3_WALL[it.k] : 1.5; }
  const L = _ckLift(it, d, c); return [c - h[0] + L, c + h[1] + L];
}
// An outlet on a wall over a raised floor was under that floor: its height counts from the floor one walks on
function _ckLift(it, d, z){
  if(!it || !d || !(z >= 0) || typeof dw3pLift !== "function" || !(d.zones || []).length || !(dwOwIs(it) || DW3_WALL[it.k] != null && !dwKind(it.k).door) || typeof dwNtV === "function" && DW_NT[it.k] && (dwNtV(it) || {}).uf) return 0;
  const L = dw3pLift(it, d); return z < L + 0.12 ? L : 0;
}
if(typeof _dw3RtEndZ === "function"){ const _ckEndZ0 = _dw3RtEndZ; _dw3RtEndZ = function(it, ceilOf){ const z = _ckEndZ0(it, ceilOf); return z == null ? z : z + _ckLift(it, _dw3 && _dw3.d, z); }; }
if(typeof dwDgEndH === "function"){ const _ckDgH0 = dwDgEndH; dwDgEndH = function(it, d){ const z = _ckDgH0(it, d); return z == null ? z : z + _ckLift(it, d, z); }; }      // the length of its cable
if(typeof dwBldItZ === "function"){ const _ckBldZ0 = dwBldItZ; dwBldItZ = function(it, d, clear){ const z = _ckBldZ0(it, d, clear); return z == null ? z : z + _ckLift(it, d, z); }; }      // the sections of the building
// The cable of a detector lies on the ceiling, so the detector is screwed to a round box and the cable goes in at its side. On a false ceiling it sits flat, its cable comes from above
const DW_CK_BOX = /^(fa_smoke|fa_heat|sup_det)$/;
if(typeof dw3MdItem === "function"){
  const _ckItem0 = dw3MdItem;
  dw3MdItem = function(root, it, X, Y, mat){
    const n0 = root.children.length, r = _ckItem0(root, it, X, Y, mat), d = _dw3 && _dw3.d, L = root.children.slice(n0); if(!r || !it || !d || !L.length) return r;
    const up = _ckLift(it, d, Math.min(...L.map(g => g.position.z))); if(up) L.forEach(g => { g.position.z += up; });
    if(!DW_CK_BOX.test(it.k) || typeof _dw3MdKit !== "function" || L.length !== 1) return r;
    const x = Number(it.x) || 0, y = Number(it.y) || 0, rm = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, x, y) : null; if(rm && rm.cl && DW_CEIL_TY[rm.cl]) return r;
    const K = _dw3MdKit(mat), h = DW_CK.box; L[0].position.z -= DW_CK.roof + h; K.cyl(root, X(x), Y(y), dw3pCeil(d, x, y) - DW_CK.roof - h, 0.049, h, K.F ? K.F("wht") : "#F0F0EC"); return r;
  };
}
Object.assign(window, {DW_CK, dwCkXs, dwCkPath, dwCkStart, dwCkTake, dwCkConduit, dwCkEnd, dwCkSkin, dwCkMat, dwCkFace, dwCkEdge});

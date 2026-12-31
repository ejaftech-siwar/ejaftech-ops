// ════════════════════════════════════════════════════════════════════════════
//  v376 · THE WALK IN 3D: WHAT STOPS ONE AND WHAT CARRIES ONE
//  Up to v375 the walker went on one flat level, and only walls, columns, shut
//  doors and cars stood in the way: one passed through racks, tables and
//  machines, and through a raised floor, as if they were air.
//  · What stops: the outline of every thing, measured on its own drawn shape
//    between knee and head (0.25 to 1.85 m above the floor it stands on). A
//    carport is passed between its posts, a table is not passed at all.
//  · What carries: the slab, a raised floor with its steps or ramp, pavements,
//    stairs and ramps. A step of more than 30 cm is not taken, an opening in
//    the floor is not stepped into, and a stair leads to the next floor.
//  The way that is found through the rooms (tour, a touched place, "Stand in
//  front of it") goes round all of that. W.B stays the walls alone, as the
//  files 92 to 119 read it; what is new is beside it in W.sl.
// ════════════════════════════════════════════════════════════════════════════
const DW_SL = {z0:0.25, z1:1.85, r:0.18, up:0.3, dn:0.36, head:1.9, step:0.08, edge:0.16, thin:0.03, flat:0.15};      // metres: the body's zone, half its width, the step up and down one takes, the height one needs, one part of a move, how far from an edge, the smallest part that counts, how deep a thing on a wall may be to be passed

// ── Outlines ────────────────────────────────────────────────────────────────
// The outline round points [[x, y], …], against the clock; two points for a thin panel
function slHull(P){
  if(P.length < 3) return P.slice(); const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = L => { const o = []; for(const q of L){ while(o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (q[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (q[0] - o[o.length - 2][0]) <= 1e-9) o.pop(); o.push(q); } o.pop(); return o; };
  const a = half(p), b = half(p.slice().reverse()), h = a.concat(b); return h.length ? h : [p[0]];
}
// Fewer corners: the ones that hardly stand out are left away
function slFew(h, n){ let e = 0.004; h = h.slice(); while(h.length > n){ for(let i = 0; i < h.length && h.length > n; i++){ const a = h[(i + h.length - 1) % h.length], b = h[(i + 1) % h.length], q = _dwWkSegD(h[i][0], h[i][1], [a[0], a[1], b[0], b[1]]); if(q[0] * q[0] + q[1] * q[1] < e * e){ h.splice(i, 1); i--; } } e *= 1.6; } return h; }
// [how far outside (inside: below 0), and the shortest way out]
function slDist(h, x, y){
  let best = Infinity, dx = 0, dy = 0, wx = 1, wy = 0, ins = h.length > 2; for(let i = 0, n = h.length; i < n; i++){ const a = h[i], b = h[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], l = ex * ex + ey * ey, t = l > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / l)) : 0, qx = x - a[0] - ex * t, qy = y - a[1] - ey * t, q = qx * qx + qy * qy; if(ins && ex * (y - a[1]) - ey * (x - a[0]) < 0) ins = false; if(q < best){ best = q; dx = qx; dy = qy; const m = Math.sqrt(l) || 1; wx = ey / m; wy = -ex / m; } }
  const d = Math.sqrt(best); return d < 1e-7 ? [0, wx, wy] : ins ? [-d, -dx / d, -dy / d] : [d, dx / d, dy / d];
}
// The gap between two outlines, 0 where they touch
function slGap(a, b, max){
  let ax0 = Infinity, ay0 = Infinity, ax1 = -Infinity, ay1 = -Infinity, bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity; for(const p of a){ if(p[0] < ax0) ax0 = p[0]; if(p[0] > ax1) ax1 = p[0]; if(p[1] < ay0) ay0 = p[1]; if(p[1] > ay1) ay1 = p[1]; } for(const p of b){ if(p[0] < bx0) bx0 = p[0]; if(p[0] > bx1) bx1 = p[0]; if(p[1] < by0) by0 = p[1]; if(p[1] > by1) by1 = p[1]; }
  if(ax0 - bx1 > max || bx0 - ax1 > max || ay0 - by1 > max || by0 - ay1 > max) return Infinity; let m = Infinity; for(const p of a) m = Math.min(m, slDist(b, p[0], p[1])[0]); for(const p of b) m = Math.min(m, slDist(a, p[0], p[1])[0]); if(m <= 0) return 0;
  for(let i = 0; i < a.length; i++) for(let j = 0; j < b.length; j++) if(_dsCross(a[i], a[(i + 1) % a.length], b[j], b[(j + 1) % b.length])) return 0; return m;
}
// Whether the parts L fill the outline H, so that nothing is left between them where one could stand
function slFull(H, L){
  if(H.length < 3) return true; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, n = 0, k = 0; H.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); if(Math.min(x1 - x0, y1 - y0) < 0.36){      // a row: is there a gap in it that one walks through, as between the posts of a height bar?
    const a = x1 - x0 > y1 - y0 ? 0 : 1; if(Math.max(x1 - x0, y1 - y0) < 0.8) return true; const I = L.map(q => q.h.map(p => p[a])).map(v => [Math.min(...v), Math.max(...v)]).sort((p, q) => p[0] - q[0]); let e = I[0][1], g = 0; I.forEach(v => { g = Math.max(g, v[0] - e); e = Math.max(e, v[1]); }); return g < 0.6;
  }
  for(let i = 0; i < 12; i++) for(let j = 0; j < 12; j++){ const x = x0 + (x1 - x0) * (i + 0.5) / 12, y = y0 + (y1 - y0) * (j + 0.5) / 12; if(slDist(H, x, y)[0] > 0) continue; n++; if(L.some(q => slDist(q.h, x, y)[0] < 0.12)) k++; } return !n || k / n >= 0.72;
}
// The outlines of a thing from those of its parts [{h, z}]: joined where nobody fits between them, apart where one can stand inside (a cabin, a carport)
function slJoin(L, gs){
  if(!gs){ gs = [0.36, 0.15, 0.02]; const A = q => { let a = 0; for(let i = 0; i < q.h.length; i++){ const p = q.h[i], r = q.h[(i + 1) % q.h.length]; a += p[0] * r[1] - p[1] * r[0]; } return a; }; const K = []; L.map(q => [A(q), q]).sort((a, b) => b[0] - a[0]).forEach(([, q]) => { const o = K.find(k => k.h.length > 2 && q.h.every(p => slDist(k.h, p[0], p[1])[0] < 0.012)); if(o){ o.z = Math.max(o.z, q.z); o.lo = Math.min(o.lo, q.lo); } else K.push(Object.assign({}, q)); }); L = K; }
  if(L.length < 2) return L; const H = slHull([].concat(...L.map(q => q.h))); if(slFull(H, L)) return [{h:H, z:Math.max(...L.map(q => q.z)), lo:Math.min(...L.map(q => q.lo))}]; if(!gs.length || L.length > 260) return L;
  const of = L.map((_, i) => i), top = i => { while(of[i] !== i) i = of[i]; return i; }; for(let i = 0; i < L.length; i++) for(let j = i + 1; j < L.length; j++) if(top(i) !== top(j) && slGap(L[i].h, L[j].h, gs[0]) <= gs[0]) of[top(j)] = top(i);
  const G = new Map(); L.forEach((q, i) => { const k = top(i); if(!G.has(k)) G.set(k, []); G.get(k).push(q); }); return [...G.values()].flatMap(g => slJoin(g, g.length === L.length ? gs.slice(1) : gs));
}

// ── From the drawn shape ────────────────────────────────────────────────────
const _slDir = (() => { const D = []; for(let x = -1; x < 2; x++) for(let y = -1; y < 2; y++) for(let z = -1; z < 2; z++) if(x || y || z) D.push([x, y, z]); return D; })(), _slGeo = new WeakMap();
// The points of a shape that stand out furthest: 26 at the most, found once
function slTips(g){
  let P = _slGeo.get(g); if(P) return P; const A = g.attributes.position, n = A.count, m = new Float64Array(26).fill(-Infinity), ix = new Int32Array(26).fill(-1); for(let i = 0; i < n; i++){ const x = A.getX(i), y = A.getY(i), z = A.getZ(i); for(let k = 0; k < 26; k++){ const d = _slDir[k], v = x * d[0] + y * d[1] + z * d[2]; if(v > m[k]){ m[k] = v; ix[k] = i; } } }
  P = []; new Set(ix).forEach(i => { if(i >= 0) P.push([A.getX(i), A.getY(i), A.getZ(i)]); }); _slGeo.set(g, P); return P;
}
// One part between lo and hi, seen through M: {h, z (its top), lo (its bottom)} or null
function slPart(o, M, lo, hi){
  const g = o.geometry; if(!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, e = M.elements, at = (x, y, z) => [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; if(b.isEmpty()) return null; const C = []; for(let i = 0; i < 8; i++) C.push(at(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
  const m = (k, f) => f(...C.map(c => c[k])), w = Math.max(m(0, Math.max) - m(0, Math.min), m(1, Math.max) - m(1, Math.min)); let z1 = m(2, Math.max); const z0 = m(2, Math.min); if(z1 < lo + 0.02 || z0 > hi - 0.02 || w < DW_SL.thin) return null;
  const box = o.userData && o.userData.bx && Math.abs(e[2]) + Math.abs(e[6]) < 1e-3; if(box) return {h:slHull(C.map(c => [c[0], c[1]])), z:z1, lo:z0}; const ix = g.index, A = g.attributes.position, nt = (ix ? ix.count : A.count) / 3;
  if((z1 > hi + 0.3 || z0 < lo - 0.3) && w > 0.3 && nt < 60000){      // leaning, or wider above or below: only what is between lo and hi counts
    let P = [], top = -Infinity; const v = i => at(A.getX(i), A.getY(i), A.getZ(i)); for(let i = 0; i < nt * 3; i += 3){ const T = [0, 1, 2].map(k => v(ix ? ix.getX(i + k) : i + k)), a = Math.min(T[0][2], T[1][2], T[2][2]), c = Math.max(T[0][2], T[1][2], T[2][2]); if(c > top) top = c; if(c < lo || a > hi) continue; for(let k = 0; k < 3; k++){ const p = T[k], q = T[(k + 1) % 3]; if(p[2] >= lo && p[2] <= hi) P.push([p[0], p[1]]); [lo, hi].forEach(z => { if((p[2] - z) * (q[2] - z) < 0){ const t = (z - p[2]) / (q[2] - p[2]); P.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); } if(P.length > 4000) P = slHull(P); }
    return P.length ? {h:slHull(P), z:top, lo:z0} : null;
  }
  const Q = slTips(g).map(p => at(p[0], p[1], p[2])); z1 = Math.max(...Q.map(q => q[2])); if(z1 < lo + 0.02 || Math.min(...Q.map(q => q[2])) > hi - 0.02) return null; return {h:slHull(Q.map(q => [q[0], q[1]])), z:z1, lo:z0};
}
const _slStay = /^(rkd|ptz|vent|vlv|jet|cov|hbar|gsl|gsw|wsl)/;      // parts that move but do not count: a rack's door, a camera's head, the leaf of a gate (109 knows it)
// The outlines of what hangs under the nodes N, in the axes of I, over a floor at height z.
function slShape(N, I, z){
  const T = THREE, L = [], mv = {}, M = new T.Matrix4(); N.forEach(n => n.traverse(o => {
    if(!o.isMesh || !o.geometry || !o.geometry.attributes.position || o.isSkinnedMesh || o.isInstancedMesh) return; const m = [].concat(o.material)[0], u = o.userData || {}; if(m && m.isMeshBasicMaterial && m.transparent || u.mv && _slStay.test(u.mv)) return;
    const q = slPart(o, M.multiplyMatrices(I, o.matrixWorld), z + DW_SL.z0, z + DW_SL.z1); if(!q) return; q.z -= z; q.lo -= z; const s = q.h.length < 2 ? 0 : Math.max(...q.h.map(p => Math.max(...q.h.map(r => Math.hypot(p[0] - r[0], p[1] - r[1]))))); if(s < DW_SL.thin) return; if(u.mv) (mv[u.mv] = mv[u.mv] || []).push(q); else L.push(q);
  })); const few = q => ({h:slFew(q.h, 18), z:q.z, lo:q.lo}); return slJoin(L).map(few).concat(...Object.keys(mv).map(k => slJoin(mv[k]).map(q => Object.assign(few(q), {mv:k}))));
}
// While a model is built for the walk, or a floor of a building for the screen: a phone that draws the plain look keeps that floor for the walk (71)
function slOn(S){ return !!(S && S.root && (S.walk || (S.headless && S.opt && S.opt.bl && S.opt.join))); }
const _slMem = new Map();
// What was added to the model since n0 stands at F {x, y, a, fl, id, k}: its outlines are kept with it. key: what the shape depends on
function slTake(S, n0, F, z, key){
  const R = S.root.children, T = THREE; if(R.length <= n0) return []; const M = new T.Matrix4().makeRotationZ(F.a); if(F.fl) M.scale(new T.Vector3(-1, 1, 1)); M.setPosition(F.x, F.y, 0); const I = M.clone().invert(), N = R.slice(n0); N.forEach(n => n.updateMatrixWorld(true));
  const k = key ? [key, _dwRlDet, N.length, z.toFixed(3), ...M.multiplyMatrices(I, N[0].matrixWorld).elements.map(v => Math.round(v * 1000))].join("|") : ""; let L = k ? _slMem.get(k) : null; if(!L){ L = slShape(N, I, z); if(k){ if(_slMem.size > 3000) _slMem.clear(); _slMem.set(k, L); } } return slPut(S, F, L);
}
function slPut(S, F, L){ const c = Math.cos(F.a), s = Math.sin(F.a), m = F.fl ? -1 : 1, O = L.map(q => { const h = q.h.map(p => [F.x + p[0] * m * c - p[1] * s, F.y + p[0] * m * s + p[1] * c]); if(m < 0) h.reverse(); return {id:F.id, k:F.k, z:q.z, lo:q.lo, mv:q.mv || "", h}; }); if(O.length) (S.sl = S.sl || []).push(...O); return O; }
// The floor a device stands on: a raised floor, a pavement, or the slab
function slBase(it, d){ let z = 0; try{ z = dw3pLift(it, d) || (dwOutdoor(it) ? 0 : dwSiteGroundZ(it, d)) || 0; }catch(e){} return z; }
const _slAt0 = dwRlAt; dwRlAt = window.dwRlAt = function(it, f){
  const S = _dw3, r = S && S.root; if(!slOn(S)) return _slAt0(it, f); const n = r.children.length, v = _slAt0(it, f);
  try{
    const K = dwKind(it.k), d = S.d, u = dwUpm(d) || 1, F = {x:(Number(it.x) - S.cx) / u, y:(Number(it.y) - S.cy) / u, a:(Number(it.a) || 0) * Math.PI / 180, id:it.id, k:it.k}; if(!K || !isFinite(F.x) || !isFinite(F.y) || it.k === "acs_door" || (dwVehIs(it) && dwRlOk())) return v;      // a door set belongs to its door, and vehicles stop one by themselves (109)
    const z = slBase(it, d), E = K.rack ? dwEnGeo(it) : null; if(E && /^(floor|out19|open2|open4)$/.test(E.rt) && !/^(wall|pole|fence)$/.test(E.mount)){ const h = E.D / 2000, w = E.W / 2000; slPut(S, F, [{h:[[-h, -w], [h, -w], [h, w], [-h, w]], z:E.H / 1000, lo:0}]); return v; }
    if(it.k === "site_tree"){ const R = dwSiteTreeRow(it), r = R.tt === "cyp" ? R.cw * 0.3 : Math.max(0.1, (R.T.t || 0.3) / 2); slPut(S, F, R.off.map(o => ({h:[0, 1, 2, 3, 4, 5, 6, 7].map(i => [o + Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r]), z:R.H, lo:0}))); return v; }      // the stem: one goes through under the leaves, but a cypress has them down to the ground
    if(it.k === "site_pool"){ const P = dwSitePool(it), a = P.len / 2, b = P.wd / 2; slPut(S, F, [{h:[[-a, -b], [a, -b], [a, b], [-a, b]], z:0.1, lo:0}]); return v; }      // one walks round the water
    const L = slTake(S, n, F, z, it.k + JSON.stringify(it.p || {}) + (typeof dwCylKey === "function" ? dwCylKey(it) : "")); if(L.length && L.every(q => q.lo > 0.15)){ const c = Math.cos(F.a), s = Math.sin(F.a), P = [].concat(...L.map(q => q.h)), g = (a, b) => { const V = P.map(p => p[0] * a + p[1] * b); return Math.max(...V) - Math.min(...V); }; if(Math.min(g(c, s), g(-s, c)) < DW_SL.flat) S.sl.splice(S.sl.length - L.length, L.length); }      // a flat thing that hangs on a wall is passed
  }catch(e){ console.warn("solid", it.k, e); } return v;
};
const _slGr = /^(stair|stairU|ramp|shaft|void|well|balcony)$/;      // these carry one, or are openings: see below
const _slFx0 = _dw3Fx; _dw3Fx = function(f, root, X, Y, mat, cut){
  const S = _dw3, on = slOn(S) && root === S.root && !_slGr.test(f.k), n = on ? root.children.length : 0, v = _slFx0(f, root, X, Y, mat, cut); if(!on) return v;
  try{ slTake(S, n, {x:X(Number(f.x)), y:Y(Number(f.y)), a:(Number(f.a) || 0) * Math.PI / 180, fl:!!f.fl, id:f.id, k:f.k}, 0, "fx|" + [f.k, f.w, f.dp, JSON.stringify(f.p || {}), S.d.bld ? dwBldHt(S.d) : 3].join("|")); }catch(e){ console.warn("solid", f.k, e); } return v;
};
const _slKeep0 = _dwB3Keep; _dwB3Keep = function(S){ const M = _slKeep0.apply(null, arguments); M.sl = S.sl || []; return M; };
const _slBuild0 = _dw3Build; _dw3Build = function(){ const S = _dw3; if(S) S.sl = []; _slBuild0(); if(S && S.walk && S.walk.sl){ S.walk.G = null; slFloor(S); } };

// ── The floor one is on ─────────────────────────────────────────────────────
// W.sl = {B: the walls it belongs to, L: the solids in the scene's metres, G: in squares of 1 m, gr: what carries}
function slFloor(S){
  const W = S.walk, N = W.sl = {B:W.B, L:[], G:new Map(), gr:null}; let L = S.sl || [], ox = 0, oy = 0; if(S.bl){ const q = (S.pkF || []).find(f => f.k === W.k); L = q && q.M.sl || []; if(q){ ox = q.M.dx - S.cx; oy = q.M.dy - S.cy; } }
  L.forEach(q => slSet(N, Object.assign({}, q, {h:q.h.map(p => [p[0] + ox, p[1] + oy])}))); N.gr = slGround(S); return N;
}
function slSet(N, q){ let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; q.h.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); q.b = [x0, y0, x1, y1]; N.L.push(q); for(let i = Math.floor(x0 - 0.3); i <= Math.floor(x1 + 0.3); i++) for(let j = Math.floor(y0 - 0.3); j <= Math.floor(y1 + 0.3); j++){ const k = i + "," + j, L = N.G.get(k); if(L) L.push(q); else N.G.set(k, [q]); } return q; }
// A part that moves is out of the way while it is open: the arms of a turnstile after a good card, a boom that is up, the doors of a mantrap
function slGone(S, q){ if(!q.mv) return false; const F = S.sm && S.sm.f; if(!F) return true; if(/^(rot|arm|wing)/.test(q.mv)) return !!(S.sm.tn && S.sm.tn.get(q.id) > performance.now()); const t = (F.mv.get(q.id) || []).find(p => p.k === q.mv); return !t || (t.sq || 0) > 0.4; }
const _slPart0 = dsPart; dsPart = window.dsPart = function(t, q){ t.sq = q; return _slPart0(t, q); };
const _slPass0 = dsPass; dsPass = window.dsPass = function(S, it, ok){ const M = S.sm; if(ok && !M.busy.has(it.id) && !_dsDead(dsSt(S, it))) (M.tn = M.tn || new Map()).set(it.id, performance.now() + 7000); return _slPass0(S, it, ok); };
// The leaf of a door that stands open is in the way too: from its hinge to its end
function slLeaves(S){ const M = S.sm, F = M && M.f, o = F && F.off; if(!F) return []; const L = []; F.doors.forEach(D => { if(D.q < 0.5) return; (D.L || []).forEach(t => { if(t.t !== "leaf" || !(t.len > 0)) return; const a = t.A(dsOpenAng(t) * D.q), x = t.x + o[0], y = t.y + o[1]; L.push({id:D.id, k:"leaf", r:0.09, h:[[x, y], [x + Math.cos(a) * t.len, y + Math.sin(a) * t.len]], z:D.ht}); }); }); return L; }
// What is nearer than r to a point
function slHits(S, x, y, r, tall){ const N = S.walk.sl, O = [], see = q => { if(tall && q.z < tall) return; const R = q.r ? Math.min(r, q.r) : r, b = q.b; if(b && (x < b[0] - R || x > b[2] + R || y < b[1] - R || y > b[3] + R) || slGone(S, q)) return; const d = slDist(q.h, x, y); if(d[0] < R - 1e-6) O.push({q, m:R - d[0], d}); }; (N.G.get(Math.floor(x) + "," + Math.floor(y)) || []).forEach(see); if(!tall) slLeaves(S).forEach(see); return O; }

// ── What carries one ────────────────────────────────────────────────────────
// Everything of a floor that is not the flat slab, in the scene's metres, heights from the floor's own level
function slGround(S){
  const W = S.walk, d = _dwWkFloor(S), X = _dwWkXf(S, d), g = {rf:[], st:[], ho:[], ba:[], ou:null, si:null, bb:[], top:!S.bl}, flat = (p, A) => { const o = []; for(let i = 0; i + 1 < p.length; i += 2) o.push(A.X(p[i]), A.Y(p[i + 1])); return o; }, box = p => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for(let i = 0; i < p.length; i += 2){ b[0] = Math.min(b[0], p[i]); b[2] = Math.max(b[2], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[3] = Math.max(b[3], p[i + 1]); } return b; };
  (d.zones || []).forEach(z => { if(z.t !== "rf" || (z.pts || []).length < 6) return; const p = flat(z.pts, X), h = (Number(z.fh) || 600) / 1000; let e = []; try{ if(typeof dwAfWays === "function") e = dwAfWays(z, d).flatMap(q => _afSg(_afMap(q, x => X.X(x), y => X.Y(y))).map(p => q.sg ? Object.assign({}, p, {out:q.out}) : p)); }catch(x){ console.warn("raised floor", x); } const b = box(p); e.forEach(q => { if(q.out) (q.k === "flat" || q.ld || q.b ? [[0, 1], [0, -1], [q.ld + q.run, 1], [q.ld + q.run, -1]] : [[0, 1], [0, -1]]).forEach(([t, s]) => { const x = q.x + Math.cos(q.a) * t - Math.sin(q.a) * s * q.w / 2, y = q.y + Math.sin(q.a) * t + Math.cos(q.a) * s * q.w / 2; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }); }); g.rf.push({p, b, h, e}); });
  if(g.rf.length && typeof dwAfDoors === "function") try{ dwAfDoors(d).forEach(q => { const p = flat(q.p, X); g.rf.push({p, b:box(p), h:q.h, e:[], dr:1}); }); }catch(x){ console.warn("raised floor", x); }      // in a door between two of them
  const fx = (F, A, z0) => (F.fx || []).forEach(f => { if(!/^(stair|stairU|ramp)$/.test(f.k) || dw3FxDown(f, F) || typeof dwAfIsWay === "function" && dwAfIsWay(f, F)) return; const K = DW_FX[f.k], p = f.p || {}, H = f.k === "ramp" ? (Number(p.rise) > 0 ? Number(p.rise) : 0.5) : F.bld ? dwBldHt(F) : 3, u = A.u, q = {k:f.k, x:A.X(Number(f.x)), y:A.Y(Number(f.y)), a:(Number(f.a) || 0) * Math.PI / 180, fl:!!f.fl, w:Number(f.w) > 0 ? Number(f.w) : K.w, dp:Number(f.dp) > 0 ? Number(f.dp) : K.dp, n:Number(p.n) || 0, H, z:z0}; q.p = flat(dwFxPoly(f, u), A); q.b = box(q.p); if(z0 < 0 && H < -z0 - 0.4) return; g.st.push(q); });
  fx(d, X, 0); if(S.bl){
    const F = S.bl.F, z = dwBldLevels(F), k = W.k, lo = _dwBUnder(F, z, k), up = F[k + 1]; g.top = !(up && Math.abs(z[k] + dwBldHt(d) - z[k + 1]) < 0.01); if(lo) fx(lo, _dwWkXf(S, lo), z[k - 1] - z[k]); dwBldHoles(lo, d).forEach(h => { const p = h.p.map((v, i) => v - (i % 2 ? S.cy : S.cx)); g.ho.push({p, b:box(p)}); });
    if(z[k] > 0.3){ const o = dwBldOutline(d).map(p => flat(p, X)); if(o.length) g.ou = o.map(p => ({p, b:box(p)})); }
  } else (d.fx || []).forEach(f => { if(!/^(shaft|void|well)$/.test(f.k) && !dw3FxDown(f, d)) return; const p = flat(dwFxPoly(f, X.u), X); g.ho.push({p, b:box(p)}); });
  (d.fx || []).forEach(f => { if(f.k === "balcony"){ const p = flat(dwFxPoly(f, X.u), X); g.ba.push({p, b:box(p)}); } });
  if((d.items || []).some(it => it.k === "site_area" || dwRdIs(it))) g.si = new Map(); g.any = !!(g.rf.length || g.st.length || g.ho.length || g.ou); g.bb = [...g.rf, ...g.st, ...g.ho].map(q => q.b); return g;
}
const _slIn = (q, x, y) => x >= q.b[0] && x <= q.b[2] && y >= q.b[1] && y <= q.b[3] && _dwkIn(x, y, q.p);
// The surface of a stair or a ramp at a point: a smooth line through the middle of its steps, or null beside it
function slStair(q, x, y){
  const dx = x - q.x, dy = y - q.y, c = Math.cos(q.a), s = Math.sin(q.a), lx = (dx * c + dy * s) * (q.fl ? -1 : 1), ly = -dx * s + dy * c, hw = q.w / 2, hd = q.dp / 2; if(Math.abs(lx) > hw || Math.abs(ly) > hd) return null; const run = (t, n, H) => Math.min(H, H / n * (t * n + 0.5));
  if(q.k === "ramp") return q.H * (ly + hd) / q.dp; if(q.k === "stair") return run((ly + hd) / q.dp, Math.max(3, Math.round(q.n > 0 ? q.n : q.dp / 0.28)), q.H);
  const fw = Math.max(0.6, (q.w - 0.1) / 2), ld = Math.min(fw, q.dp * 0.45), l = q.dp - ld, n = Math.max(3, Math.round(q.n > 0 ? q.n / 2 : l / 0.28)), m = q.H / 2; if(ly >= hd - ld) return m; if(lx <= -hw + fw) return run((ly + hd) / l, n, m); return lx >= hw - fw ? m + run((hd - ld - ly) / l, n, m) : null;
}
// The way up to a raised floor at a point: its height there, or null beside it. q: {x, y, a, w, ld (landing), run, n, b (the level it starts from), h, k}
function slWay(q, x, y){ const dx = x - q.x, dy = y - q.y, c = Math.cos(q.a), s = Math.sin(q.a), t = dx * c + dy * s, v = -dx * s + dy * c; if(Math.abs(v) > q.w / 2 + 1e-6 || t < -(q.bk || 0) - 1e-6 || t > q.ld + q.run + 1e-6) return null; const b = q.b || 0, H = q.h - b; if(t <= q.ld) return b; const f = Math.min(1, (t - q.ld) / (q.run || 1)); return q.k === "ramp" ? b + H * f : b + Math.min(H, H / q.n * (f * (q.n - 1) + 0.5)); }
function slSite(S, x, y){ const g = S.walk.sl.gr; if(!g.si) return 0; const k = Math.round(x * 10) + "," + Math.round(y * 10); let z = g.si.get(k); if(z == null){ const d = _dwWkFloor(S), X = S.bl ? dwBldXf(d) : null, u = dwUpm(d) || 1, p = X ? {x:X.IX(x + S.cx), y:X.IY(y + S.cy)} : {x:x * u + S.cx, y:y * u + S.cy}; try{ z = S.walk.R.some(r => _dwkIn(p.x, p.y, r.poly)) ? 0 : dwSiteGroundZ(p, d) || 0; }catch(e){ z = 0; } if(g.si.size > 40000) g.si.clear(); g.si.set(k, z); } return z; }
// {c: the heights one can stand on here, v: what is in the way above them [[from, to], …]}
function slAt(S, x, y){
  const g = S.walk.sl.gr, C = [], V = []; let slab = !g.ho.some(q => _slIn(q, x, y)); if(slab && g.ou && !g.ou.some(q => _slIn(q, x, y)) && !g.ba.some(q => _slIn(q, x, y))) slab = false;
  g.rf.forEach(q => { const H = q.e.map(e => slWay(e, x, y)).filter(h => h != null); if(H.length){ slab = false; C.push(Math.max(...H)); return; } if(!_slIn(q, x, y)) return; C.push(q.h); V.push([q.h - 0.04, q.h]); });
  g.st.forEach(q => { if(!(x >= q.b[0] && x <= q.b[2] && y >= q.b[1] && y <= q.b[3])) return; const h = slStair(q, x, y); if(h == null) return; const z = q.z + h; V.push([q.k === "ramp" ? q.z : z - 0.3, z]); if(g.top && q.z >= 0){ const t = slTop(S, x, y); if(t && z + DW_SL.head > t) return; } C.push(z); });
  if(slab) C.push(slSite(S, x, y)); return {c:C, v:V};
}
function slTop(S, x, y){ const X = _dwWkXf(S, _dwWkFloor(S)); for(const r of S.walk.R){ if(!r.top) continue; if(!r.sp){ r.sp = []; for(let i = 0; i < r.poly.length; i += 2) r.sp.push(X.X(r.poly[i]), X.Y(r.poly[i + 1])); } if(_dwkIn(x, y, r.sp)) return r.top; } return 0; }
// Where the foot comes to stand at a point when it is at height z now, or null: too high a step, an opening, no room for the head
function slFoot(S, x, y, z){ const q = slAt(S, x, y); let b = null; for(const c of q.c) if(c <= z + DW_SL.up && c >= z - DW_SL.dn && (b == null || c > b) && !q.v.some(([l, h]) => h > c + DW_SL.up && l < c + DW_SL.head)) b = c; return b; }
// The floor of a place one is put on: the raised floor, its steps, else the slab
function slPrime(S, x, y){ const g = S.walk.sl.gr; if(!g.any) return slSite(S, x, y); const q = slAt(S, x, y); let b = null; for(const c of q.c) if((b == null || Math.abs(c) < Math.abs(b)) && !q.v.some(([l, h]) => h > c + DW_SL.up && l < c + DW_SL.head)) b = c; return b; }
// The side on which there is an edge (one would fall, or the step is too high): its direction, or null
function slEdge(S, x, y, z){ let nx = 0, ny = 0, n = 0; for(let i = 0; i < 12; i++){ const a = i * Math.PI / 6, c = Math.cos(a), s = Math.sin(a); if(slFoot(S, x + c * DW_SL.edge, y + s * DW_SL.edge, z) == null){ nx += c; ny += s; n++; } } const l = Math.hypot(nx, ny); return n && l > 1e-6 ? [nx / l, ny / l] : null; }

// ── One move ────────────────────────────────────────────────────────────────
// Out of what is solid, along its side. on: what one stood in from the start (put there by a floor change) lets one walk out
function slPush(S, B, x, y, r, on){
  let moved = false; for(let k = 0; k < 5; k++){ const H = slHits(S, x, y, DW_SL.r).filter(q => !on.includes(q.q.id)); if(!H.length) return moved && !dwWkFree(B, x, y, r * 0.9) ? null : [x, y]; const w = H.reduce((a, b) => b.m > a.m ? b : a); x += w.d[1] * (w.m + 1e-5); y += w.d[2] * (w.m + 1e-5); moved = true; } return null;
}
const _slMv0 = dwWkMove; dwWkMove = window.dwWkMove = function(B, x, y, dx, dy, r){
  const S = _dw3, W = S && S.walk, N = W && W.sl, l = Math.hypot(dx, dy); if(!N || N.B !== B || W.B !== B || !(l > 0)) return _slMv0(B, x, y, dx, dy, r); r = r || DW_WK.r; slStep(S);
  const n = Math.max(1, Math.ceil(l / DW_SL.step)), ux = dx / l, uy = dy / l, m = l / n, on = slHits(S, x, y, DW_SL.r - 0.03).map(q => q.q.id), g = N.gr; let z = W.gz || 0;
  for(let i = 0; i < n; i++){
    let ex = ux * m, ey = uy * m, to = null; for(let k = 0; k < 2; k++){
      const p = _slMv0(B, x, y, ex, ey, r), q = slPush(S, B, p[0], p[1], r, on); if(!q || (q[0] - x) * ux + (q[1] - y) * uy < 0.02 * m) break; if(!g.any){ to = [q[0], q[1], slSite(S, q[0], q[1])]; break; }
      const h = slFoot(S, q[0], q[1], z), e = slEdge(S, q[0], q[1], h == null ? z : h), o = e ? ex * e[0] + ey * e[1] : 0; if(h != null && (k || !(o > 0.02 * m))){ to = [q[0], q[1], h]; break; } if(!e || k || !(o > 0)) break; ex -= (o + 0.1 * m) * e[0]; ey -= (o + 0.1 * m) * e[1];      // along the edge, a little away from it
    } if(!to) break; x = to[0]; y = to[1]; z = to[2];
  } W.gz = z; W.gx = x; W.gy = y; return [x, y];
};
// The height of the foot after one was moved by something else: a way that is followed, a tour, a jump to a room
function slStep(S){
  const W = S.walk, N = W.sl; if(!N || !N.gr || (W.gx === W.x && W.gy === W.y && W.gz != null)) return; const far = W.gx == null || Math.hypot(W.x - W.gx, W.y - W.gy) > 0.6, h = far || W.gz == null ? null : N.gr.any ? slFoot(S, W.x, W.y, W.gz) : slSite(S, W.x, W.y); W.gx = W.x; W.gy = W.y;
  if(h != null) W.gz = h; else { const p = slPrime(S, W.x, W.y); W.gz = p == null ? far ? 0 : W.gz : p; if(far) W.gj = true; }
}

// ── The eye, the figure and the way between the floors ──────────────────────
const _slEh0 = dvEyeH; dvEyeH = window.dvEyeH = function(S){
  const W = S.walk; if(!W || !W.sl || (typeof drOf === "function" && S.sm && drOf(S))) return _slEh0(S); slStep(S); const g = W.gz || 0; if(!g) return _slEh0(S); const R = W.room; let e; W.room = null; try{ e = _slEh0(S); } finally { W.room = R; }
  const up = W.sl.gr.st.some(q => _slIn(q, W.x, W.y)); return g + (R && R.top && !up && g < R.top - 0.8 ? Math.max(0.6, Math.min(e, R.top - g - 0.2)) : e);
};
const _slCam0 = _dwWkCam; _dwWkCam = function(S){
  const W = S.walk; if(!W || !W.sl) return _slCam0(S); slStep(S); if(W.gj || W.gs == null){ W.gs = W.gz || 0; if(W.gj || W.eh == null) W.eh = dvEyeH(S); W.gj = false; } _slCam0(S);
};
const _slStep0 = _dwWkStep; _dwWkStep = function(S, dt){
  const W = S.walk; if(!W || !W.sl) return _slStep0(S, dt); if(W.tour){ const h = dvEyeH(S), e = W.eh == null ? h : W.eh; W.eh = Math.abs(h - e) < 0.004 ? h : e + (h - e) * Math.min(1, dt * 7); }
  const g = W.gz || 0, s = W.gs == null ? g : W.gs; W.gs = Math.abs(g - s) < 0.004 ? g : s + (g - s) * Math.min(1, dt * 9); const on = _slStep0(S, dt); if(_dw3 !== S || S.walk !== W) return on; return slStorey(S) || on || W.gs !== (W.gz || 0);
};
// Past the middle of a stair one is on the other floor
function slStorey(S){
  const W = S.walk; if(!S.bl || W.tour || W.mr) return false; const F = S.bl.F, z = dwBldLevels(F), k = W.k, g = W.gz || 0; let to = -1; if(k + 1 < F.length && z[k + 1] - z[k] > 1 && g > (z[k + 1] - z[k]) * 0.55) to = k + 1; else if(k > 0 && z[k] - z[k - 1] > 1 && g < (z[k - 1] - z[k]) * 0.55) to = k - 1; if(to < 0 || !(F[to].walls || []).length) return false;
  const dz = z[to] - z[k], eh = W.eh, gs = W.gs; W.k = to; _dwWkEnter(S, false); W.gz = g - dz; W.gx = W.x; W.gy = W.y; W.gs = (gs == null ? g : gs) - dz; W.gj = false; W.eh = eh == null ? null : eh - dz; _dw3Bar(); _dw3Apply(); return true;
}
const _slEnter0 = _dwWkEnter; _dwWkEnter = function(S, place){ const W = S.walk; if(W){ W.sl = null; W.gx = W.gy = W.gz = W.gs = null; } _slEnter0(S, place); if(S.walk && S.walk.B && (!S.walk.sl || S.walk.sl.B !== S.walk.B)) slFloor(S); };
// The figure, its shadow and the camera behind it stand on that floor. Tall things are in the camera's way as walls are
let _slSee = null;
function slLift(S, f){ const W = S.walk, g = W && W.gs || 0, z = W && W.z, R = W && W.room; if(!g) return f(); W.z = z + g; if(R && R.top) W.room = Object.assign({}, R, {top:Math.max(1.2, W.sl && W.sl.gr.st.some(q => _slIn(q, W.x, W.y)) ? 99 : R.top - g)}); try{ return f(); } finally { W.z = z; W.room = R; } }
const _slFree0 = dwWkFree; dwWkFree = window.dwWkFree = function(B, x, y, r){ const S = _slSee; return _slFree0(B, x, y, r) && !(S && S.walk && S.walk.B === B && S.walk.sl && (slHits(S, x, y, r, 1.5).length || _slSeeZ && slHeads(S).some(q => _slSeeZ(x, y) > q.z - 0.1 && slDist(q.h, x, y)[0] < r))); };
// What is over the doors, for a camera that looks down from higher than their heads: [{h: 4 corners, z: the head}]
let _slSeeZ = null;
function slHeads(S){ const N = S.walk.sl; if(N.hd) return N.hd; const d = _dwWkFloor(S), X = _dwWkXf(S, d), L = []; try{ dwArchModel(d).O.forEach(oi => { const o = oi.o, r = oi.r, P = (s, v) => { const q = _dwaPt(r, s, v); return [X.X(q[0]), X.Y(q[1])]; }; if(o.k !== "win") L.push({h:[P(oi.s0, r.L), P(oi.s1, r.L), P(oi.s1, -r.R), P(oi.s0, -r.R)], z:(typeof dwAfDoorZ === "function" ? dwAfDoorZ(oi, d) : 0) + (Number(o.ht) > 0 ? Number(o.ht) : 2.1)}); }); }catch(e){ console.warn("solid", e); } return (N.hd = L); }
function slSee(S, f){ const o = _slSee; _slSee = S; try{ return f(); } finally { _slSee = o; } }
const _slMove0 = mwMove; mwMove = window.mwMove = function(S){ return slLift(S, () => _slMove0(S)); };
const _slMwC0 = mwCam; mwCam = window.mwCam = function(S){
  const W = S.walk, Q = S.mw, V = Q && MW_VW[Q.vw], g = W && W.gs || 0; if(V && Q.me && W.sl) _slSeeZ = (x, y) => W.z + g + V[2] * Q.me.k - Math.tan(Math.max(-1.15, Math.min(0.5, W.p + (Q.vw === "front" || Q.vw === "waist" ? 0 : -0.09)))) * Math.hypot(x - W.x, y - W.y);
  try{ return slLift(S, () => slSee(S, () => _slMwC0(S))); } finally { _slSeeZ = null; }
};
const _slPress0 = mwPress; mwPress = window.mwPress = function(S, p){ return slLift(S, () => _slPress0(S, p)); };
const _slLook0 = _dwWkLook; _dwWkLook = function(B, x, y){ const S = _dw3; return S && S.walk && S.walk.B === B ? slSee(S, () => _slLook0(B, x, y)) : _slLook0(B, x, y); };
const _slStand0 = window.dvStand; dvStand = window.dvStand = function(id, k){ return _dw3 && _dw3.walk ? slSee(_dw3, () => _slStand0(id, k)) : _slStand0(id, k); };
// What the drawing's cameras see: the person where the floor carries him or her
const _slMan0 = _dcMan; _dcMan = function(S){ const m = _slMan0(S), W = S.walk; if(!m || !m.isObject3D || !W || !W.sl) return m; const P = {position:{set:(x, y, z) => { let h = 0; try{ h = Math.hypot(x - W.x, y - W.y) < 0.05 ? W.gs || 0 : slPrime(S, x, y) || 0; }catch(e){} m.position.set(x, y, z + h); }}, rotation:m.rotation}; Object.defineProperty(P, "visible", {get:() => m.visible, set:v => { m.visible = v; }}); return P; };

// ── The way through the rooms goes round things ─────────────────────────────
const _slGrid0 = _dwWkGrid; _dwWkGrid = function(S){ const W = S.walk; if(W.G && W.G.sl) return W.G; if(!W.sl || W.sl.B !== W.B) slFloor(S); return (W.G = slGrid(S, _slGrid0(S))); };
function slGrid(S, G){
  const N = S.walk.sl, g = N.gr, n = G.nx * G.ny, c = G.c, ok = G.ok.slice(), H = g.any ? new Float32Array(n) : null, R = DW_SL.r + 0.02, lim = Math.max(0.25, c * 0.9), rows = (b, m, f) => { const i0 = Math.max(0, Math.floor((b[0] - m - G.x0) / c)), i1 = Math.min(G.nx - 1, Math.floor((b[2] + m - G.x0) / c)), j0 = Math.max(0, Math.floor((b[1] - m - G.y0) / c)), j1 = Math.min(G.ny - 1, Math.floor((b[3] + m - G.y0) / c)); for(let j = j0; j <= j1; j++) for(let i = i0; i <= i1; i++) f(j * G.nx + i, G.x0 + (i + 0.5) * c, G.y0 + (j + 0.5) * c); };
  N.L.forEach(q => { if(!q.mv) rows(q.b, R, (k, x, y) => { if(ok[k] && slDist(q.h, x, y)[0] < R) ok[k] = 0; }); }); if(c < 0.25) slLeafs(S).forEach(q => { const b = [Math.min(q.h[0][0], q.h[1][0]), Math.min(q.h[0][1], q.h[1][1]), Math.max(q.h[0][0], q.h[1][0]), Math.max(q.h[0][1], q.h[1][1])]; rows(b, 0.1, (k, x, y) => { if(ok[k] && slDist(q.h, x, y)[0] < 0.1) ok[k] = 0; }); });
  const lay = (k, x, y) => { if(!ok[k]) return; const h = slPrime(S, x, y); if(h == null) ok[k] = 0; else H[k] = h; }; if(H){ if(g.ou) rows([G.x0, G.y0, G.x0 + G.nx * c, G.y0 + G.ny * c], 0, lay); else g.bb.forEach(b => rows(b, 0.2, lay)); }
  // the parts that hang together, the largest first: a gap behind a counter is no place to be sent to
  const of = new Int32Array(n).fill(-1), sz = [], Q = new Int32Array(n), st = [1, -1, G.nx, -G.nx]; for(let k = 0; k < n; k++){ if(!ok[k] || of[k] >= 0) continue; const id = sz.length; let a = 0, b = 0; Q[b++] = k; of[k] = id; while(a < b){ const q = Q[a++], i = q % G.nx; for(let s = 0; s < 4; s++){ const w = q + st[s]; if(w < 0 || w >= n || (s === 0 && i === G.nx - 1) || (s === 1 && i === 0) || !ok[w] || of[w] >= 0 || (H && Math.abs(H[w] - H[q]) > lim)) continue; of[w] = id; Q[b++] = w; } } sz.push(b); }
  const big = sz.indexOf(Math.max(0, ...sz)), X = _dwWkXf(S, _dwWkFloor(S)), at = (x, y) => {
    const k0 = G.at(x, y); if(k0 < 0) return -1; if(ok[k0] && of[k0] === big) return k0; let r = S.walk.R.find(q => _dwkIn(x, y, slRoom(q, X))); const P = r && slRoom(r, X), seen = new Set([k0]), L = [k0]; let any = ok[k0] ? k0 : -1;
    for(let i = 0; i < L.length && i < 6000; i++){ const q = L[i], e = q % G.nx; if(ok[q]){ if(of[q] === big) return q; if(any < 0 || sz[of[q]] > sz[of[any]]) any = q; } for(let s = 0; s < 4; s++){ const w = q + st[s]; if(w < 0 || w >= n || (s === 0 && e === G.nx - 1) || (s === 1 && e === 0) || !G.ok[w] || seen.has(w)) continue; if(P){ const p = G.P(w); if(!_dwkIn(p[0], p[1], P)) continue; } seen.add(w); L.push(w); } } return any; };
  return Object.assign({}, G, {ok, at, h:H, lim, sl:N, g0:G});
}
function slRoom(r, X){ if(!r.sp){ r.sp = []; for(let i = 0; i < r.poly.length; i += 2) r.sp.push(X.X(r.poly[i]), X.Y(r.poly[i + 1])); } return r.sp; }
// The leaves of doors wide enough to be passed beside them, as they stand when open
function slLeafs(S){ const M = S.sm, F = M && M.f, o = F && F.off, L = []; if(F) F.doors.forEach(D => (D.L || []).forEach(t => { if(t.t !== "leaf" || !(t.len > 0.84) || !D.seg || Math.hypot(D.seg[2] - D.seg[0], D.seg[3] - D.seg[1]) < 0.88) return; const a = t.A(dsOpenAng(t)), x = t.x + o[0], y = t.y + o[1]; L.push({h:[[x, y], [x + Math.cos(a) * t.len, y + Math.sin(a) * t.len]]}); })); return L; }
const _slFlood0 = _dwWkFlood; _dwWkFlood = function(G, from){
  if(!G.h) return _slFlood0(G, from); const N = G.nx * G.ny, D = new Float32Array(N).fill(Infinity), U = new Int32Array(N).fill(-1), Q = [[from]], st = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]]; D[from] = 0;
  for(let d = 0; d < Q.length; d++){ const L = Q[d]; if(!L) continue; for(const k of L){ if(D[k] !== d) continue; const i = k % G.nx, j = (k - i) / G.nx; for(const s of st){ const a = i + s[0], b = j + s[1]; if(a < 0 || b < 0 || a >= G.nx || b >= G.ny) continue; const q = b * G.nx + a; if(!G.ok[q] || Math.abs(G.h[q] - G.h[k]) > G.lim || (s[2] === 3 && (!G.ok[j * G.nx + a] || !G.ok[b * G.nx + i] || Math.abs(G.h[j * G.nx + a] - G.h[k]) > G.lim || Math.abs(G.h[b * G.nx + i] - G.h[k]) > G.lim)) || D[q] <= d + s[2]) continue; D[q] = d + s[2]; U[q] = k; (Q[d + s[2]] = Q[d + s[2]] || []).push(q); } } Q[d] = null; }
  return {D, U};
};
const _slClear0 = _dwWkClear; _dwWkClear = function(G, a, b){ if(!_slClear0(G, a, b)) return false; if(!G.h) return true; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (G.c * 0.4)) || 1; let p = null; for(let i = 0; i <= n; i++){ const h = G.h[Math.floor((a[1] + (b[1] - a[1]) * i / n - G.y0) / G.c) * G.nx + Math.floor((a[0] + (b[0] - a[0]) * i / n - G.x0) / G.c)]; if(p != null && Math.abs(h - p) > G.lim) return false; p = h; } return true; };

// ── Shapes with a piece cut out: the ceiling over a stair, a raised floor at its steps ──
// The part of P [[x, y], …] on the left of a → b
function slClip(P, a, b){ const f = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), O = []; for(let i = 0; i < P.length; i++){ const p = P[i], q = P[(i + 1) % P.length], u = f(p), v = f(q); if(u >= 0) O.push(p); if((u > 0 && v < 0) || (u < 0 && v > 0)){ const t = u / (u - v); O.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return O; }
function slArea(P){ let a = 0; for(let i = 0; i < P.length; i++){ const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - p[1] * q[0]; } return a / 2; }
// Pieces [{p, h: [holes]}] without what lies in the outline Q (no hollow corners)
function slSub(L, Q){ if(slArea(Q) < 0) Q = Q.slice().reverse(); const O = [], cut = (c, a, b) => { const p = slClip(c.p, a, b); return p.length > 2 && Math.abs(slArea(p)) > 1e-4 ? {p, h:(c.h || []).map(h => slClip(h, a, b)).filter(h => h.length > 2 && Math.abs(slArea(h)) > 1e-4)} : null; }; L.forEach(c => { let r = c; for(let i = 0; i < Q.length && r; i++){ const a = Q[i], b = Q[(i + 1) % Q.length], o = cut(r, b, a); if(o) O.push(o); r = cut(r, a, b); } }); return O; }
function slShapes(L){ const T = THREE, v = p => new T.Vector2(p[0], p[1]); return L.map(c => { const s = new T.Shape(c.p.map(v)); c.h.forEach(h => s.holes.push(new T.Path(h.map(v)))); return s; }); }
const _slRooms0 = dvRoomsUp; dvRoomsUp = window.dvRoomsUp = function(S){
  _slRooms0(S); const W = S.walk, V = dvS(S); if(!W || !S.bl || !V.G || !W.sl && !W.B) return; try{
    if(!W.sl || W.sl.B !== W.B) slFloor(S); const g = W.sl.gr; if(g.top) return; const st = g.st.filter(q => q.z >= 0 && q.k !== "ramp"); if(!st.length) return;
    V.G.children.forEach(m => { const P = m.userData.ceil && m.geometry && m.geometry.parameters, s = P && P.shapes; if(!s || Array.isArray(s)) return; const v = p => [p.x, p.y]; let L = [{p:s.getPoints(1).map(v), h:s.holes.map(h => h.getPoints(1).map(v))}]; const A = Math.abs(slArea(L[0].p)); st.forEach(q => { const p = []; for(let i = 0; i < q.p.length; i += 2) p.push([q.p[i], q.p[i + 1]]); L = slSub(L, p); }); if(Math.abs(L.reduce((a, c) => a + Math.abs(slArea(c.p)), 0) - A) < 1e-3) return; m.geometry.dispose(); m.geometry = new THREE.ShapeGeometry(slShapes(L)); });
  }catch(e){ console.warn("ceiling", e); }
};
// The small map shows what stands in the rooms
const _slMap0 = dvMapMake; dvMapMake = function(S){ _slMap0(S); const M = dvS(S).map, N = S.walk && S.walk.sl; if(!M || !N || !N.L.length || !M.bg) return; const g = M.bg.getContext("2d"); g.save(); g.setTransform(M.q, 0, 0, M.q, 0, 0); g.globalCompositeOperation = "multiply"; g.fillStyle = "#B9C3D0"; N.L.forEach(q => { if(q.mv || q.h.length < 3) return; g.beginPath(); q.h.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0] * M.k + M.ox, M.oy - p[1] * M.k)); g.closePath(); g.fill(); }); g.restore(); dvMapDraw(S); };
Object.assign(window, {DW_SL, slHull, slFew, slDist, slGap, slFull, slJoin, slPart, slShape, slFloor, slGround, slStair, slWay, slAt, slFoot, slPrime, slEdge, slGrid, slClip, slSub, slArea, slShapes, slHits, slStorey});

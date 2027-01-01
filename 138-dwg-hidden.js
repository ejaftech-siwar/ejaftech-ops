// ═══════════════════════════════════════════════════════════════════════════
//  GIRÊK · DRAWINGS — what one sees of the installation, and what lies in what (v376)
//
//  In 3D the cables and conduits of a room with a false ceiling lay 10 cm over
//  its white tiles, in the air, higher than the walls. And a cable drawn beside
//  a conduit stayed beside it.
//   · Over a false ceiling everything lies on the underside of the slab, and is
//     not seen, as on the site: only what comes down through the tiles is.
//     The same for what is cast in the slab or lies in the wall under plaster.
//   · "Hidden parts" in the bar of the 3D view shows all of it: the tiles become
//     clear, the slab is there over them, and a conduit in the slab or in a wall
//     lies in its open chase.
//   · A cable lies in the conduit, the tray or the trunking it runs along, in
//     every system: on its line, and out of it at a box where it leaves on the
//     way. A new cable goes into it by itself; in an old drawing the 3D view
//     shows it so and one button writes it into the drawing.
//   · Each system has its way of being installed (dwHdWays): in what, where, and
//     how it comes down to its devices. New cables follow it.
//
//  Data: a run or a cable has lv: where it goes ("" at the ceiling, "vw" under a
//  false ceiling in view, "sl" in the slab and the walls, "uf", "wl") and dn: "in"
//  when it comes down in the wall, under the plaster. The drawing has iw: {system:
//  {cd: "pvc|25", lv, dn}}. A cable has nt: the runs it was taken out of by hand.
//
//  Read by 133 (the way of a line), 85 and 73 (what a tray hangs from). Wraps
//  dw3MepTrays, dw3RtConduit, dw3RtCables, dw3GpNoz, dw3hRoofs, dvRoomsUp and dvBarMore.
// ═══════════════════════════════════════════════════════════════════════════
// void: less room than this over a false ceiling is none · in: a line ends so deep in the tiles · wall: how far into a wall a room counts · clear: how clear the tiles become · beside, ang: a cable so near a run, and so much along it, runs along it
const DW_HD = {void:0.12, in:0.01, wall:0.35, clear:0.26, beside:0.35, ang:0.21};

// ── Over a room ─────────────────────────────────────────────────────────────
// h: the false ceiling, e: the underside of the slab over it (m). e is 0 where the drawing leaves no room between the two
function dwHdRoom(d, r){
  let R = null; try{ R = typeof dwhRoof === "function" ? dwhRoof(d, r) : null; }catch(e){ R = null; }
  const h = R ? R.ch : Number(r && r.h) > 0 ? Number(r.h) : 3, sf = d && d.bld && d.bld.id && typeof dwBldHt === "function" ? dwBldHt(d) - dwBldSlab(d) : 0; let e = R ? R.eh : 0; if(sf > 0 && (e > sf || e - h < DW_HD.void)) e = sf; return {h, e:e - h >= DW_HD.void ? e : 0};
}
const dwHdCl = r => !!(r && r.cl && DW_CEIL_TY[r.cl]);
// What a run at height z hangs from: over a false ceiling that is the slab
function dwHdTop(d, x, y, z){ const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, x, y) : null; if(dwHdCl(r)){ const q = dwHdRoom(d, r); return z > q.h ? q.e || q.h + 0.3 : q.h; } return dw3pCeil(d, x, y); }
// 0: hidden parts are left out · 1: they are shown, in open chases · 2: they are there, in their true place (a file for other programs)
function dwHdOn(S){ const h = S && S.opt && S.opt.hid; return !h ? 0 : h === 2 ? 2 : 1; }

// ── Over the tiles or under them ────────────────────────────────────────────
// The floor as squares of 5 cm or more: how high the false ceiling is over each, 0 where there is none. The walls beside such a room count with it, but for what stands on their other side
function dwHdMap(d, X, Y){
  if(!d || !(d.rooms || []).some(dwHdCl) || typeof dwRoomInfo !== "function") return null; const xy = p => { const o = []; for(let i = 0; i + 1 < p.length; i += 2) o.push(X(p[i]), Y(p[i + 1])); return o; }, R = [];
  dwRoomInfo(d).forEach(q => { if(q.poly && !q.dup) R.push({P:[q.poly].concat(q.holes || []).map(xy), z:dwHdCl(q.r) && !(typeof ceT === "function" && ceT(d, q.r)) ? dwHdRoom(d, q.r).h : -1, a:q.area}); }); const C = R.filter(r => r.z > 0); if(!C.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, lo = Infinity; C.forEach(r => { lo = Math.min(lo, r.z); for(let i = 0; i < r.P[0].length; i += 2){ x0 = Math.min(x0, r.P[0][i]); x1 = Math.max(x1, r.P[0][i]); y0 = Math.min(y0, r.P[0][i + 1]); y1 = Math.max(y1, r.P[0][i + 1]); } }); x0 -= 0.5; y0 -= 0.5; x1 += 0.5; y1 += 0.5;
  const s = Math.max(0.05, Math.max(x1 - x0, y1 - y0) / 1500), w = Math.ceil((x1 - x0) / s), h = Math.ceil((y1 - y0) / s), G = new Float32Array(w * h), W4 = [1, -1, w, -w];
  const fill = (P, v) => { let a = Infinity, b = -Infinity; P[0].forEach((q, i) => { if(i % 2){ a = Math.min(a, q); b = Math.max(b, q); } }); for(let j = Math.max(0, Math.floor((a - y0) / s)); j <= Math.min(h - 1, Math.ceil((b - y0) / s)); j++){ const y = y0 + (j + 0.5) * s, c = []; P.forEach(p => { for(let i = 0, n = p.length, k = n - 2; i < n; k = i, i += 2) if((p[i + 1] > y) !== (p[k + 1] > y)) c.push(p[i] + (y - p[i + 1]) / (p[k + 1] - p[i + 1]) * (p[k] - p[i])); }); c.sort((m, n) => m - n); for(let i = 0; i + 1 < c.length; i += 2) for(let k = Math.max(0, Math.ceil((c[i] - x0) / s - 0.5)), e = Math.min(w - 1, Math.floor((c[i + 1] - x0) / s - 0.5)); k <= e; k++) G[j * w + k] = v; } };
  if(typeof dwArchModel === "function"){ const M = dwArchModel(d); M.pieces.forEach(p => fill([xy(p.poly)], -2)); M.O.forEach(o => o.slice.forEach(p => fill([xy(p)], -2))); } R.sort((a, b) => b.a - a.a).forEach(r => fill(r.P, r.z));
  const inn = i => { const k = i % w; return k > 0 && k < w - 1 && i >= w && i < w * (h - 1); }, was = G.slice(); for(let i = 0; i < G.length; i++) if(was[i] === -2 && inn(i)){ if(W4.some(k => was[i + k] === -1)) G[i] = -1; else if(W4.some(k => was[i + k] === 0)) G[i] = 0; }      // the face of a wall on the side of another room, or outside, belongs to that side
  let F = []; for(let i = 0; i < G.length; i++) if(G[i] > 0) F.push(i); for(let n = Math.ceil(DW_HD.wall / s); n > 0 && F.length; n--){ const N = []; F.forEach(i => { if(inn(i)) W4.forEach(k => { if(G[i + k] === -2){ G[i + k] = G[i]; N.push(i + k); } }); }); F = N; }
  return {lo, s, x0, y0, x1, y1, at(x, y){ const i = Math.floor((x - x0) / s), j = Math.floor((y - y0) / s); if(i < 0 || j < 0 || i >= w || j >= h) return 0; const v = G[j * w + i]; return v > 0 ? v : 0; }};
}
// What of a shape is under the false ceilings, cut at the tiles: the shape itself when all of it is, null when nothing is. m: its place in the model
function dwHdGeo(g, m, M){
  const pos = g.attributes.position; if(!pos || !pos.count) return g; const e = m.elements, IN = DW_HD.in, n0 = pos.count, B = g.boundingBox || (g.computeBoundingBox(), g.boundingBox), at = (a, b, c) => [e[0] * a + e[4] * b + e[8] * c + e[12], e[1] * a + e[5] * b + e[9] * c + e[13], e[2] * a + e[6] * b + e[10] * c + e[14]];
  const q = [Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for(let i = 0; i < 8; i++){ const p = at(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z); q[0] = Math.min(q[0], p[0]); q[1] = Math.min(q[1], p[1]); q[2] = Math.max(q[2], p[0]); q[3] = Math.max(q[3], p[1]); q[4] = Math.max(q[4], p[2]); } if(q[4] <= M.lo + IN || q[0] > M.x1 || q[2] < M.x0 || q[1] > M.y1 || q[3] < M.y0) return g;
  const V = [], Z = [], A = Object.keys(g.attributes).map(k => { const a = g.attributes[k], n = a.itemSize; let r = a.array; if(a.isInterleavedBufferAttribute){ r = new Float32Array(a.count * n); for(let i = 0; i < a.count; i++) for(let c = 0; c < n; c++) r[i * n + c] = a.data.array[i * a.data.stride + a.offset + c]; } return {k, n, r, x:[], nz:a.normalized}; }), P = A.find(t => t.k === "position"), get = (t, i, c) => i < n0 ? t.r[i * t.n + c] : t.x[(i - n0) * t.n + c];
  for(let i = 0; i < n0; i++){ const p = at(P.r[i * 3], P.r[i * 3 + 1], P.r[i * 3 + 2]); V.push(p[0], p[1], p[2]); Z.push(M.at(p[0], p[1])); }
  const mid = (a, b, k) => { A.forEach(t => { for(let c = 0; c < t.n; c++) t.x.push(get(t, a, c) + (get(t, b, c) - get(t, a, c)) * k); }); const p = [0, 1, 2].map(c => V[a * 3 + c] + (V[b * 3 + c] - V[a * 3 + c]) * k); V.push(p[0], p[1], p[2]); Z.push(M.at(p[0], p[1])); return Z.length - 1; };
  const same = (a, b) => { if(Z[a] !== Z[b]) return false; const x = V[a * 3], y = V[a * 3 + 1], dx = V[b * 3] - x, dy = V[b * 3 + 1] - y, n = Math.ceil(Math.hypot(dx, dy) / 0.1); for(let i = 1; i < n; i++) if(M.at(x + dx * i / n, y + dy * i / n) !== Z[a]) return false; return true; }, len = (a, b) => (V[a * 3] - V[b * 3]) ** 2 + (V[a * 3 + 1] - V[b * 3 + 1]) ** 2;
  let cut = false; const rim = [], tri = (a, b, c, o, n) => {
    const za = V[a * 3 + 2], zb = V[b * 3 + 2], zc = V[c * 3 + 2]; if(Math.max(za, zb, zc) <= M.lo + IN) return o.push(a, b, c);
    if(n < 40 && !(same(a, b) && same(b, c) && same(c, a))){ const x = len(a, b), y = len(b, c), z = len(c, a), t = Math.max(x, y, z); if(t > 0.0016){ if(t === x){ const m = mid(a, b, 0.5); tri(a, m, c, o, n + 1); tri(m, b, c, o, n + 1); } else if(t === y){ const m = mid(b, c, 0.5); tri(a, b, m, o, n + 1); tri(a, m, c, o, n + 1); } else { const m = mid(c, a, 0.5); tri(a, b, m, o, n + 1); tri(m, b, c, o, n + 1); } return; } }      // it reaches from one room into another: halved until each part lies in one
    const L = M.at((V[a * 3] + V[b * 3] + V[c * 3]) / 3, (V[a * 3 + 1] + V[b * 3 + 1] + V[c * 3 + 1]) / 3); if(!(L > 0)) return o.push(a, b, c); const T = L + IN, I = [a, b, c], up = I.filter(i => V[i * 3 + 2] > T).length; if(!up) return o.push(a, b, c); cut = true; if(up === 3) return;
    const one = I.findIndex(i => (V[i * 3 + 2] > T) === (up === 1)), p = I[one], r = I[(one + 1) % 3], s = I[(one + 2) % 3], k = i => (T - V[p * 3 + 2]) / (V[i * 3 + 2] - V[p * 3 + 2]), m1 = mid(p, r, k(r)), m2 = mid(p, s, k(s)); if(up === 1) o.push(m1, r, s, m1, s, m2); else o.push(p, m1, m2); rim.push([m1, m2]);
  };
  const ix = g.index, cnt = ix ? ix.count : n0, all = [], gr = []; (g.groups.length ? g.groups : [{start:0, count:cnt, materialIndex:0}]).forEach(q => { const o = [], z = Math.min(cnt, q.start + q.count); for(let i = q.start; i + 2 < z; i += 3) tri(ix ? ix.getX(i) : i, ix ? ix.getX(i + 1) : i + 1, ix ? ix.getX(i + 2) : i + 2, o, 0); gr.push([all.length, 0, q.materialIndex]); for(let i = 0; i < o.length; i++) all.push(o[i]); if(rim.length){ _hdLid(rim.splice(0), V, A, Z, mid, all, m); } gr[gr.length - 1][1] = all.length - gr[gr.length - 1][0]; });
  if(!cut) return g; if(!all.length) return null; const to = new Int32Array(Z.length).fill(-1); let k = 0; all.forEach(i => { if(to[i] < 0) to[i] = k++; }); const N = new THREE.BufferGeometry();
  A.forEach(t => { const r = new t.r.constructor(k * t.n); for(let i = 0; i < to.length; i++) if(to[i] >= 0) for(let c = 0; c < t.n; c++) r[to[i] * t.n + c] = get(t, i, c); N.setAttribute(t.k, new THREE.BufferAttribute(r, t.n, t.nz)); }); N.setIndex(all.map(i => to[i])); if(g.groups.length) gr.forEach(q => q[1] && N.addGroup(q[0], q[1], q[2])); N.userData = g.userData; return N;
}
// The open end of a thin pipe that was cut at the tiles is closed: with the ceiling put off one looks into it from above
function _hdLid(rim, V, A, Z, mid, all, m){
  if(rim.length > 4000) return; const key = i => `${Math.round(V[i * 3] * 2000)},${Math.round(V[i * 3 + 1] * 2000)}`, G = new Map(), find = k => { while(G.get(k) !== k) k = G.get(k); return k; }; rim.forEach(([a, b]) => { const p = key(a), q = key(b); if(!G.has(p)) G.set(p, p); if(!G.has(q)) G.set(q, q); G.set(find(p), find(q)); });
  const C = new Map(); rim.forEach(s => { const k = find(key(s[0])); if(!C.has(k)) C.set(k, []); C.get(k).push(s); }); const e = m.elements, l = Math.hypot(e[8], e[9], e[10]) || 1, N = A.find(t => t.k === "normal"), up = N ? [e[2], e[6], e[10]].map(v => v / l) : null;
  C.forEach(L => {
    if(L.length < 3) return; let x = 0, y = 0; L.forEach(([a, b]) => { x += V[a * 3] + V[b * 3]; y += V[a * 3 + 1] + V[b * 3 + 1]; }); x /= 2 * L.length; y /= 2 * L.length; if(L.some(([a]) => Math.hypot(V[a * 3] - x, V[a * 3 + 1] - y) > 0.12)) return; const flat = i => { const n = mid(i, i, 0); if(N) for(let c = 0; c < 3; c++) N.x[N.x.length - 3 + c] = up[c]; return n; };
    const a0 = L[0][0], P = A.find(t => t.k === "position"), c = flat(a0), n = P.x.length / 3 - 1; for(let k = 0; k < 3; k++){ let s = 0; L.forEach(([a, b]) => { s += _hdAt(P, a, k) + _hdAt(P, b, k); }); P.x[n * 3 + k] = s / (2 * L.length); } V[c * 3] = x; V[c * 3 + 1] = y;
    L.forEach(([a, b]) => { const p = flat(a), q = flat(b), w = (V[p * 3] - x) * (V[q * 3 + 1] - y) - (V[p * 3 + 1] - y) * (V[q * 3] - x); if(w > 0) all.push(c, p, q); else all.push(c, q, p); });
  });
}
const _hdAt = (t, i, c) => { const n0 = t.r.length / t.n; return i < n0 ? t.r[i * t.n + c] : t.x[(i - n0) * t.n + c]; };
// The same for all that was put into the model from the n0th thing on
function dwHdCut(root, n0, M){
  const T = THREE, go = (o, E) => { o.updateMatrix(); const W = new T.Matrix4().multiplyMatrices(E, o.matrix), e = W.elements; let own = true;
    if(o.isMesh && !o.isInstancedMesh){ const g = dwHdGeo(o.geometry, W, M); if(!g){ if(!o.children.length) return true; o.geometry = new T.BufferGeometry(); own = false; } else if(g !== o.geometry) o.geometry = g; } else if(!o.isGroup && !o.children.length){ const l = M.at(e[12], e[13]); if(l > 0 && e[14] > l + DW_HD.in) return true; }
    if(o.children.length){ o.children.slice().forEach(c => { if(go(c, W)) o.remove(c); }); if(!o.children.length && (!o.isMesh || !own)) return true; } return false; };
  const I = new T.Matrix4(); root.children.slice(n0).forEach(o => { if(go(o, I)) root.remove(o); });
}
function _hdMapOf(S, root, X, Y){ if(!S.hdM || S.hdM.root !== root || S.hdM.d !== S.d) S.hdM = {root, d:S.d, M:dwHdMap(S.d, X, Y)}; return S.hdM.M; }
function _hdUnder(root, X, Y, f){
  const S = _dw3, n = root.children.length, r = f(); if(!S || dwHdOn(S)) return r; try{ const M = _hdMapOf(S, root, X, Y); if(M) dwHdCut(root, n, M); }catch(e){ console.warn("over the ceiling", e); } return r;
}
if(typeof dw3MepTrays === "function"){ const _hdTr0 = dw3MepTrays; dw3MepTrays = function(root, X, Y, mat){ return _hdUnder(root, X, Y, () => _hdTr0(root, X, Y, mat)); }; }
if(typeof dw3RtConduit === "function"){ const _hdCd0 = dw3RtConduit; dw3RtConduit = function(root, X, Y, mat, ceilOf){ if(_dw3) _dw3.ckC = null; return _hdUnder(root, X, Y, () => _hdCd0(root, X, Y, mat, ceilOf)); }; }
if(typeof dw3GpNoz === "function"){ const _hdNz0 = dw3GpNoz; dw3GpNoz = function(root, it, col, X, Y, mat, ceilOf){ return _hdUnder(root, X, Y, () => _hdNz0(root, it, col, X, Y, mat, ceilOf)); }; }
// The body of what is let into the ceiling, as a lamp, a loudspeaker or a fisheye camera: what stands over the tiles belongs to the hidden parts too. The same body is cut once
const _hdCan = new WeakMap();
const _hdIs = it => { const K = dwKind(it.k); return !!K && (DW3_CEIL.has(it.k) || /^(lt_|net_cp)/.test(it.k)); };
function dwHdCan(root, n0, M, z){
  const T = THREE, I = new T.Matrix4(), off = [], go = (o, E) => {
    o.updateMatrix(); const W = new T.Matrix4().multiplyMatrices(E, o.matrix), e = W.elements; if(o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.attributes.position){
      const g = o.geometry, k = [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[14] - z].map(v => Math.round(v * 2000)).join(), b = new T.Box3().copy(g.boundingBox || (g.computeBoundingBox(), g.boundingBox)).applyMatrix4(W), one = [[b.min.x, b.min.y], [b.max.x, b.min.y], [b.max.x, b.max.y], [b.min.x, b.max.y]].every(p => Math.abs(M.at(p[0], p[1]) - z) < 1e-4);
      if(b.max.z > z + DW_HD.in){ let C = _hdCan.get(g); if(!C) _hdCan.set(g, C = new Map()); let q = one ? C.get(k) : undefined; if(q === undefined){ q = dwHdGeo(g, W, M); if(one) C.set(k, q); } if(!q) off.push(o); else o.geometry = q; }
    } o.children.forEach(c => go(c, W)); };
  const L = root.children.slice(n0), b = new T.Box3(); L.forEach(o => b.expandByObject(o)); if(b.max.z > z + DW_HD.in && b.min.z < z - 0.002) L.forEach(o => go(o, I)); off.forEach(o => { if(o.children.length) o.geometry = new T.BufferGeometry(); else o.removeFromParent(); });      // what is wholly over the tiles was put there by a height of its own, and stays
}
if(typeof dwRlAt === "function"){ const _hdAt0 = dwRlAt; dwRlAt = window.dwRlAt = function(it, f){
  const S = _dw3, r = S && S.root; if(!r || !S.d || dwHdOn(S) || !_hdIs(it)) return _hdAt0(it, f); const n = r.children.length, v = _hdAt0(it, f); if(r.children.length === n) return v;
  try{ const u = dwUpm(S.d) || 1, X = x => (Number(x) - S.cx) / u, Y = y => (Number(y) - S.cy) / u, M = _hdMapOf(S, r, X, Y), z = M ? M.at(X(it.x), Y(it.y)) : 0; if(z > 0) dwHdCan(r, n, M, z); }catch(e){ console.warn("over the ceiling", it.k, e); } return v;
}; }
if(typeof dw3RtCables === "function"){
  const _hdCb0 = dw3RtCables; dw3RtCables = function(root, X, Y, mat, ceilOf){
    const S = _dw3, d = S && S.d; let L = null; if(d && !(S.opt && S.opt.cab === false)) try{ L = dwHdLay(d); }catch(e){ console.warn("cables in their runs", e); } const go = () => _hdUnder(root, X, Y, () => _hdCb0(root, X, Y, mat, ceilOf)); if(!L || !L.size) return go();
    const all = d.cables; d.cables = all.map(c => L.get(c) || c); try{ return go(); } finally { d.cables = all; }
  };
}

// ── The tiles become clear, the slab is there over them ─────────────────────
if(typeof dw3hRoofs === "function"){
  const _hdRf0 = dw3hRoofs; dw3hRoofs = function(root, X, Y, mat, d, cut, on){
    const n = root.children.length, r = _hdRf0(root, X, Y, mat, d, cut, on); if(!dwHdOn(_dw3) || dwHdOn(_dw3) === 2) return r;
    root.children.slice(n).forEach(o => { const m = o.material; if(!m || !/^Ceiling /.test(m.name || "")) return; m.transparent = true; m.opacity = DW_HD.clear; m.depthWrite = false; m.side = THREE.DoubleSide; m.userData = Object.assign({}, m.userData, {rl:{m:"matt"}}); o.castShadow = o.receiveShadow = false; o.renderOrder = 4; }); return r;
  };
}
if(typeof dvRoomsUp === "function"){
  const _hdUp0 = dvRoomsUp; dvRoomsUp = window.dvRoomsUp = function(S){
    _hdUp0(S); const V = S && S.R && dvS(S), W = S && S.walk, hd = dwHdOn(S); if(!V || !V.G || !W || !hd && !(typeof ceAnyOut === "function" && ceAnyOut(_dwWkFloor(S)))) return; const T = THREE, d = _dwWkFloor(S), X = _dwWkXf(S, d), hole = p => { const o = []; for(let i = 0; i + 1 < p.length; i += 2) o.push(new T.Vector2(X.X(p[i]), X.Y(p[i + 1]))); return o; };
    dwRoomInfo(d).forEach(q => { if(!q.poly || q.dup || !dwHdCl(q.r) || q.r.rf && q.r.rf !== "slab" || !hd && !ceT(d, q.r)) return; const s = dwHdRoom(d, q.r), sh = new T.Shape(hole(q.poly)); (q.holes || []).forEach(h => sh.holes.push(new T.Path(hole(h)))); const ow = !hd && typeof ceSoffit === "function" ? ceSoffit(q.r, 1) : null, sg = new T.ShapeGeometry(sh); if(ow){ (V.cs = V.cs || []).push(ow); if(V.real) dvLampMat(ow); const p = sg.attributes.position, v = sg.attributes.uv; for(let i = 0; i < p.count; i++) v.setXY(i, p.getX(i) / 2.4, p.getY(i) / 1.2); } const m = new T.Mesh(sg, ow || V.cm); if(ow) m.onBeforeRender = () => { ow.emissiveIntensity = V.cm ? V.cm.emissiveIntensity * 0.3 : 0; ow.envMapIntensity = V.cm ? V.cm.envMapIntensity : 1; }; m.position.z = W.z + (s.e || s.h + 0.3) - DW_CK.roof; m.castShadow = true; m.userData.ceil = 1; V.G.add(m); });
  };
}
// The open chase in the slab or in a wall round what lies in it: raw masonry, its two edges broken out. W: the line of a cable or a conduit (133), its middle on the face of the plaster
function dwHdChase(J, W, r){
  const k = "ch|#A2968A|Open chase", e = "ch|#7B7066|Edge of the chase", w = r + Math.max(0.012, r * 0.6), n = W.Q.length; for(let i = 1; i < n; i++){
    const s = W.K[i]; if(!_ckHid(s)) continue; const a = W.Q[i - 1], b = W.Q[i], t = _ckTo(a, b); if(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 0.02) continue; const u = s === "s" ? [0, 0, 1] : [s[0], s[1], s[2]]; if(!u[0] && !u[1] && !u[2]) continue; const v = _ckU(_ckX(t, u)), o = 0.0018, p = (q, x, h, l) => [0, 1, 2].map(c => q[c] + v[c] * x - u[c] * h + t[c] * l), a1 = i > 1 && _ckHid(W.K[i - 1]) ? -w : 0, b1 = i < n - 1 && _ckHid(W.K[i + 1]) ? w : 0;
    J.S.quad(k, p(a, -w, o, a1), p(a, w, o, a1), p(b, w, o, b1), p(b, -w, o, b1)); [-1, 1].forEach(g => J.S.quad(e, p(a, g * w, o * 1.3, a1), p(a, g * (w + 0.005), o * 1.3, a1), p(b, g * (w + 0.005), o * 1.3, b1), p(b, g * w, o * 1.3, b1)));
  }
}

// ── The switch ──────────────────────────────────────────────────────────────
const _hdIn = q => q && (q.lv === "sl" || q.dn === "in");
// What of a drawing can be hidden: {r: rooms with a false ceiling, f: raised floors, c: cables and runs in the slab or in walls, g: something lies in the ground (139)}
function dwHdAny(d){ return {r:(d.rooms || []).filter(dwHdCl).length, f:(d.zones || []).filter(z => z.t === "rf" && (z.pts || []).length >= 6).length, c:(d.cables || []).filter(_hdIn).length + (d.trays || []).filter(_hdIn).length, g:typeof _tnAny === "function" && _tnAny(d) ? 1 : 0}; }
// The same in words, for one drawing or the floors of a building; "" when nothing can be hidden
function dwHdWords(L){ const A = [].concat(L).filter(Boolean).map(dwHdAny); return [["r", "over false ceilings"], ["f", "under raised floors"], ["c", "in the slab and in walls"], ["g", "in the ground"]].filter(q => A.some(a => a[q[0]])).map(q => q[1]).join(", "); }
const _hdHas = S => (S.bl ? S.bl.F : [S.d]).some(d => { const a = dwHdAny(d); return (a.r || a.c) && ((d.cables || []).length || (d.trays || []).length) || a.f || a.g; });
// The cables and runs of the model that is shown of which a part is hidden, and where: {c, r, w: [words]}
function dwHdCount(S){
  if(dwHdOn(S)) return {c:0, r:0, w:[]}; const C = new Set(), R = new Set(), P0 = new Set(), d = S.d, M = S.hdM && S.hdM.M, into = q => { if(q.lv === "sl") P0.add("in the slab"); if(q.dn === "in") P0.add("in a wall"); return _hdIn(q); }, seen = v => { if(v) P0.add("over a false ceiling"); return v; }, over = P => M && P.some((p, i) => { if(!i) return false; const q = P[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.5)); for(let k = 0; k <= n; k++){ const l = M.at(q[0] + (p[0] - q[0]) * k / n, q[1] + (p[1] - q[1]) * k / n); if(l > 0 && q[2] + (p[2] - q[2]) * k / n > l + 0.02) return true; } return false; });
  (d.cables || []).forEach(c => { const a = into(c); if(seen(((S.ckP && S.ckP.get(c.id)) || []).some(over)) || a) C.add(c.id); }); (((S.ckC || {}).L) || []).forEach(q => { if(seen(over(q.Q))) R.add(q.id); }); const u = dwUpm(d) || 1, X = x => (x - S.cx) / u, Y = y => (y - S.cy) / u;
  (d.trays || []).forEach(t => { if(into(t)) R.add(t.id); else if(t.t !== "conduit" && M && !R.has(t.id)){ const z = dwTrayZ(t), P = []; for(let i = 0; i + 1 < (t.pts || []).length; i += 2) P.push([X(t.pts[i]), Y(t.pts[i + 1]), z]); if(seen(over(P))) R.add(t.id); } }); const G = S.tnA && S.tnA.src === d && S.tnA.M; if(G) G.lines.forEach(l => { if(l.c && !l.gr.length) return; (l.c ? C : R).add(l.o.id); P0.add("in the ground"); }); return {c:C.size, r:R.size, w:["over a false ceiling", "in the slab", "in a wall", "in the ground"].filter(v => P0.has(v))};
}
if(typeof dvBarMore === "function"){
  const _hdBar0 = dvBarMore; dvBarMore = window.dvBarMore = function(S, put, btn, tx){
    _hdBar0(S, put, btn, tx); if(!_hdHas(S)) return; const on = !!S.opt.hid, W = S.walk; put(W ? "view" : "show", btn(on, W && !S.bl ? "dwCwShow('hid')" : "dw3dOpt('hid')", "Hidden parts", {off:!!(W && W.mr)}));
  };
}
// Says once what is not seen, with a button that shows it
function _hdSay(S){
  const st = S && S.ov && S.ov.querySelector(".dw3-stage"); if(!st) return; const old = document.getElementById("hdSay"); if(old) old.remove(); if(S.bl || S.walk || dwHdOn(S)) return; const n = dwHdCount(S), w = (k, a) => k ? `${k} ${a}${k === 1 ? "" : "s"}` : ""; if(!n.c && !n.r) return;
  const e = document.createElement("div"); e.id = "hdSay"; e.className = "hd-say"; e.innerHTML = `<span>${[w(n.r, "run"), w(n.c, "cable")].filter(Boolean).join(" and ")} partly hidden: ${n.w.length > 1 ? n.w.slice(0, -1).join(", ") + " or " + n.w[n.w.length - 1] : n.w[0] || "in the building"}.</span><button type="button" onclick="dw3dOpt('hid')">Show</button><button type="button" class="hd-x" aria-label="Close" onclick="this.parentNode.remove()">\u2715</button>`; st.appendChild(e); clearTimeout(S.hdT); S.hdT = setTimeout(() => { if(e.parentNode) e.remove(); }, 12000);
}
const _hdOpen0 = window.dw3dOpen; if(typeof _hdOpen0 === "function"){ window.dw3dOpen = async function(bl){ const was = _dw3; await _hdOpen0(bl); if(_dw3 && _dw3 !== was && _dw3.root) try{ _hdSay(_dw3); }catch(e){ console.warn("hidden parts", e); } }; dw3dOpen = window.dw3dOpen; }
const _hdOpt0 = window.dw3dOpt; if(typeof _hdOpt0 === "function"){ window.dw3dOpt = function(k){ _hdOpt0(k); const S = _dw3; if(!S || !["hid", "cab", "dev"].includes(k)) return; try{ _hdSay(S); }catch(e){ console.warn("hidden parts", e); } }; dw3dOpt = window.dw3dOpt; }
if(typeof window.dwWalkOn === "function"){ const _hdWalk0 = window.dwWalkOn; window.dwWalkOn = function(){ const e = document.getElementById("hdSay"); if(e) e.remove(); return _hdWalk0.apply(this, arguments); }; }

// ════════════════════════════════════════════════════════════════════════════
//  EACH CABLE IN THE RUN IT GOES ALONG
// ════════════════════════════════════════════════════════════════════════════
// What a cable is for the runs: "pwr" | "fire" | "elv" (data and the other low current) | "er" (earth) | "" (one that lies in none: leak sensing, aerial fibre, the tape and the wire of a lightning protection)
function dwHdKind(c, sys){ const T = DW_CABLES[c.t] || {}; if(T.pipe || /^(leak|fadss|ecu|ldc)$/.test(c.t)) return ""; if(T.er) return "er"; if(T.pw || typeof DW_CB_PWR !== "undefined" && DW_CB_PWR[c.t]) return "pwr"; return T.fr || _scFire(sys) ? "fire" : "elv"; }
function dwHdSys(c, d, it){ if(!it) return dwCbSysOf(c, d); if(c.sys && DW_SYS[c.sys]) return c.sys; for(const id of [c.from, c.to]){ const a = it.get(id), K = a && dwKind(a.k); if(K && !K.rack && !K.pole) return K.sys; } return dwCbSysOf({t:c.t}, {items:[]}); }
// The cables and the runs of a drawing, read once: I: cable → {s: system, k: kind}, R: the runs with their legs in metres, in: run → the kinds that lie in it
function dwHdRead(d, runs){
  const u = dwUpm(d), it = new Map((d.items || []).map(i => [i.id, i])), I = new Map(), IN = new Map(), sys = c => dwHdSys(c, d, it);
  (d.cables || []).forEach(c => { const s = sys(c), k = dwHdKind(c, s); I.set(c, {s, k}); (c.tr || []).forEach(id => { if(!IN.has(id)) IN.set(id, new Set()); if(k) IN.get(id).add(k); }); });
  const R = !u ? [] : (runs || d.trays || []).filter(t => (t.pts || []).length >= 4).map(t => { const P = _dwTpPts(t.t === "conduit" && !(Number(t.z) < 0) && t.mat !== "hdpe" ? {pts:dwCkRun(d, t).P.flat()} : t, u); const w = t.t === "trench" ? dwTnHalf(t) : _dwTpW(t) / 2; return {t, w, lane:t.t === "conduit" || t.t === "trunk" ? 0 : Math.max(0, w - 0.03), G:_dwTpLegs(P), bur:Number(t.z) < 0 || t.t === "conduit" && t.mat === "hdpe", b:[Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))]}; }).filter(r => r.G.length); return {u, I, R, in:IN};
}
// Does a run take such a cable by itself? One of its own system does; one for a service takes what belongs to it. Fire cables keep to themselves (BS 5839-1), power goes among low current only with a divider
function dwHdTakes(t, q, X){
  if(!q || !q.k) return false; if(X.any || t.t === "trench") return true; const ts = DW_SYS[t.sys] ? t.sys : "", v = t.svc || "", k = q.k; if(ts) return ts === q.s || _scFire(ts) && _scFire(q.s); if(k === "er") return false; if(v === "fire") return k === "fire"; if(v === "pwr") return k === "pwr"; if(v === "elv" || v === "data") return k === "elv"; if(v === "mix" || t.div) return k !== "fire"; const I = X.in.get(t.id); return !I || !I.size || I.size === 1 && I.has(k);      // nothing is said of it: as what lies in it already
}
function dwHdTakesC(t, c, d){ const X = _hdX(d, c); return dwHdTakes(t, X.I.get(c), X); }
// The way of a cable along its runs: {P: its points (m), tr: the ids of the runs, m: metres in them}, null when it goes along none.
// A leg beside a run is moved onto the line of the run; two that follow each other meet at its corner; what leaves the run leaves it square. In a tray it keeps the lane it was drawn in, brought within its sides; in a conduit and a trunking it is on the middle line.
// own: only the runs it is in already; a set of ids: those and these
function dwHdWay(c, d, X, own){
  const u = X.u, pts = c.pts || [], q = X.I.get(c) || (s => ({s, k:dwHdKind(c, s)}))(dwHdSys(c, d)), T = DW_CABLES[c.t] || {}; if(!u || pts.length < 4 || c.cv || T.pipe || !X.R.length) return null; const mine = new Set(c.tr || []), no = new Set(c.nt || []), bur = Number(c.z) < 0 || !!(c.cd && c.cd.m === "hdpe"), typed = c.z != null && c.z !== "" && Number(c.z) > 0, P0 = [];
  for(let i = 0; i < pts.length; i += 2){ const x = pts[i] / u, y = pts[i + 1] / u, l = P0[P0.length - 1]; if(!l || Math.hypot(x - l[0], y - l[1]) > 1e-3) P0.push([x, y]); } if(P0.length < 2) return null; let all = 0; const b = [Infinity, Infinity, -Infinity, -Infinity]; P0.forEach((p, i) => { if(i) all += Math.hypot(p[0] - P0[i - 1][0], p[1] - P0[i - 1][1]); b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); });
  const R = X.R.filter(r => r.b[0] < b[2] + 1 && r.b[2] > b[0] - 1 && r.b[1] < b[3] + 1 && r.b[3] > b[1] - 1 && (mine.has(r.t.id) || (!own || own.has && own.has(r.t.id)) && !c.fl && !no.has(r.t.id) && (r.bur === bur || r.bur && !typed) && !(c.lv === "uf" && r.t.lv !== "uf") && !(typed && !r.bur && Math.abs(Number(c.z) - dwTrayZ(r.t)) > 0.3) && dwHdTakes(r.t, q, X))); if(!R.length) return null;
  // beside which runs each leg goes, from where to where (t0, t1: along the leg)
  const S = []; for(let i = 1; i < P0.length; i++){
    const A = P0[i - 1], B = P0[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, H = []; S.push({A, B, L, ux, uy, H});
    R.forEach(r => r.G.forEach(g => {
      const dt = ux * g.ux + uy * g.uy; if(Math.abs(ux * g.uy - uy * g.ux) > DW_HD.ang) return; const s0 = (A[0] - g.a[0]) * g.ux + (A[1] - g.a[1]) * g.uy, s1 = s0 + L * dt, a = Math.max(0, Math.min(s0, s1)), z = Math.min(g.L, Math.max(s0, s1)); if(z - a < 0.05) return;
      const O = [a, z].map(s => { const f = (s - s0) / dt; return (A[1] + uy * f - g.a[1]) * g.ux - (A[0] + ux * f - g.a[0]) * g.uy; }), off = Math.max(Math.abs(O[0]), Math.abs(O[1])), k = r.lane ? Math.max(-r.lane, Math.min(r.lane, (O[0] + O[1]) / 2)) : 0; if(off > r.w + (mine.has(r.t.id) ? 0.6 : DW_HD.beside)) return; const f0 = (a - s0) / dt, f1 = (z - s0) / dt; if(r.bur && !bur && dwRoomOfPt(d, (A[0] + ux * (f0 + f1) / 2) * u, (A[1] + uy * (f0 + f1) / 2) * u)) return;      // inside a building it is over the floor
      H.push({r, g:k ? Object.assign({}, g, {a:[g.a[0] - g.uy * k, g.a[1] + g.ux * k]}) : g, t0:Math.max(0, Math.min(f0, f1)), t1:Math.min(L, Math.max(f0, f1)), off});
    }));
  }
  const M = new Map(); S.forEach(s => s.H.forEach(h => M.set(h.r, (M.get(h.r) || 0) + h.t1 - h.t0))); const ok = r => (M.get(r) || 0) >= (mine.has(r.t.id) ? 0.05 : Math.min(1, Math.max(0.5, all * 0.25)));
  // each leg in pieces, one for a run; of two runs side by side the one it is in already, else the nearer
  const Q = []; S.forEach((s, si) => {
    const F = [], rank = h => (mine.has(h.r.t.id) ? 0 : 1) + (h.r.t.t === "trench" ? 2 : 0); s.H.filter(h => ok(h.r)).sort((a, b) => rank(a) - rank(b) || a.off - a.r.w - (b.off - b.r.w)).forEach(h => { let L = [[h.t0, h.t1]]; F.forEach(q => { L = L.flatMap(([a, b]) => q.t1 <= a || q.t0 >= b ? [[a, b]] : [[a, q.t0], [q.t1, b]]); }); L.forEach(([a, b]) => { if(b - a >= Math.min(0.3, s.L * 0.5)) F.push({r:h.r, g:h.g, t0:a, t1:b}); }); });
    if(F.length) F.sort((a, b) => a.t0 - b.t0).forEach(h => Q.push({s, si, h})); else Q.push({s, si});
  }); if(!Q.some(q => q.h)) return null;
  const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), on = (g, p) => { const t = (p[0] - g.a[0]) * g.ux + (p[1] - g.a[1]) * g.uy; return [g.a[0] + g.ux * t, g.a[1] + g.uy * t]; }, meet = (a, b) => { const m = a.ux * b.uy - a.uy * b.ux; if(Math.abs(m) < 0.25) return null; const t = ((b.p[0] - a.p[0]) * b.uy - (b.p[1] - a.p[1]) * b.ux) / m; return [a.p[0] + a.ux * t, a.p[1] + a.uy * t]; };
  // one line for each piece: a, b: where it began and ended on the drawing, A, B: the same on its line
  const L = Q.map((q, i) => { const s = q.s, g = q.h && q.h.g; if(!g) return {p:s.A, ux:s.ux, uy:s.uy, a:s.A, b:s.B, A:s.A, B:s.B}; const v = Q[i - 1], w = Q[i + 1], at = t => [s.A[0] + s.ux * t, s.A[1] + s.uy * t], a = at(v && v.si === q.si ? (v.h.t1 + q.h.t0) / 2 : 0), b = at(w && w.si === q.si ? (q.h.t1 + w.h.t0) / 2 : s.L); return {g, p:g.a, ux:g.ux, uy:g.uy, a, b, A:on(g, a), B:on(g, b)}; });
  const out = [P0[0]], put = p => { if(far(out[out.length - 1], p) > 0.004) out.push([p[0], p[1]]); }; if(L[0].g) put(L[0].A);
  L.forEach((l, i) => {
    const n = L[i + 1]; if(!n){ put(l.B); if(l.g) put(P0[P0.length - 1]); return; } let x = null; const k = Math.abs(l.ux * n.uy - l.uy * n.ux);
    if(l.g && n.g){ x = meet(l, n); if(x && Math.max(far(x, l.B), far(x, n.A)) > 0.9) x = null; }
    else if(!l.g && !n.g) x = n.A;
    else if(k > DW_HD.ang){      // off its run, or onto it: square to where the slanted leg goes
      const r = l.g ? l : n, o = l.g ? n : l, z = l.g ? o.b : o.a, f = on(r.g, z), t = (f[0] - r.g.a[0]) * r.g.ux + (f[1] - r.g.a[1]) * r.g.uy; x = k > 0.98 || t < -0.4 || t > r.g.L + 0.4 || far(f, z) < 0.05 ? meet(l, n) : f; if(x && far(x, l.g ? l.B : n.A) > far(o.a, o.b) + 0.9) x = null; if(x && l.g){ n.a = n.A = x; }
    }
    put(x || l.B); if(!x) put(n.A);
  });
  for(let i = out.length - 2; i > 0; i--){ const a = out[i - 1], b = out[i], e = out[i + 1], v = far(a, b), w = far(b, e); if(((b[0] - a[0]) * (e[0] - b[0]) + (b[1] - a[1]) * (e[1] - b[1])) / (v * w) > 0.99995) out.splice(i, 1); }      // a point in a straight line
  let m = 0; const by = new Map(); Q.forEach(q => { if(!q.h) return; const l = q.h.t1 - q.h.t0, t = q.h.r.t; m += l; by.set(t, (by.get(t) || 0) + l); }); return out.length > 1 ? {P:out, tr:[...by.keys()].map(t => t.id), m, all, by} : null;
}
// What takes a cable on from its conduits to its devices when it has no conduit of its own: the same conduit, the smallest of them that holds it. W: its way along its runs.
// null: most of its way is in none, or it was said that it has none: for this cable (c.nc) or for its system
function dwHdTail(c, d, W){
  const T = DW_CABLES[c.t] || {}, iw = (d.iw || {})[W && dwCbSysOf(c, d)]; if(!W || c.cd || c.nc || T.pipe || T.er || dwHdGr(c) || iw && !iw.cd) return null; const R = [...W.by], C = R.filter(([t]) => t.t === "conduit"), size = t => Number(t.w) || DW_TRAY.conduit.dw;
  if(!C.length || R.some(([t]) => t.t === "trench" || Number(t.z) < 0 || t.mat === "hdpe") || W.all - W.m > 3 && C.reduce((s, q) => s + q[1], 0) < W.all / 2) return null;
  const L = C.map(q => q[0]).sort((a, b) => size(a) - size(b)), t = L.find(t => !dwCdFill(c, size(t)).over) || L[L.length - 1]; return {m:DW_RT_CMAT[t.mat] ? t.mat : "pvc", w:size(t)};
}
// Those that are in their conduits and go on without one: [[cable, the conduit, metres]]
function dwHdTails(d, X){ if(!dwUpm(d) || !(d.trays || []).some(t => t.t === "conduit")) return []; X = X || dwHdRead(d); return (d.cables || []).map(c => { const W = (c.tr || []).length && !c.cd ? dwHdWay(c, d, X) : null, q = W && W.tr.every(id => c.tr.includes(id)) ? dwHdTail(c, d, W) : null, m = q ? dwScOwnM(c, d) : 0; return m > 0.05 ? [c, q, m] : null; }).filter(Boolean); }
// The cables of a drawing as they lie in their runs, for the 3D view: cable → the same cable on the line of its runs, and in them
function dwHdLay(d){
  const out = new Map(); if(!dwUpm(d) || !(d.trays || []).length || !(d.cables || []).length) return out; const X = dwHdRead(d), u = X.u;
  d.cables.forEach(c => { const W = dwHdWay(c, d, X); if(!W) return; const q = dwHdTail(c, d, W), tr = [...new Set((c.tr || []).concat(W.tr))], p = W.P.flatMap(q => [q[0] * u, q[1] * u]), same = !q && tr.length === (c.tr || []).length && p.length === c.pts.length && p.every((v, i) => Math.abs(v - c.pts[i]) < 0.002 * u); if(!same) out.set(c, Object.assign({}, c, {pts:p, tr, hd:W}, q ? {cd:{m:q.m, w:q.w}, hdT:1} : {})); });
  const G = new Map(), lane = (id, run) => { if(!id) return 0; let g = G.get(id); if(!g) G.set(id, g = []); const i = g.indexOf(run); return i < 0 ? g.push(run) - 1 : i; }; out.forEach(c => { if(c.hdT) c.hdL = Math.max(lane(c.from, c.hd.tr[0]), lane(c.to, c.hd.tr[c.hd.tr.length - 1])); }); return out;      // hdL: the cables of one conduit go on together to a panel, those of two beside each other
}

// ════════════════════════════════════════════════════════════════════════════
//  IN THE DRAWING: INTO THE RUNS, AND AS THE SYSTEM IS INSTALLED
// ════════════════════════════════════════════════════════════════════════════
// Puts a cable on the line of the runs it goes along and into them; answers those that are new to it. Its two ends stay where they are
function dwHdJoin(c, d, X, own){
  if(!c || c.fl || c.cv) return []; const W = dwHdWay(c, d, X, own); if(!W) return []; const was = c.tr || [], add = W.tr.filter(id => !was.includes(id)), u = X.u, n = c.pts.length, p = W.P.flatMap(q => [dwRound(q[0] * u, 4), dwRound(q[1] * u, 4)]), m = p.length;
  p[0] = c.pts[0]; p[1] = c.pts[1]; p[m - 2] = c.pts[n - 2]; p[m - 1] = c.pts[n - 1]; c.pts = p; if(add.length) c.tr = was.concat(add); return add;
}
const _hdTags = (d, L) => { const a = L.map(id => ((d.trays || []).find(t => t.id === id) || {}).tag || "").filter(Boolean); return a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0] || "a run"; };
// The cables that go along a run without being in it: [[cable, the runs]]
function dwHdLoose(d, X){ if(!dwUpm(d) || !(d.trays || []).length) return []; X = X || dwHdRead(d); return (d.cables || []).map(c => { const m = c.fl ? [] : dwHdMiss(c, d, X); return m.length ? [c, m] : null; }).filter(Boolean); }
function dwHdMiss(c, d, X){ const W = dwHdWay(c, d, X); return W ? W.tr.filter(id => !(c.tr || []).includes(id)) : []; }

// How a system is installed: {cd: "pvc|25" or "": the conduit of its cables, lv: where they go, dn: "in" when they come down in the wall, set: it was stated for this drawing}.
// Stated in the panel of the ways (d.iw); else as its last cable lies; else its usual conduit at the ceiling. Data in a data centre lies in trays, an earth conductor in no conduit
function dwHdUse(sys, t){ const k = t ? dwHdKind({t}, sys) : "x"; if(!k || k === "er" || sys === "ern" || sys === "dc" && k !== "pwr") return ""; const q = dwScCond(sys)[0]; return q ? q[0] + "|" + q[1] : ""; }
function dwHdDesign(d, sys, t){
  const g = w => { if(!w.lv && /^hdpe/.test(w.cd)) w.lv = "gr"; return w; }, w = (d.iw || {})[sys]; if(w) return g({cd:w.cd || "", lv:w.lv || "", dn:w.dn || "", set:true}); const L = d.cables || []; for(let i = L.length - 1; i >= 0; i--){ const c = L[i]; if((DW_CABLES[c.t] || {}).pipe || dwHdGr(c) || dwCbSysOf(c, d) !== sys) continue; return {cd:c.cd ? `${c.cd.m}|${Number(c.cd.w) || 20}` : "", lv:c.lv === "uf" ? "" : c.lv || "", dn:c.dn || "", set:false}; }
  return g({cd:dwHdUse(sys, t), lv:"", dn:"", set:false});
}
// In the ground ("gr" in the lists, never in the drawing): a height below 0, or a duct of its own for the ground and no height. One such cable does not make the next one of its system go there
function dwHdGr(c){ return !!c && !(DW_CABLES[c.t] || {}).pipe && (Number(c.z) < 0 || !!c.cd && c.cd.m === "hdpe" && !(Number(c.z) > 0)); }
// The duct a cable gets there: the one its system has for the ground, larger when the cable needs it; none for what is armoured and for an earth conductor
function dwHdDuct(sys, c){
  const T = c && DW_CABLES[c.t] || {}; if(T.sw || T.er || ((c || {}).fb || {}).con === "arm" || (T.fib || {}).con === "arm" || /SWA|armour|direct burial/i.test(T.lb || "")) return ""; const q = dwScCond(sys).find(q => q[0] === "hdpe"), S = [50, 63, 110], w = q ? q[1] : 50;
  return "hdpe|" + (c ? [w].concat(S.filter(v => v > w)).find(v => !dwCdFill(c, v).over) || 110 : w);
}
// The conduit of a system where it is not in the ground
function _hdDry(sys, t){ const u = dwHdUse(sys, t || "x"); if(!/^hdpe/.test(u)) return u; const q = dwScCond(sys).find(q => q[0] !== "hdpe"); return q ? q[0] + "|" + q[1] : "pvc|25"; }
// Where the next cable goes: "lv|dn", as chosen on the tool bar, else as the system is installed
function dwHdAtOf(sys, d){ const E = _dwE, q = (E && E.cbAt || {})[sys]; if(q != null) return q; if(/^hdpe/.test((E && E.cbIn || {})[sys] || "")) return "gr|"; const w = dwHdDesign(d, sys); return `${w.lv}|${w.lv === "sl" ? "" : w.dn}`; }
const _hdLids = d => (d.rooms || []).some(r => dwHdCl(r) && dwHdRoom(d, r).e);
const _hdRf = d => (d.zones || []).some(z => z.t === "rf" && (z.pts || []).length >= 6);
function dwHdAtL(d, cur, short){
  const v = _hdLids(d), a = short ? (v ? "Over the ceiling" : "At the ceiling") : v ? "Over the false ceiling" : "At the ceiling", L = [["|", short ? a : a + ", down on the walls"], ["|in", short ? a + ", in walls" : a + ", down in the walls"]]; if(v || /^vw/.test(cur)) L.push(["vw|", short ? "In view" : "In view under the false ceiling"]); L.push(["sl|", short ? "In slab and walls" : "In the slab and in the walls"]); if(_hdRf(d) || /^uf/.test(cur)) L.push(["uf|", short ? "Under the floor" : "Under the raised floor"]);
  if(short || /^gr/.test(cur)) L.push(["gr|", "In the ground"]); if(cur && !L.some(q => q[0] === cur)) L.push([cur, cur === "gr|in" ? "In the ground, up in the walls" : cur === "uf|in" ? "Under the floor, up in the walls" : "In view, down in the walls"]); return L;
}
const dwHdAts = (d, cur, short) => dwHdAtL(d, cur, short).map(([k, lb]) => `<option value="${k}" ${k === (cur || "|") ? "selected" : ""}>${_dwEsc(lb)}</option>`).join("");
function _hdPut(c, d, at){ const [lv, dn] = String(at || "|").split("|"), gr = dwHdGr(c), sys = dwCbSysOf(c, d); if(lv === "gr"){ delete c.lv; if(!(Number(c.z) < 0)) c.z = -0.6; if(!c.cd && !gr && !(c.tr || []).some(id => (d.trays || []).some(t => t.id === id && t.t === "conduit"))) dwScPut(c, dwHdDuct(sys, c)); } else { if(gr){ if(c.cd && c.cd.m === "hdpe") dwScPut(c, dwHdKind(c, sys) ? _hdDry(sys, c.t) : ""); if(Number(c.z) < 0) delete c.z; } if(lv) c.lv = lv; else delete c.lv; } if(dn === "in" && lv !== "sl") c.dn = "in"; else delete c.dn; if(lv === "sl"){ if(Number(c.z) > 0) delete c.z; if(!c.cd && !(c.tr || []).some(id => (d.trays || []).some(t => t.id === id && t.t === "conduit"))){ const u = dwHdUse(sys, c.t); if(u) dwScPut(c, _hdDry(sys, c.t)); } } }      // nothing is cast in the slab without its conduit

// ── A new cable, a new run ──────────────────────────────────────────────────
let _hdOff = false;      // while a new cable is made it is in no run yet: that is no warning
const _hdNew0 = dwCbOnNew; dwCbOnNew = function(c, d){
  const E = _dwE; let say = ""; _hdOff = true; try{ say = _hdNew0(c, d); } finally { _hdOff = false; } if(!E || !E.tmp || E.tmp.kind !== "cable" || !dwUpm(d)) return say; let more = ""; try{
    if((DW_CABLES[c.t] || {}).pipe){ if(!c.lv && dwHdPipeOver(c, d)){ c.lv = "ov"; more = " It runs over the false ceiling."; } return say + more; } if(c.cv || c.fl) return say;
    if(!c.lv){ const at = dwHdAtOf(E.cbSys, d); if(at !== "|") _hdPut(c, d, at); } if(c.cd && !dwHdKind(c, E.cbSys)) delete c.cd;
    const add = dwHdJoin(c, d, dwHdRead(d)); if(add.length) more = ` It runs in ${_hdTags(d, add)}.`; else if(c.cd) more = ` In ${dwCdSh(c.cd)}${dwHdGr(c) ? ", in the ground" : c.lv === "sl" ? ", in the slab and in the walls" : c.dn === "in" ? ", down in the walls" : ""}.`; else if(dwHdGr(c)) more = " In the ground.";
  }catch(e){ console.warn("into the runs", e); } return say + more;
};
// The cables along a new run go into it. One that is for no service takes the kind there is most of along it: power, low current and fire do not share a run
function dwHdJoinRun(t, d, any){
  const X = dwHdRead(d), own = new Set([t.id]), out = {L:[], no:{}}; X.any = any; let L = (d.cables || []).filter(c => { if(c.fl || (c.tr || []).includes(t.id)) return false; const W = dwHdWay(c, d, X, own); return W && W.tr.includes(t.id); });
  if(!any && t.t !== "trench" && !t.sys && !t.svc && !t.div && !(X.in.get(t.id) || new Set()).size){ const n = {}; L.forEach(c => { const k = X.I.get(c).k; n[k] = (n[k] || 0) + 1; }); const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; L = L.filter(c => { const q = X.I.get(c).k; if(q !== k) out.no[q] = (out.no[q] || 0) + 1; return q === k; }); }
  L.forEach(c => { if(dwHdJoin(c, d, X, own).length) out.L.push(c); }); return out;
}
// The size that holds what is in a run, 0: it does already, or none does
function dwHdSizeOf(t, d){ if(!dwMepTrayFill(t, d).over) return 0; const T = DW_TRAY[t.t], w = Number(t.w) || T.dw; return (t.t === "conduit" ? dwMepDias(t.mat) : T.D || T.W).find(v => v > w && !dwMepTrayFill(Object.assign({}, t, {w:v}), d).over) || 0; }
window.dwHdSize = function(id, w){ const E = _dwE, t = E && E.canEdit && (E.d.trays || []).find(x => x.id === id); if(!t) return; dwEdBegin(); t.w = Number(w) || t.w; dwEdChanged(); if(E.sel) dwEdPanel(); if(E.mode === "tray") dwTpSay(t); else toast(`${t.tag || "Run"}: ${dwMepTraySize(t)} mm`); };
const _hdKinds = {pwr:"power", elv:"low current", fire:"fire", er:"earth"};
if(typeof dwMepNewTray === "function"){
  const _hdTray0 = dwMepNewTray; dwMepNewTray = function(pts){
    const E = _dwE, d = E.d, n = (d.trays || []).length, r = _hdTray0(pts), t = (d.trays || [])[n]; if(!t || d.trays.length !== n + 1 || !dwUpm(d) || t.t === "trench") return r; try{
      if(t.t === "conduit" && t.sys && !t.lv && dwHdDesign(d, t.sys).dn === "in") t.dn = "in"; const J = dwHdJoinRun(t, d), q = J.L.length, no = Object.keys(J.no); if(!q && !no.length) return r; dwEdChanged();
      const F = dwMepTrayFill(t, d), w = dwHdSizeOf(t, d); dwTpSay(t, null, `${q} cable${q === 1 ? "" : "s"} along it ${q === 1 ? "is" : "are"} in it now${F.over ? `, ${Math.round(F.pct)}% full, the limit is ${F.lim}%` : ""}. ${no.length ? `${no.map(k => `${J.no[k]} ${_hdKinds[k] || ""}`).join(" and ")} cable${no.length === 1 && J.no[no[0]] === 1 ? " stays" : "s stay"} out. ` : ""}`, w ? `<button type="button" class="pri" onclick="dwHdSize(${jsArg(t.id)},${w})">Make it ${t.t === "conduit" ? "\u00D8" : ""}${w} mm</button>` : "");
    }catch(e){ console.warn("into the new run", e); } return r;
  };
}
// "Put the cables along it in", "Find the runs along its route" and the menu: asked for one run or one cable it takes every kind, asked for all it goes by what the runs are for
function dwHdAuto(only){
  const E = _dwE, d = E.d; dwEdBegin(); const S = new Set(), X = dwHdRead(d); X.any = !!only; const T = only && only.trays ? new Set(only.trays) : null, C = only && only.cables ? new Set(only.cables) : null; let out = 0, more = 0;
  (d.cables || []).forEach(c => { if(C && !C.has(c.id) || c.fl || c.cv) return; const no = c.nt; if(no && only){ const k = T ? no.filter(id => !T.has(id)) : []; if(k.length) c.nt = k; else delete c.nt; } if(dwHdJoin(c, d, X, T).length){ S.add(c.id); const q = dwHdTail(c, d, dwHdWay(c, d, X)); const m = q ? dwScOwnM(c, d) : 0; if(m > 0.05){ dwScPut(c, `${q.m}|${q.w}`); more += m; } } else if(no) c.nt = no; });
  (d.cables || []).filter(c => (c.fl || c.cv) && (!C || C.has(c.id))).forEach(c => { if(dwMepAutoTray(Object.assign({}, d, {cables:[c]}), only)) S.add(c.id); }); if(!only) out = (() => { X.any = true; const L = dwHdLoose(d, X).length; X.any = false; return L; })();
  if(!S.size){ E.undo.pop(); return toast(out ? `${out} cable${out === 1 ? " goes" : "s go"} along runs that are for another service` : "No cable runs along a tray it is not already in"); } dwEdChanged(); dwEdPanel(); saveToast(`${S.size} cable${S.size === 1 ? "" : "s"} put in containment \u2713${more > 0.05 ? `, and in ${dwFmtLen(more)} m more of conduit to ${S.size === 1 ? "its" : "their"} devices` : ""}${out ? `, ${out} left out: the run is for another service` : ""}`);
}

// ── The panel of a cable ────────────────────────────────────────────────────
// Its level (51 shows these fields)
function dwHdLvOpts(c, d){
  const pipe = !!(DW_CABLES[c.t] || {}).pipe, u = dwUpm(d), v = u && c.lv !== "ov" && c.lv !== "vw" ? _dwTpLids(c, d).ch > 0 : !!c.lv, L = pipe ? [["", v ? "Under the false ceiling, in view" : "At the ceiling"]] : [["", v ? "Over the false ceiling" : "At the ceiling"]];
  if(pipe && v) L.push(["ov", "Over the false ceiling"]); if(!pipe && v) L.push(["vw", "Under the false ceiling, in view"]); if(!pipe) L.push(["sl", "In the slab"]); L.push(["uf", "Under the raised floor"]); if(!pipe) L.push(["gr", "In the ground"]); return L;
}
function dwHdLvNote(c, d){
  const pipe = !!(DW_CABLES[c.t] || {}).pipe, L = _dwTpLids(c, d), z = Number(c.z), N = [], cd = (c.tr || []).map(id => (d.trays || []).find(t => t.id === id)).find(t => t && t.t === "conduit");
  if(pipe){ if(L.ch) N.push(c.lv === "ov" ? `Hung from the slab, over the false ceiling of ${dwRound(L.ch, 2)} m: hidden in 3D until Hidden parts is on.` : c.lv === "uf" ? "" : "It hangs in view, under the false ceiling."); }
  else if(dwHdGr(c)) N.push(`In the ground${c.cd ? `, in ${dwCdSh(c.cd)}` : ""}: hidden in 3D until Hidden parts is on.`); else if(cd && !c.lv) N.push(`In ${cd.tag || "its conduit"} it goes where that goes.`);
  else if(c.lv === "sl") N.push("Cast in the slab before the concrete, and down to the devices in the walls, under the plaster."); else if(!c.lv && L.ch && !(z > 0)) N.push(`On the underside of the slab, over the false ceiling of ${dwRound(L.ch, 2)} m: hidden in 3D until Hidden parts is on.`);
  if(!L.ch && L.no && !dwHdGr(c)) N.push(`The false ceiling of ${dwRoomLabel(L.no) || "the room"} is as high as its walls, so there is no room over it. Type the height of the ceiling in the room, or make its walls higher.`);
  if(z > 0 && !pipe) N.push(`Its typed height, ${dwRound(z, 2)} m, counts outside its runs${L.ch ? z > L.ch ? `: over the false ceiling of ${dwRound(L.ch, 2)} m` : `: under the false ceiling of ${dwRound(L.ch, 2)} m, in view` : ""}.`); return N.filter(Boolean);
}
function dwHdLvHTML(c){
  const E = _dwE, d = E.d, pipe = !!(DW_CABLES[c.t] || {}).pipe; return `<div class="dw-grid2">${_dwFld("Runs", _dwSel("lv", dwHdGr(c) ? "gr" : c.lv || "", dwHdLvOpts(c, d), true))}${pipe || c.lv === "sl" ? "" : _dwFld(c.lv === "uf" || dwHdGr(c) ? "Up to the devices" : "Down to the devices", _dwSel("dn", c.dn || "", [["", "On the wall"], ["in", "In the wall, plastered"]], true))}</div>`;
}
const _hdMc0 = dwMepCableHTML; dwMepCableHTML = function(c){
  let h = _hdMc0(c); try{
    const E = _dwE, d = E.d; if(!c || (DW_CABLES[c.t] || {}).pipe || !dwUpm(d) || (c.pts || []).length < 4) return h; const N = [], B = [], b = (lb, fn) => `<button type="button" class="btn btn-sm btn-secondary" onclick="${fn}">${lb}</button>`, X = dwHdRead(d), all = c.fl ? [] : dwHdLoose(d, X), me = all.find(q => q[0] === c), usual = dwHdDesign(d, dwCbSysOf(c, d), c.t).cd || dwHdUse(dwCbSysOf(c, d), c.t);
    if(me){ N.push(`It goes along ${_hdTags(d, me[1])} and is not in ${me[1].length === 1 ? "it" : "them"} yet. 3D shows it inside.`); if(E.canEdit){ B.push(b("Put it in", "dwHdPutIn()")); if(all.length > 1) B.push(b(`All ${all.length} cables along runs`, "dwHdPutIn(1)")); } }
    else if(!c.cd && !dwHdGr(c) && dwHdTail(c, d, dwHdWay(c, d, X))){ const q = dwHdTail(c, d, dwHdWay(c, d, X)), m = dwScOwnM(c, d); if(m > 0.05){ N.push(`${dwFmtLen(m)} m of it are outside its conduit. 3D shows them in the same one; they are not counted yet.`); if(E.canEdit) B.push(b(`Put them in ${dwCdSh(q)}`, `dwScFix(${jsArg(q.m + "|" + q.w)})`)); } }
    else if(!c.cd && !c.fl && usual && !dwHdGr(c)){ const m = dwScOwnM(c, d), tr = (c.tr || []).length; if(m > 0.5){ N.push(tr ? `${dwFmtLen(m)} m of it are outside its runs, in no conduit.` : "It lies in no run and in no conduit."); if(E.canEdit) B.push(b(`Put ${tr ? "them" : "it"} in ${dwCdSh({m:usual.split("|")[0], w:usual.split("|")[1]})}`, `dwScFix(${jsArg(usual)})`)); } }
    if(N.length) h += `<div class="dw-sec"><div class="dw-note">${N.map(_dwEsc).join(" ")}</div>${B.length ? `<div class="dw-acts">${B.join("")}</div>` : ""}</div>`;
  }catch(e){ console.warn("the runs of a cable", e); } return h;
};
window.dwHdPutIn = function(all){ const E = _dwE, c = _dwSelObj(); if(!E || !E.canEdit) return; if(all) return dwMepAutoTrayRun(null); if(c) dwMepAutoTrayRun({cables:[c.id]}); };
if(typeof dwGsOnSet === "function"){ const _hdSet0 = dwGsOnSet; dwGsOnSet = function(f, obj, val){ _hdSet0(f, obj, val); if(!obj || !obj.pts || !_dwE || !DW_CABLES[obj.t] || f !== "lv" && f !== "dn") return; const pipe = !!DW_CABLES[obj.t].pipe, d = _dwE.d, G = obj.fl && typeof dwFlModel === "function" ? dwFlModel(d).leg.get(obj.id) : null; if(f === "lv" && !pipe) _hdPut(obj, d, `${val || ""}|${obj.dn || ""}`); if(!obj.lv) delete obj.lv; if(!obj.dn) delete obj.dn;
    if(G) G.L.legs.concat(G.L.sp || []).forEach(l => { const c = l.c; if(c === obj) return; _hdPut(c, d, `${obj.lv || ""}|${obj.dn || ""}`); if(obj.cd) c.cd = Object.assign({}, obj.cd); }); }; }      // a loop is one thing: all its legs go one way

// ── On the tool bar ─────────────────────────────────────────────────────────
window.dwHdWhere = function(v){ const E = _dwE; if(!E) return; const s = E.cbSys, hd = /^hdpe/.test(dwScInOf(s, E.d)), gr = /^gr/.test(v); (E.cbAt = E.cbAt || {})[s] = v; if(gr !== hd) (E.cbIn = E.cbIn || {})[s] = gr ? dwHdDuct(s, {t:E.cableType}) : _hdDry(s, E.cableType); dwEdModeHint(); };
const _hdIn0 = window.dwScIn; window.dwScIn = function(v){ const E = _dwE; if(E && E.cbAt && /^hdpe/.test(v)) delete E.cbAt[E.cbSys]; return _hdIn0(v); };      // a duct for the ground goes into the ground
const _hdSel0 = dwCbHintSel; dwCbHintSel = function(){ const h = _hdSel0(), E = _dwE; if((DW_CABLES[E.cableType] || {}).pipe) return h; return h + `<select class="sc-w" aria-label="Where the cable goes" onchange="dwHdWhere(this.value)">${dwHdAts(E.d, dwHdAtOf(E.cbSys, E.d), 1)}</select>`; };

// ── How each system is installed ────────────────────────────────────────────
// The systems of a drawing with their cables: [{sys, L: its cables, w: its way, dif: those that lie otherwise}]
function dwHdSystems(d){
  const M = new Map(), at = s => { if(!M.has(s)) M.set(s, {sys:s, L:[], n:0}); return M.get(s); }; (d.items || []).forEach(i => { const K = dwKind(i.k); if(K && DW_SYS[K.sys] && !K.door) at(K.sys).n++; }); (d.cables || []).forEach(c => { if((DW_CABLES[c.t] || {}).pipe) return; const s = dwCbSysOf(c, d); if(DW_SYS[s]) at(s).L.push(c); });
  return DW_SYS_ORDER.filter(s => M.has(s)).map(s => { const q = M.get(s); q.w = dwHdDesign(d, s); q.dif = q.L.filter(c => !_hdSame(c, d, q.w)); return q; }).filter(q => q.L.length || q.n && (DW_SC[q.sys] || {}).c);
}
function _hdSame(c, d, w){ const gr = dwHdGr(c); if(gr && w.lv !== "gr") return true; const cd = c.cd ? `${c.cd.m}|${Number(c.cd.w) || 20}` : "", k = dwHdKind(c, dwCbSysOf(c, d)); return (cd === (k && k !== "er" ? w.cd : "") || !k) && (gr ? "gr" : c.lv || "") === w.lv && (w.lv === "sl" || (c.dn || "") === w.dn); }
window.dwHdWays = function(){
  const E = _dwE; if(!E) return; const d = E.d, ed = E.canEdit, dis = ed ? "" : " disabled", L = dwHdSystems(d), loose = dwHdLoose(d), tl = dwHdTails(d), old = document.querySelector("#dwSheet .dw-body"), keep = old ? old.scrollTop : 0, gd = typeof _tnLoose === "function" && dwUpm(d) ? _tnLoose(d) : 0, p = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`, v = _hdLids(d), lvs = at => [["", v ? "Over the false ceiling" : "At the ceiling"]].concat(v || at === "vw" ? [["vw", "Under the false ceiling, in view"]] : [], [["sl", "In the slab"]], _hdRf(d) || at === "uf" ? [["uf", "Under the raised floor"]] : [], [["gr", "In the ground"]]), op = (s, k, O, at) => `<select${dis} onchange="dwHdWaySet(${s},'${k}',this.value)">${O.map(q => `<option value="${q[0]}" ${q[0] === at ? "selected" : ""}>${q[1]}</option>`).join("")}</select>`;
  dwSheet(`${dwSheetHead("How the cables are run", d.sheetNo || dwTitleOf(d))}<div class="dw-body"><div class="dw-note">For each system: the conduit of its cables, and where they go. Every new cable follows it, and goes by itself into the tray, the trunking or the conduit that is drawn along its way. Cables drawn before change only with the button under their system; those in the ground stay there.</div>
    ${loose.length ? `<div class="dw-sec"><div class="dw-note">${p(loose.length, "cable")} ${loose.length === 1 ? "goes" : "go"} along a run without being in it. 3D shows ${loose.length === 1 ? "it" : "them"} inside.</div>${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwMepAutoTrayRun(null);dwHdWays()">\u229F Put ${loose.length === 1 ? "it" : "them"} in</button></div>` : ""}</div>` : ""}
    ${tl.length ? `<div class="dw-sec"><div class="dw-note">${p(tl.length, "cable")} ${tl.length === 1 ? "goes" : "go"} on from ${tl.length === 1 ? "its" : "their"} conduit to ${tl.length === 1 ? "its device" : "the devices"} without one: ${dwFmtLen(tl.reduce((s, q) => s + q[2], 0))} m. 3D shows the same conduit there; it is not counted yet.</div>${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwHdTailsIn()">Count it</button></div>` : ""}</div>` : ""}
    ${gd ? `<div class="dw-sec"><div class="dw-note">${gd === 1 ? "1 duct or cable is" : `${gd} ducts and cables are`} in the ground without a trench.</div>${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwSheetClose();dwTnDigRun()">Dig for them</button></div>` : ""}</div>` : ""}
    ${L.length ? L.map(q => { const s = jsArg(q.sys), w = q.w; return `<div class="dw-sec"><div class="dw-sh">${_dwEsc(DW_SYS[q.sys].lb)} <em>${q.L.length ? p(q.L.length, "cable") + (w.lv !== "gr" && q.L.some(dwHdGr) ? `, ${q.L.filter(dwHdGr).length} in the ground` : "") : "no cable yet"}</em></div>
      <div class="dw-grid2">${_dwFld("Conduit", `<select${dis} onchange="dwHdWaySet(${s},'cd',this.value)">${dwScOpts(q.sys, w.cd, "None: clips, or its run")}</select>`, "w")}${_dwFld("Runs", op(s, "lv", lvs(w.lv), w.lv))}${w.lv === "sl" ? _dwFld("Down to the devices", `<select disabled><option>In the wall, plastered</option></select>`) : _dwFld(w.lv === "uf" || w.lv === "gr" ? "Up to the devices" : "Down to the devices", op(s, "dn", [["", "On the wall"], ["in", "In the wall, plastered"]], w.dn))}</div>
      ${ed && q.dif.length ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwHdApply(${s})">Change ${q.dif.length === q.L.length ? (q.L.length === 1 ? "its cable" : `its ${q.L.length} cables`) : `the ${p(q.dif.length, "cable")} that lie${q.dif.length === 1 ? "s" : ""} otherwise`}</button>` : ""}</div>`; }).join("") : `<div class="dw-note">No devices and no cables are drawn yet.</div>`}
  </div><div class="dw-ft"><button type="button" class="btn btn-primary" onclick="dwSheetClose()">Done</button></div>`); const b = document.querySelector("#dwSheet .dw-body"); if(b) b.scrollTop = keep;
};
window.dwHdTailsIn = function(){ const E = _dwE; if(!E || !E.canEdit) return; const L = dwHdTails(E.d); if(!L.length) return; dwEdBegin(); L.forEach(([c, q]) => dwScPut(c, `${q.m}|${q.w}`)); dwEdChanged(); dwEdPanel(); saveToast(`${dwFmtLen(L.reduce((s, q) => s + q[2], 0))} m of conduit counted for ${L.length} cable${L.length === 1 ? "" : "s"} \u2713`); dwHdWays(); };
window.dwHdWaySet = function(sys, k, v){ const E = _dwE; if(!E || !E.canEdit) return; const w = dwHdDesign(E.d, sys), n = {cd:w.cd, lv:w.lv, dn:w.dn}; n[k] = v; if(k === "cd" && /^hdpe/.test(v)) n.lv = "gr"; if(k === "lv" && (v === "gr") !== /^hdpe/.test(n.cd)) n.cd = v === "gr" ? dwHdDuct(sys) : _hdDry(sys); if(n.lv === "sl"){ n.dn = ""; if(!n.cd) n.cd = _hdDry(sys); } dwEdBegin(); E.d.iw = Object.assign({}, E.d.iw, {[sys]:n}); if(E.cbIn) delete E.cbIn[sys]; if(E.cbAt) delete E.cbAt[sys]; dwEdChanged(); dwHdWays(); };
window.dwHdApply = function(sys){
  const E = _dwE; if(!E || !E.canEdit) return; const d = E.d, w = dwHdDesign(d, sys), L = (d.cables || []).filter(c => !(DW_CABLES[c.t] || {}).pipe && dwCbSysOf(c, d) === sys && !_hdSame(c, d, w)); if(!L.length) return; dwEdBegin(); if(!(d.iw || {})[sys]) d.iw = Object.assign({}, d.iw, {[sys]:{cd:w.cd, lv:w.lv, dn:w.dn}}); let z = 0;
  L.forEach(c => { const k = dwHdKind(c, sys); if(k){ dwScPut(c, k === "er" ? "" : w.cd); if(!c.cd) c.nc = 1; } if(Number(c.z) > 0){ delete c.z; z++; } if(w.lv === "gr" && !c.cd && !dwHdDuct(sys, c)) c.z = -0.6; _hdPut(c, d, `${w.lv}|${w.dn}`); }); dwEdChanged(); dwEdPanel(); saveToast(`${L.length} cable${L.length === 1 ? "" : "s"} of ${DW_SYS[sys].lb} changed \u2713${z ? `, ${z} typed height${z === 1 ? "" : "s"} cleared` : ""}`); dwHdWays();
};
if(typeof dwMepMenuItems === "function"){
  const _hdMi0 = dwMepMenuItems; const _hdMd0 = dwMepMenuDo; dwMepMenuItems = function(d, ed){ const L = _hdMi0(d, ed); if((d.cables || []).length || (d.items || []).length > 1) L.unshift({v:"iw", label:"\u21E5 How the cables are run \u2014 conduit, tray, slab, wall, ground"}); return L; }; dwMepMenuDo = function(v){ if(v === "iw"){ dwHdWays(); return true; } return _hdMd0(v); };
}

// ── A gas pipe over the false ceiling ───────────────────────────────────────
// Until v375 every discharge pipe hung 25 cm under the ceiling one sees; it stays there unless it is put over it ("ov"): 15 cm under the slab, its nozzles come down through the tiles
function dwHdPipeOver(c, d){ const L = _dwTpLids(c, d); return L.ch > 0 && L.eh - L.ch >= 0.2; }
function _hdPipeZ(c, d, x, y){ const r = dwRoomOfPt(d, x, y), q = r ? dwHdRoom(d, r) : null; return q && dwHdCl(r) && q.e ? Math.max(q.h + 0.06, q.e - 0.15) : 0; }
if(typeof dw3pLvZ === "function"){ const _hdLz0 = dw3pLvZ; dw3pLvZ = function(c, d, x, y){ const z = c && c.lv === "ov" && !(Number(c.z) > 0) ? _hdPipeZ(c, d, c.pts && c.pts[0], c.pts && c.pts[1]) : 0; return z || _hdLz0(c, d, x, y); }; }
if(typeof _dw3RtCabZ === "function"){ const _hdRz0 = _dw3RtCabZ; _dw3RtCabZ = function(c, T, trays, items, idx, ceilOf){ const p = c && c.pts || [], z = c && c.lv === "ov" && !(Number(c.z) > 0) && _dw3 && _dw3.d ? _hdPipeZ(c, _dw3.d, p[0], p[1]) : 0; return z || _hdRz0(c, T, trays, items, idx, ceilOf); }; }

// ── What it takes: chases, boxes in the slab, no saddles where nothing is seen ─
if(typeof dwMepTrayParts === "function"){ const _hdPt0 = dwMepTrayParts; dwMepTrayParts = function(t, d){ const q = _hdPt0(t, d); if(t && (t.lv === "sl" || t.lv === "wl" && t.dn === "in" || t.t === "conduit" && Number(t.z) < 0)) q.supports = 0; return q; }; }
if(typeof dwGsBoq === "function"){
  const _hdBoq0 = dwGsBoq; dwGsBoq = function(d, add){
    _hdBoq0(d, add); if(!dwUpm(d)) return; const C = {}, B = {}, I = new Map((d.items || []).map(i => [i.id, i])), ch = (w, m) => { if(m > 0) C[w] = (C[w] || 0) + m; };
    (d.trays || []).forEach(t => { if(t.t !== "conduit" || (t.pts || []).length < 4 || !_hdIn(t)) return; const L = dwMepTrayLen(t, d); if(L.ok) ch(Number(t.w) || DW_TRAY.conduit.dw, t.lv === "wl" ? L.total : L.vert); });
    (d.cables || []).forEach(c => { if(!c.cd || !_hdIn(c)) return; const L = dwCableLen(c, d), w = Number(c.cd.w) || 20; if(L.ok) ch(w, L.vert); if(c.lv === "sl") [c.from, c.to].forEach(id => { const it = I.get(id); if(it && typeof DW3_CEIL !== "undefined" && DW3_CEIL.has(it.k)) (B[w] = B[w] || new Set()).add(id); }); });
    const put = (k, lb, u, n) => add(k, ["", _dwCbLbOv(d, k) || lb, _dwCbModel(d, k), "Containment", u, n]); Object.keys(C).sort((a, b) => a - b).forEach(w => put("chs|" + w, `Chase in the wall for conduit \u00D8${w} mm, cut and plastered over (estimate)`, "m", Math.ceil(dwRound(C[w], 3)))); Object.keys(B).forEach(w => put("sbx|" + w, `Deep box cast in the slab for conduit \u00D8${w} mm, one at each ceiling device`, "No.", B[w].size));
  };
}

// ── What does not fit ───────────────────────────────────────────────────────
const _hdChk0 = dwCbChecks; dwCbChecks = function(c, d){
  const W = _hdChk0(c, d); if(_hdOff || !c || !d || c.fl || !dwUpm(d) || !(d.trays || []).length || (DW_CABLES[c.t] || {}).pipe) return W; try{ const m = dwHdMiss(c, d, _hdX(d, c)); if(m.length) W.push({t:`It goes along ${_hdTags(d, m)} and is not in ${m.length === 1 ? "it" : "them"}.`}); }catch(e){} return W;
};
// The runs, read once for all the cables that are checked in one go
let _hdXc = null; function _hdX(d, c){
  const k = JSON.stringify(d.trays) + "|" + d.cables.length; if(!_hdXc || _hdXc.d !== d || _hdXc.k !== k){ _hdXc = {d, k, X:dwHdRead(d)}; Promise.resolve().then(() => { _hdXc = null; }); } const X = _hdXc.X, s = dwHdSys(c, d); X.I.set(c, {s, k:dwHdKind(c, s)}); return X;
}

Object.assign(window, {DW_HD, dwHdRoom, dwHdCl, dwHdTop, dwHdOn, dwHdMap, dwHdGeo, dwHdCut, dwHdCan, dwHdAny, dwHdWords, dwHdCount, dwHdKind, dwHdRead, dwHdTakes, dwHdWay, dwHdLay, dwHdTail, dwHdTails, dwHdJoin, dwHdLoose, dwHdMiss, dwHdUse, dwHdDesign, dwHdAtOf, dwHdAtL, dwHdJoinRun, dwHdSizeOf, dwHdSystems, dwHdLvOpts, dwHdLvHTML, dwHdLvNote, dwHdPipeOver, dwHdAuto, dwHdTakesC, dwHdGr, dwHdDuct});

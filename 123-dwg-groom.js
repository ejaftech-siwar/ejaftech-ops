// Girêk — ELV Drawings (v371) · groom: grass and hedges from strands
// ═══════════════════════════════════════════════════════════════════════════
//  A lawn was a green sheet and a hedge a row of green boulders. Now both are
//  combed from strands:
//   · a hedge is a clipped body with leaves standing out of its faces, one
//     metre of it kept once and set down along the run (89);
//   · a lawn has blades where the eye is near enough to see one: tufts with a
//     length and a density, put down at rest round the place looked
//     at and nowhere else. Seen from above it stays the sheet it was.
//  The length of the grass is chosen on the ground area (p.gl); the plan says
//  so in its legend text only, no quantity changes.
// ═══════════════════════════════════════════════════════════════════════════
// key: [label, blade in metres, tufts a square metre close by]
const DW_GM_GRASS = {lawn:["Lawn, cut to 5 cm", 0.055, 34], turf:["Artificial turf, 3 cm", 0.032, 44], long:["Long lawn, 12 cm", 0.12, 24], mead:["Meadow, 35 cm", 0.34, 14]};
function dwGmGrass(it){ const k = it && it.p && it.p.gl; return DW_GM_GRASS[k] ? k : "lawn"; }

const _dwGmDark = (c, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");      // towards black

// ── Hedges ──────────────────────────────────────────────────────────────────
// leaves standing on the faces of a box: cards combed outwards and a little up
function _dwGmCards(K, g, hx, hy, z0, z1, ends, n, size, c, seed){
  const T = THREE, R = _dwRlRnd(seed), P = [], N = [], U = [], I = [], H = z1 - z0, f = [[1, hx * H * 2, 0], [1, hx * H * 2, 1], [1.2, hx * hy * 4, 2]]; if(ends) f.push([1, hy * H * 2, 3], [1, hy * H * 2, 4]);
  const sum = f.reduce((a, q) => a + q[0] * q[1], 0);
  for(const [w, a, k] of f){ const m = Math.round(n * w * a / sum); for(let i = 0; i < m; i++){
    const u = ((i * 0.618034 + R() * 0.12) % 1) * 2 - 1, v = ((i + 0.5) / m * 2 - 1) + (R() - 0.5) * 0.12, out = (R() - 0.35) * size * 0.75; let p, nn;
    if(k === 0) { p = [u * hx, hy + out, z0 + (v + 1) / 2 * H]; nn = [0, 1, 0]; } else if(k === 1){ p = [u * hx, -hy - out, z0 + (v + 1) / 2 * H]; nn = [0, -1, 0]; } else if(k === 2){ p = [u * hx, v * hy, z1 + out]; nn = [0, 0, 1]; } else { const s = k === 3 ? 1 : -1; p = [s * (hx + out), u * hy, z0 + (v + 1) / 2 * H]; nn = [s, 0, 0]; }
    // the edges are rounded off, as shears leave them
    if(k !== 2){ const e = Math.max(0, (p[2] - z1 + 0.09) / 0.09); p[1] -= Math.sign(p[1]) * e * e * 0.05; } else { const e = Math.max(0, (Math.abs(p[1]) - hy + 0.09) / 0.09); p[2] -= e * e * 0.05; }
    const s = size * (0.7 + R() * 0.65), a1 = R() * 6.2832, d = [nn[0] + (R() - 0.5) * 1.15, nn[1] + (R() - 0.5) * 1.15, nn[2] + 0.25 + (R() - 0.5) * 1.15], dl = Math.hypot(...d) || 1, q = d.map(x => x / dl), h = Math.abs(q[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let ux = q[1] * h[2] - q[2] * h[1], uy = q[2] * h[0] - q[0] * h[2], uz = q[0] * h[1] - q[1] * h[0]; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; const vx = q[1] * uz - q[2] * uy, vy = q[2] * ux - q[0] * uz, vz = q[0] * uy - q[1] * ux, c1 = Math.cos(a1), s1 = Math.sin(a1), b = P.length / 3;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => { const e = (x * c1 - y * s1) * s, t = (x * s1 + y * c1) * s; P.push(p[0] + ux * e + vx * t, p[1] + uy * e + vy * t, p[2] + uz * e + vz * t); const l = Math.hypot(nn[0] * 0.8 + q[0] * 0.35, nn[1] * 0.8 + q[1] * 0.35, nn[2] * 0.8 + q[2] * 0.35 + 0.25); N.push((nn[0] * 0.8 + q[0] * 0.35) / l, (nn[1] * 0.8 + q[1] * 0.35) / l, (nn[2] * 0.8 + q[2] * 0.35 + 0.25) / l); U.push((x + 1) / 2, (y + 1) / 2); });
    I.push(b, b + 1, b + 2, b, b + 2, b + 3, b, b + 2, b + 1, b, b + 3, b + 2);
  } }
  const m = new T.Mesh(_rlBuf(P, N, I, U), _dwRdLeafMat(K, c)); m.castShadow = false; m.receiveShadow = true; g.add(m); return m;
}
const _dwGmHedge0 = _dw3sHedge;
_dw3sHedge = function(K, it){
  if(!K.rl || _dwRlDet < 1) return _dwGmHedge0(K, it);
  const H = dwSiteHedge(it), g = new THREE.Group(), n = Math.max(1, Math.min(160, Math.round(H.len))), l = H.len / n, c = "#4E7A33", hi = K.det() > 1, key = "gmh" + [H.W, H.H, dwRound(l, 3), hi ? 1 : 0].join("|"), C = K.gmh || (K.gmh = new Map());
  const seg = end => { let q = C.get(key + end); if(q) return q; q = new THREE.Group(); const hy = H.W / 2 - 0.045, z1 = H.H - 0.05;
    K.sub(q, 0, 0, 0, "hedge" + key, () => { const R = _dwRlRnd(91), V = [], F = [], nx = 4, zs = [-0.07, 0.3 * z1, 0.68 * z1, z1], ys = [[-1, 0], [-1.02, 1], [-1, 2], [-0.86, 3], [0, 3.06], [0.86, 3], [1, 2], [1.02, 1], [1, 0]]; for(let i = 0; i <= nx; i++) ys.forEach(([y, z], j) => { const w = i === 0 || i === nx ? 0 : (R() - 0.5) * 0.07, zz = z > 3 ? zs[3] + 0.01 : zs[z]; V.push([(l / 2 + l / nx / 6) * (2 * i / nx - 1), (y * hy) * (1 + w), zz * (1 + (j > 2 && j < 6 ? w * 0.6 : 0))]); }); for(let i = 0; i < nx; i++) for(let j = 0; j < 8; j++){ const a = i * 9 + j; F.push([a, a + 9, a + 10, a + 1]); } return {V, F}; }, {a:K.F(_dwGmDark(c, 0.86), "leaf", "leaf", "Foliage")}, {lv:[1, 2], crease:1.2});
    const hx = l / 2, m = Math.round((2 * H.H + H.W) * l * (hi ? 78 : 26)), s = hi ? 0.066 : 0.105; _dwGmCards(K, q, hx, hy, 0.04, z1, false, m, s, _dwRdMix(c, 0.02), 17); _dwGmCards(K, q, hx, hy, 0.06, z1, false, Math.round(m * 0.55), s * 0.9, _dwRdMix(c, 0.22), 29);
    C.set(key + end, q); return q; };
  for(let i = 0; i < n; i++){ const q = seg("").clone(); q.position.x = -H.len / 2 + (i + 0.5) * l; if(i % 2) q.rotation.z = Math.PI; g.add(q); }
  [-1, 1].forEach(s => { K.box(g, s * (H.len / 2 - 0.02), 0, 0.03, 0.04, H.W - 0.12, H.H - 0.1, K.F(_dwGmDark(c, 0.86), "leaf", "leaf", "Foliage"), {r:0.015}); });
  const e = new THREE.Group(); _dwGmEnds(K, e, H, hi, c); g.add(e); return g;
};
function _dwGmEnds(K, g, H, hi, c){ // the two cut ends
  const hy = H.W / 2 - 0.045, z1 = H.H - 0.05, m = Math.round(H.W * H.H * (hi ? 80 : 30)); [-1, 1].forEach(s => { const q = new THREE.Group(); q.position.set(s * (H.len / 2 - 0.02), 0, 0); q.rotation.z = -s * Math.PI / 2; g.add(q); _dwGmCards(K, q, hy, 0.02, 0.04, z1, false, m * 2, hi ? 0.062 : 0.1, _dwRdMix(c, 0.06), 41 + s); });
}

// ── Lawns ───────────────────────────────────────────────────────────────────
const _dwGmArea0 = _dw3sArea;
_dw3sArea = function(K, it, d){ const g = _dwGmArea0(K, it, d); if(K.rl && g){ const A = dwSiteArea(it); if(A.ty === "grass") g.userData.lawn = {L:A.len, W:A.wd, z:A.T.h + 0.012, k:dwGmGrass(it), n:Math.min(40, Math.floor(A.len / 1.5)), c:[A.T.c3, "#79A94F"]}; } return g; };
const DW_GM = {far:20, max:4200};               // no blade farther than this from the eye; so many tufts at once
// one tuft of the height 1: sixteen blades, each bent once
let _dwGmTuftG = null;
function _dwGmTuft(){
  if(_dwGmTuftG) return _dwGmTuftG; const R = _dwRlRnd(5), P = [], N = [], I = [], C = [];
  for(let i = 0; i < 16; i++){ const a = i * 2.4 + R(), r = 0.08 + 0.62 * Math.sqrt((i + R()) / 16), x = Math.cos(a) * r, y = Math.sin(a) * r, h = 0.72 + R() * 0.36, le = 0.12 + R() * 0.3, b = a + (R() - 0.5) * 1.6, dx = Math.cos(b) * le, dy = Math.sin(b) * le, w = 0.034, wx = -Math.sin(b) * w, wy = Math.cos(b) * w, k = P.length / 3;
    P.push(x - wx, y - wy, 0, x + wx, y + wy, 0, x - wx * 0.8 + dx * 0.35, y - wy * 0.8 + dy * 0.35, h * 0.58, x + wx * 0.8 + dx * 0.35, y + wy * 0.8 + dy * 0.35, h * 0.58, x + dx, y + dy, h); for(let j = 0; j < 5; j++){ N.push(dx * 0.35, dy * 0.35, 0.9); const v = j < 2 ? 0.7 : j < 4 ? 0.98 : 1.2; C.push(v, v, v * 0.92); }
    [[0, 1, 3], [0, 3, 2], [2, 3, 4]].forEach(([p, q, t]) => I.push(k + p, k + q, k + t, k + p, k + t, k + q)); }      // both faces, lit alike
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return (_dwGmTuftG = g);
}
function _dwGmMesh(S, n){
  if(S.gm && S.gm.parent === S.root && S.gm.instanceMatrix.count >= n) return S.gm; if(S.gm){ if(S.gm.parent) S.gm.parent.remove(S.gm); S.gm.dispose(); S.gm.material.dispose(); }
  const T = THREE, m = new T.InstancedMesh(_dwGmTuft().clone(), dwFxPatch(new T.MeshStandardMaterial({color:0xffffff, roughness:0.85, metalness:0, envMapIntensity:0.51, vertexColors:true})), n); m.material.name = "Grass blades"; m.material.userData = {cls:"leaf", noex:1}; m.userData = {nb:1, mg:1, gm:1}; m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; m.setColorAt(0, new T.Color(1, 1, 1)); S.root.add(m); return (S.gm = m);
}
function dwGmLawn(S){
  if(!S || !S.root || !S.cam || S.lite || !dwRlOk()) return 0; const T = THREE, L = [], H = []; S.root.traverse(o => { if(o.userData && o.userData.lawn) L.push(o); if(o.userData && o.userData.tnq) H.push(o); }); if(!L.length) return 0; S.cam.updateMatrixWorld();
  const e = S.cam.position, f = new T.Vector3(0, 0, -1).applyQuaternion(S.cam.quaternion), fr = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(S.cam.projectionMatrix, S.cam.matrixWorldInverse)), key = (S.walk ? ["w", e.x, e.y] : [e.x, e.y, e.z, f.x, f.y, f.z]).map(v => typeof v === "number" ? v.toFixed(2) : v).join() + L.length;      // while one walks: all round, so turning the head asks for nothing new
  if(S.gmK === key && (!S.gm || S.gm.parent === S.root)) return 0; S.gmK = key;
  const q = S.rlQ || 1, max = Math.round(DW_GM.max * (q > 0.85 ? 1 : q > 0.6 ? 0.55 : 0.3)), open = H.flatMap(o => o.userData.tnq.map(q => q.flatMap(c => { const v = new T.Vector3(c[0], c[1], 0).applyMatrix4(o.matrixWorld); return [v.x, v.y]; }))), Q = [],      // v376: none over an open trench (139)
    inv = new T.Matrix4(), le = new T.Vector3(), p = new T.Vector3(), sp = new T.Sphere(), col = [];
  L.forEach(o => {
    const w = o.userData.lawn, G = DW_GM_GRASS[w.k] || DW_GM_GRASS.lawn; inv.copy(o.matrixWorld).invert(); le.copy(e).applyMatrix4(inv); if(w.poly){ le.x -= w.cx; le.y -= w.cy; } if(le.z < w.z) return;
    const dx = Math.max(0, Math.abs(le.x) - w.L / 2), dy = Math.max(0, Math.abs(le.y) - w.W / 2); if(Math.hypot(dx, dy, le.z - w.z) > DW_GM.far * Math.max(0.6, Math.min(1.6, G[1] / 0.055 * 0.6))) return;
    const cs = w.c.map(c => new T.Color(c).convertSRGBToLinear());
    // rings of cells round the eye's foot: wide ones farther off, where a tuft is drawn larger
    [[0, 3.2, 1], [3.2, 7, 1.7], [7, 13, 2.8], [13, 22, 4.4]].forEach(([r0, r1, k], ri) => {
      const c = k / Math.sqrt(G[2]), x0 = Math.max(-w.L / 2, le.x - r1), x1 = Math.min(w.L / 2, le.x + r1), y0 = Math.max(-w.W / 2, le.y - r1), y1 = Math.min(w.W / 2, le.y + r1);
      for(let i = Math.ceil(x0 / c); i * c < x1; i++) for(let j = Math.ceil(y0 / c); j * c < y1; j++){
        const h = (Math.imul(i * 73856093 ^ j * 19349663 ^ ri * 83492791, 2654435761) >>> 0) / 4294967296, h2 = (h * 7919) % 1, x = (i + h - 0.5) * c, y = (j + h2 - 0.5) * c, d = Math.hypot(x - le.x, y - le.y, le.z - w.z); if(d < r0 || d >= r1 || Math.abs(x) > w.L / 2 - 0.02 || Math.abs(y) > w.W / 2 - 0.02) continue;
        if(w.poly && !_dwaInPoly(x + w.cx, y + w.cy, w.poly) || w.off && w.off.some(q => _dwaInPoly(x + (w.cx || 0), y + (w.cy || 0), q))) continue; p.set(x + (w.cx || 0), y + (w.cy || 0), w.z).applyMatrix4(o.matrixWorld); if(open.length && open.some(q => _dwaInPoly(p.x, p.y, q))) continue; sp.center.copy(p); sp.radius = c; if(!S.walk && !fr.intersectsSphere(sp)) continue;
        const st = w.n > 0 && Math.floor((x + w.L / 2) / w.L * w.n) % 2 === 0 ? 1 : 0; Q.push([d, p.x, p.y, p.z, G[1] * (0.75 + h2 * 0.55), c * 0.95, h * 6.283, cs[st], 0.86 + h * 0.3]);
      }
    });
  });
  if(!Q.length){ if(S.gm && S.gm.count && S.gm.parent === S.root){ S.gm.count = 0; S.gm.visible = false; return 1; } return 0; }
  Q.sort((a, b) => a[0] - b[0]); if(Q.length > max) Q.length = max;
  const m = _dwGmMesh(S, DW_GM.max), M = new T.Matrix4(), r = new T.Matrix4(), s = new T.Vector3(), c = new T.Color(), ri = new T.Matrix4().copy(S.root.matrixWorld).invert(); void col;
  Q.forEach((t, i) => { M.makeRotationZ(t[6]); s.set(t[5], t[5], t[4]); M.scale(s); M.setPosition(t[1], t[2], t[3]); m.setMatrixAt(i, r.multiplyMatrices(ri, M)); m.setColorAt(i, c.copy(t[7]).multiplyScalar(t[8])); });
  m.count = Q.length; m.visible = true; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; return 1;
}
DW_FR_REST.push(dwGmLawn);
const _dwGmStep0 = _dwWkStep; _dwWkStep = function(S, dt){ const W = S.walk; if(W && S.gmL !== 0 && Math.hypot(W.x - (W.gx == null ? 1e9 : W.gx), W.y - W.gy) > 1.2){ W.gx = W.x; W.gy = W.y; try{ dwGmLawn(S); }catch(e){ S.gmL = 0; console.warn("3d lawn", e); } } return _dwGmStep0(S, dt); };
// ── The choice on the ground area ───────────────────────────────────────────
const _dwGmHTML0 = dwSiteAreaHTML;
dwSiteAreaHTML = function(it){
  const h = _dwGmHTML0(it), A = dwSiteArea(it); if(A.ty !== "grass") return h;
  return h.replace('<div class="dw-kv">', `<div class="dw-grid2">${_dwFld("Grass", _dwSel("p.gl", dwGmGrass(it), Object.keys(DW_GM_GRASS).map(k => [k, DW_GM_GRASS[k][0]]), true))}</div><div class="dw-kv">`);
};

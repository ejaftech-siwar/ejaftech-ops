// Girêk — ELV Drawings (v371) · instancing: a thing that is repeated is kept once
// ═══════════════════════════════════════════════════════════════════════════
//  An office has the same chair two hundred times, a car park the same car
//  sixty times. Up to v370 the 3D view wrote every one of them out, corner by
//  corner, into the phone's graphics memory. Here the chair is kept once, with
//  a list of the places it stands at (three's InstancedMesh):
//   · less memory and a shorter wait when the view opens;
//   · room for detail: the ones near the eye are drawn in full, those far
//     away lighter (levels of detail), where a large drawing had them all light;
//   · the files follow: a GLB holds the mesh once with many nodes, a 3D DXF
//     holds a block with its inserts, so AutoCAD counts and moves them as such.
//  What is found repeated is found by what it is made of, not by its kind: the
//  same shapes, materials and places inside a group. Nothing is counted here,
//  so no quantity depends on it.
// ═══════════════════════════════════════════════════════════════════════════
function dwInOn(){ return dwRlOk() && typeof THREE.InstancedMesh === "function"; }
const DW_IN = {min:4, nv:0, gain:2600, near:260000, all:760000, px:110};      // at least so many, and so many corners saved for every material of the thing (each is one more call to draw); triangles given to the near ones, all of the model's with them, and how large they must stand on the screen

// Every group of `root` that stands there again and again: [{nodes, nv, tri}]
function _dwInFind(root, keep){
  const T = THREE, ids = new Map(), info = new Map(), cls = new Map(), e4 = v => Math.round(v * 1e4), id = s => { let n = ids.get(s); if(n === undefined) ids.set(s, n = ids.size + 1); return n; };
  const look = o => {
    const u = o.userData || {}, I = {s:0, nv:0, nt:0, ms:new Set(), ok:o.visible && !(keep && keep.has(o)) && !u.sm && !u.nb && !u.rig && !u.ic && !o.isSprite && !o.isLine && !o.isPoints && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isLight};
    let k = "g";
    if(o.isMesh){
      const g = o.geometry, m = o.material, P = g && g.attributes && g.attributes.position;
      if(!P || !g.attributes.normal || !m || Array.isArray(m) || g.type === "PlaneGeometry" || !(m.isMeshLambertMaterial || m.isMeshPhongMaterial)) I.ok = false;
      else { I.nv += P.count; I.nt += (g.index ? g.index.count : P.count) / 3; I.ms.add(m.id); k = "m" + g.id + "," + m.id + (o.castShadow ? "c" : "") + (o.receiveShadow ? "r" : "") + (o.renderOrder || ""); }
    }
    for(const c of o.children){ const q = look(c); if(!q.ok){ I.ok = false; continue; } I.nv += q.nv; I.nt += q.nt; q.ms.forEach(x => I.ms.add(x)); const e = c.matrix.elements; k += "/" + q.s; for(const i of [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14]) k += "," + e4(e[i]); }
    if(I.ok && I.nv){ I.s = id(k); let C = cls.get(I.s); if(!C) cls.set(I.s, C = {n:0, nv:I.nv, nt:I.nt, ms:I.ms.size}); C.n++; }
    info.set(o, I); return I;
  };
  root.children.forEach(look);
  const good = (C, n) => n >= DW_IN.min && (n - 1) * C.nv >= DW_IN.gain * C.ms, out = new Map();
  const walk = o => { const I = info.get(o); if(!I || !o.visible) return; if(I.ok && I.s){ const C = cls.get(I.s); if(good(C, C.n) && C.nv >= (o.parent === root ? DW_IN.nv / 5 : DW_IN.nv)){ let L = out.get(I.s); if(!L) out.set(I.s, L = {nodes:[], nv:C.nv, nt:C.nt, ms:C.ms}); L.nodes.push(o); return; } } if(!(o.userData && o.userData.nb)) o.children.forEach(walk); };
  root.children.forEach(walk);
  return [...out.values()].filter(C => good(C, C.nodes.length));
}
const _dwInFlip = () => new THREE.Matrix4().makeScale(-1, 1, 1);
// One group of `node`'s parts per material, in its own axes; flip: seen in a mirror.
function _dwInParts(node, conv, flip){
  const T = THREE, r = new T.Group(), q = node.clone(); q.position.set(0, 0, 0); q.quaternion.identity(); q.scale.set(flip ? -1 : 1, 1, 1); r.add(q);
  return _dwInMerge0(r, conv).map(m => ({g:m.geometry, m:m.material, cs:m.castShadow, rs:m.receiveShadow, ro:m.renderOrder}));
}
// The holder of one repeated thing: its places M (in the holder's axes), its shapes far and, once asked for, near.
function _dwInMake(C, inv, conv){
  const T = THREE, hold = new T.Group(), v = new T.Vector3(), sets = [[], []], F = _dwInFlip(), mk = C.nodes[0].userData && C.nodes[0].userData.mk || null;
  C.nodes.forEach(n => { const M = new T.Matrix4().multiplyMatrices(inv, n.matrixWorld), f = M.determinant() < 0 ? 1 : 0; if(f) M.multiply(F); sets[f].push(M); });
  const ic = hold.userData.ic = {sets:[], nt:C.nt, mk, conv, mc:new Map(), tris:C.nt * C.nodes.length};
  sets.forEach((L, f) => { if(L.length) ic.sets.push({L, f, far:_dwInAdd(hold, _dwInParts(C.nodes[0], conv, !!f), L, ic), near:null}); });
  hold.userData.mg = 1; void v; return hold;
}
// A material of its own for what is drawn many times at once: three compiles it apart.
function _dwInMat(m, ic){ let q = ic.mc.get(m); if(!q){ q = m.clone(); q.name = m.name; q.userData = m.userData; if(typeof dwFxPatch === "function") dwFxPatch(q); ic.mc.set(m, q); } return q; }
function _dwInAdd(hold, parts, L, ic){
  const T = THREE, tint = ic.mk && ic.mk.tint, col = new T.Color();
  return parts.map(p => {
    const m = new T.InstancedMesh(p.g, _dwInMat(p.m, ic), L.length); m.castShadow = p.cs; m.receiveShadow = p.rs; m.renderOrder = p.ro || 0; m.userData.mg = 1;
    if(tint) L.forEach((M, i) => { const e = M.elements, r = Math.abs(Math.sin(e[12] * 12.9898 + e[13] * 78.233) * 43758.5453) % 1, q = Math.abs(Math.sin(e[12] * 39.3 + e[13] * 11.1) * 9371.31) % 1; m.setColorAt(i, col.setRGB(1 + (r - 0.5) * tint * 1.4, 1 + (q - 0.5) * tint, 1 + (r - 0.5) * tint)); });
    _dwInFill(m, L, L.map((_, i) => i)); hold.add(m); return m;
  });
}
// The places ix of L into the mesh, and the ball that holds them all (three knows only that of one).
function _dwInFill(m, L, ix){
  const T = THREE, A = m.instanceMatrix.array, g = m.geometry, B = new T.Box3(), b = new T.Box3(); if(!g.boundingBox) g.computeBoundingBox();
  ix.forEach((i, k) => { L[i].toArray(A, k * 16); B.union(b.copy(g.boundingBox).applyMatrix4(L[i])); });
  m.count = ix.length; m.visible = ix.length > 0; m.instanceMatrix.needsUpdate = true;
  if(ix.length){ g.boundingSphere = B.getBoundingSphere(new T.Sphere()); }
}
const _dwInMerge0 = dwRlMerge;
dwRlMerge = function(root, conv, keep){
  if(!dwInOn() || _dw3 && _dw3.walk) return _dwInMerge0(root, conv, keep);      // inside, doors and switches move by themselves (96): what they hold is left as it is
  let C = []; root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  try{ C = _dwInFind(root, keep); }catch(e){ console.warn("3d repeats", e); C = []; }
  const H = C.map(c => { try{ const h = _dwInMake(c, inv, conv); c.nodes.forEach(n => n.parent && n.parent.remove(n)); return h; }catch(e){ console.warn("3d repeats", e); return null; } }).filter(Boolean);
  const made = _dwInMerge0(root, conv, keep); H.forEach(h => root.add(h)); root.updateMatrixWorld(true);
  return made.concat(H.flatMap(h => h.children));
};
const _dwInDisp0 = _dw3Dispose;
_dw3Dispose = function(o){ o.traverse(x => { if(x.isInstancedMesh && x.dispose) x.dispose(); }); _dwInDisp0(o); };

// ── Near and far ────────────────────────────────────────────────────────────
// Who can make a thing again, finer: {make(): group, tint}
function _dwInFine(f){ const d0 = _dwRlDet, o0 = _dwRlOut; _dwRlDet = 2; _dwRlOut = 0; try{ return f(); } finally { _dwRlDet = d0; _dwRlOut = o0; } }
const _dwInFx0 = _dw3Fx;
_dw3Fx = function(f, root, X, Y, mat, cut){
  if(_dwRlDet >= 2 || isFinite(cut)) return _dwInFx0(f, root, X, Y, mat, cut); const n0 = root.children.length, v = _dwInFx0(f, root, X, Y, mat, cut);
  if(root.children.length === n0 + 1){ const S = _dw3, g = root.children[n0]; g.userData.mk = {make:() => _dwInFine(() => { const r = new THREE.Group(), p = _dw3; _dw3 = S; try{ _dwInFx0(f, r, X, Y, mat, cut); } finally { _dw3 = p; } return r.children[0]; })}; }
  return v;
};
const _dwInTree0 = _dw3sTree;
_dw3sTree = function(K, tt, H, W, simple, seed){ const g = _dwInTree0(K, tt, H, W, simple, seed); if(K.rl && g){ const c = g.children.length === 1 ? g.children[0] : null; if(c){ c.userData.mk = {tint:0.22, make:_dwRlDet < 2 || simple ? () => _dwInFine(() => _dwInTree0(K, tt, H, W, false, seed).children[0]) : null}; } } return g; };
// At rest: the things that stand large on the screen in full, the nearest first,
// as far as the triangles given to them reach. A little at a time (ms), so a
// touch in between is not kept waiting: 0 nothing to do, 1 changed, 2 go on.
function dwInLod(S, ms){
  if(!S || !S.root || !S.cam || S.lite || S.walk) return 0; const V = dvS(S); if(V.pl || V.look !== "real") return 0;      // cut open, white or see-through: what stands there now stays
  const T = THREE, H = []; S.root.traverse(o => { const c = o.userData && o.userData.ic; if(c && (c.mk && c.mk.make || c.sets.some(s => s.key))) H.push(o); }); if(!H.length) return 0;
  const e = S.cam.position, w = new T.Vector3(), W = new T.Matrix4(), Q = [], t0 = Date.now(), pr = S.R ? DW_RL_PR() * S.R.domElement.clientHeight || 900 : 900, k = pr / 2 / Math.tan(S.cam.fov * Math.PI / 360), q = S.rlQ || 1;
  let left = Math.min(DW_IN.near * (q > 0.85 ? 1 : q > 0.6 ? 0.5 : 0.25), DW_IN.all - (S.frN || 0)), more = false, ch = false;
  H.forEach(h => { const g = h.userData.ic; if(g.r == null){ g.r = 0; g.sets[0].far.forEach(m => { const b = m.geometry.boundingBox; if(b) g.r = Math.max(g.r, b.min.length(), b.max.length()); }); } g.sets.forEach(s => s.L.forEach((M, i) => { W.multiplyMatrices(h.matrixWorld, M); w.setFromMatrixPosition(W); const d = Math.max(0.1, w.distanceTo(e)); if(2 * g.r * k / d >= DW_IN.px) Q.push([d, h, s, i]); })); });
  Q.sort((a, b) => a[0] - b[0]); const pick = new Map();
  for(const [, h, s, i] of Q){
    const ic = h.userData.ic; if(!ic.mk) continue;
    if(ic.ntN == null){ if(Date.now() - t0 > (ms || 12)){ more = true; break; } try{ const n = ic.mk.make(), r = new T.Group(); r.add(n); n.position.set(0, 0, 0); n.quaternion.identity(); n.scale.set(1, 1, 1); ic.node = n; ic.ntN = dwRlCount(r); }catch(x){ console.warn("3d near", x); ic.mk = null; continue; } }
    if(ic.ntN <= ic.nt * 1.05){ ic.mk = null; continue; }
    if(left < ic.ntN - ic.nt) break; left -= ic.ntN - ic.nt; let L = pick.get(s); if(!L) pick.set(s, L = new Set()); L.add(i);
  }
  for(const h of H){ const ic = h.userData.ic; for(const s of ic.sets){
    const P = pick.get(s) || new Set(), key = [...P].sort((a, b) => a - b).join(); if((s.key || "") === key) continue;
    if(P.size && !s.near){ if(Date.now() - t0 > (ms || 12) && ch){ more = true; continue; } s.near = _dwInAdd(h, _dwInParts(ic.node, ic.conv, !!s.f), s.L, ic); h.updateMatrixWorld(true); }
    s.key = key; ch = true; const all = s.L.map((_, i) => i); s.far.forEach(m => _dwInFill(m, s.L, all.filter(i => !P.has(i)))); if(s.near) s.near.forEach(m => _dwInFill(m, s.L, all.filter(i => P.has(i))));
  } }
  if(ch) dwInLit(S); return more ? 2 : ch ? 1 : 0;
}
// What was made after the light was set takes the hour of the day too
function dwInLit(S){ const V = dvS(S); if(V.tm !== "noon" || S.walk) dvLight(S); }
// Triangles as they are drawn: a thing kept once counts at every place it stands
const _dwInCnt0 = dwRlCount;
dwRlCount = function(root){ let n = 0; root.traverse(o => { if(o.isInstancedMesh && o.visible){ const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.count - 1); } }); return n + _dwInCnt0(root); };
// The building's floors are kept ready between openings (71): what stands on them is counted with every place
const _dwInKeep0 = _dwB3Keep;
_dwB3Keep = function(S, mk, key, dx, dy){ const M = _dwInKeep0(S, mk, key, dx, dy); M.tris = M.L.reduce((a, q) => a + dwRlCount(q), 0); return M; };
// Floor on floor the same materials: one mesh of each for the whole building, so
// four floors take as many calls to draw as one. The floors kept ready stay apart.
function _dwInStack(root){
  const T = THREE, G = new Map(); root.updateMatrixWorld(true); const inv = new T.Matrix4().copy(root.matrixWorld).invert();
  root.children.forEach(f => { if(f.isMesh || !f.children.length) return; f.children.forEach(m => {
    if(!m.isMesh || m.isInstancedMesh || !m.visible || Array.isArray(m.material) || m.renderOrder || !m.geometry.attributes.position || m.material.transparent) return;
    const A = m.geometry.attributes, k = [m.material.uuid, m.castShadow ? 1 : 0, m.receiveShadow ? 1 : 0, m.geometry.index ? 1 : 0].concat(Object.keys(A).sort().map(n => n + A[n].itemSize + A[n].array.constructor.name + (A[n].normalized ? "n" : ""))).join("|");
    let L = G.get(k); if(!L) G.set(k, L = []); L.push(m); }); });
  let n = 0;
  G.forEach(L => {
    if(L.length < 2) return; const g = new T.BufferGeometry(), A0 = L[0].geometry.attributes, vs = L.map(m => m.geometry.attributes.position.count), nv = vs.reduce((a, b) => a + b, 0), v = new T.Vector3(), M = new T.Matrix4();
    for(const k in A0){ const a = A0[k], out = new a.array.constructor(nv * a.itemSize); let at = 0; L.forEach(m => { const s = m.geometry.attributes[k].array; out.set(s, at);
      if(k === "position"){ M.multiplyMatrices(inv, m.matrixWorld); const e = M.elements, plain = Math.abs(e[0] - 1) + Math.abs(e[5] - 1) + Math.abs(e[10] - 1) < 1e-9; for(let i = at; i < at + s.length; i += 3){ if(plain){ out[i] += e[12]; out[i + 1] += e[13]; out[i + 2] += e[14]; } else { v.set(out[i], out[i + 1], out[i + 2]).applyMatrix4(M); out[i] = v.x; out[i + 1] = v.y; out[i + 2] = v.z; } } }
      at += s.length; }); g.setAttribute(k, new T.BufferAttribute(out, a.itemSize, a.normalized)); }
    if(L[0].geometry.index){ const ni = L.reduce((a, m) => a + m.geometry.index.count, 0), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let at = 0, b = 0; L.forEach((m, j) => { const s = m.geometry.index.array; for(let i = 0; i < s.length; i++) ix[at + i] = s[i] + b; at += s.length; b += vs[j]; }); g.setIndex(new T.BufferAttribute(ix, 1)); }
    const q = new T.Mesh(g, L[0].material); q.castShadow = L[0].castShadow; q.receiveShadow = L[0].receiveShadow; q.userData = {nb:1, mg:1, st:1}; L.forEach(m => m.parent.remove(m)); root.add(q); n++;
  });
  return n;
}
const _dwInFin0 = dwRlFinish;
dwRlFinish = function(S, R, o){ const was = S && S.rl === S.root; _dwInFin0(S, R, o); if(S && S.bl && S.R && !S.lite && !was && S.root && !dsW(S)) try{ _dwInStack(S.root); S.root.updateMatrixWorld(true); }catch(e){ console.warn("3d floors", e); } };

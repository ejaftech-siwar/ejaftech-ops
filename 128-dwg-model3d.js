// Girêk — ELV Drawings (v371) · the 3D files: repeated things once, turning parts on their hinges
// ═══════════════════════════════════════════════════════════════════════════
//  1 Instancing in the files: up to v370 a GLB wrote the same chair forty
//    times, corner by corner, and the 3D DXF the same car sixty times as loose
//    faces. Now the GLB holds the chair once with forty places (nodes), the
//    DXF a block with its inserts: smaller, and AutoCAD can count, pick and
//    move each of them. What the model looks like is the same to the corner.
//  2 Materials: the slope and the roughness of a finish (122) go into the GLB
//    as its own normal and roughness pictures, a car's clear coat with them.
//  6 Rigging: a door leaf, the arm of a barrier, the wing of a gate, the head
//    of a PTZ camera and a rack's door are parts of their own, with their
//    origin on the hinge: in Blender or AutoCAD they turn as they should. On
//    request the GLB also holds the movement (doors open and close).
//  OBJ stays as it was: the format knows no places and no hinges.
// ═══════════════════════════════════════════════════════════════════════════
// Names for the parts while a file is made: each device and piece of furniture under its own tag
const _dwMxAt0 = dwRlAt; dwRlAt = window.dwRlAt = function(it, f){
  const r = _dwMx && _dw3 && _dw3.root; if(!r) return _dwMxAt0(it, f); const n = r.children.length, v = _dwMxAt0(it, f), lb = _dwMxLb(it); for(let i = n; i < r.children.length; i++){ const g = r.children[i]; if(!g.name){ g.name = String(it.tag || "").trim() || lb; g.userData.kn = lb; } } return v;
};
const _dwMxFx0 = _dw3Fx; _dw3Fx = function(f, root, X, Y, mat, cut){ if(!_dwMx) return _dwMxFx0(f, root, X, Y, mat, cut); const n = root.children.length, v = _dwMxFx0(f, root, X, Y, mat, cut); { const lb = _dwMxLb(f); for(let i = n; i < root.children.length; i++){ const g = root.children[i]; if(!g.name){ g.name = lb; g.userData.kn = lb; } } } return v; };
const _dwMxOp0 = dwRfOpen; dwRfOpen = function(S, root, X, Y, mat, oi, o, r, u, H, ht, sill, win){ if(!_dwMx) return _dwMxOp0(S, root, X, Y, mat, oi, o, r, u, H, ht, sill, win); const n = root.children.length, v = _dwMxOp0(S, root, X, Y, mat, oi, o, r, u, H, ht, sill, win); { const lb = win ? "Window" : "Door frame"; for(let i = n; i < root.children.length; i++){ const g = root.children[i]; if(!g.name){ g.name = `${o.tag || ""} ${win ? "" : "frame"}`.trim() || lb; g.userData.kn = lb; } } } return v; };
function _dwMxLb(it){ if(!it || !it.k) return "Part"; const F = typeof DW_FX !== "undefined" && DW_FX[it.k]; const sh = v => String(v).replace(/\s*\(.*$/, "").replace(/,.*$/, "").trim() || "Part"; if(F && F.lb) return sh(F.lb); try{ const K = dwKind(it.k); return sh(K && K.lb || "Part"); }catch(e){ return "Part"; } }
const _dwMxName = o => { for(let q = o; q; q = q.parent) if(q.name && q.type !== "Scene") return q.name; return ""; };
const _dwMxKind = o => { for(let q = o; q; q = q.parent) if(q.userData && q.userData.kn) return q !== o && /^Parking bays/.test(q.userData.kn) ? "Car" : q.userData.kn; return ""; };
// What turns: k → [axis, how far (radians), its origin in the thing's own axes from its measures b]
const DW_MX_TURN = {boom:["x", 1.4, () => [0, 0.02, 0.86]], "gsw1":["z", -1.45, b => [0, b.max.y, 0]], "gsw-1":["z", 1.45, b => [0, b.min.y, 0]], rkd:["z", -1.9, b => [b.min.x, b.min.y, 0]], rkd2:["z", 1.9, b => [b.min.x, b.max.y, 0]], ptz:["z", 0, () => [0, 0, 0]]};
const DW_MX_NM = {boom:"arm", "gsw1":"wing", "gsw-1":"wing", rkd:"door", rkd2:"door, second leaf", ptz:"head"};

// The triangles of these meshes, in the axes whose inverse is inv
function _dwMxPart(L, inv, o){
  const T = THREE, r = new T.Group(); L.forEach(m => { const q = new T.Mesh(m.geometry, m.material); q.userData = m.userData; q.visible = m.visible; q.matrixAutoUpdate = false; q.matrix.multiplyMatrices(inv, m.matrixWorld); r.add(q); }); return _dw3xTris({root:r}, o);
}
// As _dw3xTris (37), with inst: [{nm, groups, verts, at:[{nm, m (Matrix4), rig}]}] for what is kept once or turns
function dwMxTris(S, o){
  o = o || {}; const T = THREE, dxf = o.kind === "dxf", root = S.root, all = [], hid = [], rig = new Map(), meshes = g => { const L = []; g.traverse(m => { if(m.isMesh && m.geometry && m.geometry.attributes.position && m.geometry.type !== "PlaneGeometry") L.push(m); }); return L; }, inv = M => new T.Matrix4().copy(M).invert();
  root.updateMatrixWorld(true); const inside = g => { for(let q = g; q; q = q.parent) if(q === root) return true; return false; };
  // door leaves: their group stands on the hinge (73)
  (S.mx || []).forEach(t => { if(!inside(t.g)) return; const w = a => { const d = t.A(a) - t.A(t.a0); return Math.abs(d) < 1e-9 ? 0 : Math.atan2(Math.sin(d), Math.cos(d)); }; rig.set(t.g, {nm:t.nm, ax:"z", q0:w(0), q1:w(t.a0 > 0.35 ? t.a0 : Math.PI / 2)}); });
  // moving parts of a device
  root.children.forEach(g => { const by = {}; g.traverse(m => { const k = m.isMesh && m.userData.mv; if(k && DW_MX_TURN[k] && m.geometry.attributes.position) (by[k] = by[k] || []).push(m); }); const ks = Object.keys(by); if(!ks.length) return; g.userData.rig = 1;
    ks.forEach(k => { const [ax, an, at] = DW_MX_TURN[k], I = inv(g.matrixWorld), b = new T.Box3(), c = new T.Box3(); by[k].forEach(m => { if(!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(c.copy(m.geometry.boundingBox).applyMatrix4(new T.Matrix4().multiplyMatrices(I, m.matrixWorld))); }); const P = at(b), M = new T.Matrix4().multiplyMatrices(g.matrixWorld, new T.Matrix4().makeTranslation(P[0], P[1], P[2])); all.push({L:by[k], M:[M], nm:[`${_dwMxName(g)} ${DW_MX_NM[k]}`.trim()], kn:`${_dwMxKind(g)} ${DW_MX_NM[k]}`.trim(), rig:[{ax, q0:0, q1:an}]}); }); });
  const flat = M => { const e = M.elements; return Math.abs(e[2]) + Math.abs(e[6]) + Math.abs(e[8]) + Math.abs(e[9]) < 1e-5; };      // a block of the DXF is turned round the upright only
  const w0 = Object.assign({}, DW_IN); let C = []; Object.assign(DW_IN, {min:2, nv:500, gain:dxf ? 40 : 120}); try{ C = _dwInFind(root, null); }catch(e){ console.warn("3d file repeats", e); } finally { Object.assign(DW_IN, w0); }      // whole things, not the screws of one
  const got = new Set(); C.forEach(c => { const N = c.nodes.filter(n => !dxf || flat(n.matrixWorld)); if(N.length < 2) return; N.forEach(n => got.add(n)); all.push({L:meshes(N[0]), M:N.map(n => n.matrixWorld.clone()), nm:N.map(n => rig.has(n) ? rig.get(n).nm : _dwMxName(n)), kn:rig.has(N[0]) ? "Door leaf" : _dwMxKind(N[0]) || _dwMxName(N[0]), rig:N.map(n => rig.get(n) || null), more:N.slice(1)}); });
  rig.forEach((r, g) => { if(!got.has(g) && ![...got].some(n => { let q = g; while(q && q !== n) q = q.parent; return !!q; })) all.push({L:meshes(g), M:[g.matrixWorld.clone()], nm:[r.nm], kn:"Door leaf", rig:[r]}); });
  const inst = []; let own = 0, sum = 0, cut = false;
  all.forEach(q => { if(!q.L.length || dxf && !q.M.every(flat)) return; const D = _dwMxPart(q.L, inv(q.M[0]), o); if(!D.groups.length) return; inst.push({nm:q.kn || "Part", groups:D.groups, verts:D.verts, at:q.M.map((m, i) => ({nm:q.nm[i] || q.kn || "Part", m, rig:q.rig ? q.rig[i] : null}))}); own += D.verts; sum += D.verts * q.M.length; cut = cut || D.cut; q.L.concat(...(q.more || []).map(meshes)).forEach(m => { if(m.visible){ m.visible = false; hid.push(m); } }); });
  let M; try{ M = _dw3xTris(S, o); } finally { hid.forEach(m => { m.visible = true; }); }
  return {groups:M.groups, inst, verts:M.verts + sum, own:M.verts + own, cut:M.cut || cut};
}

// A floor's own parts into its building: the same chair of another floor is found again by its corners, so a tower of
// ten floors has it once
function _dwMxJoin(g, M, dz, nm){
  (M.inst || []).forEach(q => {
    const at = q.at.map(t => { const m = t.m.clone(); m.elements[14] += dz; return {nm:`${nm} ${t.nm}`, m, rig:t.rig, fl:nm}; }), key = _dwMxSig(q.groups), was = g.inst.find(x => x.key === key); g.verts += q.verts * q.at.length;
    if(was) was.at.push(...at); else g.inst.push({key, nm:q.nm, groups:q.groups, verts:q.verts, at});
  });
}
function _dwMxSig(L){ if(L.sig) return L.sig; let h = 0; const n = v => { h = (Math.imul(h, 31) + Math.round(v * 1e4)) | 0; }; const t = L.map(G => { h = 0; G.pos.forEach(n); if(G.uv) G.uv.forEach(n); return [G.hex, G.a, G.nm, G.m || "", G.tex ? G.tex.id : "", G.pos.length, h].join(","); }).join("|"); Object.defineProperty(L, "sig", {value:t}); return t; }

// ── In the GLB ──────────────────────────────────────────────────────────────
// Z up → Y up for a place: position, turn and scale of a node
function _dwMxTrs(M){ const T = THREE, C = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(); new T.Matrix4().multiplyMatrices(C, M).multiply(new T.Matrix4().copy(C).invert()).decompose(p, q, s); const r = (v, k) => Math.round(v * k) / k; return {p:[r(p.x, 1e5), r(p.y, 1e5), r(p.z, 1e5)], q:[q.x, q.y, q.z, q.w].map(v => r(v, 1e7)), s:[r(s.x, 1e5), r(s.y, 1e5), r(s.z, 1e5)]}; }
function _dwMxTurn(M, ax, an){ const T = THREE, v = ax === "x" ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1); return _dwMxTrs(new T.Matrix4().multiplyMatrices(M, new T.Matrix4().makeRotationAxis(v, an))); }
// The slope and the roughness of a finish as the two pictures a GLB has for them: {n, r} PNG bytes. The relief of 122
// holds the slope in red and green and the roughness in blue, its rows from the bottom
const _dwMxPc = {};
function dwMxFinish(G){
  const id = G && G.tex && G.tex.id || "", k = id.replace(/^(finish_|gk-)/, ""); if(typeof dwSfRelief !== "function" || typeof DW_SF_REL === "undefined" || !DW_SF_REL[k] || typeof document === "undefined") return null; if(_dwMxPc[k] !== undefined) return _dwMxPc[k]; let out = null;
  try{
    const t = dwSfRelief(k), im = t.image, w = im.width, h = im.height, mk = f => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), q = g.createImageData(w, h); for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const a = 4 * ((h - 1 - y) * w + x), b = 4 * (y * w + x), v = f(im.data[a], im.data[a + 1], im.data[a + 2]); q.data[b] = v[0]; q.data[b + 1] = v[1]; q.data[b + 2] = v[2]; q.data[b + 3] = 255; } g.putImageData(q, 0, 0); const u = c.toDataURL("image/png"); return u && u.indexOf("base64,") > 0 ? _dwUnB64(u.split(",")[1]) : null; };
    const n = mk((r, g) => { const x = r / 127.5 - 1, y = g / 127.5 - 1; return [r, g, Math.round((Math.sqrt(Math.max(0, 1 - x * x - y * y)) + 1) * 127.5)]; }), r = mk((a, b, c) => [0, Math.min(255, c * 2 * 0.9), 0]); if(n && r) out = {n, r};
  }catch(e){ console.warn("3d file finish", e); } return (_dwMxPc[k] = out);
}
Object.assign(window, {dwMxTris, dwMxFinish});
// Answers when this file has loaded.
function _dwModelReady(){ return true; }

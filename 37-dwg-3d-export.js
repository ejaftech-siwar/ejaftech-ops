// Girêk — ELV Drawings (v301) · 3D export
// ═══════════════════════════════════════════════════════════════════════════
//  3D EXPORT
//  The 3D view (32-dwg-threed.js) builds the model on the phone; this writes
//  it out, with nothing sent anywhere:
//    Picture   a PNG of the model, from above at an angle (iso) or from the top
//    PDF       a "3D views" sheet (iso and top) after the plan, and (v318) a
//              "3D elevations" sheet: front, back and both sides
//    GLB       the model as one glTF binary file: opens in Windows 3D Viewer,
//              Blender, and the 3D / AR viewers on Android and the web
//    OBJ       the model and its colours (.obj + .mtl in one .zip): Blender,
//              3ds Max, Rhino and most 3D programs
//    DXF 3D    the model as 3D faces in the drawing's own coordinates, so it
//              sits on top of the plan's DXF in AutoCAD (3D views, Orbit)
//  Sizes are in metres in GLB and OBJ, and in drawing units in the DXF.
//  Labels and the see-through camera cones stay out of the model files.
// ═══════════════════════════════════════════════════════════════════════════

// Build the 3D scene for a drawing without opening the 3D view.
async function _dw3xBuild(d, opt){
  if(!dwUpm(d)) { toast("The 3D export needs a scale — calibrate the drawing first"); return null; }
  if(!(d.walls || []).some(w => w.ty !== "sep") && !(d.items || []).length){ toast("Draw the walls first — the 3D export builds them up from the plan"); return null; }
  if(!await needLib("THREE", "the 3D export")) return null;
  return _dw3xScene(d, opt);
}
// v371: while a file is made that keeps repeated things once (128), the door leaves put their hinges in here (73)
let _dwMx = null;
// v345: the same without waiting, for the floors of a building (three.js is loaded by then).
function _dw3xScene(d, opt){
  const T = THREE;
  const S = {E:_dwE, d, scene:new T.Scene(), opt:Object.assign({dev:true, cov:false, lbl:false, cut:false}, opt || {}),
    tgt:new T.Vector3(), rad:30, th:-Math.PI * 0.62, ph:0.95, ptr:new Map(), headless:true};
  S.scene.background = new T.Color("#FFFFFF");
  S.hemi = new T.HemisphereLight(0xffffff, 0xc3cbd3, 0.92); S.scene.add(S.hemi);
  S.sun = new T.DirectionalLight(0xffffff, 0.34); S.scene.add(S.sun); S.scene.add(S.sun.target);
  const prev = _dw3;
  _dw3 = S; S.mx = _dwMx = S.opt.inst && typeof dwMxTris === "function" ? [] : null;
  // v348: how finely the parts are drawn is this scene's own, not what the last view left behind
  try{ if(typeof dwRlFit === "function" && dwRlOk()) S.det = dwRlFit(S, _dw3Build, S.opt.det != null ? S.opt.det : dwRlDetOf(d), S.opt.max); else _dw3Build(); } finally { _dw3 = prev; _dwMx = null; }
  S.scene.fog = null;
  S.root.updateMatrixWorld(true);
  return S;
}
function _dw3xFree(S){ try{ if(S && S.root) _dw3Dispose(S.root); }catch(e){} }
// v318: the views of the 3D view's buttons (Iso, Top, Front, Back, Side) for pictures and the PDF.
const DW3X_VIEWS = {
  iso:{ph:0.95, th:-Math.PI * 0.62, lb:"Iso view", f:""},
  top:{ph:0.012, th:-Math.PI / 2, lb:"Top view", f:" top"},
  front:{ph:1.5, th:-Math.PI / 2, lb:"Front elevation", f:" front"},
  back:{ph:1.5, th:Math.PI / 2, lb:"Back elevation", f:" back"},
  right:{ph:1.5, th:0, lb:"Right side elevation", f:" right side"},
  left:{ph:1.5, th:Math.PI, lb:"Left side elevation", f:" left side"}
};
const DW3X_ELEV = ["front", "right", "back", "left"];
// Aim a camera at the model the way the 3D view's Iso and Top buttons do.
function _dw3xAim(S, view, aspect){
  const T = THREE;
  S.cam = new T.PerspectiveCamera(40, aspect || 1, 0.05, 5000); S.cam.up.set(0, 0, 1);
  const V = DW3X_VIEWS[view] || DW3X_VIEWS.iso;
  S.ph = V.ph; S.th = V.th;
  const prev = _dw3;
  _dw3 = S;
  try{ _dw3Fit(); } finally { _dw3 = prev; }
  const sp = Math.sin(S.ph);
  S.cam.position.set(S.tgt.x + S.rad * sp * Math.cos(S.th), S.tgt.y + S.rad * sp * Math.sin(S.th), S.tgt.z + S.rad * Math.cos(S.ph));
  S.cam.near = Math.max(0.02, S.rad / 400); S.cam.far = S.rad + S.size * 30; S.cam.updateProjectionMatrix();
  S.cam.lookAt(S.tgt);
}
// A picture of the model: a PNG data URL, or "" when the phone has no WebGL.
function _dw3xShot(S, view, w, h){
  const T = THREE, cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  let R;
  try{ R = new T.WebGLRenderer({canvas:cv, antialias:true, preserveDrawingBuffer:true}); }catch(e){ return ""; }
  try{
    R.setPixelRatio(1); R.setSize(w, h, false);
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    S.sun.castShadow = true; S.sun.shadow.mapSize.set(2048, 2048); S.sun.shadow.bias = -0.0004;
    if(typeof dwRlFinish === "function") dwRlFinish(S, R);      // v348: real materials and light in the pictures and the PDF sheets
    _dw3xAim(S, view, w / h);
    R.render(S.scene, S.cam);
    return cv.toDataURL("image/png");
  } catch(e){ return ""; }
  finally { try{ R.dispose(); R.forceContextLoss(); }catch(e){} }
}

// ── The model's triangles, grouped by colour ─────────────────────────────────
// Each group: {hex, c:[r,g,b] 0…1, a (opacity), pos:[x,y,z,…], nrm:[…]} in
// metres, Z up, centred on the building as the 3D view is.
const DW3X_MAXV = 3000000;
function _dw3xTris(S, o){
  const txs = !!(o && o.tx) && typeof dwRlTex === "function", tuv = [0, 0], ts = new THREE.Vector3();
  const T = THREE, groups = new Map(), v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();
  const a0 = new T.Vector3(), a1 = new T.Vector3(), a2 = new T.Vector3();
  let total = 0, cut = false;
  S.root.updateMatrixWorld(true);
  S.root.traverse(o => {
    if(cut || !o.isMesh || !o.visible || !o.geometry) return;
    const g = o.geometry, P = g.attributes && g.attributes.position, N = g.attributes && g.attributes.normal;
    if(!P || g.type === "PlaneGeometry") return;          // the ground under the building stays out
    const mats = Array.isArray(o.material) ? o.material : [o.material], idx = g.index, cnt = idx ? idx.count : P.count;
    const parts = g.groups && g.groups.length ? g.groups : [{start:0, count:cnt, materialIndex:0}];
    const M = o.matrixWorld, flip = M.determinant() < 0;
    nm.getNormalMatrix(M);
    for(const gr of parts){
      const mt = mats[gr.materialIndex || 0] || mats[0];
      if(!mt || mt.visible === false || (mt.userData && mt.userData.noex)) continue;      // v348: loose leaves are pictures on cards: only on the screen
      const al = mt.transparent ? (mt.opacity == null ? 1 : mt.opacity) : 1;
      if(al < 0.15) continue;                              // camera cones and other veils
      // v328: one group per colour and material name, so each wall type keeps its own
      // name (and its finish picture, where the face has texture co-ordinates)
      const col = mt.color || new T.Color(0xcccccc), tx = _dw3xTexOf(mt, g) || (txs ? _dw3xFinTex(mt) : null), rm = typeof _dwRlByName === "function" ? (mt.userData && mt.userData.rl && mt.userData.rl.m || _dwRlByName(mt.name || "") || "") : "", key = col.getHexString() + "|" + al.toFixed(2) + "|" + (mt.name || "") + "|" + (tx ? tx.id : "") + "|" + rm;
      let G = groups.get(key);
      if(!G){ G = {hex:col.getHexString(), c:[col.r, col.g, col.b], a:al, nm:String(mt.name || ""), pos:[], nrm:[]}; if(rm) G.m = rm; if(tx){ G.tex = tx; G.uv = []; } groups.set(key, G); }
      const UV = G.uv && !G.tex.box ? g.attributes.uv : null, BX = G.uv && G.tex.box && N; let bs, bl, bo; if(BX){ ts.setFromMatrixScale(M); bs = [ts.x, ts.y, ts.z]; bl = _dwRlLong(g); bo = ((M.elements[12] * 7.13 + M.elements[13] * 3.77) % 1 + 1) % 1 * 0.37; }
      const end = Math.min(cnt, gr.start + gr.count), ord = flip ? [0, 2, 1] : [0, 1, 2];
      for(let i = gr.start; i + 2 < end; i += 3){
        if(total >= DW3X_MAXV){ cut = true; break; }
        const k = [i, i + 1, i + 2].map(j => idx ? idx.getX(j) : j);
        a0.fromBufferAttribute(P, k[0]).applyMatrix4(M); a1.fromBufferAttribute(P, k[1]).applyMatrix4(M); a2.fromBufferAttribute(P, k[2]).applyMatrix4(M);
        const fx = (a1.y - a0.y) * (a2.z - a0.z) - (a1.z - a0.z) * (a2.y - a0.y), fy = (a1.z - a0.z) * (a2.x - a0.x) - (a1.x - a0.x) * (a2.z - a0.z), fz = (a1.x - a0.x) * (a2.y - a0.y) - (a1.y - a0.y) * (a2.x - a0.x);
        const fl = Math.hypot(fx, fy, fz);
        if(fl < 1e-12) continue;                           // a flat sliver
        for(const j of ord){
          v.fromBufferAttribute(P, k[j]).applyMatrix4(M); G.pos.push(v.x, v.y, v.z);
          if(N){ n.fromBufferAttribute(N, k[j]).applyMatrix3(nm).normalize(); G.nrm.push(n.x, n.y, n.z); }
          else G.nrm.push(fx / fl, fy / fl, fz / fl);
          if(UV) G.uv.push(UV.getX(k[j]) * G.tex.rx, UV.getY(k[j]) * G.tex.ry);
          else if(BX){ _dwRlUV(P, N, k[j], bl, tuv, bs, bo); G.uv.push(tuv[0] * G.tex.rx, tuv[1] * G.tex.ry); }
          total++;
        }
      }
    }
  });
  return {groups:[...groups.values()].filter(G => G.pos.length), verts:total, cut};
}
// A material's finish picture, when it has one and the face has texture
// co-ordinates: {id, rx, ry, png()} — the repeat goes into the co-ordinates.
function _dw3xTexOf(mt, g){
  const t = mt && mt.map, im = t && t.image;
  if(!im || !g.attributes || !g.attributes.uv || typeof im.toDataURL !== "function") return null;
  const id = t.name || "tex";
  return {id, rx:t.repeat ? t.repeat.x : 1, ry:t.repeat ? t.repeat.y : 1, png:() => { try{ const u = im.toDataURL("image/png"); return u && u.indexOf("base64,") > 0 ? _dwUnB64(u.split(",")[1]) : null; }catch(e){ return null; } }};
}
// v348: the picture of a named finish (oak, fabric, concrete…) for a part that has no picture of its own
const DW3X_FIN = /^(wood|fabric|conc|granite|asphalt|grass|pave|carpet|tile60|tile30|gravel|soil|bark)$/;
function _dw3xFinTex(mt){
  const k = mt && mt.userData && mt.userData.rl && mt.userData.rl.tx, t = k && DW3X_FIN.test(k) ? dwRlTex(k) : null, im = t && t.image; if(!im || typeof im.toDataURL !== "function") return null;
  return {id:"finish_" + k, box:1, rx:t.repeat.x, ry:t.repeat.y, png:() => { try{ const u = im.toDataURL("image/png"); return u && u.indexOf("base64,") > 0 ? _dwUnB64(u.split(",")[1]) : null; }catch(e){ return null; } }};
}
// v348: corners that are the same point, direction and picture place are written once and
// pointed at: {n, ix (a corner → its number), at (a number → its first corner)}. Files a third of the size.
function _dw3xWeld(G){
  const P = G.pos, N = G.nrm, U = G.uv && G.uv.length === P.length / 3 * 2 ? G.uv : null, nv = P.length / 3; let sz = 16; while(sz < nv * 2) sz *= 2;
  const tab = new Int32Array(sz).fill(-1), ix = new Uint32Array(nv), at = new Uint32Array(nv), Q = new Int32Array(nv * 8), q = [0, 0, 0, 0, 0, 0, 0, 0]; let n = 0;
  for(let i = 0; i < nv; i++){
    for(let k = 0; k < 3; k++){ q[k] = Math.round(P[3 * i + k] * 1e5) | 0; q[3 + k] = Math.round(N[3 * i + k] * 1e3) | 0; }
    if(U){ q[6] = Math.round(U[2 * i] * 1e4) | 0; q[7] = Math.round(U[2 * i + 1] * 1e4) | 0; }
    let h = 0; for(let k = 0; k < 8; k++) h = (Math.imul(h ^ q[k], 0x9E3779B1) ^ (h >>> 13)) | 0; h = (h ^ (h >>> 16)) & (sz - 1);
    for(;;){
      const j = tab[h];
      if(j < 0){ tab[h] = n; at[n] = i; for(let k = 0; k < 8; k++) Q[8 * n + k] = q[k]; ix[i] = n++; break; }
      let same = true; for(let k = 0; k < 8; k++) if(Q[8 * j + k] !== q[k]){ same = false; break; }
      if(same){ ix[i] = j; break; }
      h = (h + 1) & (sz - 1);
    }
  }
  return {n, ix, at};
}
// How a finish shines in a glTF viewer: [roughness, metal]
function _dw3xPbr(G){ const m = typeof DW_RL_M !== "undefined" && (DW_RL_M[G.m] || (typeof _dwRlClass === "function" && G.a >= 0.6 ? DW_RL_M[_dwRlClass(G.hex)] : null)); return m ? [Math.round(m[0] * 100) / 100, m[1] > 0.5 ? Math.round(m[1] * 100) / 100 : 0] : [G.a < 0.6 ? 0.1 : 0.85, 0]; }
// A name for a layer, a material or a file: letters, digits and _ only.
const _dw3xNm = s => String(s || "").normalize("NFKD").replace(/[^\w]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 24);
const _dw3xLin = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

// glTF 2.0 binary (.glb): Y up, metres, one material per colour.
function dw3xGlb(M, name, o){
  o = o || {}; const views = [], acc = [], mats = [], bins = [];
  let off = 0;
  const addView = (arr, tg) => {
    const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    views.push({buffer:0, byteOffset:off, byteLength:b.length, target:tg || 34962});
    bins.push(b); off += b.length;
    const pad = (4 - off % 4) % 4; if(pad){ bins.push(new Uint8Array(pad)); off += pad; }
    return views.length - 1;
  };
  const images = [], textures = [], texIx = new Map();
  const addRaw = (b) => {
    views.push({buffer:0, byteOffset:off, byteLength:b.length});
    bins.push(b); off += b.length;
    const pad = (4 - off % 4) % 4; if(pad){ bins.push(new Uint8Array(pad)); off += pad; }
    return views.length - 1;
  };
  // v328: a wall's finish picture as a texture, once per finish
  const texOf = tx => {
    if(texIx.has(tx.id)) return texIx.get(tx.id);
    const png = tx.png(); let ix = null;
    if(png && png.length){ images.push({bufferView:addRaw(png), mimeType:"image/png", name:tx.id}); textures.push({sampler:0, source:images.length - 1}); ix = textures.length - 1; }
    texIx.set(tx.id, ix); return ix;
  };
  // v371: a material once, however many parts have it; a finish with its slope and roughness, a car's paint with its clear coat
  const matIx = new Map(), used = new Set(), finOf = new Map();
  const matOf = (G, ti) => {
    const key = [G.hex, G.a, G.nm, G.m || "", ti == null ? "" : ti].join("|"); if(matIx.has(key)) return matIx.get(key);
    const pbr = {baseColorFactor:[_dw3xLin(G.c[0]), _dw3xLin(G.c[1]), _dw3xLin(G.c[2]), G.a], metallicFactor:0, roughnessFactor:0.85}, rg = _dw3xPbr(G); pbr.metallicFactor = rg[1]; pbr.roughnessFactor = rg[0];
    const m = {name:(G.nm ? G.nm + " " : "") + "#" + G.hex.toUpperCase(), doubleSided:true, alphaMode:G.a < 1 ? "BLEND" : "OPAQUE", pbrMetallicRoughness:pbr};
    if(ti != null){
      pbr.baseColorTexture = {index:ti}; if(!finOf.has(ti)){ const q = M.inst && typeof dwMxFinish === "function" ? dwMxFinish(G) : null, add = (b, n) => { images.push({bufferView:addRaw(b), mimeType:"image/png", name:n}); textures.push({sampler:0, source:images.length - 1}); return textures.length - 1; }; finOf.set(ti, q ? [add(q.n, G.tex.id + "_slope"), add(q.r, G.tex.id + "_rough")] : null); }
      const f = finOf.get(ti); if(f){ m.normalTexture = {index:f[0]}; pbr.metallicRoughnessTexture = {index:f[1]}; pbr.metallicFactor = Math.min(1, pbr.metallicFactor); pbr.roughnessFactor = Math.min(1, Math.round(pbr.roughnessFactor / 0.9 * 100) / 100); }
    }
    if(M.inst && G.m === "body"){ m.extensions = {KHR_materials_clearcoat:{clearcoatFactor:1, clearcoatRoughnessFactor:0.05}}; used.add("KHR_materials_clearcoat"); }
    mats.push(m); matIx.set(key, mats.length - 1); return mats.length - 1;
  };
  const primsOf = groups => groups.map(G => {
    const W = _dw3xWeld(G), nv = W.n, P = new Float32Array(nv * 3), N = new Float32Array(nv * 3);
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for(let i = 0; i < nv; i++){
      const s = W.at[i], x = G.pos[3 * s], y = G.pos[3 * s + 1], z = G.pos[3 * s + 2];
      const q = [x, z, -y];                                // Z up → Y up
      for(let k = 0; k < 3; k++){ P[3 * i + k] = q[k]; if(q[k] < mn[k]) mn[k] = q[k]; if(q[k] > mx[k]) mx[k] = q[k]; }
      N[3 * i] = G.nrm[3 * s]; N[3 * i + 1] = G.nrm[3 * s + 2]; N[3 * i + 2] = -G.nrm[3 * s + 1];
    }
    const vp = addView(P), vn = addView(N);
    acc.push({bufferView:vp, componentType:5126, count:nv, type:"VEC3", min:mn.map(Math.fround), max:mx.map(Math.fround)});
    acc.push({bufferView:vn, componentType:5126, count:nv, type:"VEC3"});
    const at = {POSITION:acc.length - 2, NORMAL:acc.length - 1};
    const ti = G.tex && G.uv && G.uv.length === G.pos.length / 3 * 2 ? texOf(G.tex) : null;
    if(ti != null){
      const U = new Float32Array(nv * 2);
      for(let i = 0; i < nv; i++){ U[2 * i] = G.uv[2 * W.at[i]]; U[2 * i + 1] = 1 - G.uv[2 * W.at[i] + 1]; }    // glTF reads v from the top
      acc.push({bufferView:addView(U), componentType:5126, count:nv, type:"VEC2"}); at.TEXCOORD_0 = acc.length - 1;
    }
    const I = nv > 65535 ? W.ix : new Uint16Array(W.ix); acc.push({bufferView:addView(I, 34963), componentType:nv > 65535 ? 5125 : 5123, count:I.length, type:"SCALAR"});
    return {attributes:at, indices:acc.length - 1, material:matOf(G, ti), mode:4};
  });
  const main = String(name || "Building"), meshes = [], nodes = [], root = {name:main}; if(M.groups.length){ meshes.push({name:main, primitives:primsOf(M.groups)}); root.mesh = 0; } nodes.push(root);
  // v371: what is repeated is one mesh with many places; what turns stands on its hinge
  const kids = [], anim = []; (M.inst || []).forEach(q => {
    meshes.push({name:q.nm, primitives:primsOf(q.groups)}); const mi = meshes.length - 1;
    q.at.forEach(t => { const T = _dwMxTrs(t.m), n = {name:t.nm, mesh:mi}; if(T.p.some(v => v)) n.translation = T.p; if(Math.abs(T.q[3]) < 0.9999999) n.rotation = T.q; if(T.s.some(v => v !== 1)) n.scale = T.s; nodes.push(n); kids.push(nodes.length - 1); if(o.anim && t.rig && (t.rig.q0 || t.rig.q1)) anim.push([nodes.length - 1, [t.rig.q0, t.rig.q1, t.rig.q1, t.rig.q0].map(a => _dwMxTurn(t.m, t.rig.ax, a).q)]); });
  }); if(kids.length) root.children = kids;
  const json = {asset:{version:"2.0", generator:"Girêk Drawings"}, scene:0, scenes:[{nodes:[0]}], nodes, meshes, materials:mats};
  if(anim.length){ const t = new Float32Array([0, 1.6, 3, 4.6]), ti = (acc.push({bufferView:addRaw(new Uint8Array(t.buffer)), componentType:5126, count:4, type:"SCALAR", min:[0], max:[t[3]]}), acc.length - 1); json.animations = [{name:"Doors open and close", samplers:anim.map(([, Q]) => { acc.push({bufferView:addRaw(new Uint8Array(new Float32Array(Q.flat()).buffer)), componentType:5126, count:4, type:"VEC4"}); return {input:ti, output:acc.length - 1, interpolation:"LINEAR"}; }), channels:anim.map(([n], i) => ({sampler:i, target:{node:n, path:"rotation"}}))}]; }
  Object.assign(json, {accessors:acc, bufferViews:views, buffers:[{byteLength:off}]}); if(used.size) json.extensionsUsed = [...used];
  if(images.length){ json.images = images; json.textures = textures; json.samplers = [{magFilter:9729, minFilter:9987, wrapS:10497, wrapT:10497}]; }
  let js = new TextEncoder().encode(JSON.stringify(json));
  const jpad = (4 - js.length % 4) % 4;
  if(jpad){ const t = new Uint8Array(js.length + jpad); t.set(js); t.fill(0x20, js.length); js = t; }
  const total = 12 + 8 + js.length + 8 + off, out = new Uint8Array(total), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, js.length, true); dv.setUint32(16, 0x4E4F534A, true); out.set(js, 20);
  let p = 20 + js.length;
  dv.setUint32(p, off, true); dv.setUint32(p + 4, 0x004E4942, true); p += 8;
  bins.forEach(b => { out.set(b, p); p += b.length; });
  return out;
}
// Wavefront OBJ + MTL: Y up, metres; faces wound so outward is the front.
function dw3xObj(M, base){
  const mtl = ["# Girêk Drawings — colours of " + base + ".obj"], obj = ["# Girêk Drawings — 3D model, metres, Y up", "mtllib " + base + ".mtl"];
  const f6 = x => (Math.round(x * 1e6) / 1e6).toString();
  let vi = 1, ti = 1;
  const tex = [], texNm = new Map();
  M.groups.forEach((G, gi) => {
    const nm = "M" + String(gi + 1).padStart(2, "0") + "_" + (G.nm ? _dw3xNm(G.nm) + "_" : "") + G.hex.toUpperCase();
    mtl.push("", "newmtl " + nm, `Kd ${G.c.map(x => f6(x)).join(" ")}`, `Ka ${G.c.map(x => f6(x * 0.3)).join(" ")}`, ...(() => { const q = _dw3xPbr(G), k = q[1] > 0.5 ? 0.6 : q[0] < 0.4 ? 0.25 : 0; return k ? [`Ks ${k} ${k} ${k}`, "Ns " + Math.round(8 + 180 * (1 - q[0])), "illum 2"] : ["Ks 0 0 0", "illum 1"]; })(), `d ${f6(G.a)}`);
    // v328: the wall's finish picture beside the .obj, where there is one
    const nc = G.pos.length / 3, W = _dw3xWeld(G), nv = W.n;
    let uv = false;
    if(G.tex && G.uv && G.uv.length === nc * 2){
      if(!texNm.has(G.tex.id)){ const png = G.tex.png(), f = "finish_" + _dw3xNm(G.tex.id) + ".png"; if(png && png.length){ tex.push({name:f, data:png}); texNm.set(G.tex.id, f); } else texNm.set(G.tex.id, null); }
      const f = texNm.get(G.tex.id); if(f){ mtl.push("map_Kd " + f); uv = true; }
    }
    obj.push("", "g " + nm, "usemtl " + nm);
    const vs = new Array(nv), ns = new Array(nv), fs = new Array(nc / 3), ts = uv ? new Array(nv) : null, f4 = x => (Math.round(x * 1e4) / 1e4).toString();
    for(let k = 0; k < nv; k++){
      const i = W.at[k];
      vs[k] = `v ${f6(G.pos[3 * i])} ${f6(G.pos[3 * i + 2])} ${f6(-G.pos[3 * i + 1])}`;
      ns[k] = `vn ${f4(G.nrm[3 * i])} ${f4(G.nrm[3 * i + 2])} ${f4(-G.nrm[3 * i + 1])}`;
      if(uv) ts[k] = `vt ${f4(G.uv[2 * i])} ${f4(G.uv[2 * i + 1])}`;
    }
    for(let t = 0; t < nc / 3; t++){
      const a = [0, 1, 2].map(k => W.ix[3 * t + k]);
      fs[t] = "f " + a.map(k => uv ? `${vi + k}/${ti + k}/${vi + k}` : `${vi + k}//${vi + k}`).join(" ");
    }
    obj.push(vs.join("\n"), ns.join("\n"));
    if(uv){ obj.push(ts.join("\n")); ti += nv; }
    obj.push(fs.join("\n"));
    vi += nv;
  });
  return {obj:obj.join("\n") + "\n", mtl:mtl.join("\n") + "\n", tex};
}
// AutoCAD R12 DXF of 3DFACEs, in the drawing's own coordinates and units, so
// it lands exactly on the plan's DXF. One layer per colour.
function dw3xDxf(M, S){
  const u = dwUpm(S.d) || 1, cx = S.cx || 0, cy = S.cy || 0, out = [];
  const g = (c, v) => { out.push(String(c)); out.push(String(v)); };
  const nf = x => { const r = Math.round(x * 1e4) / 1e4; return Object.is(r, -0) ? "0" : String(r); };
  // v328: the layer carries the material's name too, as 3D-03-WALL_STONE_WALL-CDB78F
  const inst = M.inst || [], GG = M.groups.concat(...inst.map(q => q.groups)), key = G => [G.hex, G.a, G.nm, G.m || "", G.tex ? G.tex.id : ""].join("|"), layN = new Map(); GG.forEach(G => { if(!layN.has(key(G))) layN.set(key(G), layN.size); }); const uni = [...layN.keys()].map(k => GG.find(G => key(G) === k));      // v371: one layer for one material, also inside the blocks
  const lays = uni.map((G, i) => ({n:("3D-" + String(i + 1).padStart(2, "0") + "-" + (G.nm ? _dw3xNm(G.nm).toUpperCase() + "-" : "") + G.hex.toUpperCase()).slice(0, 31), c:dwNearestAci("#" + G.hex)}));
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  const wide = (x, y, z) => { if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; if(z < z0) z0 = z; if(z > z1) z1 = z; };
  const facesOf = (groups, ents, cx, cy) => { groups.forEach(G => {
    const L = lays[layN.get(key(G))].n, p = G.pos, same = (a, b) => Math.abs(p[a] - p[b]) < 1e-6 && Math.abs(p[a + 1] - p[b + 1]) < 1e-6 && Math.abs(p[a + 2] - p[b + 2]) < 1e-6;
    const nrm = i => { const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2], a = uy * vz - uz * vy, b = uz * vx - ux * vz, c = ux * vy - uy * vx, l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
    for(let i = 0; i + 8 < p.length; i += 9){
      const q = [];
      // v348: two triangles of one flat face go as one face with four corners
      if(i + 17 < p.length){
        const j = i + 9; let fo = 0;
        for(let e = 0; e < 9 && !fo; e += 3) for(let f = 0; f < 9; f += 3){ const a = i + e, b = i + (e + 3) % 9, c = i + (e + 6) % 9; if(same(b, j + f) && same(a, j + (f + 3) % 9)){ const o = j + (f + 6) % 9; fo = [a, o, b, c]; break; } }
        if(fo){ const a = nrm(i), b = nrm(j); if(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > 0.9995 && fo.every((k, m) => { const l = fo[(m + 1) % 4], r = fo[(m + 2) % 4], ux = p[l] - p[k], uy = p[l + 1] - p[k + 1], uz = p[l + 2] - p[k + 2], vx = p[r] - p[l], vy = p[r + 1] - p[l + 1], vz = p[r + 2] - p[l + 2]; return (uy * vz - uz * vy) * a[0] + (uz * vx - ux * vz) * a[1] + (ux * vy - uy * vx) * a[2] > 0; })){ for(const k of fo){ const x = p[k] * u + cx, y = p[k + 1] * u + cy, z = p[k + 2] * u; q.push(x, y, z); } ents.push(L, q); i += 9; continue; } }
      }
      for(let k = 0; k < 3; k++){
        const x = p[i + 3 * k] * u + cx, y = p[i + 3 * k + 1] * u + cy, z = p[i + 3 * k + 2] * u;
        q.push(x, y, z);
      }
      ents.push(L, q);
    }
  }); return ents; };
  const ents = facesOf(M.groups, [], cx, cy); for(let i = 1; i < ents.length; i += 2) for(let k = 0; k + 2 < ents[i].length; k += 3) wide(ents[i][k], ents[i][k + 1], ents[i][k + 2]);
  // v371: repeated things as blocks, their base point where they stand (a door leaf's on its hinge)
  const nmU = new Set(), blk = inst.map((q, i) => { let n = ("3D_" + (_dw3xNm(q.nm).toUpperCase() || "PART")).slice(0, 24), k = n, j = 1; while(nmU.has(k)) k = n + "_" + (++j); nmU.add(k); return {n:k, e:facesOf(q.groups, [], 0, 0), at:q.at}; }), pt = THREE ? new THREE.Vector3() : null;
  blk.forEach(b => { const bx = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for(let i = 1; i < b.e.length; i += 2) b.e[i].forEach((v, k) => { const a = k % 3; if(v < bx[a]) bx[a] = v; if(v > bx[3 + a]) bx[3 + a] = v; }); b.at.forEach(t => { for(let c = 0; c < 8; c++){ pt.set(bx[c & 1 ? 3 : 0] / u, bx[c & 2 ? 4 : 1] / u, bx[c & 4 ? 5 : 2] / u).applyMatrix4(t.m); wide(pt.x * u + cx, pt.y * u + cy, pt.z * u); } }); });
  if(!isFinite(x0)){ x0 = y0 = z0 = x1 = y1 = z1 = 0; }
  g(0, "SECTION"); g(2, "HEADER");
  g(9, "$ACADVER"); g(1, "AC1009");
  g(9, "$EXTMIN"); g(10, nf(x0)); g(20, nf(y0)); g(30, nf(z0));
  g(9, "$EXTMAX"); g(10, nf(x1)); g(20, nf(y1)); g(30, nf(z1));
  g(0, "ENDSEC");
  g(0, "SECTION"); g(2, "TABLES");
  g(0, "TABLE"); g(2, "LTYPE"); g(70, 1); g(0, "LTYPE"); g(2, "CONTINUOUS"); g(70, 0); g(3, "Solid line"); g(72, 65); g(73, 0); g(40, 0); g(0, "ENDTAB");
  const plc = t => ("3D-" + (t.fl ? _dw3xNm(t.fl).toUpperCase() + "-" : "") + "BLOCKS").slice(0, 31), pl = [...new Set([].concat(...inst.map(q => q.at.map(plc))))];      // the inserts on a layer of their own, in a building one for each floor: frozen, the floor's blocks are gone
  g(0, "TABLE"); g(2, "LAYER"); g(70, lays.length + pl.length + 1);
  g(0, "LAYER"); g(2, "0"); g(70, 0); g(62, 7); g(6, "CONTINUOUS");
  lays.concat(pl.map(n => ({n, c:7}))).forEach(L => { g(0, "LAYER"); g(2, L.n); g(70, 0); g(62, L.c); g(6, "CONTINUOUS"); });
  g(0, "ENDTAB"); g(0, "ENDSEC");
  const face = (L, q) => {
    g(0, "3DFACE"); g(8, L);
    g(10, nf(q[0])); g(20, nf(q[1])); g(30, nf(q[2]));
    g(11, nf(q[3])); g(21, nf(q[4])); g(31, nf(q[5]));
    g(12, nf(q[6])); g(22, nf(q[7])); g(32, nf(q[8]));
    const l = q.length > 9 ? 9 : 6; g(13, nf(q[l])); g(23, nf(q[l + 1])); g(33, nf(q[l + 2]));
  };
  if(blk.length){ g(0, "SECTION"); g(2, "BLOCKS"); blk.forEach(b => { g(0, "BLOCK"); g(8, "0"); g(2, b.n); g(70, 0); g(10, 0); g(20, 0); g(30, 0); g(3, b.n); for(let i = 0; i < b.e.length; i += 2) face(b.e[i], b.e[i + 1]); g(0, "ENDBLK"); g(8, "0"); }); g(0, "ENDSEC"); }
  g(0, "SECTION"); g(2, "ENTITIES");
  for(let i = 0; i < ents.length; i += 2) face(ents[i], ents[i + 1]);
  blk.forEach(b => b.at.forEach(t => {
    // the place: turned round the upright, stretched, or seen in a mirror
    const e = t.m.elements, sx = Math.hypot(e[0], e[1]) || 1, det = e[0] * e[5] - e[1] * e[4], sy = (Math.hypot(e[4], e[5]) || 1) * (det < 0 ? -1 : 1), a = Math.atan2(e[1], e[0]) * 180 / Math.PI;
    g(0, "INSERT"); g(8, plc(t)); g(2, b.n); g(10, nf(e[12] * u + cx)); g(20, nf(e[13] * u + cy)); g(30, nf(e[14] * u)); if(Math.abs(sx - 1) > 1e-6 || Math.abs(sy - 1) > 1e-6 || Math.abs(e[10] - 1) > 1e-6){ g(41, String(Math.round(sx * 1e6) / 1e6)); g(42, String(Math.round(sy * 1e6) / 1e6)); g(43, String(Math.round(e[10] * 1e6) / 1e6)); } if(Math.abs(a) > 1e-5) g(50, String(Math.round(a * 1e5) / 1e5));
  }));
  g(0, "ENDSEC"); g(0, "EOF");
  return out.join("\r\n") + "\r\n";
}
// A plain .zip (stored, no compression): enough to keep an .obj with its .mtl.
const _DW3X_CRC = (() => { const t = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function _dw3xCrc(b){ let c = 0xFFFFFFFF; for(let i = 0; i < b.length; i++) c = _DW3X_CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function dw3xZip(files){
  const enc = new TextEncoder(), parts = [], dir = [];
  let off = 0;
  files.forEach(f => {
    const nm = enc.encode(f.name), data = typeof f.data === "string" ? enc.encode(f.data) : f.data, crc = _dw3xCrc(data);
    const h = new Uint8Array(30 + nm.length), dv = new DataView(h.buffer);
    dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true); dv.setUint16(8, 0, true);
    dv.setUint16(10, 0, true); dv.setUint16(12, 0x21, true); dv.setUint32(14, crc, true); dv.setUint32(18, data.length, true); dv.setUint32(22, data.length, true);
    dv.setUint16(26, nm.length, true); dv.setUint16(28, 0, true); h.set(nm, 30);
    const c = new Uint8Array(46 + nm.length), cv = new DataView(c.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true); cv.setUint16(14, 0x21, true); cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
    cv.setUint16(28, nm.length, true); cv.setUint32(42, off, true); c.set(nm, 46);
    parts.push(h, data); dir.push(c); off += h.length + data.length;
  });
  const dsz = dir.reduce((s, c) => s + c.length, 0), e = new Uint8Array(22), ev = new DataView(e.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, dsz, true); ev.setUint32(16, off, true);
  const out = new Uint8Array(off + dsz + 22);
  let p = 0;
  parts.concat(dir, [e]).forEach(b => { out.set(b, p); p += b.length; });
  return out;
}

// v348: how finely a file is drawn: glTF as on the screen; OBJ and DXF, which are
// text, with lighter shapes. What is still too large for a phone's memory is drawn lighter again.
const DW3X_FMAX = [Infinity, 330000, 330000];
const _dw3xDet = (d, kind) => typeof dwRlDetOf !== "function" ? null : kind === "glb" ? dwRlDetOf(d) : 1;

// ── Export ───────────────────────────────────────────────────────────────────
// kind: "png" | "glb" | "obj" | "dxf". Returns {data, name, mime} or null.
async function dw3xMake(d, kind, X){
  const o = X || {};
  const S = await _dw3xBuild(d, {join:kind === "png", dev:o.dev !== false, cov:false, lbl:kind === "png" && o.lbl !== false && (!DW3X_VIEWS[o.view] || o.view === "iso" || o.view === "top"), cut:!!o.cut, roof:o.roof !== false, inst:kind === "glb" || kind === "dxf", det:kind === "png" ? null : _dw3xDet(d, kind), max:kind === "png" ? null : DW3X_FMAX, hid:o.hid ? kind === "png" ? 1 : 2 : 0});      // v376: hid, what lies over false ceilings, in the slab and in walls (138)
  if(!S) return null;
  const base = dwFileBase(d) + " 3D";
  try{
    if(kind === "png"){
      const vw = DW3X_VIEWS[o.view] ? o.view : "iso";
      const big = o.px || 2400, asp = vw === "top" ? 1 : 4 / 3, w = Math.round(asp >= 1 ? big : big * asp), h = Math.round(asp >= 1 ? big / asp : big);
      const url = _dw3xShot(S, vw, w, h);
      if(!url) throw new Error("This device's browser does not offer WebGL, which the 3D picture needs");
      return {data:new Blob([_dwUnB64(url.split(",")[1] || "")], {type:"image/png"}), name:base + DW3X_VIEWS[vw].f + ".png", mime:"image/png"};
    }
    const M = S.mx ? dwMxTris(S, {tx:kind !== "dxf", kind}) : _dw3xTris(S, {tx:kind !== "dxf"});      // v371: repeated things once
    if(!M.groups.length && !(M.inst || []).length) throw new Error("The 3D model is empty — draw walls or place devices first");
    if(M.cut) toast("The model is very large — the file holds the first 1,000,000 triangles");
    if(kind === "glb") return {data:new Blob([dw3xGlb(M, dwTitleOf(d), {anim:!!o.anim})], {type:"model/gltf-binary"}), name:base + ".glb", mime:"model/gltf-binary", tris:M.verts / 3};
    if(kind === "obj"){
      const nm = dwFileBase(d).replace(/[^\w\- ]+/g, "_").trim() || "model", F = dw3xObj(M, nm);
      return {data:new Blob([dw3xZip([{name:nm + ".obj", data:F.obj}, {name:nm + ".mtl", data:F.mtl}].concat(F.tex || []))], {type:"application/zip"}), name:base + " OBJ.zip", mime:"application/zip", tris:M.verts / 3};
    }
    if(kind === "dxf") return {data:dw3xDxf(M, S), name:base + ".dxf", mime:"application/dxf", tris:M.verts / 3};
    return null;
  } finally { _dw3xFree(S); }
}
// The PDF's "3D views" sheet: two pictures, made before the pages are drawn.
// X.views (v318) picks other views, such as the four elevations.
async function dw3xImages(d, X){
  // v326: the elevations show the roof; the iso and top views look inside
  const elev = Array.isArray(X.views) && X.views.length && X.views.every(v => v !== "iso" && v !== "top");
  // v347: and no room names there: they showed through the outside walls, one over the other
  const S = await _dw3xBuild(d, {join:1, dev:X.dev !== false, cov:false, lbl:!elev, cut:false, roof:!!elev, cpRoof:1});
  if(!S) return [];
  try{
    const out = [];
    const views = Array.isArray(X.views) && X.views.length ? X.views.filter(v => DW3X_VIEWS[v]) : ["iso", "top"];
    for(const view of views){
      const url = _dw3xShot(S, view, 1800, 1350);
      if(url) out.push({url, w:1800, h:1350, lb:DW3X_VIEWS[view].lb});
    }
    return out;
  } finally { _dw3xFree(S); }
}
function dw3xPaint(P, ims, A, f){
  const n = ims.length; if(!n) return;
  // up to two in a row; three or four (the elevations) as two rows of two
  const cols = n > 2 ? 2 : n, rows = Math.ceil(n / cols);
  const gap = 6 * f, lbH = 6 * f, y0 = A.y + 4, y1 = A.y + A.h - 8 - 6 * f, cw = (A.w - 8 - gap * (cols - 1)) / cols, chH = (y1 - y0 - (rows - 1) * (gap + lbH)) / rows;
  ims.forEach((im, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    const k = Math.min(cw / im.w, chH / im.h), w = im.w * k, h = im.h * k;
    const cx = A.x + 4 + c * (cw + gap) + cw / 2, x = cx - w / 2, y = y0 + (rows - 1 - r) * (chH + gap + lbH) + (chH - h) / 2;      // v347: the first ones on top (the back stood above the front)
    P.image({url:im.url}, x, y, w, h);
    P.style({stroke:"#C5CED8", fill:null, lw:0.15}); P.path([[x, y, x + w, y, x + w, y + h, x, y + h]], true);
    P.text(im.lb.toUpperCase(), cx, y + h + 2.2 * f, {size:2.6 * f, bold:true, color:DW_NAVY, al:"c"});
  });
}
// The export sheet's 3D tab.
function dw3xOpts(X){
  if(!X.k3) X.k3 = "png";
  const r = (v, lb, note) => `<label class="dw-tg"><input type="radio" name="dwK3" ${X.k3 === v ? "checked" : ""} onchange="window._dwEx.k3='${v}';dwExportOpen()"><span>${lb}<em>${note}</em></span></label>`;
  const ck = (k, lb) => `<label class="dw-tg"><input type="checkbox" ${X[k] !== false ? "checked" : ""} onchange="window._dwEx.${k}=this.checked"><span>${lb}</span></label>`;
  const A = typeof dwHdAny === "function" && _dwE ? dwHdAny(_dwE.d) : {}, hd = A.r || A.c || A.f ? `<label class="dw-tg"><input type="checkbox" ${X.hid3 ? "checked" : ""} onchange="window._dwEx.hid3=this.checked"><span>Hidden parts: over false ceilings, in the slab, in walls</span></label>` : "";
  return `<div class="dw-tgs col">
      ${r("png", "Picture of the model", "PNG")}
      ${r("glb", "3D model", "GLB — Windows 3D Viewer, Blender, Android and web viewers")}
      ${r("obj", "3D model with colours", "OBJ + MTL in a ZIP — Blender, 3ds Max, Rhino")}
      ${r("dxf", "3D for AutoCAD", "DXF 3D faces, same coordinates as the plan")}</div>
    ${X.k3 === "png" ? `<div class="dw-tgs">${[["iso", "Iso"], ["top", "Top"], ["front", "Front"], ["back", "Back"], ["right", "Right side"], ["left", "Left side"]].map(([v, lb]) =>
      `<label class="dw-tg"><input type="radio" name="dwK3v" ${(DW3X_VIEWS[X.v3] ? X.v3 : "iso") === v ? "checked" : ""} onchange="window._dwEx.v3='${v}'"><span>${lb}</span></label>`).join("")}${ck("dev3", "Devices")}${hd}</div>`
    : `<div class="dw-tgs">${ck("dev3", "Devices")}${hd}${X.k3 === "glb" ? `<label class="dw-tg"><input type="checkbox" ${X.anim3 ? "checked" : ""} onchange="window._dwEx.anim3=this.checked"><span>Doors open and close (animation)</span></label>` : ""}</div>`}
    <div class="dw-note">${X.k3 === "png" ? "A sharp picture of the building in 3D, as the 3D view shows it."
      : X.k3 === "dxf" ? "Walls, doors, windows, floors, columns, fixtures and devices as 3D faces, one layer per colour, in the drawing's units. Repeated things come as blocks, a door leaf with its base point on the hinge. Insert it at 0,0 over the plan's DXF and use AutoCAD's 3D views or Orbit."
      : "Walls, doors, windows, floors, columns, fixtures and devices, in metres. Room names and camera cones stay out of the model."} Made on this device, nothing is uploaded.</div>`;
}
window.dw3xRun = async function(){
  const E = _dwE; if(!E) return;
  if(!(E.canEdit || (typeof hasCap === "function" && hasCap("canExport")))) return toast("Exporting needs the Export or Edit drawings permission");
  const X = window._dwEx || {};
  dwBusy("3D export", "Building the model…");
  let out = null;
  try{
    await new Promise(r => setTimeout(r, 30));
    out = await dw3xMake(E.d, X.k3 || "png", {view:X.v3, dev:X.dev3 !== false, anim:!!X.anim3, hid:!!X.hid3});
  } catch(e){
    console.error(e);
    dwSheet(`${dwSheetHead("3D export failed")}<div class="dw-body"><p class="dw-p">${escapeHtml((e && e.message) || String(e))}</p></div><div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">OK</button></div>`);
    return;
  }
  dwSheetClose();
  if(!out) return;
  dwDownload(out.data, out.name, out.mime);
  saveToast(`3D ${out.name.split(".").pop().toUpperCase()} exported ✓`);
};
function dw3xCan(d){ return !!(dwUpm(d) && ((d.walls || []).some(w => w.ty !== "sep") || (d.items || []).length)); }
// From the 3D view's own Export button.
window.dw3dExport = async function(){
  const S = _dw3; if(!S) return;
  if(S.bl){ const q = await uiChoose("Export the building in 3D", [{v:"view", label:"🖼 Picture of this view (PNG)"}, {v:"more", label:"◈ 3D model — GLB, OBJ, DXF", note:"every floor, with its slabs"}], {title:"3D export"}); if(q === "view") return dw3dPng(); if(q === "more"){ window._dwBx.f = "3d"; dwBldExportOpen(S.bl.id); } return; }
  const v = await uiChoose("Export the 3D model", [
    {v:"view", label:"🖼 Picture of this view (PNG)"},
    {v:"glb", label:"◈ 3D model (GLB)", note:"Windows 3D Viewer, Blender, Android and web viewers"},
    {v:"obj", label:"◈ 3D model with colours (OBJ in a ZIP)", note:"Blender, 3ds Max, Rhino"},
    {v:"dxf", label:"◈ 3D for AutoCAD (DXF)", note:"3D faces at the plan's coordinates"}], {title:"3D export"});
  if(!v) return;
  if(v === "view") return dw3dPng();
  window._dwEx = window._dwEx || {};
  window._dwEx.k3 = v;
  dw3xRun();
};

Object.assign(window, {dw3xMake, dw3xImages, dw3xPaint, dw3xOpts, dw3xCan, dw3xGlb, dw3xObj, dw3xDxf, dw3xZip});

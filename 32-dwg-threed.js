// Girêk — ELV Drawings (v293) · 3D view
// ═══════════════════════════════════════════════════════════════════════════
//  THE 3D VIEW
//  The building stands up from the plan: walls at their height with the doors
//  and windows cut through them, floors coloured by room, columns, stairs,
//  lifts, fixtures and furniture — and the ELV design in place: cameras at
//  their mounting height with what they see drawn as a cone (stopped by the
//  walls, as on the plan), detectors and speakers on the ceiling, readers and
//  buttons beside their doors, racks and poles at full size.
//
//  One finger turns the model, two fingers zoom and pan; a mouse turns with
//  the left button, pans with the right one, zooms with the wheel. A frame is
//  drawn only when something changed, so an idle 3D view costs no battery.
//  three.js loads on demand (LAZY_LIBS) and is kept on the device for offline.
// ═══════════════════════════════════════════════════════════════════════════
let _dw3 = null;
// Mounting heights (m) for devices that have none of their own.
const DW3_CEIL = new Set(["fa_smoke", "fa_heat", "pa_ceil", "net_ap", "ids_pir", "ids_dual", "ids_glass", "cam_fish"]);
const DW3_WALL = {acs_reader:1.2, acs_bio:1.3, acs_rex:1.1, acs_bg:1.2, acs_icom:1.4, ids_kp:1.4, fa_mcp:1.4, pa_wall:2.4, net_tel:0.9, net_dp:0.3,
  ids_mag:2.05, acs_dc:2.05, acs_lock:2.1, ids_siren:2.6, fa_snd:2.5, ids_beam:0.6, ids_panic:0.9, mon:2.0, pa_mic:1.1};
const DW3_FLOOR = {dc_crac:2.0, dc_fm200:1.5, acs_turn:1.0, acs_barrier:1.0};

window.dw3dOpen = async function(bl){                         // v345: bl — a whole building (71-dwg-stack-out.js)
  const E = bl || _dwE; if(!E) return;
  const d = E.d;
  if(!dwUpm(d)) return toast("The 3D view needs a scale — calibrate the drawing first");
  if(!bl && !(d.walls || []).some(w => w.ty !== "sep") && !(d.items || []).length) return toast("Draw the walls first — the 3D view builds them up from the plan");
  if(document.getElementById("dw3d")) return;
  if(!await needLib("THREE", "the 3D view")) return;
  if((!bl && !_dwE) || document.getElementById("dw3d")) return;
  const canEx = E.canEdit || (typeof hasCap === "function" && hasCap("canExport"));
  const ov = document.createElement("div");
  ov.id = "dw3d"; ov.className = "dw3";
  ov.innerHTML = `
  <div class="dw-top">
    <button type="button" class="dw-ib" aria-label="Back" onclick="dw3dClose()">←</button>
    <div class="dw-tt"><div class="dw-t1">3D view</div><div class="dw-t2">${_dwEsc(dwTitleOf(d))}</div></div>
    ${canEx ? `<button type="button" class="dw-save" onclick="typeof dw3dExport === 'function' ? dw3dExport() : dw3dPng()">⬇ Export</button>` : ""}
  </div>
  <div class="dw3-stage" id="dw3st"><canvas id="dw3cv"></canvas><div class="dw3-msg" id="dw3msg"></div>
    <div class="dw-zm"><button type="button" aria-label="Zoom in" onclick="dw3dZoom(1/1.35)">+</button><button type="button" aria-label="Zoom out" onclick="dw3dZoom(1.35)">−</button><button type="button" aria-label="Fit" onclick="dw3dView('fit')">⤢</button></div>
  </div>
  <div class="dw3-bar" id="dw3bar"></div>`;
  document.body.appendChild(ov);
  const cv = ov.querySelector("#dw3cv"), T = THREE;
  let R;
  try{ R = new T.WebGLRenderer({canvas:cv, antialias:true}); }
  catch(e){ document.getElementById("dw3msg").textContent = "3D needs WebGL, which this device's browser does not offer."; _dw3 = {ov, d, bl, fail:true}; try{ history.pushState({dw3d:1}, ""); _dw3.pushed = true; }catch(_){} return; }
  R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color("#E9EEF3");
  const cam = new T.PerspectiveCamera(40, 1, 0.05, 5000);
  cam.up.set(0, 0, 1);
  _dw3 = {E, d, ov, cv, R, scene, cam, tgt:new T.Vector3(), rad:30, th:-Math.PI * 0.62, ph:0.95, ptr:new Map(), need:false,
    opt:{dev:true, cov:true, lbl:true, cut:false, cab:true, pipe:true, roof:true}};
  if(bl){ _dw3.bl = bl; _dw3.opt = {dev:true, slab:true, ex:false, fl:null, only:false}; }
  const S = _dw3;
  S.hemi = new T.HemisphereLight(0xffffff, 0xc3cbd3, 0.92); scene.add(S.hemi);
  S.sun = new T.DirectionalLight(0xffffff, 0.34); S.sun.castShadow = true;
  const big = Math.min(window.innerWidth, window.innerHeight) >= 700;
  S.sun.shadow.mapSize.set(big ? 2048 : 1024, big ? 2048 : 1024); S.sun.shadow.bias = -0.0004;
  scene.add(S.sun); scene.add(S.sun.target);
  _dw3Bar();
  _dw3Build();
  _dw3Size();
  dw3dView("iso");
  cv.addEventListener("pointerdown", _dw3Down); cv.addEventListener("pointermove", _dw3Move);
  cv.addEventListener("pointerup", _dw3Up); cv.addEventListener("pointercancel", _dw3Up);
  cv.addEventListener("wheel", _dw3Wheel, {passive:false});
  cv.addEventListener("contextmenu", e => e.preventDefault());
  // v347: Android takes the picture's memory back while the app is behind another one: on
  // return the view stayed empty until it was touched, since a frame is drawn only on a change
  cv.addEventListener("webglcontextrestored", () => _dw3Need());
  S.onResize = () => _dw3Size(); window.addEventListener("resize", S.onResize);
  try{ history.pushState({dw3d:1}, ""); S.pushed = true; }catch(e){}
};
window.dw3dClose = function(fromBack){
  const S = _dw3; if(!S) return;
  _dw3 = null;
  try{ window.removeEventListener("resize", S.onResize); }catch(e){}
  try{ if(S.root) _dw3Dispose(S.root); }catch(e){}
  if(S.bl && typeof _dwB3Trim === "function") _dwB3Trim(4e7);      // v370: a closed building gives most of its memory back
  try{ if(S.R){ S.R.dispose(); S.R.forceContextLoss(); } }catch(e){}
  try{ S.ov.remove(); }catch(e){}
  if(S.pushed && !fromBack){ try{ if(history.state && history.state.dw3d){ window._dwSkipPop = true; setTimeout(() => { window._dwSkipPop = false; }, 800); history.back(); } }catch(e){} }
};
function _dw3Bar(){
  const S = _dw3; if(!S) return;
  if(S.bl) return dwBld3Bar(S);
  const o = S.opt, b = (k, lb) => `<button type="button" class="${o[k] ? "on" : ""}" onclick="dw3dOpt('${k}')">${lb}</button>`;
  const has = (S.d.items || []).length, cams = (S.d.items || []).some(it => dwKind(it.k) && dwKind(it.k).cam);
  document.getElementById("dw3bar").innerHTML = `<button type="button" onclick="dw3dView('iso')">◈ Iso</button><button type="button" onclick="dw3dView('top')">▣ Top</button>
    <span class="dw3-sep"></span>${has ? b("dev", "Devices") : ""}${cams ? b("cov", "Coverage") : ""}${(S.d.rooms || []).length ? b("lbl", "Names") : ""}${has && (S.d.cables || []).some(c => !(DW_CABLES[c.t] || {}).pipe) ? b("cab", "Cables") : ""}${(S.d.cables || []).some(c => (DW_CABLES[c.t] || {}).pipe) ? b("pipe", "Gas pipes") : ""}${typeof dwHasRoof === "function" && dwHasRoof(S.d) ? b("roof", "Roof") : (S.d.walls || []).length && typeof dw3RoofHow === "function" ? `<button type="button" onclick="dw3RoofHow()">+ Roof</button>` : ""}${typeof dw3pDoorBarHTML === "function" ? dw3pDoorBarHTML(S) : ""}${b("cut", "Cut " + (Number(o.cutH) > 0 ? Number(o.cutH) : 1.2) + " m")}${o.cut ? `<input type="range" class="dw3-cut" min="0.3" max="4" step="0.1" value="${Number(o.cutH) > 0 ? Number(o.cutH) : 1.2}" aria-label="Cut height" onchange="dw3dCutH(this.value)">` : ""}
    <span class="dw3-sep"></span><button type="button" onclick="dw3dView('front')">Front</button><button type="button" onclick="dw3dView('back')">Back</button><button type="button" onclick="dw3dView('side')">Side</button>`;
}
// v317: the height the model is cut at (1.2 m unless set with the slider)
function dw3CutH(){ const S = _dw3; if(!S || !S.opt || !S.opt.cut) return Infinity; const h = Number(S.opt.cutH); return h > 0 ? Math.max(0.3, Math.min(4, h)) : 1.2; }
window.dw3dCutH = function(v){ const S = _dw3; if(!S) return; const h = Number(v); if(!(h > 0)) return; S.opt.cutH = Math.round(Math.max(0.3, Math.min(4, h)) * 10) / 10; _dw3Bar(); _dw3Build(); _dw3Need(); };
window.dw3dOpt = function(k){ const S = _dw3; if(!S) return; S.opt[k] = !S.opt[k]; _dw3Bar(); _dw3Build(); if(S.bl && (k === "ex" || k === "only")) dw3dView("fit"); _dw3Need(); };

// v370: walls came out black on a phone. A picture painted once and kept (blocks, concrete, boards, floors) stood in
// the graphics chip's memory, which Android empties when it is short or the app was in the background: what was left
// of it was nothing, and nothing is black on a wall. These pictures now stand in ordinary memory, and one that is
// empty all the same is painted again.
function dw3Cv(cv){ return cv.getContext("2d", {willReadFrequently:true}); }
function dw3CvOk(cv){ if(!cv) return false; try{ return dw3Cv(cv).getImageData(0, 0, 1, 1).data[3] > 0; }catch(e){ return true; } }

// ── The model ────────────────────────────────────────────────────────────────
function _dw3Dispose(o){
  o.traverse(x => {
    if(x.geometry) x.geometry.dispose();
    const ms = Array.isArray(x.material) ? x.material : x.material ? [x.material] : [];
    ms.forEach(mt => { if(mt.map) mt.map.dispose(); mt.dispose(); });
  });
}
// How high a column stands: up to the walls it touches, or those of its room. v347: every column was as high
// as the highest wall of the plan, and those of an office block beside a hall of 8 m came out of its roof.
function dw3ColH(d, m, c, top){
  if(typeof _dwhDistSeg !== "function" || m.recs.every(r => (Number(r.w.h) || 3) === top)) return top;
  const x = Number(c.x), y = Number(c.y), hw = Math.max(Number(c.w) || 0.4, Number(c.dp) || 0) / 2; let h = 0;
  m.recs.forEach(r => { const q = Number(r.w.h) || 3; if(q > h && _dwhDistSeg(x, y, r.w.a[0], r.w.a[1], r.w.b[0], r.w.b[1]) <= (hw + (Number(r.w.t) || 0.2) / 2 + 0.02) * m.u) h = q; });
  if(h < 2.2){ const r = dwRoomOfPt(d, x, y), q = r && dwRoomInfo(d).get(r.id); h = q && q.poly ? _dwhWallsOf(d, q.poly, m.u, true).h : 0; }
  return h >= 2.2 ? h : top;
}
// Two pieces of the walls that stand end to end: the sides they press together (edge → the heights that stand on it).
function _dw3EdgeKey(ax, ay, bx, by){ const a = Math.round(ax * 5000) + "," + Math.round(ay * 5000), b = Math.round(bx * 5000) + "," + Math.round(by * 5000); return a < b ? a + "|" + b : b + "|" + a; }
function _dw3Join(T, geo, jn, z0, z1){
  const g = geo.groups && geo.groups[1], P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv; if(!g || geo.index || !U || g.count % 6) return;
  const p = [], n = [], t = []; let cut = false;
  for(let i = g.start; i < g.start + g.count; i += 6){
    const L = (jn.get(_dw3EdgeKey(P.getX(i), P.getY(i), P.getX(i + 1), P.getY(i + 1))) || []).slice(), me = L.findIndex(q => q[0] === z0 && q[1] === z1); if(me >= 0) L.splice(me, 1);
    let V = [[z0, z1]]; L.forEach(q => { V = V.flatMap(v => q[1] <= v[0] + 1e-6 || q[0] >= v[1] - 1e-6 ? [v] : [[v[0], q[0]], [q[1], v[1]]].filter(w => w[1] - w[0] > 1e-6)); });
    if(V.length === 1 && V[0][0] === z0 && V[0][1] === z1) V = [null]; else cut = true;
    V.forEach(v => { for(let k = 0; k < 6; k++){
      const q = i + k; let z = P.getZ(q), a = U.getX(q), b = U.getY(q);
      if(v){ const hi = z > (z1 - z0) / 2, w = (hi ? v[1] : v[0]) - z0; b += w - z; z = w; }
      p.push(P.getX(q), P.getY(q), z); n.push(N.getX(q), N.getY(q), N.getZ(q)); t.push(a, b); } });
  }
  if(!cut) return;
  const head = (A, w) => Array.from(A.array.slice(0, g.start * w));
  geo.setAttribute("position", new T.Float32BufferAttribute(head(P, 3).concat(p), 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(head(N, 3).concat(n), 3)); geo.setAttribute("uv", new T.Float32BufferAttribute(head(U, 2).concat(t), 2));
  g.count = p.length / 3; if(!g.count) geo.groups.splice(1, 1);
}
function _dw3Build(){
  if(_dw3 && _dw3.bl) return dwBld3Build(_dw3);
  const S = _dw3, T = THREE, d = S.d, u = dwUpm(d) || 1, m = dwArchModel(d);
  if(S.root){ S.scene.remove(S.root); _dw3Dispose(S.root); }
  const root = new T.Group(); S.root = root; S.scene.add(root);
  // the middle of what is built (not the grid or the dimension lines), so
  // coordinates stay small and the view frames the building itself
  const b = {x0:Infinity, y0:Infinity, x1:-Infinity, y1:-Infinity};
  const add = (x, y) => { if(isFinite(x) && isFinite(y)){ b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); } };
  const addP = p => { for(let i = 0; i + 1 < (p || []).length; i += 2) add(p[i], p[i + 1]); };
  m.pieces.forEach(p => addP(p.poly));
  (d.cols || []).forEach(c => { const r = (Math.max(Number(c.w) || 0.4, Number(c.dp) || 0) / 2) * u; add(Number(c.x) - r, Number(c.y) - r); add(Number(c.x) + r, Number(c.y) + r); });
  (d.fx || []).forEach(f => { const r = Math.hypot(Number(f.w) || 1, Number(f.dp) || 1) / 2 * u; add(Number(f.x) - r, Number(f.y) - r); add(Number(f.x) + r, Number(f.y) + r); });
  (d.items || []).forEach(it => { add(Number(it.x), Number(it.y)); if(typeof dwItemCorners === "function") dwItemCorners(it, d).forEach(q => add(q[0], q[1])); else if(typeof dwItemReach === "function") dwItemReach(it, u, add); });   // v329: a big site area or carport counts whole
  if(!isFinite(b.x0)) dwArchPts(d, add);
  if(!isFinite(b.x0)){ b.x0 = b.y0 = 0; b.x1 = b.y1 = 10 * u; }
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  S.cx = cx; S.cy = cy; S.size = Math.max(4, (b.x1 - b.x0) / u, (b.y1 - b.y0) / u);
  S.bb = {x0:(b.x0 - cx) / u, x1:(b.x1 - cx) / u, y0:(b.y0 - cy) / u, y1:(b.y1 - cy) / u,
    z1:Math.min(dw3CutH(), Math.max(3, ...m.recs.map(r => Number(r.w.h) || 3)))};
  const X = x => (x - cx) / u, Y = y => (y - cy) / u;
  const mat = (c, o) => new T.MeshLambertMaterial(Object.assign({color:new T.Color(c)}, o || {}));
  const shape = p => { const sh = new T.Shape(); sh.moveTo(X(p[0]), Y(p[1])); for(let i = 2; i < p.length; i += 2) sh.lineTo(X(p[i]), Y(p[i + 1])); sh.closePath(); return sh; };
  const ext = (p, z0, z1, mats, opt) => {
    if(!(z1 - z0 > 0.002) || !p || p.length < 6) return null;
    // v328: texture co-ordinates in metres, so each wall finish shows at its real size
    const eo = {depth:z1 - z0, bevelEnabled:false};
    if(typeof dw3hWallUV === "function") eo.UVGenerator = dw3hWallUV(z0);
    const geo = new T.ExtrudeGeometry(shape(p), eo); if(opt && opt.join) _dw3Join(T, geo, opt.join, z0, z1);
    const mesh = new T.Mesh(geo, mats);
    mesh.position.z = z0; mesh.castShadow = !(opt && opt.noShadow); mesh.receiveShadow = true;
    root.add(mesh); return mesh;
  };
  const cut = dw3CutH(), rl = typeof dwRfOpen === "function" && dwRlOk() && (_dwRlDet > 0 || !!S.opt.shell);      // v348: real doors, windows and columns (73-dwg-real-fx.js)
  // ground and floors
  const G = new T.Mesh(new T.PlaneGeometry(S.size * 40, S.size * 40), mat("#C9D1D9"));
  S.scene.fog = new T.Fog(0xE9EEF3, S.size * 3, S.size * 14);
  G.receiveShadow = true; G.position.z = -0.03; root.add(G);
  dwRoomInfo(d).forEach(info => {
    if(!info.poly || info.dup || (S.opt.noFloor && S.opt.noFloor.has(info.r.id))) return;      // v345: no floor where a slab is open
    const sh = shape(info.poly);
    info.holes.forEach(h => { const pa = new T.Path(); pa.moveTo(X(h[0]), Y(h[1])); for(let i = 2; i < h.length; i += 2) pa.lineTo(X(h[i]), Y(h[i + 1])); pa.closePath(); sh.holes.push(pa); });
    const f = new T.Mesh(new T.ShapeGeometry(sh), mat(info.r.c || "#F4F0E8"));
    f.position.z = 0.004; f.receiveShadow = true; root.add(f);
    if(rl) f.material.userData.rl = {m:"floor", tx:dwRfFloorTx(info.r)};
  });
  // walls: light sides, dark tops where the model is cut
  const top = mat("#4A5565"), glass = new T.MeshLambertMaterial({color:new T.Color("#9CCBEB"), transparent:true, opacity:0.32, depthWrite:false, side:T.DoubleSide});
  const sides = {};
  // v319: each wall in its own colour, or its type's colour in this drawing (51-dwg-3dplus.js)
  // v326: steel cladding shows its ribs, sandwich panels their joints (53-dwg-halls.js)
  // v328: every wall type with its own finish — block courses, plaster, stone, gypsum board, concrete
  const sideOf = r => { const c = typeof dwWallCol === "function" ? dwWallCol(r.w, d) : ((DW_WALL[r.ty] || DW_WALL.int).c3 || "#F4F1EB");
    const brick = (r.w.col || (d.wcol && d.wcol[r.ty])) === "brick" && r.ty !== "steel" && r.ty !== "sand", k = r.ty + ":" + c + (brick ? ":brick" : "");
    if(sides[k]) return sides[k];
    const sm = (typeof dw3hWallMat === "function" && dw3hWallMat(r.ty, c, brick ? "brick" : "")) || mat(c);
    if(!sm.name) sm.name = "Wall " + ((DW_WALL[r.ty] || DW_WALL.int).lb);
    return (sides[k] = sm); };
  top.name = "Wall tops (cut)"; glass.name = "Glass";
  const frameMat = mat("#8E979F"); frameMat.name = "Aluminium frames";
  // a bar along a wall: stations s0..s1 (drawing units), centred v across it, z0..z1 high
  const bar = (r, s0, s1, v, z0, z1, wd, mt) => {
    const L = (s1 - s0) / u; if(!(L > 0.005) || !(z1 - z0 > 0.005)) return;
    const P = _dwaPt(r, (s0 + s1) / 2, v), g = new T.Mesh(new T.BoxGeometry(L, wd, z1 - z0), mt);
    g.position.set(X(P[0]), Y(P[1]), (z0 + z1) / 2); g.rotation.z = Math.atan2(r.dir[1], r.dir[0]); root.add(g);
  };
  const hOf = r => Math.min(cut, Number(r.w.h) > 0 ? Number(r.w.h) : 3);
  // v349: beside every door, window and joint a hairline showed on the wall: the ends of its pieces, which stand
  // against each other inside it. What lies between two pieces is no longer drawn (a file for other programs keeps whole solids; pictures and a building's floors ask for it with opt.join).
  const lfOf = oi => oi.o.k !== "win" && typeof dwAfDoorZ === "function" ? dwAfDoorZ(oi, d) : 0;      // v376: between two raised floors a door stands on them (137)
  const zOf = oi => { const o = oi.o, H = hOf(oi.r), win = o.k === "win", ht = Number(o.ht) > 0 ? Number(o.ht) : win ? 1.2 : 2.1, sill = win ? (o.sill != null && Number(o.sill) >= 0 ? Number(o.sill) : 0.9) : lfOf(oi); return win ? [[0, Math.min(sill, H)], [Math.min(sill + ht, H), H]] : sill > 0 ? [[0, Math.min(sill, H)], [Math.min(sill + ht, H), H]] : [[Math.min(ht, H), H]]; };
  const jn = S.headless && !S.opt.join ? null : new Map(), into = (p, z0, z1) => { if(!(z1 - z0 > 0.002) || !p || p.length < 6) return; for(let i = 0, n = p.length; i < n; i += 2){ const k = _dw3EdgeKey(X(p[i]), Y(p[i + 1]), X(p[(i + 2) % n]), Y(p[(i + 3) % n])); if(!jn.has(k)) jn.set(k, []); jn.get(k).push([z0, z1]); } };
  if(jn){ m.pieces.forEach(p => { if(p.r.ty !== "glass") into(p.poly, 0, hOf(p.r)); }); const at = new Set(); m.O.forEach(oi => { const q = oi.slice.join(";"); if(oi.r.ty === "glass" || at.has(q)) return; at.add(q); zOf(oi).forEach(z => oi.slice.forEach(p => into(p, z[0], z[1]))); }); }      // v376: two openings drawn on one spot do not press on each other: the wall over them lost its sides
  const wj = jn ? {join:jn} : undefined;
  m.pieces.forEach(p => {
    if(p.r.ty === "glass") ext(p.poly, 0, hOf(p.r), glass, {noShadow:true});
    else ext(p.poly, 0, hOf(p.r), [top, sideOf(p.r)], wj);
  });
  // v328: a glass wall stands in aluminium frames — mullions at most 1.2 m apart,
  // a head rail and a sill rail (none across its doors)
  m.recs.forEach(r => {
    if(r.ty !== "glass") return;
    const t0 = Number.isFinite(r.ta) ? r.ta : 0, t1 = Number.isFinite(r.tb) ? r.tb : r.len, span = t1 - t0;
    if(!(span > 0.05 * u)) return;
    const H = hOf(r), c = (r.L - r.R) / 2, wd = Math.min(0.1, Math.max(0.04, (r.T || 0.1 * u) / u)), mw = 0.05 * u;
    const doors = [...m.O.values()].filter(oi => oi.r === r && oi.o.k !== "win").map(oi => [oi.s0, oi.s1]).sort((p, q) => p[0] - q[0]);
    const inDoor = s => doors.some(([a, b2]) => s > a - mw && s < b2 + mw);
    const n = Math.max(1, Math.ceil(span / u / 1.2)), st = [];
    for(let i = 0; i <= n; i++){ const s = t0 + span * i / n; if(!inDoor(s)) st.push(s); }
    doors.forEach(([a, b2]) => st.push(a, b2));
    st.forEach(s => { const s0 = Math.max(t0, Math.min(t1 - mw, s - mw / 2)); bar(r, s0, s0 + mw, c, 0, H, wd, frameMat); });
    if(H < (Number(r.w.h) > 0 ? Number(r.w.h) : 3) - 1e-6){ let a0 = t0; [...m.O.values()].filter(oi => oi.r === r && oi.o.k !== "win" && (Number(oi.o.ht) > 0 ? Number(oi.o.ht) : 2.1) > H - 0.05).map(oi => [oi.s0, oi.s1]).sort((p, q) => p[0] - q[0]).forEach(([a, b2]) => { bar(r, a0, a, c, H - 0.05, H, wd, frameMat); a0 = Math.max(a0, b2); }); bar(r, a0, t1, c, H - 0.05, H, wd, frameMat); }      // v370: with Cut on, no rail across a doorway
    else bar(r, t0, t1, c, H - 0.05, H, wd, frameMat);
    let lo = t0;
    doors.forEach(([a, b2]) => { bar(r, lo, a, c, 0, 0.05, wd, frameMat); lo = Math.max(lo, b2); });
    bar(r, lo, t1, c, 0, 0.05, wd, frameMat);
  });
  // above doors, below and above windows; glass in the windows; door leaves
  const leafMats = {};
  const leafMat0 = c => leafMats[c] || (leafMats[c] = mat(c));
  let leafMat = leafMat0("#B98A57");
  m.O.forEach(oi => {
    const o = oi.o, r = oi.r, H = hOf(r), win = o.k === "win", mats = r.ty === "glass" ? glass : [top, sideOf(r)];
    const ht = Number(o.ht) > 0 ? Number(o.ht) : win ? 1.2 : 2.1, sill = win ? (o.sill != null && Number(o.sill) >= 0 ? Number(o.sill) : 0.9) : 0, lf = lfOf(oi);
    oi.slice.forEach(p => {
      if(win){ ext(p, 0, Math.min(sill, H), mats, r.ty === "glass" ? undefined : wj); ext(p, Math.min(sill + ht, H), H, mats, r.ty === "glass" ? undefined : wj); if(sill < H && !rl) ext(p, sill, Math.min(sill + ht, H), glass, {noShadow:true}); }
      else { if(lf > 0) ext(p, 0, Math.min(lf, H), mats, r.ty === "glass" ? undefined : wj); ext(p, Math.min(lf + ht, H), H, mats, r.ty === "glass" ? undefined : wj); }
    });
    if(lf >= H) return; const up = lf > 0 ? root.children.length : -1, H1 = H - lf, lift = () => { if(up < 0) return; for(let i = up; i < root.children.length; i++) root.children[i].position.z += lf; if(typeof _dsRec !== "undefined" && _dsRec) _dsRec.forEach(t => { if(t.t === "roll" && t.o === o.id && !t.lf && t.root === root){ t.top += lf; t.lf = lf; } }); };
    if(rl && dwRfOpen(S, root, X, Y, mat, oi, o, r, u, H1, ht, sill, win)) return lift();
    if(win){
      // v328: the window's frame, in the middle of the wall
      if(sill >= H) return;
      const c = (r.L - r.R) / 2, wd = Math.min(0.08, Math.max(0.04, (r.T || 0.1 * u) / u)), fw = 0.05 * u, z1 = Math.min(sill + ht, H);
      bar(r, oi.s0, oi.s0 + fw, c, sill, z1, wd, frameMat); bar(r, oi.s1 - fw, oi.s1, c, sill, z1, wd, frameMat);
      bar(r, oi.s0, oi.s1, c, sill, sill + 0.05, wd, frameMat); bar(r, oi.s0, oi.s1, c, z1 - 0.05, z1, wd, frameMat);
      return;
    }
    leafMat = leafMat0(typeof dwDoorCol === "function" ? dwDoorCol(o) : "#B98A57");   // v317: the door's own finish
    const st = o.st || "single", sw = Number(o.sw) === -1 ? -1 : 1, vf = sw > 0 ? r.L : -r.R, lh = Math.min(ht, H1);
    // v320: the leaf turns on its hinge from closed (in the wall, 0°) to fully open (90°)
    const ang = (typeof dwDoorOpenAng === "function" ? dwDoorOpenAng(o, d) : 90) * Math.PI / 180, ca = Math.cos(ang), sa = Math.sin(ang);
    const leaf = (th, k, len) => {
      const H0 = _dwaPt(r, th + k * 0.02 * u, vf - sw * 0.02 * u);
      const dir = [k * r.dir[0] * ca + r.nrm[0] * sw * sa, k * r.dir[1] * ca + r.nrm[1] * sw * sa];
      const g = new T.Mesh(new T.BoxGeometry(len / u, 0.04, lh - 0.01), leafMat);
      g.position.set(X(H0[0]) + dir[0] * len / u / 2, Y(H0[1]) + dir[1] * len / u / 2, lh / 2);
      g.rotation.z = Math.atan2(dir[1], dir[0]); g.castShadow = true; root.add(g);
    };
    const W = oi.s1 - oi.s0;
    if(st === "single"){ const hb = o.hg === "b"; leaf(hb ? oi.s1 : oi.s0, hb ? -1 : 1, Math.max(0.1 * u, W - 0.04 * u)); }
    else if(st === "double"){ const hl = Math.max(0.05 * u, W / 2 - 0.03 * u); leaf(oi.s0, 1, hl); leaf(oi.s1, -1, hl); }
    else if(st === "slide"){
      const c = (r.L - r.R) / 2;
      [[oi.s0, oi.s0 + W * 0.55, c + 0.03 * u], [oi.s1 - W * 0.55, oi.s1, c - 0.03 * u]].forEach(([a, bb, v]) => {
        const P = _dwaPt(r, (a + bb) / 2, v), g = new T.Mesh(new T.BoxGeometry((bb - a) / u, 0.04, lh - 0.01), glass);
        g.position.set(X(P[0]), Y(P[1]), lh / 2); g.rotation.z = Math.atan2(r.dir[1], r.dir[0]); root.add(g);
      });
    } lift();
  });
  // columns
  const colMat = mat("#C9CDD2"), colH0 = Math.max(3, ...m.recs.map(r => Number(r.w.h) || 3));
  (d.cols || []).forEach(c => {
    const colH = Math.min(cut, dw3ColH(d, m, c, colH0));
    const sk = d.bld || d.tp ? 0.012 : 0, w = (Number(c.w) || 0.4) - sk, dp = (Number(c.dp) || Number(c.w) || 0.4) - sk;      // v345: a hair inside a wall it is flush with
    if(rl){ const K = _dw3MdKit(mat), q = new T.Group(); q.position.set(X(Number(c.x)), Y(Number(c.y)), 0); q.rotation.z = (Number(c.a) || 0) * Math.PI / 180; root.add(q);      // v348: cast concrete, its edges eased
      if(c.sh === "c") K.cyl(q, 0, 0, 0, w / 2, colH + 0.003, "conc", "z"); else K.box(q, 0, 0, 0, w, dp, colH + 0.003, "conc", {r:0.012}); return; }
    const g = c.sh === "c" ? new T.Mesh(new T.CylinderGeometry(w / 2, w / 2, colH, 28), colMat) : new T.Mesh(new T.BoxGeometry(w, dp, colH), colMat);
    if(c.sh === "c") g.rotation.x = Math.PI / 2; else g.rotation.z = (Number(c.a) || 0) * Math.PI / 180;
    g.position.set(X(Number(c.x)), Y(Number(c.y)), colH / 2); g.castShadow = g.receiveShadow = true; root.add(g);
  });
  (d.fx || []).forEach(f => _dw3Fx(f, root, X, Y, mat, cut));
  // v326: roofs, steel frames and false ceilings (53-dwg-halls.js)
  if(typeof dw3hRoofs === "function") dw3hRoofs(root, X, Y, mat, d, cut, S.opt.roof !== false);
  if(S.opt.dev) _dw3Devices(root, X, Y, mat);
  else if(typeof dwOutdoor === "function" && (d.items || []).some(dwOutdoor)){ S.d = Object.assign({}, d, {items:d.items.filter(dwOutdoor), cables:[], trays:[]}); try{ _dw3Devices(root, X, Y, mat); } finally { S.d = d; } }      // v348: the road, the garden and the car park are no devices: they stay
  if(S.opt.lbl) _dw3Labels(root, X, Y);
  // the sun over the model, its shadow box around it
  const sz = S.size;
  S.sun.position.set(-0.45 * sz, -0.75 * sz, 1.4 * sz); S.sun.target.position.set(0, 0, 0);
  const sc = S.sun.shadow.camera; sc.left = -sz; sc.right = sz; sc.top = sz; sc.bottom = -sz; sc.near = 0.1; sc.far = sz * 4; sc.updateProjectionMatrix();
  _dw3Need();
}
// v370: a ramp, or a stair on the topmost floor, that goes DOWN from its floor is built from the floor it leads to: here is only its opening.
// It climbed instead: the car ramp of a building with a basement stood a storey high in the street, and the last stair went up through the roof.
function dw3FxDown(f, d){
  if(!f || !f.p || !f.p.dn || !/^(ramp|stair|stairU)$/.test(f.k)) return false; if(f.k === "ramp" || !d.bld) return true;
  if(d.bld.rf || typeof dwBldFloors !== "function") return !!d.bld.rf; const F = dwBldFloors(d.bld.id); return !F.length || F[F.length - 1].id === d.id;
}
// Stairs, lifts, ramps, fixtures and furniture as simple solids.
function _dw3Fx(f, root, X, Y, mat, cut){
  const T = THREE, K = DW_FX[f.k]; if(!K) return;
  if(dw3FxDown(f, _dw3.d)){ if(_dw3.opt && _dw3.opt.noFloor) return; f = Object.assign({}, f, {k:"void", w:Number(f.w) > 0 ? f.w : K.w, dp:Number(f.dp) > 0 ? f.dp : K.dp, p:{}}); }
  const u = dwUpm(_dw3.d) || 1, w = Number(f.w) > 0 ? Number(f.w) : K.w, dp = Number(f.dp) > 0 ? Number(f.dp) : K.dp, p = f.p || {};
  const grp = new T.Group();
  grp.position.set(X(Number(f.x)), Y(Number(f.y)), 0); grp.rotation.z = (Number(f.a) || 0) * Math.PI / 180;
  if(f.fl) grp.scale.x = -1;
  const box = (x, y, z, bw, bd, bh, c) => { if(!(bh > 0.001)) return; const g = new T.Mesh(new T.BoxGeometry(bw, bd, bh), typeof c === "string" ? mat(c) : c); g.position.set(x, y, z + bh / 2); g.castShadow = g.receiveShadow = true; grp.add(g); };
  const wood = "#C49A6C", white = "#F7F7F5", fabric = "#8E99A8";
  const flH = _dw3.d.bld && typeof dwBldHt === "function" ? dwBldHt(_dw3.d) : 3;      // v345: stairs and lifts reach the next floor of their building
  const rise = flH, hw = w / 2, hd = dp / 2;      // v347: cut like the walls: with Cut on, the whole stair was pressed down to the height of the cut
  switch(f.k){
    case "stair": { const n = Math.max(3, Math.round(Number(p.n) > 0 ? Number(p.n) : dp / 0.28)); for(let i = 0; i < n; i++){ const h = rise * (i + 1) / n; if(h > cut + 1e-6) break; box(0, -hd + dp * (i + 0.5) / n, 0, w, dp / n, h, "#D8D4CC"); } break; }
    case "stairU": {
      const fw = Math.max(0.6, (w - 0.1) / 2), ld = Math.min(fw, dp * 0.45), run = dp - ld, n = Math.max(3, Math.round(Number(p.n) > 0 ? Number(p.n) / 2 : run / 0.28)), mid = rise / 2;
      for(let i = 0; i < n; i++){ const h = mid * (i + 1) / n; if(h > cut + 1e-6) break; box(-hw + fw / 2, -hd + run * (i + 0.5) / n, 0, fw, run / n, h, "#D8D4CC"); }
      if(mid <= cut + 1e-6) box(0, hd - ld / 2, 0, w, ld, mid, "#D2CEC5");
      for(let i = 0; i < n; i++){ const h = mid + mid * (i + 1) / n; if(h > cut + 1e-6) break; box(hw - fw / 2, hd - ld - run * (i + 0.5) / n, 0, fw, run / n, h, "#D8D4CC"); }
      break;
    }
    case "lift": box(0, 0, 0, w, dp, Math.min(cut, flH - (flH === 3 ? 0 : 0.3)), mat("#7D8896", {transparent:true, opacity:0.82})); box(0, -hd + 0.01, 0, Math.min(0.9, w * 0.5), 0.03, Math.min(cut, 2.1), "#AEB6C0"); break;
    case "ramp": {
      const r2 = Math.min(Number(p.rise) > 0 ? Number(p.rise) : 0.5, cut), g = new T.BufferGeometry();
      const A = [-hw, -hd, 0], B = [hw, -hd, 0], C = [hw, hd, 0], D = [-hw, hd, 0], E2 = [-hw, hd, r2], F = [hw, hd, r2];
      const tri = [A, C, B, A, D, C, A, B, F, A, F, E2, D, E2, F, D, F, C, A, E2, D, B, C, F];
      g.setAttribute("position", new T.Float32BufferAttribute(tri.flat(), 3)); g.computeVertexNormals();
      const ms = new T.Mesh(g, mat("#D2CEC5", {side:T.DoubleSide})); ms.castShadow = ms.receiveShadow = true; grp.add(ms);
      break;
    }
    // v345: shafts, light wells and openings show as a dark floor; a balcony has its slab and railing
    case "shaft": case "well": case "void": { const g = new T.Mesh(new T.PlaneGeometry(w, dp), mat(f.k === "well" ? "#BFD9EA" : "#5B6675")); g.geometry.type = "ShapeGeometry"; g.position.z = 0.008; if(!(_dw3.opt && _dw3.opt.noFloor)) grp.add(g); break; }
    case "balcony": {
      box(0, 0, -0.15, w, dp, 0.15, "#C9CED4"); const rl = Math.min(cut, 1.05), gl = mat("#BFD9EA", {transparent:true, opacity:0.4});
      if(rl > 0.3){ box(0, -hd + 0.03, 0.08, w, 0.02, rl - 0.14, gl); box(-hw + 0.03, 0, 0.08, 0.02, dp, rl - 0.14, gl); box(hw - 0.03, 0, 0.08, 0.02, dp, rl - 0.14, gl);
        box(0, -hd + 0.03, rl - 0.05, w, 0.05, 0.05, "#6B7785"); box(-hw + 0.03, 0, rl - 0.05, 0.05, dp, 0.05, "#6B7785"); box(hw - 0.03, 0, rl - 0.05, 0.05, dp, 0.05, "#6B7785"); }
      break;
    }
    case "chair": box(0, -hd * 0.15, 0, w * 0.9, dp * 0.75, 0.45, fabric); box(0, hd - 0.04, 0, w * 0.9, 0.08, 0.9, fabric); break;
    case "sofa": box(0, -0.05, 0, w, dp - 0.1, 0.42, fabric); box(0, hd - 0.1, 0, w, 0.2, 0.8, fabric); box(-hw + 0.1, 0, 0, 0.2, dp, 0.6, fabric); box(hw - 0.1, 0, 0, 0.2, dp, 0.6, fabric); break;
    case "bed": box(0, 0, 0, w, dp, 0.5, "#E9E3D8"); box(0, hd - 0.05, 0, w, 0.1, 1.0, wood); break;
    case "rtable": { const g = new T.Mesh(new T.CylinderGeometry(hw, hw, 0.04, 32), mat(wood)); g.rotation.x = Math.PI / 2; g.position.z = 0.73; g.castShadow = true; grp.add(g); box(0, 0, 0, 0.1, 0.1, 0.72, "#6B7785"); break; }
    case "meet": {
      box(0, 0, 0.7, w, dp, 0.05, wood); box(0, 0, 0, w * 0.6, 0.12, 0.7, "#6B7785");
      [-hw * 2 / 3, 0, hw * 2 / 3].forEach(x => { box(x, hd + 0.3, 0, 0.45, 0.45, 0.45, fabric); box(x, -hd - 0.3, 0, 0.45, 0.45, 0.45, fabric); });
      box(hw + 0.3, 0, 0, 0.45, 0.45, 0.45, fabric); box(-hw - 0.3, 0, 0, 0.45, 0.45, 0.45, fabric);
      break;
    }
    case "desk": case "table": box(0, 0, 0.71, w, dp, 0.04, wood); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => box(a * (hw - 0.04), b * (hd - 0.04), 0, 0.05, 0.05, 0.71, "#6B7785")); break;
    case "cab": box(0, 0, 0, w, dp, Math.min(cut, K.h3), wood); break;
    case "counter": box(0, 0, 0, w, dp, 1.05, wood); break;
    case "shower": box(0, 0, 0, w, dp, 0.05, white); break;
    default: box(0, 0, 0, w, dp, Math.min(cut, K.h3), white);
  }
  root.add(grp);
}
// The ELV design: devices, racks, poles, and what each camera sees.
function _dw3Devices(root, X, Y, mat){
  const S = _dw3, T = THREE, d = S.d, u = dwUpm(d) || 1, R = Math.min(dwSymR(d), 0.5 * u);      // v353: beside the door, not where the symbols of a large sheet put them
  // v329: under a carport, the ceiling is its roof (57-dwg-site.js wraps dw3pCeil)
  const ceilOf = (x, y) => { if(typeof dw3pCeil === "function") return dw3pCeil(d, x, y); const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, x, y) : null; if(r && Number(r.h) > 0) return Number(r.h); const w = dwWallAt(d, x, y, 1e9); return w && Number(w.r.w.h) > 0 ? Number(w.r.w.h) : 3; };
  const mats = {};
  const mOf = c => mats[c] || (mats[c] = mat(c, {emissive:new T.Color(c), emissiveIntensity:0.25}));
  const dot = (x, y, z, c, s) => { const g = new T.Mesh(new T.SphereGeometry(s || 0.09, 16, 12), mOf(c)); g.position.set(X(x), Y(y), z); root.add(g); };
  // v328: a device on the roof (53-dwg-halls.js) is built as usual, then lifted
  // by the roof's height under it; a camera lifts its body and keeps its view on the ground
  const one = (it, rz) => typeof dwRlAt === "function" ? dwRlAt(it, () => one0(it, rz)) : one0(it, rz);      // v348: trees, cars and roads keep their shapes (72)
  const one0 = (it, rz) => {      // v353: a device of a wall goes on the face of its wall, turned to the room (88)
    const F = typeof dwOwFit === "function" && !(rz > 0) ? dwOwFit(it, d) : null; if(!F) return one1(it, rz);
    const n0 = root.children.length, r = one1(Object.assign({}, it, {x:F.x, y:F.y, a:F.a}), rz); dwOwSeat(root, n0, F); return r;
  };
  const one1 = (it, rz) => {
    const K = dwKind(it.k); if(!K) return;
    const col = DW_SYS[K.sys].c, p = it.p || {}, x = Number(it.x) || 0, y = Number(it.y) || 0;
    // v297: real-size models (34-dwg-models.js) for racks, equipment and wall devices
    if(!K.cam && !K.door && !K.pole && typeof dw3MdItem === "function" && dw3MdItem(root, it, X, Y, mat)) return;
    if(K.rack){
      const h = (Number(p.u) || 42) * 0.0445 + 0.2, w = (Number(p.w) || 600) / 1000, dp = (Number(p.d) || 1000) / 1000;
      const g = new T.Mesh(new T.BoxGeometry(dp, w, h), mat("#2F3A47")); g.position.set(X(x), Y(y), h / 2); g.rotation.z = (Number(it.a) || 0) * Math.PI / 180; g.castShadow = true; root.add(g);
      return;
    }
    if(K.pole && typeof dw3PoMesh === "function" && dwPoIs(it)){      // v310: pole types and towers
      const g = dw3PoMesh(it, d, mat); if(g){ g.position.set(X(x), Y(y), 0); root.add(g); return; }
    }
    if(K.pole && typeof dw3PoMesh === "function" && typeof DW_PO_TYPES !== "undefined"){
      // v325: a pole with no type chosen is drawn as a real straight tubular
      // pole of its height and section (base plate, bolts, cap), not a bar
      const q = {...it, p:{...p, pt:"tub", ph:Number(p.ph) > 0 ? Number(p.ph) : 3.3, dt:Number(p.sec) > 0 ? Number(p.sec) : 114}};
      let g = null; try{ g = dw3PoMesh(q, d, mat); }catch(e){ g = null; }
      if(g){ g.position.set(X(x), Y(y), 0); root.add(g); return; }
    }
    if(K.pole){
      const h = Number(p.ph) > 0 ? Number(p.ph) : 3.3, sec = (Number(p.sec) || 100) / 1000;
      const g = new T.Mesh(new T.BoxGeometry(sec, sec, h), mat("#F2F2F0")); g.position.set(X(x), Y(y), h / 2); g.castShadow = true; root.add(g);
      return;
    }
    if(K.door){
      // v319: fitted on the real door (51-dwg-3dplus.js), at installers' heights
      const fit = typeof dwDoorSetFit === "function" ? dwDoorSetFit(it, d) : null;
      if(fit && fit.parts.length){
        fit.parts.forEach(q => {
          const sm = typeof dw3MdSmall === "function" ? dw3MdSmall(q.k, col, mat) : null;
          if(sm){ sm.position.set(X(q.x), Y(q.y), q.z); sm.rotation.z = q.rot; root.add(sm); }
          else dot(q.x, q.y, q.z - 0.05, col, 0.05);
        });
        return;
      }
      // the set's parts beside the door, at their heights
      const a = (Number(it.a) || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
      dwDoorParts(it).forEach(q => { const px = x + R * (q.x * ca - q.y * sa), py = y + R * (q.x * sa + q.y * ca), z = DW3_WALL[q.k] || (q.k === "acs_lock" ? 2.1 : 1.2);
        const sm = typeof dw3MdSmall === "function" ? dw3MdSmall(q.k, col, mat) : null;
        if(sm){ sm.position.set(X(px), Y(py), z); sm.rotation.z = a + (q.x < 0 ? Math.PI : 0); root.add(sm); } else dot(px, py, z, col, 0.06); });
      return;
    }
    if(K.cam){
      const c = dwItemCenter(it, d), h = (Number(p.h) > 0 ? Number(p.h) : 3) + rz, a = (Number(it.a) || 0) * Math.PI / 180, off = typeof dwPoCamOff === "function" ? dwPoCamOff(it, d) : 0.12;     // v310: at the end of its arm
      if(typeof dw3MdCam === "function"){ const cg = dw3MdCam(it, K, col, mat); cg.position.set(X(c[0]) + Math.cos(a) * off, Y(c[1]) + Math.sin(a) * off, h - 0.06); cg.rotation.z = a; if(!(rz > 0) && typeof dwOwCam3 === "function") dwOwCam3(root, cg, it, d, X, Y, mat); root.add(cg); }
      else {
      const body = new T.Mesh(K.cam === "fixed" ? new T.BoxGeometry(0.26, 0.1, 0.1) : new T.SphereGeometry(0.11, 18, 12), mOf(col));
      body.position.set(X(c[0]) + Math.cos(a) * off, Y(c[1]) + Math.sin(a) * off, h - 0.06); body.rotation.z = a; root.add(body);
      }
      // v329: a camera On the roof stands on a short mast from the roof, not in the air
      if(rz > 0 && !p.pole && h - rz > 0.35){
        const L = h - 0.12 - rz, mc = mOf("#9AA3AA"), ms = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, L, 12), mc);
        ms.rotation.x = Math.PI / 2; ms.position.set(X(c[0]), Y(c[1]), rz + L / 2); ms.castShadow = true; root.add(ms);
        const bp = new T.Mesh(new T.BoxGeometry(0.3, 0.3, 0.02), mc); bp.position.set(X(c[0]), Y(c[1]), rz + 0.01); root.add(bp);
        if(off > 0.02){ const arm = new T.Mesh(new T.BoxGeometry(off + 0.04, 0.04, 0.04), mc); arm.position.set(X(c[0]) + Math.cos(a) * off / 2, Y(c[1]) + Math.sin(a) * off / 2, h - 0.12); arm.rotation.z = a; root.add(arm); }
      }
      if(S.opt.cov) _dw3Cone(root, it, c, h, X, Y);
      return true;
    }
    const z = DW3_CEIL.has(it.k) ? ceilOf(x, y) - 0.04 : DW3_WALL[it.k] != null ? DW3_WALL[it.k] : DW3_FLOOR[it.k] != null ? DW3_FLOOR[it.k] / 2 : 1.5;
    if(DW3_FLOOR[it.k] != null){ const h = DW3_FLOOR[it.k], g = new T.Mesh(new T.BoxGeometry(0.6, 0.6, h), mOf(col)); g.position.set(X(x), Y(y), h / 2); g.castShadow = true; root.add(g); return; }
    if(typeof dw3RtItem === "function" && dw3RtItem(root, it, col, X, Y, mat, z, ceilOf)) return;   // v314: a model for every symbol
    dot(x, y, z, col, DW3_CEIL.has(it.k) ? 0.1 : 0.08);
  };
  (d.items || []).forEach(it => {
    let rz = 0; try{ rz = typeof dwOnRoofZ === "function" ? dwOnRoofZ(it, d) || 0 : 0; }catch(e){ rz = 0; }
    const n0 = root.children.length, up = typeof ceUp === "function" && !(rz > 0) ? ceUp(it, d) : 0; if(up > 0){ if(dwHdOn(S) || ceT(d, dwRoomOfPt(d, Number(it.x), Number(it.y)))){ one(it, 0); for(let i = n0; i < root.children.length; i++) root.children[i].position.z += up; } return; }      // v382: what hangs over a false ceiling (155)
    if(one(it, rz) === true || !(rz > 0)) return;
    for(let i = n0; i < root.children.length; i++) root.children[i].position.z += rz;
  });
  if(typeof dw3MepTrays === "function") dw3MepTrays(root, X, Y, mat);
  if(typeof dw3RtConduit === "function") dw3RtConduit(root, X, Y, mat, ceilOf);                     // v314: round conduits
  if((S.opt.cab !== false || S.opt.pipe !== false) && typeof dw3RtCables === "function") dw3RtCables(root, X, Y, mat, ceilOf);  // v314: cables and gas pipes
}
// A camera's view: the coverage bands on the floor, and a light tent from the
// lens down to the edge of what it sees.
function _dw3Cone(root, it, c, h, X, Y){
  const T = THREE, d = _dw3.d, B = dwCoverage(it, d);
  if(!B.length) return;
  B.forEach((b, i) => {
    const subs = b.poly; if(!subs || !subs.length) return;
    const sh = new T.Shape(), o = subs[0];
    sh.moveTo(X(o[0]), Y(o[1])); for(let k = 2; k < o.length; k += 2) sh.lineTo(X(o[k]), Y(o[k + 1])); sh.closePath();
    subs.slice(1).forEach(hh => { const pa = new T.Path(); pa.moveTo(X(hh[0]), Y(hh[1])); for(let k = 2; k < hh.length; k += 2) pa.lineTo(X(hh[k]), Y(hh[k + 1])); pa.closePath(); sh.holes.push(pa); });
    const g = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({color:new T.Color(b.lvl.c), transparent:true, opacity:0.42, depthWrite:false, side:T.DoubleSide}));
    g.position.z = 0.012 + i * 0.002; g.renderOrder = 2; root.add(g);
  });
  // the tent over the outermost band
  const o = B[0].poly[0], pos = [], ax = X(c[0]), ay = Y(c[1]);
  for(let k = 0; k < o.length; k += 2){
    const j = (k + 2) % o.length;
    pos.push(ax, ay, h, X(o[k]), Y(o[k + 1]), 0.02, X(o[j]), Y(o[j + 1]), 0.02);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({color:new T.Color(DW_SYS.cctv.c), transparent:true, opacity:0.09, depthWrite:false, side:T.DoubleSide}));
  mesh.renderOrder = 3; root.add(mesh);
}
// Room names on the floor, always facing the viewer.
function _dw3Labels(root, X, Y){
  const T = THREE, d = _dw3.d, sc = Math.max(1.2, Math.min(3.2, _dw3.size / 14));
  dwRoomInfo(d).forEach(info => {
    const r = info.r, cv = document.createElement("canvas"), cx = cv.getContext("2d");
    cv.width = 512; cv.height = 160;
    // v358: the label is as wide as its text and no wider than its room, so names do not lie over each other
    const nm = String(r.nm || "Room").slice(0, 22), sub = [r.no, info.face && !info.dup ? dwFmtM(info.area) + " m²" : ""].filter(Boolean).join(" · ");
    cx.font = "700 54px Inter, Arial, sans-serif"; let tw = cx.measureText(nm).width; cx.font = "500 40px Inter, Arial, sans-serif"; tw = Math.max(tw, sub ? cx.measureText(sub).width : 0) || 480; cv.width = Math.min(1024, Math.ceil(tw + 32)); const mid = cv.width / 2, rt = cv.width / 160;
    cx.font = "700 54px Inter, Arial, sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle";
    cx.lineWidth = 10; cx.strokeStyle = "rgba(255,255,255,.92)"; cx.fillStyle = "#1A1A2E";
    cx.strokeText(nm, mid, 58); cx.fillText(nm, mid, 58);
    if(sub){ cx.font = "500 40px Inter, Arial, sans-serif"; cx.fillStyle = "#4A5565"; cx.strokeText(sub, mid, 120); cx.fillText(sub, mid, 120); }
    const tx = new T.CanvasTexture(cv);
    const sp = new T.Sprite(new T.SpriteMaterial({map:tx, depthTest:false, transparent:true, fog:false}));
    let rw = Infinity; if(info.poly){ let a = Infinity, b = -Infinity; for(let i = 0; i < info.poly.length; i += 2){ const x = X(info.poly[i]); a = Math.min(a, x); b = Math.max(b, x); } rw = b - a; } const hh = Math.max(sc * 0.4, Math.min(sc, rw * 0.94 / rt)); sp.scale.set(hh * rt, hh, 1); sp.userData.lb = {h:hh, r:rt, a:Number(info.area) || 0}; sp.position.set(X(Number(r.x)), Y(Number(r.y)), 0.5); sp.renderOrder = 5;
    root.add(sp);
  });
}

// ── Camera, input, drawing ───────────────────────────────────────────────────
function _dw3Need(){
  const S = _dw3; if(!S || S.need || !S.R) return;
  S.need = true;
  requestAnimationFrame(() => { if(_dw3 !== S) return; S.need = false; S.R.render(S.scene, S.cam); });
}
function _dw3Apply(){
  const S = _dw3; if(!S || !S.cam) return;
  S.ph = Math.max(0.012, Math.min(1.5, S.ph)); S.rad = Math.max(0.5, Math.min(S.size * 12 + 20, S.rad));
  const sp = Math.sin(S.ph);
  S.cam.position.set(S.tgt.x + S.rad * sp * Math.cos(S.th), S.tgt.y + S.rad * sp * Math.sin(S.th), S.tgt.z + S.rad * Math.cos(S.ph));
  S.cam.near = Math.max(0.02, S.rad / 400); S.cam.far = S.rad + S.size * 30; S.cam.updateProjectionMatrix();
  S.cam.lookAt(S.tgt);
  _dw3Need();
}
function _dw3Size(){
  const S = _dw3; if(!S || !S.R) return;
  const st = document.getElementById("dw3st"); if(!st) return;
  const r = st.getBoundingClientRect(), w = Math.max(50, r.width), h = Math.max(50, r.height);
  S.R.setSize(w, h, false); S.cam.aspect = w / h; S.cam.updateProjectionMatrix();
  _dw3Apply();
}
window.dw3dView = function(k){
  const S = _dw3; if(!S || !S.cam) return;
  if(k === "top"){ S.ph = 0.012; S.th = -Math.PI / 2; }
  else if(k === "iso"){ S.ph = 0.95; S.th = -Math.PI * 0.62; }
  else if(k === "front"){ S.ph = 1.5; S.th = -Math.PI / 2; }                 // v317: elevations
  else if(k === "back"){ S.ph = 1.5; S.th = Math.PI / 2; }
  else if(k === "side"){ S.ph = 1.5; S.th = S.side ? Math.PI : 0; S.side = !S.side; }
  _dw3Fit();
  _dw3Apply();
};
// Frame the building from the current direction: the nearest camera at which
// all eight corners of its box are inside the picture (8 % margin), aimed so
// the picture is centred — on an upright phone and a wide screen alike.
function _dw3Fit(){
  const S = _dw3, T = THREE, B = S.bb || {x0:-5, x1:5, y0:-5, y1:5, z1:3}, zb = Number(B.z0) || 0;      // v345: a basement counts
  const sp = Math.sin(S.ph), f = new T.Vector3(-sp * Math.cos(S.th), -sp * Math.sin(S.th), -Math.cos(S.ph));
  const r = new T.Vector3().crossVectors(f, new T.Vector3(0, 0, 1)).normalize(), up = new T.Vector3().crossVectors(r, f).normalize();
  const c0 = new T.Vector3((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, (zb + B.z1) / 2);
  const P = [];
  for(const x of [B.x0, B.x1]) for(const y of [B.y0, B.y1]) for(const z of [zb, B.z1]){ const v = new T.Vector3(x, y, z).sub(c0); P.push([v.dot(r), v.dot(up), v.dot(f)]); }
  const tv = Math.tan(S.cam.fov * Math.PI / 360), th = tv * (S.cam.aspect || 1), mg = 0.92;
  const span = (D, i, tn) => { let lo = -Infinity, hi = Infinity; P.forEach(p => { const w = mg * (p[2] + D) * tn; lo = Math.max(lo, p[i] - w); hi = Math.min(hi, p[i] + w); }); return [lo, hi]; };
  const ok = D => { const a = span(D, 0, th), b = span(D, 1, tv); return a[0] <= a[1] && b[0] <= b[1]; };
  const zmin = Math.min(...P.map(p => p[2]));
  let lo = Math.max(0.5, -zmin + 0.3), hi = lo + 10;
  while(!ok(hi) && hi < 1e6) hi *= 2;
  for(let i = 0; i < 48; i++){ const mid = (lo + hi) / 2; if(ok(mid)) hi = mid; else lo = mid; }
  const a = span(hi, 0, th), b = span(hi, 1, tv), ax = (a[0] + a[1]) / 2, by = (b[0] + b[1]) / 2;
  S.tgt.copy(c0).addScaledVector(r, ax).addScaledVector(up, by);
  S.rad = hi;
}
window.dw3dZoom = function(k){ const S = _dw3; if(!S) return; S.rad *= k; _dw3Apply(); };
function _dw3Pan(dx, dy){
  const S = _dw3, k = S.rad * Math.tan(S.cam.fov * Math.PI / 360) * 2 / Math.max(200, S.cv.clientHeight);
  const rx = -Math.sin(S.th), ry = Math.cos(S.th), fx = -Math.cos(S.th), fy = -Math.sin(S.th);
  S.tgt.x += (-dx * rx + dy * fx) * k; S.tgt.y += (-dx * ry + dy * fy) * k;
  _dw3Apply();
}
function _dw3Down(ev){
  const S = _dw3; if(!S) return;
  ev.preventDefault();
  try{ S.cv.setPointerCapture(ev.pointerId); }catch(e){}
  S.ptr.set(ev.pointerId, [ev.clientX, ev.clientY]);
  S.g = {pan:ev.pointerType === "mouse" && (ev.button === 2 || ev.button === 1 || ev.shiftKey)};
  if(S.ptr.size === 2){ const [a, b] = [...S.ptr.values()]; S.g = {pinch:true, d0:Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m0:[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r0:S.rad}; }
}
function _dw3Move(ev){
  const S = _dw3; if(!S || !S.ptr.has(ev.pointerId)) return;
  const prev = S.ptr.get(ev.pointerId), cur = [ev.clientX, ev.clientY];
  S.ptr.set(ev.pointerId, cur);
  const g = S.g || {};
  if(g.pinch && S.ptr.size >= 2){
    const [a, b] = [...S.ptr.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, mm = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    S.rad = g.r0 * g.d0 / dd;
    _dw3Pan(mm[0] - g.m0[0], mm[1] - g.m0[1]); g.m0 = mm;
    return;
  }
  const dx = cur[0] - prev[0], dy = cur[1] - prev[1];
  if(g.pan) _dw3Pan(dx, dy);
  else { S.th -= dx * 0.0085; S.ph -= dy * 0.0085; _dw3Apply(); }
}
function _dw3Up(ev){
  const S = _dw3; if(!S) return;
  S.ptr.delete(ev.pointerId);
  if(S.ptr.size === 1){ S.g = {}; } else if(!S.ptr.size) S.g = null;
}
function _dw3Wheel(ev){ const S = _dw3; if(!S) return; ev.preventDefault(); S.rad *= Math.exp(ev.deltaY * (ev.deltaMode === 1 ? 0.05 : 0.0012)); _dw3Apply(); }
// A sharp picture of the view as it is now.
window.dw3dPng = async function(){
  const S = _dw3; if(!S || !S.R) return;
  const E = S.E;
  if(!(E.canEdit || (typeof hasCap === "function" && hasCap("canExport")))) return toast("Exporting needs the Export or Edit drawings permission");
  const w0 = S.cv.clientWidth, h0 = S.cv.clientHeight, pr = S.R.getPixelRatio();
  const k = Math.max(1, Math.min(6, Math.min(3840, S.R.capabilities.maxTextureSize || 3840) / Math.max(w0, h0, 1)));      // v357: 4K
  let url = "";
  try{
    S.R.setPixelRatio(1); S.R.setSize(Math.round(w0 * k), Math.round(h0 * k), false);
    S.R.render(S.scene, S.cam);
    url = S.R.domElement.toDataURL("image/png");
  } finally { S.R.setPixelRatio(pr); S.R.setSize(w0, h0, false); S.R.render(S.scene, S.cam); }
  const bytes = _dwUnB64(url.split(",")[1] || "");
  dwDownload(new Blob([bytes], {type:"image/png"}), dwFileBase(S.d) + " 3D.png", "image/png");
  saveToast("3D picture exported ✓");
};

Object.assign(window, {dw3dOpen, dw3dClose});

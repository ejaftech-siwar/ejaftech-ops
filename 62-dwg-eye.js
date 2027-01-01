// Girêk — ELV Drawings (v341) · what a camera sees
// ═══════════════════════════════════════════════════════════════════════════
//  CAMERA'S EYE
//  Select a camera, "What it sees": the drawing's own 3D model looked at from
//  that lens, with its field of view, its mounting height and its direction,
//  and a person 1.75 m tall at any distance with the pixels a metre there.
//  The sun stands where it really is for the site, the date and the time, so
//  the picture shows its light and shadow, and a year chart gives the hours
//  when it shines into the lens. After dark the picture is the infrared one.
//
//  Two values are the camera's own on the drawing: its direction (it.a) and,
//  new here, its tilt (p.tl, degrees below the horizontal). Both are written
//  only by the Save button. Everything runs on the phone.
//
//  Also here: the full-screen layer the v341 tools share (dwLay…).
// ═══════════════════════════════════════════════════════════════════════════

// ── A full-screen layer over the editor, with its own Back ──────────────────
let _dwLay = null, _dwLaySkip = false;
function dwLayOpen(id, title, sub, o){
  // v347: one tool opened over another (What it sees tapped twice while the scene was built) takes over its place in the
  // history. Going back and forward at once left the history a step short: the phone's next Back closed the app.
  const kept = !!(_dwLay && _dwLay.pushed && history.state && history.state.dwx);
  dwLayClose(kept);
  const opt = o || {}, ov = document.createElement("div");
  ov.id = id; ov.className = "dwx" + (opt.cls ? " " + opt.cls : ""); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", title);
  ov.innerHTML = `<div class="dw-top"><button type="button" class="dw-ib" aria-label="Back" onclick="dwLayClose()">\u2190</button>
      <div class="dw-tt"><div class="dw-t1">${_dwEsc(title)}</div><div class="dw-t2" id="dwxSub">${_dwEsc(sub || "")}</div></div>${opt.act || ""}</div>
    <div class="dwx-in"><div class="dwx-stage" id="dwxStage">${opt.stage || ""}</div><div class="dwx-ctl" id="dwxCtl"></div></div>`;
  document.body.appendChild(ov);
  const L = _dwLay = {id, ov, stage:ov.querySelector("#dwxStage"), ctl:ov.querySelector("#dwxCtl"), onClose:opt.onClose || null, onSize:opt.onSize || null, onKey:opt.onKey || null, pushed:false};
  try{ if(kept) history.replaceState({dwx:id}, ""); else history.pushState({dwx:id}, ""); L.pushed = true; }catch(e){}
  return L;
}
function dwLayClose(fromBack){
  const L = _dwLay; if(!L) return;
  _dwLay = null;
  try{ if(L.onClose) L.onClose(); }catch(e){ console.warn(e); }
  L.ov.remove();
  if(L.pushed && fromBack !== true){ try{ if(history.state && history.state.dwx){ _dwLaySkip = true; setTimeout(() => { _dwLaySkip = false; }, 900); history.back(); } }catch(e){} }
}
// The phone's Back closes this layer only: the editor's own Back listener (28)
// asks here first and stops when this answers true.
function dwLayPop(){
  if(_dwLaySkip){ _dwLaySkip = false; return true; }
  if(!_dwLay) return false;
  if(document.getElementById("dwSheet")) dwSheetClose();
  dwLayClose(true); return true;
}
// A key typed here never reaches the drawing under it; Escape closes the layer.
// v383: a layer with keys of its own (onKey) is asked first; true: it has taken this one.
window.addEventListener("keydown", e => {
  if(!_dwLay) return;
  if(_dwLay.onKey && !document.querySelector(".ui-dlg-wrap") && !document.getElementById("dwSheet") && _dwLay.onKey(e)){ e.preventDefault(); e.stopPropagation(); return; }
  if(e.key === "Escape" && !document.querySelector(".ui-dlg-wrap")){ e.preventDefault(); e.stopPropagation(); if(document.getElementById("dwSheet")) dwSheetClose(); else dwLayClose(); }
  else if(!document.querySelector(".ui-dlg-wrap")) e.stopPropagation();
}, true);
window.addEventListener("resize", () => { if(_dwLay && _dwLay.onSize) try{ _dwLay.onSize(); }catch(e){} });
Object.assign(window, {dwLayOpen, dwLayClose, dwLayPop});

// ── The numbers ─────────────────────────────────────────────────────────────
const DW_EYE_MAXF = 118;                     // wider than this a flat picture stretches its edges too far
const _dwRad = Math.PI / 180;
function dwEyeMount(it, d){
  const C = dwCamParams(it), rz = typeof dwOnRoofZ === "function" ? dwOnRoofZ(it, d) || 0 : 0, u = dwUpm(d) || 1;
  const c = dwItemCenter(it, d), off = typeof dwPoCamOff === "function" ? dwPoCamOff(it, d) : 0.12;
  return {C, h:C.h + rz, c, u, off, a:Number(it.a) || 0};
}
// Where it is aimed when no tilt is set: at a person's chest at the target
// distance, else at 12 m or the camera's own limit when that is nearer
function dwEyeAutoD(it){ const p = it.p || {}, C = dwCamParams(it); return Number(p.tgtD) > 0 ? Number(p.tgtD) : C.rng ? Math.min(12, C.rng) : 12; }
function dwEyeTilt(it, d){
  const t = Number(it.p && it.p.tl); if(it.p && it.p.tl !== "" && it.p.tl != null && isFinite(t)) return Math.max(-20, Math.min(90, t));
  if(dwCamParams(it).type === "fish") return 50;
  return Math.round(Math.atan((dwEyeMount(it, d).h - 1.1) / dwEyeAutoD(it)) / _dwRad);
}
function dwEyeFov(it, asp){
  const C = dwCamParams(it), wide = C.type === "fish" || C.hfov > DW_EYE_MAXF, hf = C.type === "fish" ? 100 : Math.min(DW_EYE_MAXF, C.hfov);
  return {hf, vf:2 * Math.atan(Math.tan(hf * _dwRad / 2) / (asp || 16 / 9)) / _dwRad, wide, fish:C.type === "fish"};
}
// Unit vectors of the view: forward, right, up. Angles in degrees; `a` runs
// counter-clockwise from the drawing's +x, tilt is downward.
function dwEyeBasis(a, tilt){
  const A = a * _dwRad, t = tilt * _dwRad, ca = Math.cos(A), sa = Math.sin(A), ct = Math.cos(t), st = Math.sin(t);
  return {f:[ca * ct, sa * ct, -st], r:[sa, -ca, 0], u:[ca * st, sa * st, ct]};
}
// The sun as a direction in the drawing (x right, y up the sheet, z up)
function dwEyeSunVec(d, alt, az){
  const w = (az + (Number(d.north) || 0)) * _dwRad, h = alt * _dwRad;
  return [Math.sin(w) * Math.cos(h), Math.cos(w) * Math.cos(h), Math.sin(h)];
}
const _dwDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// 2 the sun is in the picture · 1 within 12° of its edge (flare) · 0 neither
function dwEyeHit(B, F, v){
  const z = _dwDot(v, B.f), tx = Math.tan(F.hf * _dwRad / 2), ty = Math.tan(F.vf * _dwRad / 2);
  if(z > 0.02){ const x = Math.abs(_dwDot(v, B.r) / z), y = Math.abs(_dwDot(v, B.u) / z); if(x <= tx && y <= ty) return 2;
    const ex = Math.atan(x) / _dwRad - F.hf / 2, ey = Math.atan(y) / _dwRad - F.vf / 2; if(ex <= 12 && ey <= 12) return 1; }
  return 0;
}
const DW_EYE_H0 = 4, DW_EYE_H1 = 21;          // hours shown on the year chart
// The sun through a year: the 21st of each month, every 10 minutes
function dwEyeYear(d, lat, lng, year){
  const out = [];
  for(let m = 0; m < 12; m++) for(let i = DW_EYE_H0 * 6; i < DW_EYE_H1 * 6; i++){
    const s = sunAt(new Date(year, m, 21, 0, i * 10 + 5).getTime(), lat, lng); if(s.alt <= 0.5) continue;
    out.push({m, i, alt:s.alt, az:s.az, v:dwEyeSunVec(d, s.alt, s.az)});
  }
  return out;
}
const _DW_MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// blocked(v): true when something stands between the lens and the sun
function dwEyeGlare(Y, a, tilt, F, blocked){
  const B = dwEyeBasis(a, tilt), cells = {}; let inH = 0, nearH = 0, hid = 0;
  Y.forEach(s => {
    let k = dwEyeHit(B, F, s.v); if(!k) return;
    if(blocked && blocked(s.v)){ hid++; k = 0; }
    if(!k) return;
    const h = _DW_MDAYS[s.m] / 6; if(k === 2) inH += h; else nearH += h;
    const key = s.m + ":" + Math.floor(s.i / 3); cells[key] = Math.max(cells[key] || 0, k);
  });
  return {cells, inH, nearH, hid};
}
// The months and hours of the direct sun, in words: "Nov to Feb, 14:10 to 16:40"
function dwEyeWhen(Y, a, tilt, F, blocked){
  const B = dwEyeBasis(a, tilt), by = {};
  Y.forEach(s => { if(dwEyeHit(B, F, s.v) === 2 && !(blocked && blocked(s.v))) (by[s.m] = by[s.m] || []).push(s.i); });
  const ms = Object.keys(by).map(Number); if(!ms.length) return null;
  let i0 = 1e9, i1 = -1; ms.forEach(m => { i0 = Math.min(i0, by[m][0]); i1 = Math.max(i1, by[m][by[m].length - 1]); });
  const hm = i => String(Math.floor(i / 6)).padStart(2, "0") + ":" + String(i % 6 * 10).padStart(2, "0");
  return {months:ms, from:hm(i0), to:hm(i1 + 1)};
}
const DW_MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function _dwEyeMonths(ms){
  if(ms.length === 12) return "all year";
  const on = new Set(ms), runs = []; let st = ms.find(m => !on.has((m + 11) % 12)); if(st === undefined) st = ms[0];
  for(let k = 0; k < 12; k++){ const m = (st + k) % 12; if(!on.has(m)) continue; const R = runs[runs.length - 1]; if(R && (R[1] + 1) % 12 === m) R[1] = m; else runs.push([m, m]); }
  return runs.map(r => r[0] === r[1] ? DW_MON[r[0]] : `${DW_MON[r[0]]} to ${DW_MON[r[1]]}`).join(", ");
}
// The smallest turn that takes most of the direct sun away (nothing blocked: a guide)
function dwEyeBetter(Y, a, tilt, F){
  const now = dwEyeGlare(Y, a, tilt, F).inH; if(now < 10) return null;
  for(let k = 5; k <= 60; k += 5){
    const L = [k, -k].map(p => ({p, h:dwEyeGlare(Y, a + p, tilt, F).inH})).sort((x, y) => x.h - y.h)[0];
    if(L.h <= now * 0.25) return {pan:L.p, h:L.h, now};
  }
  return null;
}
function dwEyePpm(it, d, D, F){
  const C = dwCamParams(it), M = dwEyeMount(it, d), th = Number(d.covTh) >= 0 ? Number(d.covTh) : 1.6, sl = Math.hypot(D, Math.max(0, M.h - th));
  return C.type === "fish" ? C.circ / (Math.PI * sl) : C.hpx / (sl * dwFovW(C.hfov));
}
// Where the site is: its own GPS position, else the phone's last one, else Erbil
function dwEyePlace(d){
  let F = null; try{ F = typeof geoFenceFor === "function" ? geoFenceFor(d.project, d.area && d.site ? `${d.area} \u203a ${d.site}` : d.site) || geoFenceFor(d.project, d.site) : null; }catch(e){}
  if(F) return {lat:F.lat, lng:F.lng, lb:`the position of ${F.site}`};
  const p = sunPos(); return {lat:p.lat, lng:p.lng, lb:p.own ? "this phone's last position (the site has none)" : "Erbil (the site has no GPS position)"};
}

// ── The picture ─────────────────────────────────────────────────────────────
let _eye = null;
async function dwEyeOpen(id){
  const E = _dwE; if(!E) return;
  const d = E.d, it = (d.items || []).find(x => x.id === id) || (d.items || []).find(x => dwKind(x.k) && dwKind(x.k).cam);
  if(!it) return toast("There is no camera on this drawing");
  if(!dwUpm(d)) return toast("The camera's picture needs a scale \u2014 calibrate the drawing first");
  if(!await needLib("THREE", "the camera's picture") || _dwE !== E) return;
  toast("Building the scene\u2026"); await new Promise(r => setTimeout(r, 30));
  const S3 = await _dw3xBuild(d, {dev:true, cov:false, lbl:false, cut:false, det:1, join:1}); if(!S3 || _dwE !== E) return;
  const now = new Date();
  const L = dwLayOpen("dwEye", "What the camera sees", "", {cls:"eye",
    act:`<button type="button" class="dw-save" onclick="dwEyePng()">\u2B07 Picture</button>`,
    stage:`<div class="eye-fr" id="eyeFr"><canvas id="eyeCv"></canvas><div class="eye-veil" id="eyeVeil"></div><div class="eye-osd" id="eyeOsd"></div></div><div class="dw3-msg" id="eyeMsg"></div>`,
    onSize:() => _eyeSize(), onClose:() => _eyeFree()});
  const V = _eye = {E, d, S3, L, it:null, asp:16 / 9, pan:0, tilt:0, D:12, day:now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0"),
    min:Math.round((now.getHours() * 60 + now.getMinutes()) / 10) * 10, P:dwEyePlace(d), person:true, budget:0, cache:new Map()};
  const s = sunAt(now.getTime(), V.P.lat, V.P.lng); if(s.alt < 6) V.min = 10 * 60;             // opened in the evening: start with daylight
  V.Y = dwEyeYear(d, V.P.lat, V.P.lng, now.getFullYear());
  const cv = document.getElementById("eyeCv");
  try{ V.R = new THREE.WebGLRenderer({canvas:cv, antialias:true, preserveDrawingBuffer:true}); }
  catch(e){ document.getElementById("eyeMsg").textContent = "The picture needs WebGL, which this device's browser does not offer. The sun hours below are right all the same."; V.R = null; }
  _eyeScene(V); dwEyePick(it.id);
}
function _eyeFree(){
  const V = _eye; _eye = null; if(!V) return;
  if(V.play) clearInterval(V.play);
  try{ _dw3xFree(V.S3); }catch(e){}
  try{ [V.sky, V.man, V.sunO].forEach(o => { if(o) _dw3Dispose(o); }); }catch(e){}
  try{ if(V.R){ V.R.dispose(); V.R.forceContextLoss(); } }catch(e){}
}
function _eyeScene(V){
  const T = THREE, S = V.S3, d = V.d, u = dwUpm(d) || 1, X = x => (x - S.cx) / u, Y = y => (y - S.cy) / u;
  // ceilings over the rooms that have no roof of their own, so an indoor camera does not see the sky
  const cm = new T.MeshLambertMaterial({color:new T.Color("#ECEDEA"), side:T.DoubleSide}); V.ceil = [];
  try{ dwRoomInfo(d).forEach(info => {
    if(!info.poly || info.dup || info.r.cl || info.r.rf) return;
    const sh = new T.Shape(), p = info.poly; sh.moveTo(X(p[0]), Y(p[1])); for(let i = 2; i < p.length; i += 2) sh.lineTo(X(p[i]), Y(p[i + 1])); sh.closePath();
    const g = new T.Mesh(new T.ShapeGeometry(sh), cm); g.position.z = dw3pCeil(d, info.r.x, info.r.y); g.castShadow = true; S.root.add(g); V.ceil.push(g);
  }); }catch(e){}
  // a plan that is a picture lies on the ground at its place and scale
  try{ const bg = V.E.bg; if(bg && bg.url && bg.w && bg.h && !(d.rooms || []).length){
    const tx = new T.TextureLoader().load(bg.url, () => _eyeNeed()); tx.encoding = T.sRGBEncoding;
    const g = new T.Mesh(new T.PlaneGeometry(bg.w / u, bg.h / u), new T.MeshLambertMaterial({map:tx})); g.position.set(X(bg.w / 2), Y(-bg.h / 2), 0.001); g.receiveShadow = true; S.root.add(g);
  } }catch(e){}
  const far = Math.max(400, S.size * 30);
  const sc = document.createElement("canvas"); sc.width = 4; sc.height = 256; V.skyC = sc; V.skyT = new T.CanvasTexture(sc);
  V.sky = new T.Mesh(new T.SphereGeometry(far * 0.9, 24, 24), new T.MeshBasicMaterial({map:V.skyT, side:T.BackSide, fog:false, depthWrite:false})); V.sky.rotation.x = Math.PI / 2; V.sky.renderOrder = -10; S.scene.add(V.sky);
  const gc = document.createElement("canvas"); gc.width = gc.height = 128; const gx = gc.getContext("2d"), gr = gx.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.12, "rgba(255,252,235,1)"); gr.addColorStop(0.3, "rgba(255,240,190,.55)"); gr.addColorStop(1, "rgba(255,225,150,0)"); gx.fillStyle = gr; gx.fillRect(0, 0, 128, 128);
  V.sunO = new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(gc), transparent:true, depthWrite:false, fog:false, blending:T.AdditiveBlending})); V.sunO.scale.setScalar(far * 0.16); S.scene.add(V.sunO);
  V.man = _eyeMan(); S.scene.add(V.man);
  V.cam = new T.PerspectiveCamera(50, V.asp, 0.05, far); V.cam.up.set(0, 0, 1); V.far = far;
  S.sun.castShadow = true; S.sun.shadow.mapSize.set(2048, 2048); S.sun.shadow.bias = -0.0005; S.sun.shadow.normalBias = 0.02;
  if(V.R){ V.R.shadowMap.enabled = true; V.R.shadowMap.type = T.PCFSoftShadowMap; }
  V.fog = new T.Fog(0x05070A, 1, 30);
  // v348: real materials, light and reflections here too; every part stays by itself, as the camera's own body is hidden and the sun is looked for behind each
  if(V.R && typeof dwRlFinish === "function" && dwRlOk()) try{ dwRlFinish(S, V.R, {parts:1, sky:false, keepSun:1}); [V.sky, V.sunO, V.man].forEach(o => dwRlSkin(o)); V.real = !!S.scene.environment; }catch(e){ console.warn("camera picture", e); }
  S.root.updateMatrixWorld(true);        // v342: the ceilings just added are in place before the first look for the sun (an indoor camera said "sun in the lens")
}
// A person 1.75 m tall, in work clothes
function _eyeMan(){
  const T = THREE, G = new T.Group(), m = c => new T.MeshLambertMaterial({color:new T.Color(c)}), add = (g, c, x, y, z) => { const o = new T.Mesh(g, m(c)); o.position.set(x, y, z); o.castShadow = true; G.add(o); return o; };
  const cap = (r, l) => { const g = new T.CapsuleGeometry(r, l, 6, 12); g.rotateX(Math.PI / 2); return g; };
  add(cap(0.075, 0.68), "#27364D", 0, 0.1, 0.42); add(cap(0.075, 0.68), "#27364D", 0, -0.1, 0.42);
  add(cap(0.165, 0.32), "#F2B705", 0, 0, 1.12); add(cap(0.05, 0.5), "#F2B705", 0, 0.235, 1.1); add(cap(0.05, 0.5), "#F2B705", 0, -0.235, 1.1);
  const b = new T.CylinderGeometry(0.172, 0.172, 0.05, 20); b.rotateX(Math.PI / 2); add(b, "#E8EEF2", 0, 0, 1.08);
  add(new T.SphereGeometry(0.105, 18, 14), "#C9977A", 0, 0, 1.6); const h = new T.SphereGeometry(0.128, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); h.rotateX(Math.PI / 2); add(h, "#FFFFFF", 0, 0, 1.625);
  return G;
}
function dwEyePick(id){
  const V = _eye; if(!V) return; const it = V.d.items.find(x => x.id === id); if(!it) return;
  V.it = it; V.pan = 0; V.tilt = dwEyeTilt(it, V.d); V.D = Math.max(1.5, Math.min(60, dwEyeAutoD(it))); V.M = dwEyeMount(it, V.d); V.cache.clear(); V.budget = 0;
  const S = V.S3, A = V.M.a * _dwRad, ex = (V.M.c[0] - S.cx) / V.M.u, ey = (V.M.c[1] - S.cy) / V.M.u;
  // its own body stays out of its picture
  if(V.hid && V.hidId !== id) V.hid.visible = true;
  V.hid = S.root.children.find(o => Math.hypot(o.position.x - ex - Math.cos(A) * V.M.off, o.position.y - ey - Math.sin(A) * V.M.off) < 0.02 && Math.abs(o.position.z - (V.M.h - 0.06)) < 0.05) || (V.hidId === id ? V.hid : null) || null;     // (turned and saved: the model still stands as it was built)
  V.hidId = id; if(V.hid) V.hid.visible = false;
  V.eye = [ex + Math.cos(A) * (V.M.off + 0.16), ey + Math.sin(A) * (V.M.off + 0.16), V.M.h - 0.06];
  const rm = typeof dwRoomOfPt === "function" ? dwRoomOfPt(V.d, V.M.c[0] + Math.cos(A) * 0.3 * V.M.u, V.M.c[1] + Math.sin(A) * 0.3 * V.M.u) : null;
  V.inside = !!rm;
  // v342: a camera left at 3 m in a room with a 2.8 m ceiling looked at the top of the ceiling, a white sheet: it looks from just under it
  V.low = 0;
  if(rm && !(typeof dwOnRoofZ === "function" && dwOnRoofZ(it, V.d) > 0)){
    let z = Infinity; try{ const Rf = (rm.cl || rm.rf) && typeof dwhRoof === "function" ? dwhRoof(V.d, rm) : null; z = Rf ? (Rf.cl ? Rf.ch : Rf.slab ? Rf.eh : Infinity) : dw3pCeil(V.d, rm.x, rm.y); }catch(e){}
    if(V.eye[2] > z - 0.05 && z > 1){ V.low = z; V.eye[2] = z - 0.1; }
  }
  const sub = document.getElementById("dwxSub"); if(sub) sub.textContent = [it.tag, dwKind(it.k).lb].filter(Boolean).join(" \u00B7 ");
  _eyeCtl(); _eyeSize();
}
// Is something between the lens and the sun? Answers are kept; the whole year
// may use 2.5 s, then the rest counts as open sky and the chart says so.
function _eyeBlocked(v){
  const V = _eye; if(!V) return false;
  const k = v.map(n => n.toFixed(2)).join(); if(V.cache.has(k)) return V.cache.get(k);
  if(V.budget > 2500){ V.part = true; return false; }
  const T = THREE, t0 = performance.now(), R = V.ray || (V.ray = new T.Raycaster());
  R.set(new T.Vector3(...V.eye), new T.Vector3(...v)); R.near = 0.05; R.far = V.far;
  let hit = false;
  try{
    hit = R.intersectObjects(V.S3.root.children, true).some(x => { const m = Array.isArray(x.object.material) ? x.object.material[0] : x.object.material; let o = x.object; while(o){ if(!o.visible) return false; o = o.parent; } return m && !(m.transparent && (m.opacity == null ? 1 : m.opacity) < 0.5); });
  }catch(e){}
  V.budget += performance.now() - t0; V.cache.set(k, hit); return hit;
}
// Does something stand between the lens and the person's chest?
function _eyeManHid(V){
  try{
    const T = THREE, S = V.S3, A = (V.M.a + V.pan) * _dwRad, e = V.eye, p = new T.Vector3((V.M.c[0] - S.cx) / V.M.u + Math.cos(A) * V.D - e[0], (V.M.c[1] - S.cy) / V.M.u + Math.sin(A) * V.D - e[1], 1.3 - e[2]), n = p.length();
    if(n < 1) return false; const R = new T.Raycaster(new T.Vector3(...e), p.normalize(), 0.1, n - 0.35);
    return R.intersectObjects(S.root.children, true).some(x => { const m = Array.isArray(x.object.material) ? x.object.material[0] : x.object.material; let o = x.object; while(o){ if(!o.visible) return false; o = o.parent; } return m && !(m.transparent && (m.opacity == null ? 1 : m.opacity) < 0.5) && x.object.isMesh; });
  }catch(e){ return false; }
}
function _eyeTime(V){ const p = V.day.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2], 0, V.min).getTime(); }
function _eyeHM(m){ return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
function _eyeCtl(){
  const V = _eye; if(!V) return; const it = V.it, d = V.d, F = dwEyeFov(it, V.asp), ptz = dwKind(it.k).cam === "ptz" || F.wide, cams = d.items.filter(x => dwKind(x.k) && dwKind(x.k).cam);
  V.L.ctl.innerHTML = `
    ${cams.length > 1 ? `<label class="dwx-f"><span>Camera</span><select onchange="dwEyePick(this.value)">${cams.map(c => `<option value="${_dwEsc(c.id)}" ${c === it ? "selected" : ""}>${_dwEsc(c.tag || dwKind(c.k).lb)}</option>`).join("")}</select></label>` : ""}
    <div class="dwx-row"><label class="dwx-f"><span>Date</span><input type="date" id="eyeDay" value="${V.day}" onchange="dwEyeSet('day',this.value)"></label>
      <label class="dwx-f"><span>Time <b id="eyeT"></b></span><input type="range" min="0" max="1430" step="10" id="eyeMin" value="${V.min}" oninput="dwEyeSet('min',this.value)"></label>
      <button type="button" class="btn btn-sm btn-secondary" id="eyePlay" onclick="dwEyePlay()">\u25B6 Day</button></div>
    <div class="eye-sun" id="eyeSun"></div>
    <label class="dwx-f"><span>Person at <b id="eyeD"></b></span><input type="range" min="1.5" max="60" step="0.5" value="${V.D}" oninput="dwEyeSet('D',this.value)"></label>
    <label class="dwx-f"><span>Tilt down <b id="eyeTl"></b></span><input type="range" min="-10" max="90" step="1" id="eyeTlR" value="${V.tilt}" oninput="dwEyeSet('tilt',this.value)"></label>
    <label class="dwx-f"><span>${ptz ? "Look around" : "Turn"} <b id="eyePan"></b></span><input type="range" min="-${ptz ? 180 : 90}" max="${ptz ? 180 : 90}" step="1" id="eyePanR" value="${V.pan}" oninput="dwEyeSet('pan',this.value)"></label>
    <div class="dwx-btns"><button type="button" class="btn btn-sm btn-primary" id="eyeSave" onclick="dwEyeSave()" style="display:none">Save this direction on the drawing</button>
      <button type="button" class="btn btn-sm btn-ghost" id="eyeBack" onclick="dwEyeReset()" style="display:none">Undo the turn</button></div>
    <div class="dwx-h">Sun in the lens through the year</div><div id="eyeYear"></div>
    <div class="dwx-n">${V.low ? `Its height, ${dwRound(V.M.h, 2)} m, is above this room's ceiling (${dwRound(V.low, 2)} m), so the picture is from just under the ceiling. ` : ""}${F.fish ? "A fisheye camera sees all around; this is a 100\u00B0 part of it. " : F.wide ? `The lens is ${dwRound(dwCamParams(it).hfov, 0)}\u00B0 wide; the picture shows the middle ${DW_EYE_MAXF}\u00B0. ` : ""}Sun worked out for ${_dwEsc(V.P.lb)}, by this device's clock.${Number(d.north) ? "" : " North is taken as straight up the sheet: set it in Drawing settings if it is not."} Trees, terrain and buildings that are not on the drawing are not in the picture.</div>`;
  _eyeText(); clearTimeout(V.yt); V.yt = setTimeout(_eyeYearPaint, 60);
}
function _eyeText(){
  const V = _eye; if(!V) return; const q = i => document.getElementById(i), it = V.it, F = dwEyeFov(it, V.asp), ppm = dwEyePpm(it, V.d, V.D, F);
  const lv = dwCovLevels(V.d).std.levels.slice().sort((a, b) => b.ppm - a.ppm).find(l => ppm >= l.ppm), beyond = V.M.C.rng && V.D > V.M.C.rng;
  const t = _eyeTime(V), s = sunAt(t, V.P.lat, V.P.lng), v = dwEyeSunVec(V.d, s.alt, s.az), hit = s.alt > 0.5 ? dwEyeHit(dwEyeBasis(V.M.a + V.pan, V.tilt), F, v) : 0, hid = hit && _eyeBlocked(v);
  V.s = s; V.v = v; V.hit = hid ? 0 : hit;
  q("eyeT").textContent = _eyeHM(V.min); q("eyeD").textContent = `${V.D} m: ${Math.round(ppm)} px/m, ${lv ? lv.lb : "below every level"}${beyond ? ", beyond its maximum distance" : ""}${_eyeManHid(V) ? ", behind a wall" : ""}`;
  q("eyeTl").textContent = V.tilt + "\u00B0"; q("eyePan").textContent = V.pan ? `${Math.abs(V.pan)}\u00B0 to the ${V.pan > 0 ? "left" : "right"}` : "as drawn";
  const ch = V.pan !== 0 || V.tilt !== dwEyeTilt(it, V.d); q("eyeBack").style.display = ch ? "" : "none"; q("eyeSave").style.display = ch && V.E.canEdit && !dwEyeFov(it).fish ? "" : "none";
  const az = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(s.az / 45) % 8];
  q("eyeSun").innerHTML = s.alt <= -4 ? "\u{1F319} Night: the picture is the infrared one" : s.alt <= 0.5 ? "\u{1F305} The sun is just below the horizon"
    : `<span class="${V.hit === 2 ? "bad" : V.hit === 1 ? "mid" : ""}">${V.hit === 2 ? "\u2600\uFE0F <b>The sun shines into the lens</b>" : V.hit === 1 ? "\u2600\uFE0F Sun close to the picture's edge: flare" : hid ? "\u2600\uFE0F Sun hidden behind a wall or roof" : V.inside ? "\u2600\uFE0F Sun outside the picture" : "\u2600\uFE0F Sun outside the picture"}</span> \u00B7 ${Math.round(s.alt)}\u00B0 high in the ${az}`;
}
function _eyeYearPaint(){
  const V = _eye, el = document.getElementById("eyeYear"); if(!V || !el) return;
  const F = dwEyeFov(V.it, V.asp), a = V.M.a + V.pan; V.part = false;
  const G = dwEyeGlare(V.Y, a, V.tilt, F, _eyeBlocked), W = dwEyeWhen(V.Y, a, V.tilt, F, _eyeBlocked), n = (DW_EYE_H1 - DW_EYE_H0) * 2;
  V.G = G; V.W = W;
  const day = new Set(V.Y.map(s => s.m + ":" + Math.floor(s.i / 3)));
  const rows = DW_MON.map((m, i) => `<div class="eye-m">${m}</div>` + Array.from({length:n}, (_, k) => { const h = DW_EYE_H0 * 2 + k, key = i + ":" + h, c = G.cells[key];
    return `<button type="button" tabindex="-1" class="eye-c${c === 2 ? " in" : c === 1 ? " nr" : day.has(key) ? " dy" : ""}" title="${m}, ${_eyeHM(h * 30)}${c === 2 ? ": sun in the lens" : c === 1 ? ": flare" : ""}" onclick="dwEyeAt(${i},${h * 30})"></button>`; }).join("")).join("");
  const head = `<div></div>` + Array.from({length:n}, (_, k) => `<div class="eye-hh">${k % 6 === 0 ? DW_EYE_H0 + k / 2 : ""}</div>`).join("");
  const B = dwEyeFov(V.it).fish ? null : dwEyeBetter(V.Y, a, V.tilt, F);
  const better = B && G.inH >= 10 ? `<div class="dwx-n">Turned ${Math.abs(B.pan)}\u00B0 to the ${B.pan > 0 ? "left" : "right"}, open sky would give about ${Math.round(B.h)} hours a year instead of ${Math.round(B.now)}. <a href="#" onclick="event.preventDefault();dwEyeSet('pan',${V.pan + B.pan},1)">Show it</a></div>` : "";
  el.innerHTML = `<div class="eye-say">${W ? `<b>About ${Math.max(1, Math.round(G.inH))} hours a year</b>, ${_dwEyeMonths(W.months)}, between ${W.from} and ${W.to}.` : `<b>The sun never shines into this lens.</b>`}${G.nearH >= 1 ? ` Flare from the edge: about ${Math.round(G.nearH)} hours more.` : ""}</div>
    <div class="eye-y" style="grid-template-columns:28px repeat(${n},1fr)" role="img" aria-label="Hours of sun in the lens for each month">${head}${rows}</div>
    <div class="eye-lg"><i class="in"></i>in the lens <i class="nr"></i>flare <i class="dy"></i>daylight${V.part ? " \u00B7 some hours were not checked against the buildings" : ""}</div>${better}`;
}
function dwEyeAt(m, min){ const V = _eye; if(!V) return; V.day = `${new Date().getFullYear()}-${String(m + 1).padStart(2, "0")}-21`; V.min = min; const a = document.getElementById("eyeDay"), b = document.getElementById("eyeMin"); if(a) a.value = V.day; if(b) b.value = min; _eyeText(); _eyeNeed(); }
function dwEyeSet(k, v, ui){
  const V = _eye; if(!V) return;
  if(k === "day"){ if(!/^\d{4}-\d\d-\d\d$/.test(v)) return; V.day = v; } else V[k] = Number(v) || 0;
  if(ui && k === "pan"){ const r = document.getElementById("eyePanR"); if(r) r.value = V.pan; }
  _eyeText(); _eyeNeed();
  if(k === "pan" || k === "tilt"){ clearTimeout(V.yt); V.yt = setTimeout(_eyeYearPaint, 350); }
}
function dwEyeReset(){ const V = _eye; if(!V) return; V.pan = 0; V.tilt = dwEyeTilt(V.it, V.d); _eyeCtl(); _eyeNeed(); }
function dwEyeSave(){
  const V = _eye; if(!V || !V.E.canEdit || _dwE !== V.E) return;
  const it = V.E.d.items.find(x => x.id === V.it.id); if(!it) return;
  dwEdBegin(); it.a = ((Math.round(((Number(it.a) || 0) + V.pan) * 10) / 10) % 360 + 360) % 360; it.p = Object.assign({}, it.p, {tl:V.tilt}); dwEdChanged(); dwEdPanel();
  saveToast(`${it.tag || "Camera"}: direction and tilt set \u2713 \u2014 save the drawing to keep them`); V.d = V.E.d; dwEyePick(it.id);
}
function dwEyePlay(){
  const V = _eye, b = document.getElementById("eyePlay"); if(!V) return;
  if(V.play){ clearInterval(V.play); V.play = null; b.textContent = "\u25B6 Day"; return; }
  const t = sunTimes(_eyeTime(V), V.P.lat, V.P.lng), mOf = x => { const q = new Date(x); return q.getHours() * 60 + q.getMinutes(); }, a = t.rise ? mOf(t.rise) : 300, z = t.set ? mOf(t.set) : 1200;
  let m = Math.max(0, Math.floor(a / 10) * 10 - 20); b.textContent = "\u25A0 Stop";
  V.play = setInterval(() => { if(_eye !== V) return clearInterval(V.play); V.min = m; const r = document.getElementById("eyeMin"); if(r) r.value = m; _eyeText(); _eyeNeed(); m += 10; if(m > Math.min(1430, z + 40)) dwEyePlay(); }, 130);
}
function _eyeSize(){
  const V = _eye; if(!V) return; const st = V.L.stage, fr = document.getElementById("eyeFr"), W = st.clientWidth, H = st.clientHeight || W / V.asp;
  let w = W, h = w / V.asp; if(h > H){ h = H; w = h * V.asp; }
  fr.style.width = Math.round(w) + "px"; fr.style.height = Math.round(h) + "px";
  if(V.R){ V.R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); V.R.setSize(Math.round(w), Math.round(h), false); }
  _eyeNeed();
}
function _eyeNeed(){ const V = _eye; if(!V || V.need) return; V.need = true; requestAnimationFrame(() => { V.need = false; if(_eye === V) _eyeDraw(V); }); }
function _dwMix(a, b, t){ const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, "0")).join(""); }
function _eyeDraw(V){
  const T = THREE, S = V.S3, s = V.s, F = dwEyeFov(V.it, V.asp), night = s.alt <= -4, B = dwEyeBasis(V.M.a + V.pan, V.tilt), e = V.eye;
  const osd = document.getElementById("eyeOsd"); if(osd) osd.innerHTML = `<span>${_dwEsc(V.it.tag || "CAMERA")}</span><span>${V.day} ${_eyeHM(V.min)}</span>`;
  const veil = document.getElementById("eyeVeil"); if(veil) veil.style.opacity = V.hit === 2 ? "1" : V.hit === 1 ? ".45" : "0";
  V.cam.fov = F.vf; V.cam.aspect = V.asp; V.cam.position.set(...e); V.cam.up.set(...B.u); V.cam.lookAt(e[0] + B.f[0], e[1] + B.f[1], e[2] + B.f[2]); V.cam.updateProjectionMatrix();
  // the veil sits where the sun is
  if(veil && V.hit){ const p = new T.Vector3(e[0] + V.v[0] * 50, e[1] + V.v[1] * 50, e[2] + V.v[2] * 50).project(V.cam); veil.style.background = `radial-gradient(circle at ${((p.x + 1) * 50).toFixed(1)}% ${((1 - p.y) * 50).toFixed(1)}%,rgba(255,252,235,.92) 0,rgba(255,246,214,.6) 14%,rgba(255,240,200,.3) 45%,rgba(255,240,200,.14) 100%)`; }
  if(!V.R) return;
  const day = Math.max(0, Math.min(1, (s.alt + 2) / 12)), low = Math.max(0, 1 - Math.abs(s.alt - 1) / 9);
  const top = night ? "#04060A" : _dwMix(_dwMix("#1B2A4A", "#4E8FCB", day), "#6E86B8", low * 0.5), hor = night ? "#0A0E14" : _dwMix(_dwMix("#5A5F78", "#D3E5F2", day), "#F6B777", low);
  const g = V.skyC.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(0.5, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); V.skyT.needsUpdate = true;
  V.sky.position.set(e[0], e[1], 0);
  S.scene.background = null;
  // infrared: grey, and it reaches only as far as the camera's own limit (30 m when none is given)
  S.scene.fog = night ? V.fog : null; if(night){ const r = V.M.C.rng || 30; V.fog.near = r * 0.15; V.fog.far = r * 1.25; }
  V.R.domElement.style.filter = night ? "grayscale(1) contrast(1.08)" : "";
  S.hemi.intensity = night ? 0.85 : V.inside ? 0.8 : 0.42 + 0.42 * day; S.sun.intensity = night || s.alt <= 0 ? 0 : 0.2 + 0.7 * Math.min(1, s.alt / 25); S.sun.color.set(_dwMix("#FFFFFF", "#FFC98A", low));
  if(V.real){ S.sun.intensity *= 2.5; S.hemi.intensity = night ? 0.3 : V.inside ? 0.35 : 0.12 + 0.24 * day; V.R.toneMappingExposure = night ? 0.95 : V.inside ? 0.8 : 0.34 + 0.52 * day; }
  const R = S.size * 1.6; S.sun.position.set(V.v[0] * R, V.v[1] * R, Math.max(0.03, V.v[2]) * R); S.sun.target.position.set(0, 0, 0); S.sun.target.updateMatrixWorld();
  const c = S.sun.shadow.camera; c.left = c.bottom = -S.size; c.right = c.top = S.size; c.near = 0.1; c.far = R * 3; c.updateProjectionMatrix();
  V.sunO.visible = s.alt > -1 && !night; V.sunO.position.set(e[0] + V.v[0] * V.far * 0.8, e[1] + V.v[1] * V.far * 0.8, e[2] + V.v[2] * V.far * 0.8);
  const A = (V.M.a + V.pan) * _dwRad, px = (V.M.c[0] - S.cx) / V.M.u + Math.cos(A) * V.D, py = (V.M.c[1] - S.cy) / V.M.u + Math.sin(A) * V.D;
  V.man.position.set(px, py, 0); V.man.rotation.z = A + Math.PI;
  try{ V.R.render(S.scene, V.cam); }catch(err){ console.warn("camera picture", err); }
}
// The picture with a caption, as a PNG
async function dwEyePng(){
  const V = _eye; if(!V || !V.R) return toast("There is no picture to save on this device");
  if(!(V.E.canEdit || (typeof hasCap === "function" && hasCap("canExport")))) return toast("Exporting needs the Export or Edit drawings permission");   // v342: as every other export
  const src = V.R.domElement, W = 1600, H = Math.round(W / V.asp), c = document.createElement("canvas"), x = c.getContext("2d"), cap = 150;
  V.R.setPixelRatio(1); V.R.setSize(W, H, false); _eyeDraw(V);      // v347: drawn at the picture's own size: a phone's small screen was blown up to it, blurred
  c.width = W; c.height = H + cap; x.fillStyle = "#fff"; x.fillRect(0, 0, W, H + cap); x.imageSmoothingQuality = "high"; x.drawImage(src, 0, 0, W, H); _eyeSize();
  if(V.s.alt <= -4){ x.globalCompositeOperation = "saturation"; x.fillStyle = "#808080"; x.fillRect(0, 0, W, H); x.globalCompositeOperation = "source-over"; }
  if(V.hit){ const p = new THREE.Vector3(V.eye[0] + V.v[0] * 50, V.eye[1] + V.v[1] * 50, V.eye[2] + V.v[2] * 50).project(V.cam), gx = (p.x + 1) / 2 * W, gy = (1 - p.y) / 2 * H, g = x.createRadialGradient(gx, gy, 0, gx, gy, W), k = V.hit === 2 ? 1 : 0.45;
    g.addColorStop(0, `rgba(255,252,235,${0.92 * k})`); g.addColorStop(0.14, `rgba(255,246,214,${0.6 * k})`); g.addColorStop(1, `rgba(255,240,200,${0.12 * k})`); x.fillStyle = g; x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip(); x.fillRect(0, 0, W, H); x.restore(); }
  x.font = "700 26px Inter, Arial, sans-serif"; x.fillStyle = "#fff"; x.shadowColor = "#000"; x.shadowBlur = 6; x.textBaseline = "top"; x.fillText(V.it.tag || "CAMERA", 24, 20); x.textAlign = "right"; x.fillText(`${V.day} ${_eyeHM(V.min)}`, W - 24, 20); x.shadowBlur = 0; x.textAlign = "left";
  const F = dwEyeFov(V.it, V.asp), C = V.M.C, ln = [
    [`${V.it.tag || "Camera"} \u00B7 ${dwKind(V.it.k).lb}`, "700 30px", "#1B3A6B"],
    [[V.d.project, V.d.site || V.d.area, V.d.sheetNo ? `${V.d.sheetNo} Rev ${V.d.rev || "0"}` : ""].filter(Boolean).join(" \u00B7 "), "500 23px", "#1A1A2E"],
    [`${F.fish ? "fisheye, 100\u00B0 part shown" : `${dwRound(C.hfov, 1)}\u00B0 field of view`} \u00B7 ${dwRound(V.low ? V.low - 0.1 : V.M.h, 2)} m high \u00B7 tilt ${V.tilt}\u00B0 \u00B7 person 1.75 m at ${V.D} m, ${Math.round(dwEyePpm(V.it, V.d, V.D, F))} px/m${V.W ? ` \u00B7 sun in the lens about ${Math.max(1, Math.round(V.G.inH))} h a year` : V.G ? " \u00B7 no direct sun in the lens" : ""}`, "500 21px", "#5F6E82"]];
  let y = H + 20; ln.forEach(([t, f, col]) => { if(!t) return; let sz = +/(\d+)px/.exec(f)[1]; x.fillStyle = col; do{ x.font = f.replace(/\d+px/, sz + "px") + " Inter, 'IBM Plex Sans Arabic', Arial, sans-serif"; sz--; }while(x.measureText(t).width > W - 48 && sz > 12); x.fillText(t, 24, y); y += 40; });
  c.toBlob(b => { if(!b) return toast("The picture could not be saved"); dwDownload(b, `${dwFileBase(V.d)} ${V.it.tag || "camera"} view.png`.replace(/[\\/:*?"<>|]+/g, "-"), "image/png"); saveToast("Picture saved \u2713"); }, "image/png");
}
// The button on the camera's panel, and the tilt as a field of its own
if(typeof dwCamHTML === "function"){
  const _dwEyeCam = dwCamHTML;
  dwCamHTML = function(it){
    const base = _dwEyeCam(it);
    try{
      const d = _dwE.d, set = it.p && it.p.tl != null && it.p.tl !== "";
      return `<div class="dw-sec eye-sec"><button type="button" class="btn btn-sm btn-primary" onclick="dwEyeOpen(${jsArg(it.id)})">\u{1F441} What it sees</button><span class="dw-note">Its picture in 3D, with the sun at any hour of the year.</span></div>` + base
        + (dwKind(it.k).cam === "fish" ? "" : `<div class="dw-sec"><div class="dw-grid2">${_dwFld("Tilt down (\u00B0)", _dwInp("p.tl", set ? it.p.tl : "", "number", `placeholder="${dwEyeTilt(Object.assign({}, it, {p:Object.assign({}, it.p, {tl:null})}), d)} (aimed at ${dwEyeAutoD(it)} m)"`))}</div></div>`);
    }catch(e){ return base; }
  };
}
Object.assign(window, {dwEyeOpen, dwEyePick, dwEyeSet, dwEyeAt, dwEyePlay, dwEyeReset, dwEyeSave, dwEyePng, dwEyeTilt, dwEyeFov, dwEyeBasis, dwEyeSunVec, dwEyeHit, dwEyeYear, dwEyeGlare, dwEyeWhen, dwEyeBetter, dwEyePlace, dwEyePpm});

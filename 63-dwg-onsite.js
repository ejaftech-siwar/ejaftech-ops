// Girêk — ELV Drawings (v341) · a pole or a rack on a photo of the place
// ═══════════════════════════════════════════════════════════════════════════
//  ON A SITE PHOTO
//  Take or choose a photo of the place, mark one thing in it whose height is
//  known (a door, a person, a wall), and the pole, rack or box from the
//  drawing stands in the photo at its true size, with its cameras and boxes.
//
//  How the size is found. The marked height gives the photo's scale where that
//  thing stands (pixels to a metre). On level ground things shrink evenly
//  toward the eye line, the height the phone was held at, so once the eye line
//  is known the scale follows the object as it is moved nearer or farther. The
//  eye line starts at 1.5 m and can be dragged onto the real horizon. The
//  object itself is the drawing's own 3D model, drawn by a camera at that
//  height and distance, so its top is seen from below as it would be.
//
//  The photo stays on the phone: nothing is sent or stored.
// ═══════════════════════════════════════════════════════════════════════════
const DW_ONS_F = 0.72;                       // focal length of a phone's main camera, in long sides of the picture (about 26 mm)
const DW_ONS_REF = [["Door", 2.1], ["Person", 1.75], ["Car", 1.45], ["Concrete block", 0.2], ["Tape", 1]];
const DW_ONS_STD = [
  {k:"pole", tag:"Pole 4 m", p:{pt:"tub", ph:4}}, {k:"pole", tag:"Pole 6 m", p:{pt:"oct", ph:6}}, {k:"pole", tag:"Pole 8 m", p:{pt:"cone", ph:8}},
  {k:"dc_rack", tag:"Rack 42 U", p:{rt:"floor", u:42, w:600, d:1000}}, {k:"dc_rack", tag:"Wall cabinet 12 U", p:{rt:"wall", u:12, w:600, d:450}},
  {k:"dc_rack", tag:"Outdoor cabinet 24 U", p:{rt:"out19", u:24, w:800, d:800}}];

// ── The numbers (picture pixels, y down) ────────────────────────────────────
// ref {x0,y0,x1,y1,len}: the marked height, its foot being the lower end.
function dwOnsScale(ref, eyeY){
  const L = Math.hypot(ref.x1 - ref.x0, ref.y1 - ref.y0), len = Number(ref.len);
  if(!(L > 4) || !(len > 0)) return null;
  const foot = Math.max(ref.y0, ref.y1), ppm = L / len, hc = (foot - eyeY) / ppm;
  return {foot, ppm, hc, eyeY};
}
// Eye line for a phone held `h` metres above the ground the reference stands on
function dwOnsEyeY(ref, h){ const L = Math.hypot(ref.x1 - ref.x0, ref.y1 - ref.y0), len = Number(ref.len); return Math.max(ref.y0, ref.y1) - (len > 0 ? L / len : 0) * (Number(h) || 1.5); }
// Pixels to a metre for something standing on the ground at picture height y
function dwOnsPpm(S, y){ return S && S.hc > 0.05 ? (y - S.eyeY) / S.hc : 0; }

let _ons = null;
async function dwOnsOpen(id){
  const E = _dwE; if(!E) return;
  if(!await needLib("THREE", "the site photo") || _dwE !== E) return;
  const L = dwLayOpen("dwOns", "On a site photo", dwTitleOf(E.d), {cls:"ons",
    act:`<button type="button" class="dw-save" onclick="dwOnsSave()">\u2B07 Picture</button>`,
    stage:`<canvas id="onsCv"></canvas><canvas id="onsLoupe" width="132" height="132"></canvas><div class="ons-pick" id="onsPick"></div>`,
    onSize:() => _onsSize(), onClose:() => _onsFree()});
  const V = _ons = {E, d:E.d, L, img:null, W:0, H:0, ref:null, eye:0, eyeH:1.5, objs:[], sel:-1, light:-35, guides:true, before:false, first:id || "", ptr:null};
  const cv = V.cv = document.getElementById("onsCv");
  cv.addEventListener("pointerdown", _onsDown); cv.addEventListener("pointermove", _onsMove); cv.addEventListener("pointerup", _onsUp); cv.addEventListener("pointercancel", _onsUp);
  try{ V.R = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true}); V.R.setPixelRatio(1); V.R.setClearColor(0, 0); V.R.shadowMap.enabled = true; V.R.shadowMap.type = THREE.PCFSoftShadowMap; }
  catch(e){ V.R = null; }
  _onsPick();
}
function _onsFree(){ const V = _ons; _ons = null; if(!V) return; V.objs.forEach(o => { try{ _dw3xFree(o.S); }catch(e){} }); try{ if(V.R){ V.R.dispose(); V.R.forceContextLoss(); } }catch(e){} }
function _onsPick(){
  const V = _ons, el = document.getElementById("onsPick"); if(!V || !el) return;
  el.style.display = V.img ? "none" : ""; el.innerHTML = V.img ? "" : `<div><b>A photo of the place</b><span>Stand back so the whole height fits, hold the phone upright, and have one thing in the photo whose height you know: a door, a person, a wall.</span>
    ${V.R ? "" : `<span style="color:#FFB4A8">This device's browser does not offer WebGL, which the picture needs.</span>`}
    <label class="btn btn-primary">\u{1F4F7} Take a photo<input type="file" accept="image/*" capture="environment" onchange="dwOnsPhoto(this)"></label>
    <label class="btn btn-secondary">Choose a photo<input type="file" accept="image/*" onchange="dwOnsPhoto(this)"></label></div>`;
  _onsCtl();
}
async function dwOnsPhoto(inp){
  const V = _ons, f = inp && inp.files && inp.files[0]; if(inp) inp.value = ""; if(!V || !f) return;
  let url = "";
  try{
    url = URL.createObjectURL(f); const im = await _phLoadImg(url), W0 = im.naturalWidth, H0 = im.naturalHeight, k = Math.min(1, 2200 / Math.max(W0, H0));
    if(_ons !== V) return;
    const c = document.createElement("canvas"); c.width = Math.round(W0 * k); c.height = Math.round(H0 * k); const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height);
    V.img = c; V.W = c.width; V.H = c.height;
    // a first guess: something 2.1 m high standing a little below the middle
    V.ref = {x0:V.W * 0.2, y0:V.H * 0.52, x1:V.W * 0.2, y1:V.H * 0.78, len:2.1}; V.eyeH = 1.5; V.eye = dwOnsEyeY(V.ref, V.eyeH); V.refSet = false;
    _onsPick(); _onsSize();
    if(!V.objs.length) await dwOnsAdd(V.first || "");
    else V.objs.forEach((o, i) => { o.x = V.W * (0.5 + 0.12 * i); o.y = V.H * 0.8; });
    _onsNeed();
  }catch(e){ console.warn(e); toast("This picture could not be opened"); }
  finally{ if(url) setTimeout(() => URL.revokeObjectURL(url), 4000); }
}
// What can stand in the photo: the drawing's own poles, racks and equipment
function _onsList(d){
  const own = (d.items || []).filter(it => { const K = dwKind(it.k); return K && !K.door && !(it.p && it.p.pole) && (K.pole || K.rack || K.cam || /^(acs_barrier|acs_turn|dc_|pw_|so_|dt_)/.test(it.k)); });
  own.sort((a, b) => (dwKind(b.k).pole ? 2 : dwKind(b.k).rack ? 1 : 0) - (dwKind(a.k).pole ? 2 : dwKind(a.k).rack ? 1 : 0) || String(a.tag || "").localeCompare(String(b.tag || ""), undefined, {numeric:true}));
  return own;
}
// One object as a small scene of its own: a drawing in metres that holds only
// it and what is mounted on it.
async function _onsModel(d, it){
  const kids = it.id ? (d.items || []).filter(x => x.p && x.p.pole === it.id) : [], c = dwItemCenter(it, d);
  const q = Object.assign(dwClone(it), {id:it.id || "ons", x:0, y:0});
  const items = [q].concat(kids.map(k => Object.assign(dwClone(k), {x:0, y:0})));
  items.forEach(x => { if(x.p) delete x.p.onRoof; });
  const d2 = _dwDefaults({id:"ons", title:"", upm:1, items, wcol:d.wcol, org:[0, 0]});
  const S = await _dw3xBuild(d2, {dev:true, cov:false, lbl:false, cut:false, cab:false, join:1}); if(!S) return null;
  const T = THREE, off = [-S.cx, -S.cy];
  S.root.children.forEach(o => { if(o.geometry && o.geometry.type === "PlaneGeometry") o.visible = false; o.traverse(x => { if(x.isMesh){ x.castShadow = true; x.receiveShadow = true; } }); });
  const G = new T.Group(); G.add(S.root); S.root.position.set(-off[0], -off[1], 0); S.scene.add(G); S.scene.background = null; S.scene.fog = null;
  S.hemi.intensity = 0.86; S.sun.intensity = 0.62; S.sun.castShadow = true; S.sun.shadow.mapSize.set(1024, 1024); S.sun.shadow.bias = -0.0006; S.sun.shadow.normalBias = 0.02;
  const gr = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({opacity:0.34})); gr.receiveShadow = true; S.scene.add(gr); S.shadowG = gr;
  if(_ons && _ons.R && typeof dwRlFinish === "function" && dwRlOk()) try{ dwRlFinish(S, _ons.R, {parts:1, sky:false, keepSun:1, noAO:1, sun:1.9}); }catch(e){ console.warn("site photo", e); }      // v348: true materials in the photo
  G.updateMatrixWorld(true);
  const B = new T.Box3(); S.root.children.forEach(o => { if(o.visible) B.expandByObject(o); });
  return {S, G, z0:B.min.z, z1:B.max.z, r:Math.max(0.3, B.max.x - B.min.x, B.max.y - B.min.y) / 2, kids:kids.length};
}
async function dwOnsAdd(id){
  const V = _ons; if(!V || !V.img) return; const own = _onsList(V.d);
  if(V.objs.length >= 5) return toast("Up to five objects in one photo");
  const it = String(id).indexOf("std:") === 0 ? DW_ONS_STD[+id.slice(4)] : own.find(x => x.id === id) || (id && V.d.items.find(x => x.id === id)) || own[0] || DW_ONS_STD[1];
  let M = null; try{ M = await _onsModel(V.d, it); }catch(e){ console.warn("site photo model", e); }
  if(_ons !== V) return; if(!M) return toast("This object has no 3D model");
  const n = V.objs.length; V.objs.push({it, M, S:M.S, x:V.W * Math.min(0.85, 0.52 + 0.14 * n), y:V.H * 0.8, rot:0}); V.sel = V.objs.length - 1; _onsCtl(); _onsNeed();
}
function dwOnsDel(){ const V = _ons; if(!V || V.sel < 0) return; const o = V.objs.splice(V.sel, 1)[0]; try{ _dw3xFree(o.S); }catch(e){} V.sel = V.objs.length - 1; _onsCtl(); _onsNeed(); }
const _onsName = it => it.tag || (dwKind(it.k) || {}).lb || "Object";
// v347: a pole's own height, and its air terminal apart: "Pole 6 m, 6.5 m high" stood under the client's picture
function _onsHigh(o){
  const z = dwRound(o.M.z1, 2); let G = null; try{ G = dwKind(o.it.k).pole && typeof dwPoGeo === "function" ? dwPoGeo(o.it) : null; }catch(e){}
  return G && G.lr > 0 && Math.abs(G.ph + G.lr - o.M.z1) < 0.06 ? `${dwRound(G.ph, 2)} m high (${z} m with its air terminal)` : `${z} m high`;
}
function _onsCtl(){
  const V = _ons; if(!V) return; const o = V.objs[V.sel];
  if(!V.img){ V.L.ctl.innerHTML = `<div class="dwx-n">The pole, rack or box from this drawing is placed in the photo at its true size, with the cameras and boxes mounted on it. The photo stays on this phone.</div>`; return; }
  const own = _onsList(V.d), opt = (v, t) => `<option value="${_dwEsc(v)}">${_dwEsc(t)}</option>`;
  V.L.ctl.innerHTML = `
    <div class="dwx-h">1. The known height</div>
    <div class="dwx-n">Put the two yellow ends on something that stands on the ground: one at its foot, one at its top.</div>
    <div class="ons-ch">${DW_ONS_REF.map(r => `<button type="button" class="btn btn-sm ${V.ref.len === r[1] ? "btn-primary" : "btn-ghost"}" onclick="dwOnsRef(${r[1]})">${r[0]} ${r[1]} m</button>`).join("")}</div>
    <div class="dwx-row"><label class="dwx-f"><span>Its real height (m)</span><input type="number" inputmode="decimal" min="0.05" step="any" value="${V.ref.len}" onchange="dwOnsRef(this.value)"></label>
      <label class="dwx-f"><span>Phone held at (m)</span><input type="number" inputmode="decimal" min="0.3" step="0.1" id="onsEh" value="${dwRound(V.eyeH, 2)}" onchange="dwOnsEye(this.value)"></label></div>
    <div class="dwx-n">The blue line is the eye level. On open ground it should lie on the horizon: drag it there if it does not.</div>
    <div class="dwx-h">2. The object</div>
    ${V.objs.length > 1 ? `<div class="ons-ch">${V.objs.map((x, i) => `<button type="button" class="btn btn-sm ${i === V.sel ? "btn-primary" : "btn-ghost"}" onclick="dwOnsSel(${i})">${_dwEsc(_onsName(x.it))}</button>`).join("")}</div>` : ""}
    <label class="dwx-f"><span>${V.objs.length ? "Add another" : "Add"}</span><select onchange="const v=this.value;this.value='';if(v)dwOnsAdd(v)"><option value="">Choose\u2026</option>
      ${own.length ? `<optgroup label="On this drawing">${own.map(x => opt(x.id, `${x.tag || ""} ${dwKind(x.k).lb}`.trim())).join("")}</optgroup>` : ""}<optgroup label="Standard sizes">${DW_ONS_STD.map((x, i) => opt("std:" + i, x.tag)).join("")}</optgroup></select></label>
    ${o ? `<div class="ons-info" id="onsInfo"></div>
    <label class="dwx-f"><span>Turn</span><input type="range" min="-180" max="180" step="1" value="${o.rot}" oninput="dwOnsSet('rot',this.value)"></label>
    <label class="dwx-f"><span>Light comes from</span><input type="range" min="-170" max="170" step="5" value="${V.light}" oninput="dwOnsSet('light',this.value)"></label>
    <div class="dwx-btns"><button type="button" class="btn btn-sm btn-secondary" onclick="dwOnsBefore()">${V.before ? "Show the object" : "Before / after"}</button>
      <button type="button" class="btn btn-sm btn-ghost" onclick="dwOnsGuides()">${V.guides ? "Hide the lines" : "Show the lines"}</button>
      <button type="button" class="btn btn-sm btn-ghost" onclick="dwOnsDel()">Remove ${_dwEsc(_onsName(o.it))}</button></div>` : ""}
    <label class="dwx-f"><span>Comment under the picture</span><textarea class="phc-ta" dir="auto" rows="2" maxlength="600" placeholder="Written under the saved picture" oninput="dwOnsNote(this.value,this)">${_dwEsc(V.note || "")}</textarea></label>
    <div class="dwx-btns"><label class="btn btn-sm btn-ghost" style="cursor:pointer">Another photo<input type="file" accept="image/*" style="display:none" onchange="dwOnsPhoto(this)"></label></div>
    <div class="dwx-n">True to size on level ground. On a slope or a step, stand the known height where the object goes. A zoomed or very wide photo keeps the height right, only the view from below changes a little.</div>`;
  _onsInfo();
}
function _onsInfo(){
  const V = _ons, el = document.getElementById("onsInfo"), o = V && V.objs[V.sel]; if(!el || !o) return;
  const S = dwOnsScale(V.ref, V.eye), k = dwOnsPpm(S, o.y), Z = k > 0 ? DW_ONS_F * Math.max(V.W, V.H) / k : 0;
  el.innerHTML = k > 0 ? `<b>${_dwEsc(_onsName(o.it))}</b>: ${_onsHigh(o)}${o.M.z0 > 0.25 ? `, from ${dwRound(o.M.z0, 2)} m` : ""}, about ${Z < 10 ? dwRound(Z, 1) : Math.round(Z)} m from the phone${o.M.kids ? `, with ${o.M.kids} device${o.M.kids === 1 ? "" : "s"} on it` : ""}. Drag it to its place.`
    : `<span style="color:var(--danger)">Its foot is above the eye line. Drag it down onto the ground.</span>`;
}
function dwOnsRef(v){ const V = _ons, n = Number(String(v).replace(",", ".")); if(!V || !(n > 0)) return; V.ref.len = n; V.eye = dwOnsEyeY(V.ref, V.eyeH); _onsCtl(); _onsNeed(); }
function dwOnsEye(v){ const V = _ons, n = Number(String(v).replace(",", ".")); if(!V || !(n > 0.1)) return; V.eyeH = n; V.eye = dwOnsEyeY(V.ref, n); _onsInfo(); _onsNeed(); }
function dwOnsSel(i){ const V = _ons; if(V){ V.sel = i; _onsCtl(); _onsNeed(); } }
function dwOnsSet(k, v){ const V = _ons; if(!V) return; if(k === "light") V.light = Number(v) || 0; else if(V.objs[V.sel]) V.objs[V.sel][k] = Number(v) || 0; _onsNeed(); }
function dwOnsNote(v, el){ const V = _ons; if(V) V.note = v; phCapRoom(el); }        // v348
function dwOnsBefore(){ const V = _ons; if(V){ V.before = !V.before; _onsCtl(); _onsNeed(); } }
function dwOnsGuides(){ const V = _ons; if(V){ V.guides = !V.guides; _onsCtl(); _onsNeed(); } }

// ── Drawing ─────────────────────────────────────────────────────────────────
function _onsSize(){
  const V = _ons; if(!V) return; const st = V.L.stage, W = st.clientWidth, H = st.clientHeight;
  if(!V.img){ V.cv.style.width = V.cv.style.height = "0"; return; }
  const k = Math.min(W / V.W, H / V.H), dpr = Math.min(2, window.devicePixelRatio || 1); V.k = k;
  V.cv.style.width = V.W * k + "px"; V.cv.style.height = V.H * k + "px"; V.cv.width = Math.max(1, Math.round(V.W * k * dpr)); V.cv.height = Math.max(1, Math.round(V.H * k * dpr)); V.px = k * dpr; _onsNeed();
}
function _onsNeed(){ const V = _ons; if(!V || V.need) return; V.need = true; requestAnimationFrame(() => { V.need = false; if(_ons === V && V.img) _onsPaint(V, V.cv.getContext("2d"), V.px, V.guides); }); }
// The object as a picture with a clear background, `s` output pixels to a photo pixel
function _onsRender(V, o, S, s){
  const T = THREE, W = V.W, H = V.H, f = DW_ONS_F * Math.max(W, H), ppm = dwOnsPpm(S, o.y); if(!V.R || !(ppm > 0)) return null;
  const Z = f / ppm, n = 0.05, x = (o.x - W / 2) / ppm, c = new T.PerspectiveCamera(); if(Z < 0.5) return null;
  c.position.set(0, 0, S.hc); c.up.set(0, 0, 1); c.lookAt(0, 1, S.hc); c.updateMatrixWorld(true);
  c.projectionMatrix.makePerspective(-W / 2 / f * n, W / 2 / f * n, S.eyeY / f * n, -(H - S.eyeY) / f * n, n, Z * 4 + 200); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const Q = o.S; o.M.G.position.set(x, Z, 0); o.M.G.rotation.z = (o.rot || 0) * Math.PI / 180; Q.shadowG.position.set(x, Z, -0.004);
  const a = (V.light - 90) * Math.PI / 180, R = Math.max(6, o.M.z1 * 2.2); Q.sun.position.set(x + Math.cos(a) * R * 0.75, Z + Math.sin(a) * R * 0.75, R); Q.sun.target.position.set(x, Z, 0); Q.sun.target.updateMatrixWorld();
  const sc = Q.sun.shadow.camera, e = o.M.z1 * 1.5 + o.M.r; sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.near = 0.1; sc.far = R * 3; sc.updateProjectionMatrix();
  V.R.setSize(Math.max(1, Math.round(W * s)), Math.max(1, Math.round(H * s)), false);
  V.R.render(Q.scene, c); return V.R.domElement;
}
function _onsPaint(V, g, s, guides){
  const S = dwOnsScale(V.ref, V.eye), W = V.W * s, H = V.H * s;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingQuality = "high"; g.drawImage(V.img, 0, 0, W, H);
  if(!V.before) V.objs.slice().sort((a, b) => a.y - b.y).forEach(o => { try{ const c = _onsRender(V, o, S, s); if(c) g.drawImage(c, 0, 0, W, H); }catch(e){ console.warn("site photo", e); } });
  if(!guides || V.before) return;
  const u = s / (V.k * Math.min(2, window.devicePixelRatio || 1)) * Math.min(2, window.devicePixelRatio || 1), P = (x, y) => [x * s, y * s];       // u: output pixels to a screen pixel
  const line = (a, b, col, w, dash) => { g.setLineDash(dash || []); g.lineCap = "round"; g.strokeStyle = "rgba(0,0,0,.55)"; g.lineWidth = (w + 2) * u; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.strokeStyle = col; g.lineWidth = w * u; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]); };
  const tag = (t, x, y, col) => { g.font = `700 ${12.5 * u}px Inter, Arial, sans-serif`; g.textBaseline = "middle"; const w = g.measureText(t).width + 12 * u; x = Math.max(2 * u, Math.min(W - w - 2 * u, x)); y = Math.max(11 * u, Math.min(H - 11 * u, y)); g.fillStyle = "rgba(8,14,24,.78)"; g.fillRect(x, y - 10 * u, w, 20 * u); g.fillStyle = col; g.fillText(t, x + 6 * u, y + 0.5 * u); };
  if(V.eye > 0 && V.eye < V.H){ line(P(0, V.eye), P(V.W, V.eye), "#6FC3FF", 1.6, [7 * u, 6 * u]); tag("eye level", W - 120 * u, V.eye * s - 14 * u, "#A9DBFF"); g.fillStyle = "#6FC3FF"; g.beginPath(); g.arc(W - 16 * u, V.eye * s, 9 * u, 0, 7); g.fill(); }
  const r = V.ref; line(P(r.x0, r.y0), P(r.x1, r.y1), "#FFD23F", 2.4);
  [[r.x0, r.y0], [r.x1, r.y1]].forEach(p => { const q = P(...p); g.strokeStyle = "rgba(0,0,0,.6)"; g.lineWidth = 4 * u; g.beginPath(); g.arc(q[0], q[1], 11 * u, 0, 7); g.stroke(); g.strokeStyle = "#FFD23F"; g.lineWidth = 2.4 * u; g.beginPath(); g.arc(q[0], q[1], 11 * u, 0, 7); g.stroke(); g.fillStyle = "#FFD23F"; g.beginPath(); g.arc(q[0], q[1], 2.2 * u, 0, 7); g.fill(); });
  tag(dwRound(r.len, 2) + " m", Math.max(r.x0, r.x1) * s + 16 * u, (r.y0 + r.y1) / 2 * s, "#FFE58A");
  const o = V.objs[V.sel], k = o && dwOnsPpm(S, o.y);
  if(o && k > 0){ const x = (o.x + (o.M.r + 0.25) * k), a = P(x, o.y), b = P(x, o.y - o.M.z1 * k); line(a, b, "#fff", 1.6); [a, b].forEach(q => line([q[0] - 6 * u, q[1]], [q[0] + 6 * u, q[1]], "#fff", 1.6)); tag(dwRound(o.M.z1, 2) + " m", a[0] + 9 * u, Math.max(b[1] + 20 * u, (a[1] + b[1]) / 2), "#fff"); }
}
// ── Dragging ────────────────────────────────────────────────────────────────
function _onsAt(ev){ const V = _ons, b = V.cv.getBoundingClientRect(); return [(ev.clientX - b.left) / V.k, (ev.clientY - b.top) / V.k]; }
function _onsDown(ev){
  const V = _ons; if(!V || !V.img || V.ptr) return; ev.preventDefault(); const p = _onsAt(ev), T = 30 / V.k, S = dwOnsScale(V.ref, V.eye);
  let h = null;
  if(V.guides && !V.before){
    const a = Math.hypot(p[0] - V.ref.x0, p[1] - V.ref.y0), b = Math.hypot(p[0] - V.ref.x1, p[1] - V.ref.y1);
    if(Math.min(a, b) < T) h = {t:a < b ? "r0" : "r1"};
  }
  if(!h){ let best = null; V.objs.forEach((o, i) => { const k = dwOnsPpm(S, o.y) || 1, hw = Math.max(26 / V.k, o.M.r * k + 10 / V.k), top = o.y - o.M.z1 * k; if(Math.abs(p[0] - o.x) < hw && p[1] > top - T && p[1] < o.y + T * 1.3){ const q = Math.abs(p[0] - o.x); if(!best || q < best.q) best = {q, i}; } }); if(best) h = {t:"o", i:best.i, dx:V.objs[best.i].x - p[0], dy:V.objs[best.i].y - p[1]}; }
  if(!h && V.guides && Math.abs(p[1] - V.eye) < T * 0.7) h = {t:"e", dy:V.eye - p[1]};
  if(!h) return;
  try{ V.cv.setPointerCapture(ev.pointerId); }catch(e){}
  V.ptr = Object.assign(h, {id:ev.pointerId}); if(h.t === "o" && h.i !== V.sel){ V.sel = h.i; _onsCtl(); }
  _onsMove(ev);
}
function _onsMove(ev){
  const V = _ons, h = V && V.ptr; if(!h || h.id !== ev.pointerId) return; const p = _onsAt(ev), cl = (v, m) => Math.max(0, Math.min(m, v));
  if(h.t === "r0" || h.t === "r1"){ const i = h.t[1]; V.ref["x" + i] = cl(p[0], V.W); V.ref["y" + i] = cl(p[1], V.H); V.refSet = true; V.eye = dwOnsEyeY(V.ref, V.eyeH); _onsLoupe(V, p, ev); }
  else if(h.t === "e"){ const S = dwOnsScale(V.ref, 0); V.eye = Math.max(-V.H, Math.min(S ? S.foot - S.ppm * 0.3 : V.H, p[1] + h.dy)); if(S){ V.eyeH = (S.foot - V.eye) / S.ppm; const e = document.getElementById("onsEh"); if(e) e.value = dwRound(V.eyeH, 2); } }
  else { const o = V.objs[h.i]; o.x = p[0] + h.dx; o.y = Math.max(V.eye + 4, Math.min(V.H * 1.25, p[1] + h.dy)); }
  _onsInfo(); _onsNeed();
}
function _onsUp(ev){ const V = _ons; if(!V || !V.ptr || V.ptr.id !== ev.pointerId) return; V.ptr = null; const l = document.getElementById("onsLoupe"); if(l) l.style.display = "none"; }
// A magnifier while an end is dragged: the finger hides the very point it sets
function _onsLoupe(V, p, ev){
  const l = document.getElementById("onsLoupe"); if(!l) return; const g = l.getContext("2d"), z = 3, n = 132 / z / V.k, b = V.L.stage.getBoundingClientRect(), left = ev.clientX - b.left > b.width / 2;
  l.style.display = "block"; l.style.left = left ? "10px" : "auto"; l.style.right = left ? "auto" : "10px"; g.fillStyle = "#000"; g.fillRect(0, 0, 132, 132); g.drawImage(V.img, p[0] - n / 2, p[1] - n / 2, n, n, 0, 0, 132, 132);
  g.strokeStyle = "#FFD23F"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(66, 40); g.lineTo(66, 60); g.moveTo(66, 72); g.lineTo(66, 92); g.moveTo(40, 66); g.lineTo(60, 66); g.moveTo(72, 66); g.lineTo(92, 66); g.stroke();
}
// The finished picture, in the photo's own resolution, with a caption
async function dwOnsSave(){
  const V = _ons; if(!V || !V.img) return toast("Take or choose a photo first"); if(!V.objs.length) return toast("Add a pole or a rack first");
  const f = V.W / 1600, cap = Math.round(118 * f), c = document.createElement("canvas"); c.width = V.W; const g = c.getContext("2d"), was = V.before; V.before = false;
  const nf = `500 ${Math.round(26 * f)}px Inter, 'IBM Plex Sans Arabic', Arial, sans-serif`, nl = phCapLines(g, V.note, V.W - 48 * f, nf), nh = nl.length ? (nl.length * 38 + 14) * f : 0; c.height = V.H + cap + Math.round(nh);      // v348: the person's own comment, under the app's two lines
  const t = document.createElement("canvas"); t.width = V.W; t.height = V.H; _onsPaint(V, t.getContext("2d"), 1, false); V.before = was;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(t, 0, 0);
  const say = (s, w, z, col, y) => { let q = z * f; do{ g.font = `${w} ${q}px Inter, 'IBM Plex Sans Arabic', Arial, sans-serif`; q -= f; }while(g.measureText(s).width > V.W - 48 * f && q > 9 * f); g.fillStyle = col; g.textBaseline = "top"; g.fillText(s, 24 * f, V.H + y * f); };
  say(V.objs.map(o => `${_onsName(o.it)}, ${_onsHigh(o)}`).join("  \u00B7  "), 700, 30, "#1B3A6B", 20);
  say([V.d.project, V.d.site || V.d.area, `shown to scale from one known height of ${dwRound(V.ref.len, 2)} m on level ground`].filter(Boolean).join(" \u00B7 "), 500, 22, "#5F6E82", 66);
  phCapDraw(g, nl, 24 * f, V.H + cap + 24 * f, V.W - 48 * f, 38 * f, nf, "#1A2433");
  c.toBlob(b => { if(!b) return toast("The picture could not be saved"); dwDownload(b, `${dwFileBase(V.d)} on site.jpg`, "image/jpeg"); saveToast("Picture saved \u2713"); }, "image/jpeg", 0.92);
  _onsNeed();
}
// The button on the panel of a pole, a rack or a piece of equipment
if(typeof dwMdHTML === "function"){
  const _dwOnsMd = dwMdHTML;
  dwMdHTML = function(it){
    const base = _dwOnsMd(it) || "";
    try{ const K = dwKind(it.k); if(!K || K.door || K.cam || !(K.pole || K.rack || /^(acs_barrier|acs_turn|dc_|pw_|so_|dt_)/.test(it.k))) return base;
      return base + `<div class="dw-sec eye-sec"><button type="button" class="btn btn-sm btn-secondary" onclick="dwOnsOpen(${jsArg(it.id)})">\u{1F5BC} On a site photo</button><span class="dw-note">At its true size in a photo of the place.</span></div>`;
    }catch(e){ return base; }
  };
}
Object.assign(window, {dwOnsOpen, dwOnsPhoto, dwOnsAdd, dwOnsDel, dwOnsRef, dwOnsEye, dwOnsSel, dwOnsSet, dwOnsNote, dwOnsBefore, dwOnsGuides, dwOnsSave, dwOnsScale, dwOnsEyeY, dwOnsPpm});

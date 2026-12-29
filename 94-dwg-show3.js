// ════════════════════════════════════════════════════════════════════════════
//  v357 · TOUCH, MEASURE AND SHOW IN 3D
//  A touch on a device opens its card (name, number, photo, status, faults,
//  and for a camera the picture it gives); two touches go and stand in front
//  of it. Touch the floor to walk there. Two touches measure. Views are saved
//  by name with the drawing and shown one after the other, also as a video.
//  Pictures in 4K and all round (360°).
// ════════════════════════════════════════════════════════════════════════════
const DV_MAXV = 24;

// ── Where each device stands in the model ───────────────────────────────────
// Noted while the model is built, before its parts are joined: {it, b: its box}
let _dvOut = false;
const _dvAt0 = dwRlAt; dwRlAt = window.dwRlAt = function(it, f){
  const S = _dw3, r = S && S.root; if(!r) return _dvAt0(it, f); const n = r.children.length, was = _dvOut; _dvOut = dwOutdoor(it); let v; try{ v = _dvAt0(it, f); } finally { _dvOut = was; }
  try{ const T = THREE, B = new T.Box3(), q = new T.Box3(); for(let i = n; i < r.children.length; i++){ r.children[i].updateMatrixWorld(true); r.children[i].traverse(o => { if(!o.isMesh || !o.geometry) return; const m = [].concat(o.material)[0]; if(m && m.isMeshBasicMaterial && m.transparent) return; if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); q.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); B.union(q); }); }
    let rz = 0; try{ rz = !(dwKind(it.k) || {}).cam && typeof dwOnRoofZ === "function" ? dwOnRoofZ(it, S.d) || 0 : 0; }catch(e){} if(!B.isEmpty()){ B.min.z += rz; B.max.z += rz; (S.pk = S.pk || new Map()).set(it.id, {it, b:B, out:dwOutdoor(it)}); } }catch(e){ console.warn("3d places", e); }
  return v;
};
// The devices' own parts keep their colours in the white and see-through pictures
const _dvDev0 = _dw3Devices; _dw3Devices = function(root, X, Y, mat){ _dvDev0(root, X, Y, (c, o) => { const m = mat(c, o); if(!_dvOut) m.userData.dv = 1; return m; }); };
const _dvPkB0 = _dw3Build; _dw3Build = function(){ const S = _dw3; if(S){ S.pk = new Map(); S.pkL = null; S.pkF = []; } _dvPkB0(); };
const _dvKeep0 = _dwB3Keep; _dwB3Keep = function(S){ const M = _dvKeep0.apply(null, arguments); M.pk = S.pk; return M; };
const _dvFl0 = _dwB3Floor; _dwB3Floor = function(F, k, o){ const M = _dvFl0(F, k, o), S = _dw3; if(S && S.bl && S.pkF && M.pk && o.rl) S.pkF.push({k, M}); return M; };
// [{it, k: floor, d: its drawing, b: middle, h: half sizes, c: colour of its system}] in the scene's metres
function dvPicks(S){
  if(S.pkL) return S.pkL; const T = THREE, L = [], put = (q, k, d, dx, dy, dz) => { if(q.out) return; const K = dwKind(q.it.k); if(!K) return; const b = q.b.getCenter(new T.Vector3()), h = q.b.getSize(new T.Vector3()).multiplyScalar(0.5); b.x += dx; b.y += dy; b.z += dz; L.push({it:q.it, k, d, b, h, c:(DW_SYS[K.sys] || {}).c || "#2E5FA3"}); };
  if(S.bl){ const gs = S.root.children.filter(g => g.isGroup); (S.pkF || []).forEach((f, i) => { const g = gs[i]; if(g && f.M.pk) f.M.pk.forEach(q => put(q, f.k, S.bl.F[f.k], g.position.x, g.position.y, g.position.z)); }); } else if(S.pk) S.pk.forEach(q => put(q, 0, S.d, 0, 0, 0)); return (S.pkL = L);
}
// The device under a point of the screen: its box, a finger's width round it, nothing solid before it
function dvPickAt(S, x, y, hit){
  if(!S.bl && S.opt.dev === false) return null; const T = THREE, R = dvRay(S, x, y), V = dvS(S), tan = Math.tan(S.cam.fov * Math.PI / 360) * 2 / Math.max(1, S.cv.clientHeight) * 16, far = hit ? hit.d : Infinity, q = new T.Vector3(), B = new T.Box3(); let best = null, bs = Infinity;
  dvPicks(S).forEach(p => { if(V.pl && V.pl.distanceToPoint(p.b) < 0) return; const d = p.b.distanceTo(R.ray.origin), m = Math.min(0.6, tan * d); B.min.copy(p.b).sub(p.h).subScalar(m); B.max.copy(p.b).add(p.h).addScalar(m); if(!R.ray.intersectBox(B, q)) return; const e = q.distanceTo(R.ray.origin), near = d - p.h.length(); if(V.look !== "xray" && near > far + 0.15) return; const off = R.ray.distanceToPoint(p.b) / (p.h.length() + m), s = e + off * 0.8; if(s < bs){ bs = s; best = p; } }); return best;
}

// ── A touch ─────────────────────────────────────────────────────────────────
function dvTap(S, x, y){
  const V = dvS(S), W = S.walk; if(V.show){ V.show.stop = true; return; } if(W && W.mr) return; if(W && W.tour) _dwWkStop(S); if(V.spin) dvHalt(S);
  const hit = dvHit(S, x, y), p = dvPickAt(S, x, y, hit), now = Date.now(), dbl = V.last && now - V.last.t < 380 && Math.hypot(V.last.x - x, V.last.y - y) < 26; V.last = dbl ? null : {t:now, x, y, id:p && p.it.id};
  if(V.ms){ if(!dbl) dvMsAdd(S, p && !hit ? {p:p.b.clone(), n:new THREE.Vector3(0, 0, 1)} : hit); return; }
  if(p){ if(dbl) return dvStand(p.it.id, p.k); return dvCard(p.it.id, p.k); } dvCardShut();
  if(W){ if(!hit) return; const n = hit.n; let a = hit.p.x, b = hit.p.y; if(Math.abs(n.z) < 0.7){ a += n.x * 0.5; b += n.y * 0.5; } if(hit.o.userData.ceil) return; if(!dvGoTo(S, a, b)) toast("No way through the doors leads there"); return; }
  if(dbl){ const P = hit ? hit.p : _dvAim(S, x, y), to = dvPose(S); to.tgt.sub(P).multiplyScalar(0.45).add(P); to.rad = Math.max(0.5, S.rad * 0.45); dvFly(S, to, 420); }
}
function dvOf(S, id, k){ return dvPicks(S).find(p => p.it.id === id && (k == null || !S.bl || p.k === k)) || null; }
// Go and stand in front of a device, looking at it
window.dvStand = function(id, k){
  const S = _dw3, W = S && S.walk,  p1 = S && dvOf(S, id, k); let p = p1; if(!p) return; dvCardShut(); dvRing(S, p); const door = p.it.k === "acs_door" ? dvDoorBoxes(S, p) : null; if(door) p = Object.assign({}, p, {b:new THREE.Vector3(...door.at), h:new THREE.Vector3(0.45, 0.45, 1)});      // v361: before the door, not before its devices
  if(!W){ const to = dvPose(S), a = (Number(p.it.a) || 0) * Math.PI / 180, wall = p.b.z > 0.6 && p.h.length() < 0.5; to.tgt = p.b.clone(); to.rad = Math.max(1.6, Math.min(7, p.h.length() * 5)); if(wall) to.th = a + 0.35; to.ph = Math.min(1.25, Math.max(0.7, to.ph)); return dvFly(S, to, 750); }
  if(S.bl && p.k !== W.k){ dwWalkFloor(p.k); if(W.k !== p.k) return; } _dwWkStop(S); const G = _dwWkGrid(S), nd = door && ((W.x - p.b.x) * door.n[0] + (W.y - p.b.y) * door.n[1] < 0 ? -1 : 1), a0 = door ? Math.atan2(door.n[1] * nd, door.n[0] * nd) : (Number(p.it.a) || 0) * Math.PI / 180, r0 = Math.max(p.h.x, p.h.y) + 1.35; let best = null;
  for(const r of door ? [2.5, r0] : [r0]) if(!best) for(let i = 0; i < 16; i++){ const a = a0 + i * Math.PI / 8, x = p.b.x + Math.cos(a) * r, y = p.b.y + Math.sin(a) * r, q = G.at(x, y); if(q < 0) continue; const c = G.P(q), off = Math.hypot(c[0] - x, c[1] - y); if(off > 0.6) continue; let see = true; const n = 10, m = Math.max(p.h.x, p.h.y) + 0.25; for(let j = 0; j < n && see; j++){ const t = j / n; const X = c[0] + (p.b.x - c[0]) * t, Y = c[1] + (p.b.y - c[1]) * t; if(Math.hypot(p.b.x - X, p.b.y - Y) > m && !dwWkFree(W.B, X, Y, 0.02)) see = false; } if(!see) continue; const s = Math.min(i, 16 - i) * (door ? 0.4 : 0.12) + off; if(!best || s < best.s) best = {s, c}; }
  if(!best) return toast("There is no room to stand in front of it"); const c = best.c, h = Math.atan2(p.b.y - c[1], p.b.x - c[0]), z = W.z + dvEyeH(S), pt = Math.atan2(p.b.z - z, Math.hypot(p.b.x - c[0], p.b.y - c[1]) || 0.1); return dvGoTo(S, c[0], c[1], h, Math.max(-1.2, Math.min(1.2, pt)), 6) || toast("No way through the doors leads there");
};

// ── Marks over the picture: the ring of the device, the measure ─────────────
function _dvOver(S){ const V = dvS(S); if(!V.X){ V.X = new THREE.Group(); S.scene.add(V.X); } return V.X; }
function _dvLine(S, P, c, name){ const T = THREE, g = new T.BufferGeometry().setFromPoints(P), l = new T.LineSegments(g, new T.LineBasicMaterial({color:c, depthTest:false, transparent:true, toneMapped:false, fog:false})); l.renderOrder = 20; l.name = name; _dvOver(S).add(l); return l; }
function _dvWipe(S, name){ const X = dvS(S).X; if(!X) return; X.children.filter(o => !name || o.name === name).forEach(o => { X.remove(o); o.geometry.dispose(); o.material.dispose(); }); }
// v361: for a door set the frame fits the door itself and each of its devices, only what is in sight; a box round the devices together
// stood beside the door like a fault. The mark goes by itself after a few seconds, also when no card is open.
function dvDoorBoxes(S, p){      // [[corner, corner, …4 on the ground], z0, z1] in the scene's metres
  const f = dwDoorSetFit(p.it, p.d); if(!f || !f.box) return null; const X = _dwWkXf(S, p.d), i = S.bl ? (S.pkF || []).findIndex(q => q.k === p.k) : -1, g = i >= 0 && S.root.children.filter(q => q.isGroup)[i], o = g ? [g.position.x, g.position.y, g.position.z] : [0, 0, 0], pt = (x, y) => [X.X(x) + o[0], X.Y(y) + o[1]], c = f.box.map(q => pt(q[0], q[1])), mx = (c[0][0] + c[2][0]) / 2, my = (c[0][1] + c[2][1]) / 2, len = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) || 1, th = Math.hypot(c[2][0] - c[1][0], c[2][1] - c[1][1]) || 0.1, e = [(c[1][0] - c[0][0]) / len, (c[1][1] - c[0][1]) / len], n = [-e[1], e[0]];
  const R = (x, y, a, b, w, t, z0, z1) => [[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(q => [x + a * q[0] * w - b * q[1] * t, y + b * q[0] * w + a * q[1] * t]), z0, z1];
  return {at:[mx, my, o[2] + Math.min(1.3, f.ht * 0.6)], n, L:[R(mx, my, e[0], e[1], len / 2 + 0.07, th / 2 + 0.05, o[2] + 0.01, o[2] + f.ht + 0.08)].concat(f.parts.filter(q => q.side !== "head").map(q => { const h = {acs_reader:0.12, acs_bio:0.17, acs_lock:0.05}[q.k] || 0.09, w = q.k === "acs_lock" ? 0.15 : 0.06, P = pt(q.x, q.y); return R(P[0], P[1], -Math.sin(q.rot), Math.cos(q.rot), w, 0.035, o[2] + q.z - h - 0.02, o[2] + q.z + 0.02); }))};
}
function _dvRingEnd(S, ms){ const V = dvS(S); clearTimeout(V.rgT); V.rgT = setTimeout(() => { if(_dw3 !== S) return; if(S.walk && S.walk.go) return _dvRingEnd(S, 1500); if(!S.walk && V.card) return; _dvWipe(S, "ring"); _dw3Need(); }, ms); }
function dvRing(S, p){
  if(p){ _dvRingEnd(S, 4000); const Q = p.it.k === "acs_door" && typeof dwDoorSetFit === "function" ? dvDoorBoxes(S, p) : null; if(Q){ _dvWipe(S, "ring"); const P = [], v = (q, z) => new THREE.Vector3(q[0], q[1], z); Q.L.forEach(([c, a, b]) => { for(let i = 0; i < 4; i++){ const j = (i + 1) % 4; P.push(v(c[i], a), v(c[j], a), v(c[i], b), v(c[j], b), v(c[i], a), v(c[i], b)); } }); _dvLine(S, P, 0xFFB400, "ring").material.depthTest = true; return _dw3Need(); } }
  _dvWipe(S, "ring"); if(!p) return _dw3Need(); const m = 0.03, a = p.b.clone().sub(p.h).subScalar(m), b = p.b.clone().add(p.h).addScalar(m), V3 = (x, y, z) => new THREE.Vector3(x ? b.x : a.x, y ? b.y : a.y, z ? b.z : a.z), P = [], e = (u, v) => P.push(V3(...u), V3(...v));
  for(const i of [0, 1]) for(const j of [0, 1]){ e([0, i, j], [1, i, j]); e([i, 0, j], [i, 1, j]); e([i, j, 0], [i, j, 1]); } _dvLine(S, P, 0xE0A800, "ring"); _dw3Need();
}

// ── The card of a device ────────────────────────────────────────────────────
window.dvCard = function(id, k){
  const S = _dw3, p = S && dvOf(S, id, k); if(!p) return; const V = dvS(S), it = p.it, K = dwKind(it.k), d = p.d, did = S.bl ? d.id : (S.E && S.E.id) || d.id, m = dwMarkOf(did, it.id), st = DW_MARK[dwStatusOf(did, it.id)], q = it.p || {}, v = it.dev && (state.devices || []).find(x => x.id === it.dev), F = (() => { try{ return dwFaults(d).get(it.id); }catch(e){ return null; } })(), rm = (() => { try{ const r = dwRoomOfPt(d, Number(it.x), Number(it.y)); return r ? dwRoomLabel(r) : ""; }catch(e){ return ""; } })();
  const fl = S.bl ? dwBldLevels(S.bl.F)[p.k] : 0, z = K.cam ? dwCamParams(it).h : p.b.z - fl, ph = m && (m.ph || [])[(m.ph || []).length - 1]; dvRing(S, p); V.card = {id, k:p.k}; let el = document.getElementById("dvCard"); if(!el){ el = document.createElement("div"); el.id = "dvCard"; el.className = "v3-card"; document.getElementById("dw3st").appendChild(el); }
  el.innerHTML = `<button type="button" class="v3-x" aria-label="Close" onclick="dvCardShut()">\u2715</button><div class="v3-ch">${ph ? `<img id="dvPh" alt="Photo">` : ""}<div><b>${_dwEsc(it.tag || K.lb)}</b><span>${_dwEsc([it.tag ? K.lb : "", [q.mf, q.m].filter(Boolean).join(" ")].filter(Boolean).join(" \u00B7 "))}</span><span class="v3-st"><i style="background:${st.c}"></i>${_dwEsc(st.lb)}</span></div></div>
    <div class="v3-cl">${[rm, z > 0.05 && it.k !== "acs_door" ? `${dwRound(z, 2)} m high` : "", v ? `Asset: ${v.deviceName || v.serialNumber || ""}` : ""].filter(Boolean).map(t => `<span>${_dwEsc(t)}</span>`).join("")}</div>${F ? F.why.slice(0, 3).map(w => `<div class="v3-fl ${w.lv === "red" ? "red" : ""}">${_dwEsc(w.t)}: ${_dwEsc(w.s)}</div>`).join("") : ""}<div id="dvEyeBox"></div>
    <div class="dwx-btns"><button type="button" class="btn btn-sm btn-primary" onclick="dvStand(${jsArg(it.id)},${p.k})">${S.walk ? "Stand in front of it" : "Go near"}</button>${K.cam ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dvCamPic()">What it sees</button>` : ""}</div>`;
  if(ph) dwFileGet(ph.fid, ph.parts || 1).then(u => { const i = document.getElementById("dvPh"); if(i && u && V.card && V.card.id === id) i.src = u; else if(i && !u) i.remove(); }).catch(() => { const i = document.getElementById("dvPh"); if(i) i.remove(); });
};
window.dvCardShut = function(){ const S = _dw3, el = document.getElementById("dvCard"); if(el) el.remove(); if(S){ dvS(S).card = null; _dvWipe(S, "ring"); _dw3Need(); } };
// What the camera of the card sees, drawn once on the same chip and copied into the card
window.dvCamPic = function(){
  const S = _dw3, V = S && dvS(S), p = V && V.card && dvOf(S, V.card.id, V.card.k), box = document.getElementById("dvEyeBox"); if(!p || !box || !S.R) return; const T = THREE, R = S.R, asp = 16 / 9, F = dwEyeFov(p.it, asp), M = dwEyeMount(p.it, p.d), B = dwEyeBasis(M.a, dwEyeTilt(p.it, p.d)), pr = R.getPixelRatio(), W = Math.floor(Math.min(S.cv.clientWidth, S.cv.clientHeight * asp)), H = Math.floor(W / asp), r = Math.max(p.h.x, p.h.y) + 0.05;
  const cam = new T.PerspectiveCamera(F.vf, asp, 0.05, S.size * 30 + 100); cam.up.set(...B.u); cam.position.set(p.b.x + B.f[0] * r, p.b.y + B.f[1] * r, p.b.z - p.h.z * 0.4); cam.lookAt(cam.position.x + B.f[0], cam.position.y + B.f[1], cam.position.z + B.f[2]); cam.updateMatrixWorld();
  const c = document.createElement("canvas"), g = c.getContext("2d"), hid = []; c.width = Math.floor(W * pr); c.height = Math.floor(H * pr); S.scene.traverse(o => { if(o.visible && (o === V.X || o.isSprite || (o.isMesh && [].concat(o.material)[0] && [].concat(o.material)[0].isMeshBasicMaterial && [].concat(o.material)[0].transparent && !o.userData.ao))){ hid.push(o); o.visible = false; } }); const pl = V.pl, fog = S.scene.fog; S.scene.fog = V.fog || fog; const LC = R.localClippingEnabled; R.localClippingEnabled = false;
  try{ R.setViewport(0, 0, W, H); V.r0(S.scene, cam); g.drawImage(S.cv, 0, S.cv.height - c.height, c.width, c.height, 0, 0, c.width, c.height); } finally { R.setViewport(0, 0, S.cv.clientWidth, S.cv.clientHeight); R.localClippingEnabled = LC; S.scene.fog = fog; hid.forEach(o => { o.visible = true; }); S.R.render(S.scene, S.cam); }
  c.className = "v3-eye"; c.setAttribute("role", "img"); c.setAttribute("aria-label", "What the camera sees"); box.textContent = ""; box.appendChild(c); const n = document.createElement("div"); n.className = "v3-n"; n.textContent = `${F.fish ? "A part of its view all round" : `${dwRound(M.C.hfov, 0)}\u00B0 wide`} \u00B7 ${dwRound(M.h, 2)} m high`; box.appendChild(n);
};

// ── Measuring ───────────────────────────────────────────────────────────────
window.dvMeasure = function(){ const S = _dw3; if(!S) return; const V = dvS(S); V.ms = V.ms ? null : {p:[]}; _dvWipe(S, "ms"); dvCardShut(); dvMsSay(S); _dw3Bar(); _dw3Need(); };
function _dvFloorZ(S, z){ if(S.walk) return S.walk.z; if(!S.bl) return 0; const L = dwBldLevels(S.bl.F).filter(q => q <= z + 0.05); return L.length ? Math.max(...L) : 0; }
// Nearly upright or nearly level counts as exactly so
function dvSnap(a, b){ const q = b.clone(), dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, h = Math.hypot(dx, dy), l = Math.hypot(h, dz); if(!(l > 0.05)) return q; if(h / l < 0.07){ q.x = a.x; q.y = a.y; } else if(Math.abs(dz) / l < 0.05) q.z = a.z; return q; }
function dvMsAdd(S, hit){
  const V = dvS(S), M = V.ms; if(!M || !hit) return; if(M.p.length > 1) M.p = []; M.p.push(M.p.length ? dvSnap(M.p[0], hit.p) : hit.p.clone()); _dvWipe(S, "ms"); const T = THREE, a = M.p[0], b = M.p[1], f = _dvFloorZ(S, a.z), seg = [], x = (p, r) => seg.push(p.clone().add(new T.Vector3(-r, 0, 0)), p.clone().add(new T.Vector3(r, 0, 0)), p.clone().add(new T.Vector3(0, -r, 0)), p.clone().add(new T.Vector3(0, r, 0)), p.clone().add(new T.Vector3(0, 0, -r)), p.clone().add(new T.Vector3(0, 0, r)));
  x(a, 0.06); if(b){ x(b, 0.06); seg.push(a, b); } _dvLine(S, seg, 0xD50000, "ms"); if(!b && a.z - f > 0.05) _dvLine(S, [a, new T.Vector3(a.x, a.y, f)], 0x2E5FA3, "ms"); M.f = f; dvMsSay(S); _dw3Need(); dvMark(S);
}
function dvMsText(a, b, f){ const m = v => `${dwRound(v, 2).toFixed(2)} m`; if(!a) return "Touch a point"; if(!b) return a.z - f > 0.05 ? `${m(a.z - f)} above the floor. Touch a second point` : "Touch a second point"; const h = Math.hypot(b.x - a.x, b.y - a.y), z = Math.abs(b.z - a.z), l = Math.hypot(h, z); return h > 0.02 && z > 0.02 ? `${m(l)} \u00B7 across ${m(h)} \u00B7 up ${m(z)}` : m(l); }
function dvMsSay(S){ const V = dvS(S), M = V.ms; let el = document.getElementById("dvMs"), lb = document.getElementById("dvMsL"); if(!M){ if(el) el.remove(); if(lb) lb.remove(); return; } if(!el){ el = document.createElement("div"); el.id = "dvMs"; el.className = "v3-ms"; document.getElementById("dw3st").appendChild(el); } el.textContent = dvMsText(M.p[0], M.p[1], M.f || 0); }
// The number stands at the line while the view moves
function dvMark(S){
  const V = dvS(S), M = V.ms; let lb = document.getElementById("dvMsL"); if(!M || !M.p.length){ if(lb) lb.remove(); return; } const a = M.p[0], b = M.p[1] || new THREE.Vector3(a.x, a.y, M.f), l = a.distanceTo(b); if(!(l > 0.03)){ if(lb) lb.remove(); return; } if(!lb){ lb = document.createElement("div"); lb.id = "dvMsL"; lb.className = "v3-msl"; document.getElementById("dw3st").appendChild(lb); }
  S.cam.updateMatrixWorld(); const q = a.clone().add(b).multiplyScalar(0.5).project(S.cam); lb.textContent = `${dwRound(l, 2).toFixed(2)} m`; lb.style.display = q.z < 1 && Math.abs(q.x) < 1.1 && Math.abs(q.y) < 1.1 ? "" : "none"; lb.style.left = (q.x + 1) / 2 * S.cv.clientWidth + "px"; lb.style.top = (1 - q.y) / 2 * S.cv.clientHeight + "px";
}

// ── Saved views ─────────────────────────────────────────────────────────────
// Kept with the drawing (d.v3), those of a building with its street floor (bld.v3); places in the drawing's own units, so they hold when the plan grows
function _dvHome(S){ if(!S.bl) return null; const F = S.bl.F, g = F.find(d => (Number(d.bld.i) || 0) >= 0) || F[0]; return (state.drawings || []).find(d => d.id === g.id) || g; }
function dvViews(S){ const h = _dvHome(S), L = h ? h.bld && h.bld.v3 : (S.E && S.E.d || S.d).v3; return Array.isArray(L) ? L.filter(v => v && v.id && (v.w || v.o)) : []; }
function dvViewNow(S, nm){
  const V = dvS(S), W = S.walk, r = (n, k) => Math.round(n * k) / k, u = S.bl ? 1 : dwUpm(S.d) || 1, X = x => r(x * u + S.cx, 1000), Y = y => r(y * u + S.cy, 1000), v = {id:dwId("v"), nm, look:V.look === "lite" ? "real" : V.look, tm:V.tm};
  if(W) v.w = {x:X(W.x), y:Y(W.y), a:r(W.a, 1e4), p:r(W.p, 1e4), z:r(W.zm || 1, 100), l:V.lens, e:V.eye, f:S.bl ? _dwWkFloor(S).id : ""}; else { v.o = {x:X(S.tgt.x), y:Y(S.tgt.y), z:r(S.tgt.z, 1000), th:r(S.th, 1e4), ph:r(S.ph, 1e4), r:r(S.rad, 1000)}; if(V.ortho) v.o.s = 1; if(V.sec) v.sec = [V.sec, V.st]; if(S.bl && S.opt.fl != null) v.fl = S.opt.fl; } return v;
}
async function _dvKeep(S, f){      // f: the list → the new list
  if(S.bl){ const h = _dvHome(S), r = await dwBldPatch([{id:h.id, mut:q => { const L = f(Array.isArray(q.bld.v3) ? q.bld.v3 : []); if(L.length) q.bld.v3 = L; else delete q.bld.v3; }}]); return !(r && r.bad); }
  const E = S.E; if(!E || _dwE !== E || !E.canEdit) return false; dwEdBegin(); const L = f(Array.isArray(E.d.v3) ? E.d.v3 : []); if(L.length) E.d.v3 = L; else delete E.d.v3; dwEdChanged({noRender:1}); return true;
}
window.dvSaveView = async function(){
  const S = _dw3; if(!S || !S.E || !S.E.canEdit) return toast("Saving a view needs the Edit drawings permission"); const n = dvViews(S).length; if(n >= DV_MAXV) return toast(`A drawing keeps up to ${DV_MAXV} views. Remove one first`); dvHalt(S); const W = S.walk, v = dvViewNow(S, ""), nm = await uiPrompt("Name of this view", (W && W.nm) || `View ${n + 1}`, {title:"Save this view", okText:"Save"}); if(nm == null || _dw3 !== S) return; v.nm = String(nm).trim().slice(0, 40) || `View ${n + 1}`;
  if(await _dvKeep(S, L => L.concat(v))) saveToast(S.bl ? "View saved \u2713" : "View added \u2713 \u2014 save the drawing to keep it"); if(_dw3 === S) _dw3Bar();
};
window.dvViewMenu = async function(){
  const S = _dw3; if(!S || !S.E || !S.E.canEdit) return; const L = dvViews(S), id = await uiChoose("Which view should be removed?", L.map(v => ({v:v.id, label:v.nm})), {title:"Remove a view"}); if(!id || _dw3 !== S) return; await _dvKeep(S, q => q.filter(v => v.id !== id)); if(_dw3 === S) _dw3Bar();
};
function _dvVeil(S, on){ const V = dvS(S); let e = document.getElementById("dvVeil"); if(!e){ e = document.createElement("div"); e.id = "dvVeil"; e.className = "v3-veil"; document.getElementById("dw3st").appendChild(e); } V.veil = on ? 1 : 0; e.style.opacity = on ? "1" : "0"; return new Promise(r => setTimeout(r, _dvCalm() ? 0 : 260)); }
// Goes to a saved view: glides where it can, else through a short fade
async function dvShow(S, v){
  const V = dvS(S), u = S.bl ? 1 : dwUpm(S.d) || 1, X = x => (x - S.cx) / u, Y = y => (y - S.cy) / u, look = () => { if(DV_LOOK[v.look] && V.look !== v.look && V.look !== "lite") dvLook(v.look); if(DV_TIME[v.tm] && V.tm !== v.tm) dvTime(v.tm); }, live = () => _dw3 === S;
  if(v.w){
    const q = v.w, k = S.bl ? S.bl.F.findIndex(d => d.id === q.f) : 0; if(k < 0) return false; let cut = false; if(!S.walk || (S.bl && S.walk.k !== k)){ cut = true; await _dvVeil(S, 1); if(!live()) return false; if(!S.walk){ V.hop = true; try{ dwWalkOn(); } finally { V.hop = false; } if(!S.walk){ _dvVeil(S, 0); return false; } } if(S.bl && S.walk.k !== k) dwWalkFloor(k); }
    const W = S.walk, x = X(q.x), y = Y(q.y); look(); V.eye = DV_EYE[q.e] ? q.e : "stand"; const lens = DV_LENS[q.l] ? q.l : "normal", at = () => { W.go = null; W.x = x; W.y = y; W.a = q.a; W.p = q.p; V.lens = lens; W.zm = q.z || 1; W.eh = dvEyeH(S); _dw3Bar(); _dw3Apply(); };
    if(!cut){ const P = dvWay(S, x, y); let l = 0; if(P) for(let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if(P && l < 40){ if(P.length < 2) P.push(P[0].slice()); P[P.length - 1] = [x, y]; W.zm = 1; V.lens = lens; const ok = await dvWalkPath(S, P, q.a, q.p, 7); if(!live() || S.walk !== W) return false; if(ok){ W.x = x; W.y = y; W.a = q.a; W.p = q.p; if((q.z || 1) > 1) dvZoomTo(q.z); else _dw3Apply(); _dw3Bar(); } return ok; } cut = true; await _dvVeil(S, 1); if(!live()) return false; }
    at(); await _dvVeil(S, 0); return live();
  }
  let cut = false; if(S.walk){ cut = true; await _dvVeil(S, 1); if(!live()) return false; V.hop = true; try{ dwWalkOff(); } finally { V.hop = false; } } if(S.bl && S.opt.fl !== (v.fl == null ? null : v.fl)){ if(!cut){ cut = true; await _dvVeil(S, 1); if(!live()) return false; } S.opt.fl = v.fl == null || !S.bl.F.some(d => d.id === v.fl) ? null : v.fl; if(S.opt.fl == null) S.opt.only = false; _dw3Build(); }
  look(); const o = v.o, s = v.sec && DV_SIDES[v.sec[0]] ? v.sec : null; if(V.sec !== (s ? s[0] : "") || (s && V.st !== s[1])){ V.sec = s ? s[0] : ""; if(s) V.st = s[1]; dvCut(S); } V.ortho = !!o.s; const to = {th:o.th, ph:o.ph, rad:o.r, tgt:new THREE.Vector3(X(o.x), Y(o.y), o.z)}; _dw3Bar();
  if(cut){ _dvPut(S, to); _dw3Apply(); await _dvVeil(S, 0); return live(); } return dvFly(S, to, 1500);
}
window.dvGoView = async function(id){ const S = _dw3, v = S && dvViews(S).find(q => q.id === id); if(!v || dvS(S).show || (S.walk && S.walk.mr)) return; dvCardShut(); if(S.walk && S.walk.tour) _dwWkStop(S); await dvShow(S, v); };

// ── Presenting: the views one after the other ───────────────────────────────
function _dvCap(S, t){ let e = document.getElementById("dvCap"); if(!t){ if(e) e.remove(); dvS(S).cap = ""; return; } if(!e){ e = document.createElement("div"); e.id = "dvCap"; e.className = "v3-cap"; document.getElementById("dw3st").appendChild(e); } e.textContent = t; dvS(S).cap = t; }
function _dvHold(S, secs, P){      // stands still, but breathes
  const V = dvS(S), W = S.walk; if(W){ const a = W.a; return new Promise(res => { let t = 0, l = 0; const f = n => { if(_dw3 !== S || S.walk !== W || P.stop) return res(false); t += l ? Math.min(0.1, (n - l) / 1000) : 0; l = n; W.a = a + 0.05 * Math.sin(Math.min(1, t / secs) * Math.PI) / (W.zm || 1); W.mv = true; _dwWkCam(S); S.R.render(S.scene, S.cam); if(t < secs) requestAnimationFrame(f); else { W.mv = false; res(true); } }; requestAnimationFrame(f); }); }
  const th = S.th; if(V.ortho) return new Promise(res => { V.an = {t:0, T:secs, res, f:() => {}}; _dvGo(S); }); return new Promise(res => { V.an = {t:0, T:secs, res, f:q => { S.th = th + 0.07 * _dvEase(q); }}; _dvGo(S); });
}
window.dvPresent = async function(film){
  const S = _dw3; if(!S) return; const V = dvS(S); if(V.show){ V.show.stop = true; dvHalt(S); return; } const L = dvViews(S); if(!L.length) return toast("Save some views first, then they are shown one after the other"); if(S.walk && S.walk.tour) _dwWkStop(S); dvCardShut(); if(V.ms) dvMeasure(); const P = V.show = {stop:false}; if(film && !dvRecStart(S)){ V.show = null; return; } S.ov.classList.add("v3-play"); _dw3Bar(); _dw3Size(); let done = true;
  try{ for(const v of L){ _dvCap(S, ""); const ok = await dvShow(S, v); if(_dw3 !== S) return; if(P.stop){ done = false; break; } if(!ok) continue; _dvCap(S, v.nm); await _dvHold(S, 2.6, P); if(_dw3 !== S) return; if(P.stop){ done = false; break; } } }
  finally { if(_dw3 === S){ V.show = null; _dvCap(S, ""); _dvVeil(S, 0); S.ov.classList.remove("v3-play"); if(V.rec) dvRecStop(S, done ? "" : "Recording stopped"); _dw3Bar(); _dw3Size(); _dvRest(S); } }
};
window.dvTurnFilm = async function(){
  const S = _dw3; if(!S || S.walk) return; const V = dvS(S); if(V.show){ V.show.stop = true; dvHalt(S); return; } if(V.spin) dvSpin(); const P = V.show = {stop:false}, th = S.th; if(!dvRecStart(S)){ V.show = null; return; } S.ov.classList.add("v3-play"); _dw3Bar(); _dw3Size();
  const ok = await new Promise(res => { V.an = {t:0, T:16, res, f:q => { S.th = th + 2 * Math.PI * q; }}; _dvGo(S); }); if(_dw3 !== S) return; V.show = null; S.ov.classList.remove("v3-play"); dvRecStop(S, ok && !P.stop ? "" : "Recording stopped"); _dw3Bar(); _dw3Size(); _dvRest(S);
};

// ── Recording what is shown ─────────────────────────────────────────────────
function _dvMayOut(S){ if(S.E && S.E.canEdit || (typeof hasCap === "function" && hasCap("canExport"))) return true; toast("Exporting needs the Export or Edit drawings permission"); return false; }
function dvRecStart(S){
  const V = dvS(S); if(!_dvMayOut(S)) return false; const mime = dwFilmCan(); if(!mime){ toast("This browser cannot record a video. Chrome on a phone or a computer can"); return false; }
  const cv = document.createElement("canvas"), as = S.cv.width / Math.max(1, S.cv.height), wide = as >= 1; cv.width = wide ? 1280 : Math.max(480, Math.round(1280 * as / 2) * 2); cv.height = wide ? Math.max(480, Math.round(1280 / as / 2) * 2) : 1280; let nm = dwTitleOf(S.d); try{ nm = `${reportBrandName()} \u00B7 ${nm}`; }catch(e){}
  const r = V.rec = {cv, g:cv.getContext("2d"), nm, parts:[], mime, live:true}; try{ r.mr = new MediaRecorder(cv.captureStream(30), {mimeType:mime, videoBitsPerSecond:6e6}); }catch(e){ V.rec = null; toast("The video could not be started: " + ((e && e.message) || e)); return false; }
  r.mr.ondataavailable = e => { if(e.data && e.data.size) r.parts.push(e.data); }; r.hid = () => { if(document.hidden){ r.why = "The recording stopped because the screen was left. Record it again and keep it open"; if(V.show) V.show.stop = true; dvHalt(S); } }; document.addEventListener("visibilitychange", r.hid); try{ navigator.wakeLock && navigator.wakeLock.request("screen").then(w => { r.wake = w; if(V.rec !== r) w.release(); }).catch(() => {}); }catch(e){}
  V.out = null; dvOutBox(S); S.R.render(S.scene, S.cam); r.mr.start(1000); return true;
}
function dvRecFrame(S){
  const V = dvS(S), r = V.rec, g = r.g, w = r.cv.width, h = r.cv.height, a = S.cv, k = Math.max(w / a.width, h / a.height), sw = w / k, sh = h / k; g.drawImage(a, (a.width - sw) / 2, (a.height - sh) / 2, sw, sh, 0, 0, w, h); if(V.veil){ g.fillStyle = "#0E1A2E"; g.fillRect(0, 0, w, h); }
  const z = Math.round(Math.min(w, h) / 22); g.textBaseline = "middle"; if(V.cap){ g.font = `700 ${z}px "IBM Plex Sans Arabic", Inter, Arial, sans-serif`; const tw = Math.min(w - z * 3, g.measureText(V.cap).width); g.fillStyle = "rgba(27,58,107,.86)"; g.fillRect((w - tw) / 2 - z, h - z * 3.6, tw + z * 2, z * 2); g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(V.cap, w / 2, h - z * 2.55, tw); } g.font = `600 ${Math.round(z * 0.6)}px Inter, "IBM Plex Sans Arabic", Arial, sans-serif`; g.textAlign = "right"; g.fillStyle = V.tm === "night" ? "rgba(255,255,255,.75)" : "rgba(20,30,50,.72)"; g.fillText(r.nm, w - z, z); g.textAlign = "left";
}
function dvRecStop(S, why){
  const V = dvS(S), r = V.rec; if(!r) return; r.live = false; V.rec = null; document.removeEventListener("visibilitychange", r.hid); try{ if(r.wake) r.wake.release(); }catch(e){} why = r.why || why; r.mr.onstop = () => { try{ r.mr.stream.getTracks().forEach(t => t.stop()); }catch(e){} if(_dw3 !== S) return; if(why || !r.parts.length) return toast(why || "The video could not be recorded on this device"); const type = r.mime.split(";")[0], blob = new Blob(r.parts, {type}); V.out = {blob, type, name:`${dwFileBase(S.d)} 3D.${/mp4/.test(type) ? "mp4" : "webm"}`}; dvOutBox(S); }; try{ r.mr.stop(); }catch(e){ toast("The video could not be recorded on this device"); }
}
function dvOutBox(S){
  const f = dvS(S).out; let el = document.getElementById("dvOut"); if(!f){ if(el) el.remove(); return; } if(!el){ el = document.createElement("div"); el.id = "dvOut"; el.className = "v3-out"; document.getElementById("dw3st").appendChild(el); } let sh = false; try{ sh = !!(navigator.canShare && navigator.canShare({files:[new File([f.blob], f.name, {type:f.type})]})); }catch(e){}
  el.innerHTML = `<div class="film-ok"><b>The video is ready</b><span>${(f.blob.size / 1048576).toFixed(1)} MB \u00B7 ${/mp4/.test(f.type) ? "MP4" : "WebM, which WhatsApp may not play inside the chat"}</span><div class="dwx-btns"><button type="button" class="btn btn-sm btn-primary" onclick="dvOutSave()">\u2B07 Save</button>${sh ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dvOutShare()">Share\u2026</button>` : ""}<button type="button" class="btn btn-sm btn-secondary" onclick="dvOutShut()">Close</button></div></div>`;
}
window.dvOutShut = function(){ const S = _dw3; if(S){ dvS(S).out = null; dvOutBox(S); } };
window.dvOutSave = function(){ const S = _dw3, f = S && dvS(S).out; if(f){ dwDownload(f.blob, f.name, f.type); saveToast("Video saved \u2713"); } };
window.dvOutShare = async function(){ const S = _dw3, f = S && dvS(S).out; if(!f) return; try{ await navigator.share({files:[new File([f.blob], f.name, {type:f.type})], title:f.name}); }catch(e){ if(e && e.name !== "AbortError") toast("Sharing did not work here. Save the video, then send it from the gallery"); } };

// ── Full screen and pictures ────────────────────────────────────────────────
window.dvFull = function(){
  const S = _dw3; if(!S) return; const on = !S.ov.classList.contains("v3-full"); S.ov.classList.toggle("v3-full", on); let b = document.getElementById("dvNoFull"); if(on && !b){ b = document.createElement("button"); b.id = "dvNoFull"; b.type = "button"; b.className = "v3-nofull"; b.textContent = "\u2715"; b.setAttribute("aria-label", "Leave full screen"); b.onclick = () => dvFull(); document.getElementById("dw3st").appendChild(b); } else if(!on && b) b.remove();
  try{ if(on && S.ov.requestFullscreen){ const p = S.ov.requestFullscreen(); if(p && p.catch) p.catch(() => {}); S.fsL = S.fsL || (() => { if(_dw3 === S && !document.fullscreenElement && S.ov.classList.contains("v3-full")) dvFull(); }); document.addEventListener("fullscreenchange", S.fsL); } else if(!on){ if(S.fsL) document.removeEventListener("fullscreenchange", S.fsL); if(document.fullscreenElement) document.exitFullscreen().catch(() => {}); } }catch(e){} _dw3Size(); _dvRest(S);
};
// The picture all round from where one stands: six pictures of the view, laid out as one of 2 to 1
window.dv360 = async function(){
  const S = _dw3, W = S && S.walk; if(!W || W.mr || !S.R) return; if(!_dvMayOut(S)) return; dvHalt(S); if(W.tour) _dwWkStop(S); const T = THREE, R = S.R, V = dvS(S), n = Math.min(1536, Math.floor(R.capabilities.maxTextureSize / 4)), pr = R.getPixelRatio(), w0 = S.cv.clientWidth, h0 = S.cv.clientHeight, at = S.cam.position.clone(), cam = new T.PerspectiveCamera(90, 1, 0.05, S.cam.far), tx = []; if(V.X) V.X.visible = false; let blob = null;
  toast("Making the 360\u00B0 picture\u2026"); await new Promise(r => setTimeout(r, 60)); if(_dw3 !== S || S.walk !== W) return;
  const D = [[[1, 0, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [-1, 0, 0]], [[0, 0, -1], [1, 0, 0]]];
  try{
    V.busy = true; R.setPixelRatio(1); R.setSize(n, n, false); D.forEach(([f, u]) => { cam.position.copy(at); cam.up.set(...u); cam.lookAt(at.x + f[0], at.y + f[1], at.z + f[2]); cam.updateMatrixWorld(); V.r0(S.scene, cam); const c = document.createElement("canvas"); c.width = c.height = n; c.getContext("2d").drawImage(S.cv, 0, 0); const t = new T.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter; tx.push(t); });
    const H = Math.min(2048, Math.floor(R.capabilities.maxTextureSize / 2)), m = new T.ShaderMaterial({uniforms:{a0:{value:W.a}, t0:{value:tx[0]}, t1:{value:tx[1]}, t2:{value:tx[2]}, t3:{value:tx[3]}, t4:{value:tx[4]}, t5:{value:tx[5]}}, vertexShader:_DV_VS, depthTest:false, toneMapped:false, fragmentShader:`varying vec2 v;uniform float a0;uniform sampler2D t0,t1,t2,t3,t4,t5;vec4 g(sampler2D t,float x,float y,float z){return texture2D(t,vec2(x/z,y/z)*.5+.5);}
      void main(){float a=a0-(v.x-.5)*6.2831853,p=(v.y-.5)*3.14159265;vec3 d=vec3(cos(p)*cos(a),cos(p)*sin(a),sin(p)),b=abs(d);if(b.z>=b.x&&b.z>=b.y)gl_FragColor=d.z>0.?g(t4,-d.y*-1.,-d.x,b.z):g(t5,-d.y,d.x,b.z);else if(b.x>=b.y)gl_FragColor=d.x>0.?g(t0,-d.y,d.z,b.x):g(t2,d.y,d.z,b.x);else gl_FragColor=d.y>0.?g(t1,d.x,d.z,b.y):g(t3,-d.x,d.z,b.y);}`});
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), m), sc = new T.Scene(); q.frustumCulled = false; sc.add(q); R.setSize(H * 2, H, false); V.r0(sc, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); const o = document.createElement("canvas"); o.width = H * 2; o.height = H; o.getContext("2d").drawImage(S.cv, 0, 0); q.geometry.dispose(); m.dispose(); blob = await new Promise(r => o.toBlob(r, "image/jpeg", 0.92)); if(blob) blob = dvPanoTag(new Uint8Array(await blob.arrayBuffer()), H * 2, H);
  }catch(e){ console.warn("360", e); } finally { tx.forEach(t => t.dispose()); V.busy = false; if(V.X) V.X.visible = true; if(_dw3 === S){ R.setPixelRatio(pr); R.setSize(w0, h0, false); _dw3Size(); } }
  if(!blob) return toast("The 360\u00B0 picture could not be made on this device"); dwDownload(blob, `${dwFileBase(S.d)}${W.nm ? " " + W.nm.replace(/[\\/:*?"<>|]+/g, " ") : ""} 360.jpg`, "image/jpeg"); saveToast("360\u00B0 picture exported \u2713");
};
// The note in a JPEG by which galleries know that the picture goes all round
function dvPanoTag(b, w, h){
  const x = `http://ns.adobe.com/xap/1.0/\0<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:GPano="http://ns.google.com/photos/1.0/panorama/" GPano:ProjectionType="equirectangular" GPano:UsePanoramaViewer="True" GPano:FullPanoWidthPixels="${w}" GPano:FullPanoHeightPixels="${h}" GPano:CroppedAreaImageWidthPixels="${w}" GPano:CroppedAreaImageHeightPixels="${h}" GPano:CroppedAreaLeftPixels="0" GPano:CroppedAreaTopPixels="0"/></rdf:RDF></x:xmpmeta>`, t = new TextEncoder().encode(x), n = t.length + 2; if(b[0] !== 0xFF || b[1] !== 0xD8) return new Blob([b], {type:"image/jpeg"}); return new Blob([b.slice(0, 2), new Uint8Array([0xFF, 0xE1, n >> 8, n & 255]), t, b.slice(2)], {type:"image/jpeg"});
}

// ── The groups Tools and Present of the bar ─────────────────────────────────
function dvBarMore(S, put, btn, tx){
  const V = dvS(S), W = S.walk, rec = !!((W && W.mr) || V.rec), L = dvViews(S), ed = !!(S.E && S.E.canEdit); put("tool", btn(!!V.ms, "dvMeasure()", "\u{1F4CF} Measure", {off:rec})); put("tool", btn(S.ov.classList.contains("v3-full"), "dvFull()", "\u26F6 Full screen")); put("tool", btn(false, "dw3dPng()", "\u{1F4F7} Picture", {off:rec})); if(W) put("tool", btn(false, "dv360()", "360\u00B0 picture", {off:rec}));
  if(V.show){ put("pres", btn(true, "dvPresent()", "\u25A0 Stop")); V.tab = "pres"; return; } L.forEach(v => { const b = btn(false, `dvGoView(${jsArg(v.id)})`, "", {off:rec}); b.textContent = (v.w ? "\u{1F6B6} " : "\u25C8 ") + v.nm; b.dir = "auto"; put("pres", b); }); if(L.length) put("pres", tx("\u00A0")); if(ed) put("pres", btn(false, "dvSaveView()", "+ Save this view", {off:rec})); if(ed && L.length) put("pres", btn(false, "dvViewMenu()", "Remove a view", {off:rec}));
  if(L.length) put("pres", btn(false, "dvPresent()", "\u25B6 Present", {off:rec})); if(dwFilmCan()){ if(L.length) put("pres", btn(false, "dvPresent(1)", "\u23FA Video of the views", {off:rec})); if(!W) put("pres", btn(false, "dvTurnFilm()", "\u23FA Video of a turn", {off:rec})); } if(!L.length && !ed) put("pres", tx("No views are saved with this drawing"));
}
function dvBye(S){ const V = dvS(S); if(V.show) V.show.stop = true; if(V.rec) dvRecStop(S, "Recording stopped"); if(S.fsL) document.removeEventListener("fullscreenchange", S.fsL); try{ if(document.fullscreenElement) document.exitFullscreen().catch(() => {}); }catch(e){} if(V.X){ _dvWipe(S); S.scene.remove(V.X); V.X = null; } }

Object.assign(window, {dvDoorBoxes, dvPicks, dvPickAt, dvTap, dvOf, dvSnap, dvMsText, dvViews, dvViewNow, dvShow, dvPanoTag, dvRecStart});

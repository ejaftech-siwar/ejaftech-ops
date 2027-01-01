// ════════════════════════════════════════════════════════════════════════════
//  v357 · HOW ONE LOOKS AT THE 3D VIEW
//  Zoom with a slider, two fingers or the wheel, toward the point under the
//  finger, outside and inside; a lens and an eye height for the walk; camera
//  moves that glide; a small map of where one stands; morning, noon, sunset
//  and night, with lamps in the ceilings; realistic, white, see-through and
//  line pictures; straight-on views without perspective; a cut through the
//  building from any side. Nothing here is written in the drawing.
//  `S` is the open view (_dw3, file 32), `W` its walker (S.walk, file 92) and
//  dvS(S) what this file and 94 keep of it.
// ════════════════════════════════════════════════════════════════════════════
const DV_LENS = {wide:["Wide", 96, 84], normal:["Normal", 76, 62], tele:["Tele", 40, 32]};      // degrees up and down: upright screen, wide screen
const DV_EYE = {sit:["Sitting", 1.2], stand:["Standing", 1.6], ladder:["On a ladder", 2.5]};
const DV_LOOK = {real:"Realistic", white:"White", xray:"See-through", line:"Lines", lite:"Simple"};
// sun: height and compass degrees (null: where the plain view has it), its colour and strength, the sky above and at the horizon, what is left of the reflections and of the light from everywhere
const DV_TIME = {
  morning:{lb:"Morning", sun:[24, 104], c:"#FFDDB0", k:0.95, sky:["#86AFD8", "#FBE6CC"], env:0.85, hemi:0.9},
  noon:{lb:"Noon", sun:null, env:1, hemi:1},
  sunset:{lb:"Sunset", sun:[8, 264], c:"#FF9C5B", k:0.95, sky:["#4A5C8E", "#F6AE78"], env:0.5, hemi:0.75},
  night:{lb:"Night", sun:[48, 150], c:"#9DB4E4", k:0.12, sky:["#060A14", "#1C273B"], env:0.13, hemi:0.35}};
const DV_DARK = {morning:[0.62, 0.2], noon:[0.66, 0.2], sunset:[0.5, 0.24], night:[0.42, 0.36]};      // v365: what is left of the light from everywhere in a room whose lamps are off: with a window, without one
const DV_SIDES = {front:"Front", back:"Back", left:"Left", right:"Right", top:"Top"};
const DV_ZMAX = 8, DV_OUT = [-1, 5];                         // inside up to 8 times; outside from half to 32 times (powers of two)
function _dvTan(f){ return Math.tan(f * Math.PI / 360); }
function _dvTurn(a, b){ return ((b - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; }
function _dvEase(t){ return t * t * (3 - 2 * t); }
function dvS(S){ return S.dv || (S.dv = {look:"real", tm:"noon", lens:"normal", eye:"stand", ortho:false, sec:"", st:40, tab:"", an:null, spin:false, up:false}); }
function _dvCalm(){ try{ return matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){ return false; } }
function dvMoving(S){ const V = dvS(S), W = S.walk; return !!((S.ptr && S.ptr.size) || V.an || V.spin || V.zq || (W && (W.mv || W.mr))); }
function _dvRest(S){ clearTimeout(dvS(S).rs); dvS(S).rs = setTimeout(() => { if(_dw3 === S && !dvMoving(S)) _dw3Need(); }, 140); }      // one more frame once all is still: the fine one

// ── Glides of the view from outside ─────────────────────────────────────────
function dvPose(S){ return {th:S.th, ph:S.ph, rad:S.rad, tgt:S.tgt.clone()}; }
function _dvPut(S, p){ S.th = p.th; S.ph = p.ph; S.rad = p.rad; S.tgt.copy(p.tgt); }
function dvFly(S, to, ms){
  const V = dvS(S); if(V.an && V.an.res) V.an.res(false); V.an = null; if(!V.up || _dvCalm() || S.walk || document.hidden){ _dvPut(S, to); _dw3Apply(); return Promise.resolve(true); }
  const a = dvPose(S), dt = _dvTurn(a.th, to.th); return new Promise(res => { V.an = {t:0, T:(ms || 550) / 1000, res, f:q => { const e = _dvEase(q); S.th = a.th + dt * e; S.ph = a.ph + (to.ph - a.ph) * e; S.rad = a.rad * Math.pow(to.rad / a.rad, e); S.tgt.lerpVectors(a.tgt, to.tgt, e); }}; _dvGo(S); });
}
function _dvGo(S){
  const V = dvS(S); if(V.raf) return; V.t = 0; const f = now => {
    V.raf = 0; if(_dw3 !== S) return; const dt = V.t ? Math.min(0.1, (now - V.t) / 1000) : 0.016; V.t = now; let on = false; const A = V.an;
    if(A && !S.walk){ A.t += dt; const q = Math.min(1, A.t / A.T); A.f(q); on = q < 1; if(!on){ V.an = null; if(A.res) A.res(true); on = !!V.an; } }
    else if(V.spin && !S.walk){ S.th += dt * (V.spin === true ? 0.32 : V.spin); on = true; }
    if(!S.walk){ _dw3Apply(); if(V.rec && V.rec.live){ S.R.render(S.scene, S.cam); } } if(on || (V.spin && !S.walk)) V.raf = requestAnimationFrame(f); else _dvRest(S);
  }; V.raf = requestAnimationFrame(f);
}
// A finger on the picture stops what moves by itself
function dvHalt(S){ const V = dvS(S), A = V.an; V.an = null; if(A && A.res) A.res(false); if(V.spin){ V.spin = false; _dw3Bar(); } if(V.show && !V.hop) V.show.stop = true; if(S.walk) S.walk.go = null; }

const _dvView0 = window.dw3dView; window.dw3dView = function(k){
  const S = _dw3; if(!S || !S.cam || S.headless) return _dvView0(k); if(S.walk) return; const V = dvS(S), a = dvPose(S); if(V.spin){ V.spin = false; _dw3Bar(); }
  _dvView0(k); S.fitR = S.rad; const b = dvPose(S); if(V.ortho && /^(front|back|side)$/.test(k)) b.ph = Math.PI / 2; if(V.up){ _dvPut(S, a); dvFly(S, b); } else _dw3Apply();
};
const _dvFit0 = _dw3Fit; _dw3Fit = function(){ _dvFit0(); const S = _dw3; if(S && !S.headless && dvS(S).ortho) S.rad *= _dvTan(S.cam.fov) / _dvTan(40); };
// Straight on: a very long lens from very far, so that lines which are parallel stay so
const _dvApply0 = _dw3Apply; _dw3Apply = function(){
  const S = _dw3; if(!S || !S.cam || S.headless) return _dvApply0(); const V = dvS(S);
  if(!S.walk){ S.cam.fov = V.ortho ? 2 : 40; if(S.scene.fog) V.fog = S.scene.fog; S.scene.fog = V.ortho ? null : V.fog || null; }
  if(V.ortho && !S.walk){
    S.ph = Math.max(0.012, Math.min(1.5707, S.ph)); S.rad = Math.max(0.3, Math.min(S.size * 12 + 20, S.rad)); const D = S.rad * _dvTan(40) / _dvTan(2), sp = Math.sin(S.ph), c = S.cam;
    c.position.set(S.tgt.x + D * sp * Math.cos(S.th), S.tgt.y + D * sp * Math.sin(S.th), S.tgt.z + D * Math.cos(S.ph)); c.near = Math.max(1, D - S.size * 4 - 40); c.far = D + S.size * 6 + 40; c.updateProjectionMatrix(); c.lookAt(S.tgt); _dw3Need();
  } else _dvApply0();
  dvZoomUi(S); if(typeof dvMark === "function") dvMark(S);
};
const _dvPan0 = _dw3Pan; _dw3Pan = function(dx, dy){ const S = _dw3, f = S.cam.fov; if(dvS(S).ortho) S.cam.fov = 40; try{ _dvPan0(dx, dy); } finally { if(!dvS(S).ortho) S.cam.fov = f; } };
window.dvOrtho = function(){ const S = _dw3; if(!S || S.walk) return; const V = dvS(S); V.ortho = !V.ortho; _dw3Bar(); _dw3Apply(); };
window.dvSpin = function(){ const S = _dw3; if(!S || S.walk) return; const V = dvS(S); V.spin = !V.spin; _dw3Bar(); if(V.spin) _dvGo(S); };

// ── What lies under a finger ────────────────────────────────────────────────
function _dvNdc(S, x, y){ const r = S.cv.getBoundingClientRect(); return {x:(x - r.left) / r.width * 2 - 1, y:1 - (y - r.top) / r.height * 2}; }
function dvRay(S, x, y){ const R = new THREE.Raycaster(); S.cam.updateMatrixWorld(); R.setFromCamera(_dvNdc(S, x, y), S.cam); R.near = S.walk ? 0.05 : S.cam.near; R.far = S.cam.far; return R; }
function _dvSolid(o){ const m = Array.isArray(o.material) ? o.material[0] : o.material; return o.isMesh && o.visible && m && !o.userData.ao && !o.userData.cap && !(m.transparent && m.opacity < 0.6); }
// The first solid point on the ray: {p, n, o}. A part that is cut away does not count.
function dvHit(S, x, y, R){
  R = R || dvRay(S, x, y); const V = dvS(S), L = []; S.root.traverse(o => { if(o.isMesh && _dvSolid(o)) L.push(o); }); if(V.G) V.G.traverse(o => { if(o.isMesh && o.userData.ceil) L.push(o); });
  const h = R.intersectObjects(L, false).find(q => !(V.pl && V.pl.distanceToPoint(q.point) < 0)); if(!h) return null;
  const n = h.face ? h.face.normal.clone() : new THREE.Vector3(0, 0, 1); if(h.face){ if(h.instanceId != null && h.object.isInstancedMesh){ const M = new THREE.Matrix4(); h.object.getMatrixAt(h.instanceId, M); n.transformDirection(M); } n.transformDirection(h.object.matrixWorld); } return {p:h.point, n, o:h.object, d:h.distance};
}
function _dvAim(S, x, y){      // the point to zoom toward: on the model, else on the ground, else the middle
  const V = dvS(S), now = Date.now(); if(V.aim && now - V.aim.t < 500 && Math.hypot(V.aim.x - x, V.aim.y - y) < 12){ V.aim.t = now; return V.aim.p; }
  const R = dvRay(S, x, y), h = dvHit(S, x, y, R); let p = h && h.p; if(!p){ p = new THREE.Vector3(); if(!R.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -S.tgt.z), p) || p.distanceTo(S.tgt) > S.size * 3) p = S.tgt.clone(); } V.aim = {x, y, t:now, p}; return p;
}

// ── Zoom ────────────────────────────────────────────────────────────────────
// k: how the distance changes (0.5 is twice as near). P stays where it is on the screen.
function dvDolly(S, k, P){
  const r = Math.max(0.5, Math.min(S.size * 12 + 20, S.rad * k)); k = r / S.rad; S.rad = r; if(P) S.tgt.sub(P).multiplyScalar(k).add(P);
  if(k > 1 && S.fitR && S.rad > S.fitR && S.bb){ const B = S.bb; S.tgt.lerp(new THREE.Vector3((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, ((Number(B.z0) || 0) + B.z1) / 2), Math.min(1, (k - 1) * 1.5)); }      // going out again, the building comes back to the middle
}
function dvZoomNow(S){ return S.walk ? S.walk.zm || 1 : (S.fitR || S.rad) / S.rad; }
function dvFov(S, zm){ const L = DV_LENS[dvS(S).lens] || DV_LENS.normal, f = L[S.cam.aspect < 1 ? 1 : 2]; return Math.atan(_dvTan(f) / (zm || (S.walk && S.walk.zm) || 1)) * 360 / Math.PI; }
function dvZoomIn(S, z, x, y){      // the walker's zoom, toward a point of the screen when one is given
  const W = S.walk, a = dvFov(S), zm = Math.max(1, Math.min(DV_ZMAX, z)), b = dvFov(S, zm); if(x != null){ const q = _dvNdc(S, x, y), s = S.cam.aspect; W.a -= Math.atan(q.x * _dvTan(a) * s) - Math.atan(q.x * _dvTan(b) * s); W.p = Math.max(-1.3, Math.min(1.3, W.p + Math.atan(q.y * _dvTan(a)) - Math.atan(q.y * _dvTan(b)))); } W.zm = zm;
}
window.dw3dZoom = function(k){      // the + and − buttons
  const S = _dw3; if(!S || !S.cam) return; if(S.walk){ if(S.walk.mr) return; return dvZoomTo(dvZoomNow(S) / k); }
  const V = dvS(S); if(V.spin){ S.rad *= k; return _dw3Apply(); } const to = dvPose(S); to.rad = Math.max(0.5, Math.min(S.size * 12 + 20, (V.an && V.zt || S.rad) * k)); V.zt = to.rad; dvFly(S, to, 220);
};
// To a factor: glides there. The slider passes now = 1 while it is dragged.
window.dvZoomTo = function(z, now){
  const S = _dw3; if(!S || !S.cam || !(z > 0)) return; const V = dvS(S), W = S.walk;
  if(!W){ const r = (S.fitR || S.rad) / z; if(now){ if(V.an) dvHalt(S); S.rad = Math.max(0.5, Math.min(S.size * 12 + 20, r)); return _dw3Apply(); } const to = dvPose(S); to.rad = r; return dvFly(S, to, 260); }
  if(W.mr) return; if(now || _dvCalm()){ V.zq = 0; dvZoomIn(S, z); return _dw3Apply(); }
  const a = Math.log2(W.zm || 1), b = Math.log2(Math.max(1, Math.min(DV_ZMAX, z))), t0 = performance.now(); cancelAnimationFrame(V.zq); const f = t => { V.zq = 0; if(_dw3 !== S || S.walk !== W) return; const q = Math.min(1, (t - t0) / 200); dvZoomIn(S, Math.pow(2, a + (b - a) * _dvEase(Math.max(0, q)))); if(q < 1) V.zq = requestAnimationFrame(f); else _dvRest(S); _dw3Apply(); }; V.zq = requestAnimationFrame(f);
};
window.dvZoomBack = function(){ const S = _dw3; if(!S) return; if(S.walk) dvZoomTo(1); else dw3dView("fit"); };
function dvZoomUi(S){
  if(!S.ov || S.ov.nodeType !== 1) return; const el = S.ov.querySelector("#dvZ"), lb = S.ov.querySelector("#dvZl"); if(!el || !lb) return; const z = dvZoomNow(S), a = S.walk ? 0 : DV_OUT[0], b = S.walk ? 3 : DV_OUT[1];
  if(Number(el.max) !== b * 100){ el.min = a * 100; el.max = b * 100; } if(document.activeElement !== el || !el._d) el.value = Math.round(Math.log2(z) * 100); const t = (z < 9.95 ? z.toFixed(1) : Math.round(z)) + "\u00D7"; if(lb.textContent !== t) lb.textContent = t;
}

// ── Fingers, mouse and wheel ────────────────────────────────────────────────
const _dvDown0 = _dw3Down; _dw3Down = function(ev){
  const S = _dw3; if(!S) return; _dvDown0(ev); const V = dvS(S), n = S.ptr.size; V.tap = n === 1 && !(ev.button > 0) ? {x:ev.clientX, y:ev.clientY, t:Date.now()} : null;
  if(n === 2){ const [a, b] = [...S.ptr.values()], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; dvHalt(S); S.g = {dv:1, d, m:[mx, my], P:S.walk ? null : _dvAim(S, mx, my)}; }
};
const _dvMove0 = _dw3Move; _dw3Move = function(ev){
  const S = _dw3; if(!S || !S.ptr.has(ev.pointerId)) return; const V = dvS(S), g = S.g || {}, W = S.walk;
  if(V.tap){ if(Math.hypot(ev.clientX - V.tap.x, ev.clientY - V.tap.y) < 8){ return; } V.tap = null; if(W && W.go) W.go.free = true; else dvHalt(S); S.ptr.set(ev.pointerId, [ev.clientX, ev.clientY]); return; }
  if(g.dv && S.ptr.size >= 2){
    S.ptr.set(ev.pointerId, [ev.clientX, ev.clientY]); const [a, b] = [...S.ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if(W && W.mr) return;
    if(W){ if(W.tour) _dwWkStop(S); dvZoomIn(S, (W.zm || 1) * d / g.d, m[0], m[1]); const k = 0.0055 / (W.zm || 1); W.a -= (m[0] - g.m[0]) * k; W.p = Math.max(-1.3, Math.min(1.3, W.p - (m[1] - g.m[1]) * k)); W.F = null; g.d = d; g.m = m; return _dw3Apply(); }
    dvDolly(S, g.d / d, g.P); const f = m[0] - g.m[0], h = m[1] - g.m[1]; g.d = d; g.m = m; return _dw3Pan(f, h);
  }
  if(!W) return _dvMove0(ev); const p = S.ptr.get(ev.pointerId), c = [ev.clientX, ev.clientY], z = W.zm || 1; if(z === 1) return _dvMove0(ev);
  S.ptr.set(ev.pointerId, [p[0] + (c[0] - p[0]) * (1 - 1 / z), p[1] + (c[1] - p[1]) * (1 - 1 / z)]); _dvMove0(ev);      // zoomed in, the head turns as much slower
};
const _dvUp0 = _dw3Up; _dw3Up = function(ev){
  const S = _dw3; if(!S) return; const V = dvS(S), t = V.tap; _dvUp0(ev); V.tap = null; _dvRest(S); if(t && ev.type === "pointerup" && Date.now() - t.t < 600 && typeof dvTap === "function") dvTap(S, t.x, t.y);
};
const _dvWheel0 = _dw3Wheel; _dw3Wheel = function(ev){
  const S = _dw3; if(!S) return; ev.preventDefault(); const W = S.walk, k = Math.exp(Math.max(-120, Math.min(120, ev.deltaY * (ev.deltaMode === 1 ? 33 : 1))) * 0.0016);
  if(W){ if(W.mr) return; if(W.tour) _dwWkStop(S); dvZoomIn(S, (W.zm || 1) / k, ev.clientX, ev.clientY); } else { const V = dvS(S); if(V.an) dvHalt(S); dvDolly(S, k, _dvAim(S, ev.clientX, ev.clientY)); } _dw3Apply(); _dvRest(S);
};

// ── The walker: soft steps, a way to follow, lens and height ────────────────
// Goes along a path ([[x, y], …]) and ends looking at a1 (heading) and p1 (up or down)
function dvWalkPath(S, P, a1, p1, secs){
  const W = S.walk, L = [0]; for(let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const len = L[L.length - 1], T = Math.max(0.5, Math.min(secs || 5, len / 1.7 + 0.5));
  if(W.go && W.go.res) W.go.res(false); return new Promise(res => { W.F = null; W.go = {P, L, len, t:0, T, a1, p1, res}; if(_dvCalm() || document.hidden){ const e = P[P.length - 1]; W.x = e[0]; W.y = e[1]; if(a1 != null) W.a = a1; if(p1 != null) W.p = p1; W.go = null; _dw3Apply(); return res(true); } _dwWkGo(S); });
}
function _dvAlong(g, s){ let i = 1; while(i < g.L.length - 1 && g.L[i] < s) i++; const a = g.P[i - 1], b = g.P[i] || a, l = (g.L[i] || 0) - g.L[i - 1], t = l > 0 ? Math.max(0, Math.min(1, (s - g.L[i - 1]) / l)) : 1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
// The way to a point through the doors, or null. The end is the nearest place where a person fits.
function dvWay(S, x, y){ const W = dsW(S), T = dwWkTour(_dwWkGrid(S), [{x, y, name:"", area:0}], [W.x, W.y]); return T.legs.length ? [[W.x, W.y]].concat(T.legs[0].path.slice(1)) : null; }
function dvGoTo(S, x, y, a1, p1, secs){ const P = dvWay(S, x, y); if(!P) return null; if(P.length < 2) P.push(P[0].slice()); return dvWalkPath(S, P, a1, p1, secs); }
// v361: on a phone too slow even without the fine shade the picture gets a little coarser, once, and stays so for the walk
function dvSharp(S, dt){
  const V = dvS(S), R = S.R, full = DW_RL_PR(); if(!dt || !(V.pace && V.pace.off) || S.lite) V.wn = V.ws = 0; else { V.wn = (V.wn || 0) + 1; if(V.wn > 6) V.ws = (V.ws || 0) + dt; if(V.wn >= 26){ if(V.ws / 20 > 0.036 && (S.wkQ || 1) > 0.7) S.wkQ = (S.wkQ || 1) - 0.17; V.wn = 0; V.ws = 0; } }
  const w = full * (S.wkQ || 1); if(Math.abs(R.getPixelRatio() - w) > 0.01) R.setPixelRatio(w);
}
const _dvStep0 = _dwWkStep; _dwWkStep = function(S, dt){
  const W = S.walk, V = dvS(S); if(W.tour){ W.mv = true; W.go = null; const r = _dvStep0(S, dt); if(!r){ W.mv = false; _dvRest(S); } return r; }
  const k = n => W.key.has(n) ? 1 : 0, hand = W.jx || W.jy || W.key.size, g = W.go; let on = false; if(hand && g){ W.go = null; if(g.res) g.res(false); }
  if(W.go){
    g.t += dt; const q = Math.min(1, g.t / g.T), s = _dvEase(q) * g.len, p = _dvAlong(g, s), n = _dvAlong(g, Math.min(g.len, s + 0.9)); W.x = p[0]; W.y = p[1];
    if(!g.free){ const far = Math.hypot(n[0] - p[0], n[1] - p[1]) > 0.35, to = far && !(g.a1 != null && q > 0.75) ? Math.atan2(n[1] - p[1], n[0] - p[0]) : g.a1, r = Math.min(1, dt * 5); if(to != null) W.a += _dvTurn(W.a, to) * r; W.p += ((q > 0.6 && g.p1 != null ? g.p1 : -0.04) - W.p) * r; }
    on = q < 1 || (!g.free && g.t < g.T + 1.2 && ((g.a1 != null && Math.abs(_dvTurn(W.a, g.a1)) > 0.004) || (g.p1 != null && Math.abs(W.p - g.p1) > 0.004))); if(!on){ W.go = null; if(g.res) g.res(true); }
  } else {
    const v = DW_WK.v * (W.fast ? 2 : 1), tf = (k("f") - k("b") + W.jy) * v, ts = (k("sr") - k("sl")) * v, ta = ((k("l") - k("r")) * 1.7 - (Math.abs(W.jx) > 0.15 ? W.jx * 1.3 : 0)) / Math.sqrt(W.zm || 1), r = Math.min(1, dt * 9); W.vf = (W.vf || 0) + (tf - (W.vf || 0)) * r; W.vs = (W.vs || 0) + (ts - (W.vs || 0)) * r; W.va = (W.va || 0) + (ta - (W.va || 0)) * r;
    if(!hand && Math.abs(W.vf) + Math.abs(W.vs) + Math.abs(W.va) < 0.03) W.vf = W.vs = W.va = 0; W.a += W.va * dt; if(W.vf || W.vs){ const c = Math.cos(W.a), n = Math.sin(W.a), q = dwWkMove(W.B, W.x, W.y, (c * W.vf + n * W.vs) * dt, (n * W.vf - c * W.vs) * dt, DW_WK.r); W.x = q[0]; W.y = q[1]; }
    on = !!(hand || W.vf || W.vs || W.va); if(on) W.F = null;
  }
  const h = dvEyeH(S), e = W.eh == null ? h : W.eh; W.eh = Math.abs(h - e) < 0.004 ? h : e + (h - e) * Math.min(1, dt * 7); if(W.eh !== h) on = true;
  on = dvLampStep(S, dt) || on; W.mv = on; dvSharp(S, on && !W.mr ? dt : 0); _dwWkCam(S); S.R.render(S.scene, S.cam); _dwWkFrame(S); if(!on) _dvRest(S); return on || !!W.mr;
};
function dvEyeH(S){ const W = S.walk, e = (DV_EYE[dvS(S).eye] || DV_EYE.stand)[1], c = W.room && W.room.top; return c ? Math.min(e, c - 0.2) : e; }
window.dvLens = function(k){ const S = _dw3, W = S && S.walk; if(!W || W.mr || !DV_LENS[k]) return; dvS(S).lens = k; W.zm = 1; _dw3Bar(); _dw3Apply(); _dvRest(S); };
window.dvEye = function(k){ const S = _dw3, W = S && S.walk; if(!W || !DV_EYE[k]) return; dvS(S).eye = k; _dw3Bar(); _dwWkGo(S); };
const _dvCam0 = _dwWkCam; _dwWkCam = function(S){
  const W = S.walk; S.cam.fov = dvFov(S); if(W.eh == null) W.eh = dvEyeH(S); const e0 = DW_WK.eye; DW_WK.eye = W.eh; try{ _dvCam0(S); } finally { DW_WK.eye = e0; }
  W.room = W.R.find(r => r.name === W.nm && Math.hypot(r.x - W.x, r.y - W.y) < 80) || null; dvMapDraw(S); dvSunBox(S); dvZoomUi(S); if(typeof dvMark === "function") dvMark(S);
};
// To a room: on foot when it is near and has a door, else at once
window.dwWalkTo = function(i){
  const S = _dw3, W = S && S.walk, r = W && W.R[Number(i)]; if(!r || W.mr) return; _dwWkStop(S); const G = _dwWkGrid(S), k = G.at(r.x, r.y); if(k < 0) return toast("There is no room to stand there"); const p = G.P(k), a = _dwWkLook(W.B, p[0], p[1]);
  const way = dvWay(S, p[0], p[1]); let len = 0; if(way) for(let j = 1; j < way.length; j++) len += Math.hypot(way[j][0] - way[j - 1][0], way[j][1] - way[j - 1][1]); if(way && len > 0.3 && len < 45) return dvWalkPath(S, way, a, -0.04, 6); W.go = null; W.x = p[0]; W.y = p[1]; W.a = a; W.p = -0.04; _dw3Apply(); _dvRest(S);
};

// ── The small map ───────────────────────────────────────────────────────────
function dvMapMake(S){
  const V = dvS(S), W = S.walk, cv = document.getElementById("dvMap"); V.map = null; if(!cv || !W || !W.B.seg.length) return; const b = {x0:Infinity, y0:Infinity, x1:-Infinity, y1:-Infinity}; W.B.seg.forEach(s => { b.x0 = Math.min(b.x0, s[0], s[2]); b.x1 = Math.max(b.x1, s[0], s[2]); b.y0 = Math.min(b.y0, s[1], s[3]); b.y1 = Math.max(b.y1, s[1], s[3]); });
  const M = V.mapBig ? Math.min(300, S.cv.clientWidth - 30, S.cv.clientHeight * 0.5) : 116, w = b.x1 - b.x0 || 1, h = b.y1 - b.y0 || 1, k = (M - 14) / Math.max(w, h), cw = Math.max(54, Math.round(w * k + 14)), ch = Math.max(54, Math.round(h * k + 14)), q = Math.min(3, window.devicePixelRatio || 1);
  cv.width = cw * q; cv.height = ch * q; cv.style.width = cw + "px"; cv.style.height = ch + "px"; const bg = document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height; const g = bg.getContext("2d"), ox = (cw - w * k) / 2 - b.x0 * k, oy = (ch + h * k) / 2 + b.y0 * k, X = _dwWkXf(S, _dwWkFloor(S)); g.scale(q, q); g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(0, 0, cw, ch);
  const path = (P, f) => { g.beginPath(); for(let i = 0; i < P.length; i += 2){ const c = f ? [X.X(P[i]), X.Y(P[i + 1])] : [P[i], P[i + 1]]; g[i ? "lineTo" : "moveTo"](c[0] * k + ox, oy - c[1] * k); } g.closePath(); };
  W.R.forEach((r, i) => { path(r.poly, 1); g.fillStyle = i % 2 ? "#E4ECF6" : "#EEF2F7"; g.fill(); }); g.fillStyle = "#2B3A52"; W.B.poly.forEach(p => { path(p); g.fill(); });
  if(typeof dvPicks === "function") dvPicks(S).forEach(d => { if(S.bl && d.k !== W.k) return; g.fillStyle = d.c; g.beginPath(); g.arc(d.b.x * k + ox, oy - d.b.y * k, V.mapBig ? 3 : 1.8, 0, 7); g.fill(); });
  if(V.mapBig){ g.font = "600 10px Inter, 'IBM Plex Sans Arabic', Arial, sans-serif"; g.textAlign = "center"; g.fillStyle = "#1B3A6B"; W.R.forEach(r => g.fillText(String(r.name).slice(0, 18), r.x * k + ox, oy - r.y * k)); }
  V.map = {cv, bg, k, ox, oy, q}; dvMapDraw(S);
}
function dvMapDraw(S){
  const M = dvS(S).map, W = S.walk; if(!M || !W) return; const g = M.cv.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, M.cv.width, M.cv.height); g.drawImage(M.bg, 0, 0); g.scale(M.q, M.q); const x = W.x * M.k + M.ox, y = M.oy - W.y * M.k, h = Math.atan(_dvTan(S.cam.fov) * S.cam.aspect), a = -W.a;
  g.fillStyle = "rgba(46,95,163,.28)"; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 24, a - h, a + h); g.closePath(); g.fill(); g.beginPath(); g.arc(x, y, 5, 0, 7); g.fillStyle = "#C9A227"; g.fill(); g.lineWidth = 1.6; g.strokeStyle = "#fff"; g.stroke();
}
function _dvMapTap(ev){
  const S = _dw3, W = S && S.walk, M = S && dvS(S).map; if(!W || !M || W.mr) return; ev.preventDefault(); ev.stopPropagation(); const r = M.cv.getBoundingClientRect(), x = (ev.clientX - r.left - M.ox) / M.k, y = (M.oy - (ev.clientY - r.top)) / M.k; _dwWkStop(S); if(!dvGoTo(S, x, y, null, null, 6)) toast("No way through the doors leads there");
}
window.dvMapBig = function(){ const S = _dw3; if(!S || !S.walk) return; const V = dvS(S); V.mapBig = !V.mapBig; const m = document.querySelector(".v3-map"); if(m) m.classList.toggle("big", V.mapBig); dvMapMake(S); };

// ── Ceilings and lamps ──────────────────────────────────────────────────────
// While one walks, each room has its ceiling with lamps in it. v361: the light of all lamps of a floor is worked out once,
// in a small picture seen from above. Four lights that followed the walker changed the colour of the rooms at every few steps.
function dvLampSpots(r, P, gap){      // P: the room's outline in metres; the places of lamps that fit inside it
  const b = [Infinity, Infinity, -Infinity, -Infinity]; for(let i = 0; i < P.length; i += 2){ b[0] = Math.min(b[0], P[i]); b[2] = Math.max(b[2], P[i]); b[1] = Math.min(b[1], P[i + 1]); b[3] = Math.max(b[3], P[i + 1]); }
  const w = b[2] - b[0], h = b[3] - b[1], nx = Math.max(1, Math.round(w / gap)), ny = Math.max(1, Math.round(h / gap)), out = [], fit = (x, y) => [[-0.45, -0.45], [0.45, -0.45], [0.45, 0.45], [-0.45, 0.45]].every(q => _dwkIn(x + q[0], y + q[1], P)); for(let i = 0; i < nx; i++) for(let j = 0; j < ny; j++){ const x = b[0] + w * (i + 0.5) / nx, y = b[1] + h * (j + 0.5) / ny; if(fit(x, y)) out.push([x, y]); } return out.length ? out : [[r.x, r.y]];
}
function _dvPoly(P){ const o = []; for(let i = 0; i < P.length; i += 2) o.push([P[i], P[i + 1]]); return o; }
function dvRoomsUp(S){
  const V = dvS(S), W = S.walk, T = THREE; dvRoomsDown(S); if(!W || !S.scene) return; const G = V.G = new T.Group(), d = _dwWkFloor(S), X = _dwWkXf(S, d), real = !S.lite, cap = S.bl ? dwBldHt(d) - dwBldSlab(d) - 0.01 : Infinity, sp = [], lamps = [], own = typeof ltOwn === "function" ? ltOwn(S, d, X) : null;
  const cm = new T.MeshStandardMaterial({color:new T.Color("#F3F2EE").convertSRGBToLinear(), roughness:1, metalness:0, emissive:new T.Color("#FFF6E6"), emissiveIntensity:0, side:T.DoubleSide, shadowSide:T.DoubleSide}), lm = new T.MeshBasicMaterial({color:0xFFFFFF, toneMapped:false}), fm = new T.MeshStandardMaterial({color:0x9AA0A6, roughness:0.5}); V.cm = cm; V.lm = lm; V.real = real; cm.userData.ceil = 1;
  const info = new Map([...dwRoomInfo(d).values()].filter(q => q.poly && !q.dup).map(q => [dwRoomLabel(q.r) + "|" + Math.round(q.area * 100), q]));
  W.R.forEach(r => {
    const q = info.get(r.name + "|" + Math.round(r.area * 100)) || info.get("Room|" + Math.round(r.area * 100)), rr = q && q.r || {}, P = []; for(let i = 0; i < r.poly.length; i += 2) P.push(X.X(r.poly[i]), X.Y(r.poly[i + 1])); let H = 3; try{ H = dw3pCeil(d, Number(rr.x), Number(rr.y)) || 3; }catch(e){} H = Math.min(H, cap); const steel = !!rr.rf && rr.rf !== "slab", out = typeof ceT === "function" && !!ceT(d, rr), open = out ? (dwHdRoom(d, rr).e || H + 0.3) : 0; r.top = open || H;      // v382: under a slab the room has its lamps and its white ceiling as everywhere (it was left out, and black); under a steel roof its lamps
    const z = W.z + H - 0.012, sf = !rr.cl && !steel && typeof ceSoffit === "function" ? ceSoffit(rr) : null; if(sf){ V.cs = V.cs || []; V.cs.push(sf); } if(!rr.cl && !steel){ const sh = new T.Shape(_dvPoly(P).map(c => new T.Vector2(c[0], c[1]))); ((q && q.holes) || []).forEach(h => { const p = []; for(let i = 0; i < h.length; i += 2) p.push(new T.Vector2(X.X(h[i]), X.Y(h[i + 1]))); sh.holes.push(new T.Path(p)); }); const sg = new T.ShapeGeometry(sh); if(sf && sf.map){ const p = sg.attributes.position, v = sg.attributes.uv; for(let i = 0; i < p.count; i++) v.setXY(i, p.getX(i) / 2.4, p.getY(i) / 1.2); } const m = new T.Mesh(sg, sf || cm); m.position.z = z; m.castShadow = true; m.receiveShadow = false; m.userData.ceil = 1; if(sf) m.onBeforeRender = () => { sf.emissiveIntensity = cm.emissiveIntensity * (sf.userData.cs === "blk" ? 0.12 : 1); sf.envMapIntensity = cm.envMapIntensity; }; G.add(m); }
    const zl = z - Math.min(1.2, H * 0.4), kl = Math.min(1.25, Math.max(0.55, Math.sqrt(r.area / 28))), G6 = dvLampSpots(r, P, 6), O = own && own.get(r) || [];
    if(O.length){ const w = O.reduce((a, o) => a + o.w, 0) || 1, q = kl * G6.length * Math.min(1.2, Math.max(0.35, w / (r.area * 5.5))); O.forEach(o => lamps.push({x:o.x, y:o.y, z:zl, r, k:q * o.w / w, it:o.it})); return; }      // v365: a room with fittings on the drawing has those and no others
    const L = dvLampSpots(r, P, r.area > 120 ? 4.2 : 2.7), s = r.area < 5 ? 0.3 : 0.6; if(!steel) L.forEach(c => sp.push([c[0], c[1], z - (rr.cl ? 0.03 : 0.012), s, r])); G6.forEach(c => lamps.push({x:c[0], y:c[1], z:zl, r, k:kl}));
  });
  if(sp.length){ const M = new T.Matrix4(), pl = (geo, mt, dz, k) => { const I = new T.InstancedMesh(geo, mt, sp.length); sp.forEach((c, i) => { M.makeScale(c[3] * k, c[3] * k, 1); M.setPosition(c[0], c[1], c[2] - dz); I.setMatrixAt(i, M); }); I.userData.lamp = 1; G.add(I); if(mt === lm) V.lmI = I; }; pl(new T.BoxGeometry(1.07, 1.07, 0.02), fm, 0, 1); pl(new T.PlaneGeometry(1, 1).rotateX(Math.PI), lm, 0.0125, 1); }
  V.sp = sp; V.lamps = lamps; if(real) dvLampMap(S); if(real) [cm].concat(V.cs || []).forEach(dvLampMat);
  S.scene.add(G); dvDress(S); dvLampStep(S, 9); if(typeof ltBind === "function") ltBind(S);
}
function dvRoomsDown(S){ const V = dvS(S); if(!V.G) return; S.scene.remove(V.G); V.G.traverse(o => { if(o.geometry) o.geometry.dispose(); if(o.isInstancedMesh) o.dispose(); }); [V.cm, V.lm].concat(V.cs || []).forEach(m => { if(!m) return; if(m.map) m.map.dispose(); m.dispose(); }); V.cs = null; V.G = null; V.lamps = V.lmI = V.sp = null; dvLampOff(S); }
// What the lamps give at a point p of a room (metres): {s: how much, x, y, z: from where, weighted}
function dvLampAt(L, x, y, z){ const o = {s:0, x:0, y:0, z:0}; L.forEach(l => { const a = l.x - x, b = l.y - y, c = l.z - z, d = Math.hypot(a, b, c); if(d >= 11) return; const k = l.k * Math.pow(1 - d / 11, 1.4), q = k / Math.max(d, 0.3); o.s += k; o.x += a * q; o.y += b * q; o.z += c * q; }); return o; }
// The floor seen from above, squares of 12 cm or more: red, green, blue: from where the light comes, alpha: how much. A lamp lights its own room.
function dvLampPic(rooms){      // rooms: [{P: outline in metres, L: its lamps}], z: 1 m above the floor
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; rooms.forEach(r => { for(let i = 0; i < r.P.length; i += 2){ x0 = Math.min(x0, r.P[i]); x1 = Math.max(x1, r.P[i]); y0 = Math.min(y0, r.P[i + 1]); y1 = Math.max(y1, r.P[i + 1]); } }); if(!isFinite(x0)) return null; x0 -= 0.5; y0 -= 0.5; x1 += 0.5; y1 += 0.5;
  const c = Math.max(0.12, Math.max(x1 - x0, y1 - y0) / 512), w = Math.ceil((x1 - x0) / c), h = Math.ceil((y1 - y0) / c), D = new Float32Array(w * h * 4), on = new Uint8Array(w * h), id = new Int16Array(w * h).fill(-1), sr = new Int32Array(w * h).fill(-1);
  rooms.forEach((r, ri) => {
    let a = Infinity, b = Infinity, e = -Infinity, f = -Infinity; for(let i = 0; i < r.P.length; i += 2){ a = Math.min(a, r.P[i]); e = Math.max(e, r.P[i]); b = Math.min(b, r.P[i + 1]); f = Math.max(f, r.P[i + 1]); }
    for(let j = Math.max(0, Math.floor((b - y0) / c)); j <= Math.min(h - 1, Math.floor((f - y0) / c)); j++) for(let i = Math.max(0, Math.floor((a - x0) / c)); i <= Math.min(w - 1, Math.floor((e - x0) / c)); i++){ const x = x0 + (i + 0.5) * c, y = y0 + (j + 0.5) * c, k = j * w + i; if(on[k] || !_dwkIn(x, y, r.P)) continue; on[k] = 1; id[k] = ri; sr[k] = k; const g = dvLampAt(r.L, x, y, r.z), n = g.s || 1; D[k * 4] = g.x / n; D[k * 4 + 1] = g.y / n; D[k * 4 + 2] = g.z / n; D[k * 4 + 3] = g.s; }
  });
  for(let n = 0; n < 3; n++){ const was = on.slice(); for(let j = 0; j < h; j++) for(let i = 0; i < w; i++){ const k = j * w + i; if(was[k]) continue; for(const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]){ const I = i + a, J = j + b, m = J * w + I; if(I < 0 || J < 0 || I >= w || J >= h || !was[m]) continue; for(let t = 0; t < 4; t++) D[k * 4 + t] = D[m * 4 + t]; on[k] = 1; sr[k] = sr[m]; break; } } }      // a door's own floor takes the light beside it
  return {D, w, h, c, x0, y0, id, sr};
}
let _dvLu = null; function _dvLm(){ const T = THREE; return _dvLu || (_dvLu = {dvLt:{value:null}, dvLr:{value:new T.Vector4(0, 0, 1, 1)}, dvLz:{value:new T.Vector2()}, dvLk:{value:0}, dvLd:{value:null}, dvLb:{value:new T.Vector2(1, 1)}}); }
// v365: dvLd holds for each square how much of its room's lamps is lit, and whether the room has a window: a room whose lamps are off
// keeps only a part of the light from everywhere (dvLb: with a window, without one)
const _DV_LG = `
float dvA=1.;
#if defined(RE_IndirectDiffuse)
if(dvLk>0.){vec3 dvP=cameraPosition-vViewPosition*mat3(viewMatrix),dvN=normal*mat3(viewMatrix),dvG=geometryNormal*mat3(viewMatrix);vec2 dvU=(dvP.xy+dvG.xy*.2-dvLr.xy)*dvLr.zw;
if(dvP.z>dvLz.x&&dvP.z<dvLz.y&&dvU.x>0.&&dvU.y>0.&&dvU.x<1.&&dvU.y<1.){vec4 dvT=texture2D(dvLt,dvU);vec4 dvQ=texture2D(dvLd,dvU);dvA=mix(mix(dvLb.y,dvLb.x,dvQ.g),1.,dvQ.r);irradiance=irradiance*dvA+PI*dvLk*vec3(1.,.941,.855)*dvT.a*1.45*max(.2,.25+.5*dot(dvN,dvT.rgb));}}
#endif
`, _DV_LG2 = `
#if defined(RE_IndirectDiffuse)
iblIrradiance*=dvA;
#endif
#if defined(RE_IndirectSpecular)
radiance*=dvA;
#endif
#ifdef DV_CEIL
totalEmissiveRadiance*=dvA;
#endif
`;
function _dvLmPatch(sh){ Object.assign(sh.uniforms, _dvLm()); sh.fragmentShader = "uniform highp sampler2D dvLt;uniform sampler2D dvLd;uniform highp vec4 dvLr;uniform highp vec2 dvLz;uniform highp vec2 dvLb;uniform float dvLk;\n" + sh.fragmentShader.replace("#include <lights_fragment_begin>", "#include <lights_fragment_begin>" + _DV_LG).replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>" + _DV_LG2); }
function _dvLmKey(){ return "dvLamps"; }
function dvLampMat(m){ if(!m || !m.isMeshStandardMaterial || m.onBeforeCompile === _dvLmPatch) return; if(m.userData.ceil || /^Ceiling/.test(m.name || "")) m.defines = Object.assign({}, m.defines, {DV_CEIL:1}); m.onBeforeCompile = _dvLmPatch; m.customProgramCacheKey = _dvLmKey; m.needsUpdate = true; }
function dvLampMap(S){
  const V = dvS(S), W = S.walk, T = THREE, by = new Map(), u = _dvLm(); dvLampOff(S); V.lamps.forEach(l => { if(!by.has(l.r)) by.set(l.r, []); by.get(l.r).push(l); }); const d = _dwWkFloor(S), X = _dwWkXf(S, d);
  const rs = [...by], B = dvLampPic(rs.map(([r, L]) => { const P = []; for(let i = 0; i < r.poly.length; i += 2) P.push(X.X(r.poly[i]), X.Y(r.poly[i + 1])); return {P, L, z:W.z + 1}; })); if(!B) return; B.rs = rs.map(q => q[0]); V.lB = B; const q = new Uint8Array(B.w * B.h * 4); for(let i = 0; i < q.length; i += 4) q[i] = q[i + 3] = 255; const t2 = V.ld = new T.DataTexture(q, B.w, B.h, T.RGBAFormat, T.UnsignedByteType); t2.magFilter = t2.minFilter = T.LinearFilter; t2.needsUpdate = true; u.dvLd.value = t2; const t = new T.DataTexture(Uint16Array.from(B.D, v => T.DataUtils.toHalfFloat(v)), B.w, B.h, T.RGBAFormat, T.HalfFloatType);      // half precision: fine steps, and every phone can blend it
  t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; V.lt = t; u.dvLt.value = t; u.dvLr.value.set(B.x0, B.y0, 1 / (B.w * B.c), 1 / (B.h * B.c)); u.dvLz.value.set(W.z - 0.4, W.z + Math.max(...V.lamps.map(l => l.r.top || 3)) + 0.05);
}
function dvLampOff(S){ const V = dvS(S); if(V.lt) V.lt.dispose(); if(V.ld) V.ld.dispose(); V.lt = V.ld = V.lB = null; V.lk = 0; if(_dvLu){ _dvLu.dvLt.value = _dvLu.dvLd.value = null; _dvLu.dvLk.value = 0; } }
function dvLampStep(S, dt){      // the lamps by the time of day; the change from one time to another is soft
  const V = dvS(S); if(!V.lt) return false; const lb = DV_DARK[V.tm] || DV_DARK.noon; _dvLm().dvLb.value.set(lb[0], lb[1]); const to = {morning:0.16, noon:0.16, sunset:0.36, night:0.5}[V.tm] || 0.16, k = V.lk || 0; V.lk = Math.abs(to - k) > 0.004 ? k + (to - k) * Math.min(1, dt * 5) : to; _dvLm().dvLk.value = V.lk; return V.lk !== to;
}
const _dvEnter0 = _dwWkEnter; _dwWkEnter = function(S, place){ _dvEnter0(S, place); const W = S.walk; W.go = null; W.zm = 1; W.nm = ""; W.eh = null; dvRoomsUp(S); dvLight(S); };

// ── Time of day ─────────────────────────────────────────────────────────────
const _dvSkyC = {}; function _dvSky(tm){ const T = THREE; let c = _dvSkyC[tm]; if(!c){ c = _dvSkyC[tm] = document.createElement("canvas"); c.width = 4; c.height = 256; const g = dw3Cv(c), q = g.createLinearGradient(0, 0, 0, 256), K = DV_TIME[tm].sky; q.addColorStop(0, K[0]); q.addColorStop(0.55, K[1]); q.addColorStop(1, K[1]); g.fillStyle = q; g.fillRect(0, 0, 4, 256); } const t = new T.CanvasTexture(c); if(!dwRlLite()) t.encoding = T.sRGBEncoding; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t; }
function dvLight(S){
  if(!S || S.headless || !S.R || !S.sun) return; const V = dvS(S), T = THREE, K = DV_TIME[V.tm] || DV_TIME.noon, W = S.walk, lite = !!S.lite;
  if(!V.l0) V.l0 = {si:S.sun.intensity, sp:S.sun.position.clone(), tp:S.sun.target.position.clone(), bx:(c => [c.left, c.right, c.top, c.bottom])(S.sun.shadow.camera), sc:S.sun.color.clone(), hi:S.hemi.intensity, bg:S.scene.background, fg:S.scene.fog && S.scene.fog.color.clone()}; const L = V.l0, lin = c => lite ? new T.Color(c) : new T.Color(c).convertSRGBToLinear();
  S.sun.target.position.copy(L.tp); if(K.sun){ const v = dwEyeSunVec(S.d || {}, K.sun[0], K.sun[1]), R = S.size * 1.7 + (S.bb ? S.bb.z1 : 3), g = S.sun.target.position; S.sun.position.set(g.x + v[0] * R, g.y + v[1] * R, g.z + v[2] * R); S.sun.color.copy(lin(K.c)); S.sun.intensity = L.si * K.k; if(V.skyT !== V.tm){ if(V.sky) V.sky.dispose(); V.sky = _dvSky(V.tm); V.skyT = V.tm; } S.scene.background = V.sky; }
  else { S.sun.position.copy(L.sp); S.sun.color.copy(L.sc); S.sun.intensity = L.si; S.scene.background = L.bg; }
  const fog = S.scene.fog || V.fog; if(fog) fog.color.copy(K.sky ? new T.Color(K.sky[1]) : L.fg || fog.color); S.sun.target.updateMatrixWorld();
  S.hemi.intensity = L.hi * K.hemi + (W && !lite ? 0.1 * K.hemi : 0); const env = K.env * (W ? 0.8 : 1);
  S.root.traverse(o => { if(!o.isMesh) return; [].concat(o.material).forEach(m => { if(!m || m.envMapIntensity == null) return; if(!lite) dvLampMat(m); if(m.userData.ev0 == null){ m.userData.ev0 = m.envMapIntensity; m.userData.em0 = m.emissive ? [m.emissive.getHex(), m.emissiveIntensity, m.opacity] : null; } m.envMapIntensity = m.userData.ev0 * env; if(m.userData.cls === "glass" && m.emissive){ if(V.tm === "night" && !W){ m.emissive.set("#FFCB7D"); m.emissiveIntensity = 0.7; m.opacity = 0.8; } else if(m.userData.em0){ m.emissive.setHex(m.userData.em0[0]); m.emissiveIntensity = m.userData.em0[1]; m.opacity = m.userData.em0[2]; } } }); });
  const glow = {morning:0.3, noon:0.34, sunset:0.24, night:0.16}[V.tm]; if(V.cm){ V.cm.envMapIntensity = env; V.cm.emissiveIntensity = glow; }
  // v358: a ceiling that is drawn (tiles, gypsum, metal) is lit from below like the others
  S.root.traverse(o => { if(!o.isMesh) return; [].concat(o.userData.m0 || o.material).forEach(m => { if(!m || !m.isMeshStandardMaterial || !/^Ceiling/.test(m.name || "")) return; if(m.userData.ev0 == null){ m.userData.ev0 = m.envMapIntensity; m.userData.em0 = [m.emissive.getHex(), m.emissiveIntensity, m.opacity]; } if(W){ m.emissive.set("#FFF6E6"); m.emissiveIntensity = glow; } else { m.emissive.setHex(m.userData.em0[0]); m.emissiveIntensity = m.userData.em0[1]; } }); });
  if(V.mt){ V.mt.ceil.emissiveIntensity = W ? glow : 0; } V.sb = null; dvSunBox(S);
}
// v358: inside, the shadow picture covers only what is around the walker, and the shadow keeps off its own surface by the size of
// one of its points: over a whole site one point is 20 cm, and that drew slanting stripes on furniture and walls
// v361: the box stood over the walker and jumped after them every 5 m: the edges of all shadows moved, and what lay beyond it lost its
// shadow. Now it covers the whole floor and stands still. Only on a very large one it follows, by whole points of the shadow picture.
function dvSunWay(S){ const B = S.walk.B; if(!B.sb){ let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; B.seg.forEach(s => { a = Math.min(a, s[0], s[2]); c = Math.max(c, s[0], s[2]); b = Math.min(b, s[1], s[3]); d = Math.max(d, s[1], s[3]); }); B.sb = isFinite(a) ? {x:(a + c) / 2, y:(b + d) / 2, r:Math.hypot(c - a, d - b) / 2 + 2.5} : {x:0, y:0, r:16}; } const q = B.sb; return q.r <= 40 ? {x:q.x, y:q.y, r:q.r, fix:true} : {x:S.walk.x, y:S.walk.y, r:32}; }
function dvSunBox(S){
  const V = dvS(S), W = S.walk && S.walk.B ? S.walk : null, L = V.l0; if(!L || !S.sun || !S.sun.shadow) return; const q = W && dvSunWay(S); if(V.sb && (!W || (V.sb[3] === W.B && (q.fix || Math.hypot(W.x - V.sb[0], W.y - V.sb[1]) < 9)))) return; const T = THREE, h = S.sun.shadow, c = h.camera, p = S.sun.position, t = S.sun.target.position, to = W ? new T.Vector3(q.x, q.y, W.z) : new T.Vector3(L.tp.x, L.tp.y, L.tp.z), at = [to.x, to.y, to.z, W && W.B];
  if(W && !S.lite && h.mapSize.x < 2048 && S.R.capabilities.maxTextureSize >= 4096){ h.mapSize.set(2048, 2048); if(h.map){ h.map.dispose(); h.map = null; } }
  if(W && !q.fix){ const f = t.clone().sub(p).normalize(), r = new T.Vector3().crossVectors(f, c.up).normalize(), u = new T.Vector3().crossVectors(r, f), e = 2 * q.r / h.mapSize.x; [r, u].forEach(a => { const n = to.dot(a); to.addScaledVector(a, Math.round(n / e) * e - n); }); }
  p.add(to).sub(t); t.copy(to); S.sun.target.updateMatrixWorld(); [c.left, c.right, c.top, c.bottom] = W ? [-q.r, q.r, q.r, -q.r] : L.bx; c.updateProjectionMatrix(); h.normalBias = Math.min(0.09, Math.max(0.025, (c.right - c.left) / h.mapSize.x * 1.1)); h.bias = W ? -0.012 / (c.far - c.near) : -0.0005; V.sb = at; S.R.shadowMap.needsUpdate = true;
}
window.dvTime = function(k){ const S = _dw3; if(!S || !DV_TIME[k]) return; dvS(S).tm = k; dvLight(S); _dw3Bar(); if(S.walk) _dwWkGo(S); _dw3Need(); _dvRest(S); };

// ── White, see-through and line pictures ────────────────────────────────────
function _dvMats(S){
  const V = dvS(S), T = THREE; if(V.mt) return V.mt; const c = h => S.lite ? new T.Color(h) : new T.Color(h).convertSRGBToLinear(), std = o => new T.MeshStandardMaterial(Object.assign({roughness:0.92, metalness:0}, o)), gh = (h, op) => std({color:c(h), transparent:true, opacity:op, depthWrite:false, side:T.DoubleSide});
  return (V.mt = {white:std({color:c("#F1F0EC")}), whiteD:std({color:c("#F1F0EC"), side:T.DoubleSide}), ceil:std({color:c("#F1F0EC"), side:T.DoubleSide, emissive:new T.Color("#FFF6E6"), emissiveIntensity:0}), glass:gh("#DCE6EC", 0.3), wall:gh("#7FA3CF", 0.13), part:gh("#8A97A8", 0.22), floor:std({color:c("#E9EDF2")})});
}
function _dvGround(o){ return o.geometry && o.geometry.type === "PlaneGeometry"; }
function dvDress(S){
  const V = dvS(S); if(!S.root || S.headless) return; _dvBare(S); const k = V.look; if(V.cm){ V.cm.transparent = k === "xray"; V.cm.opacity = k === "xray" ? 0.12 : 1; V.cm.depthWrite = k !== "xray"; V.cm.needsUpdate = true; } if(k !== "white" && k !== "xray") return; const M = _dvMats(S);
  S.root.traverse(o => {
    if(!o.isMesh || o.userData.ao || _dvGround(o) || o.userData.cap) return; const m0 = o.material, m1 = Array.isArray(m0) ? m0[0] : m0; if(!m1 || !(m1.isMeshStandardMaterial || m1.isMeshLambertMaterial) || m1.userData.dv) return; const see = m1.transparent && m1.opacity < 0.6, cls = m1.userData.cls;
    const to = k === "white" ? (/^Ceiling/.test(m1.name || "") ? M.ceil : see ? M.glass : m1.side === THREE.DoubleSide ? M.whiteD : M.white) : cls === "floor" && !S.bl ? M.floor : /^(Wall|Glass|Alu|Slab)/.test(m1.name || "") || cls === "stone" || see ? M.wall : M.part; o.userData.m0 = m0; o.material = Array.isArray(m0) ? m0.map(() => to) : to;
  });
}
function _dvBare(S){ if(S.root) S.root.traverse(o => { if(o.userData.m0){ o.material = o.userData.m0; delete o.userData.m0; } }); }
window.dvLook = function(k){
  const S = _dw3; if(!S || !DV_LOOK[k] || (S.walk && S.walk.mr)) return; const V = dvS(S), lite = k === "lite"; V.look = k; if(lite !== dwRlLite() && dwRlOk() && window.dw3dLook){ _dvClean(S); V.mt = null; if(V.capM){ V.capM.dispose(); V.capM = null; } dw3dLook(); if(S.walk){ dvRoomsUp(S); dvLight(S); } } else { dvDress(S); dvCut(S); dvLight(S); } _dw3Bar(); _dw3Need(); _dvRest(S);
};

// ── A cut through the building ──────────────────────────────────────────────
function dvPlane(B, k, t){      // the part of the building that stays is on the plane's positive side
  const T = THREE, z0 = Number(B.z0) || 0, q = t / 100, at = (a, b) => a + (b - a) * q; return k === "front" ? new T.Plane(new T.Vector3(0, 1, 0), -at(B.y0, B.y1)) : k === "back" ? new T.Plane(new T.Vector3(0, -1, 0), at(B.y1, B.y0)) : k === "left" ? new T.Plane(new T.Vector3(1, 0, 0), -at(B.x0, B.x1)) : k === "right" ? new T.Plane(new T.Vector3(-1, 0, 0), at(B.x1, B.x0)) : new T.Plane(new T.Vector3(0, 0, -1), at(B.z1, z0));
}
function dvCut(S){
  const V = dvS(S); _dvUncut(S); if(!V.sec || S.walk || !S.bb || !S.root) return; const T = THREE, P = V.pl = dvPlane(S.bb, V.sec, V.st), L = []; S.R.localClippingEnabled = true;
  if(!V.capM) V.capM = new T.MeshBasicMaterial({color:S.lite ? new T.Color("#46536A") : new T.Color("#46536A").convertSRGBToLinear(), side:T.BackSide, toneMapped:false}); V.capM.clippingPlanes = [P];
  S.root.traverse(o => { if(!(o.isMesh || o.isSprite) || _dvGround(o) || o.userData.ao || o.userData.cap) return; [].concat(o.material).forEach(m => { if(!m) return; m.clippingPlanes = [P]; m.clipShadows = true; }); if(_dvSolid(o)) L.push(o); });
  // what is cut looks solid: behind each surface the inside of the part in one dark colour
  L.forEach(o => { const m = [].concat(o.material)[0]; if(m.side !== T.FrontSide || o.geometry.type === "ShapeGeometry" || m.alphaTest > 0 || (m.userData && m.userData.noex)) return;      // v371: not behind loose leaves, pictures on cards: every tree turned dark blue
    let c; if(o.isInstancedMesh){ c = new T.InstancedMesh(o.geometry, V.capM, 1); c.instanceMatrix = o.instanceMatrix; c.count = o.count; c.onBeforeRender = () => { c.count = o.count; }; } else c = new T.Mesh(o.geometry, V.capM); c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.userData.cap = 1; c.userData.nb = 1; o.parent.add(c); }); S.R.shadowMap.needsUpdate = true;
}
function _dvUncut(S){ const V = dvS(S); if(!V.pl) return; V.pl = null; const L = []; if(S.root) S.root.traverse(o => { if(o.userData.cap) L.push(o); else if(o.material) [].concat(o.material).concat(o.userData.m0 || []).forEach(m => { if(m && m.clippingPlanes) m.clippingPlanes = null; }); }); L.forEach(o => o.parent.remove(o)); if(S.R) S.R.shadowMap.needsUpdate = true; }
window.dvSec = function(k){
  const S = _dw3; if(!S || S.walk) return; const V = dvS(S); if(k && V.sec === k) k = ""; V.sec = k; if(S.opt.cut && k) window.dw3dOpt("cut"); else dvCut(S); _dw3Bar(); if(k && k !== "top"){ const a = dvPose(S); a.th = {front:-Math.PI / 2 - 0.35, back:Math.PI / 2 - 0.35, left:Math.PI - 0.35, right:-0.35}[k]; a.ph = 1.12; dvFly(S, a); } _dw3Need(); _dvRest(S);
};
window.dvSecAt = function(v, done){ const S = _dw3, V = S && dvS(S); if(!S || !V.sec || !S.bb) return; V.st = Math.max(1, Math.min(99, Number(v) || 0)); if(V.pl) V.pl.copy(dvPlane(S.bb, V.sec, V.st)); if(done) S.R.shadowMap.needsUpdate = true; _dw3Need(); if(done) _dvRest(S); };

// ── The fine frame: soft shade in the corners, and the lines ────────────────
const _DV_VS = "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
// v358: "highp" is needed. Without it a phone's graphics chip reads the depth in half precision, a computer's does not:
// the shade then falls in stripes over ceilings and floors. Each point is read at the middle of its pixel.
const _DV_POS = "uniform highp sampler2D tN,tD;uniform mat4 iP;uniform vec2 px;varying vec2 v;vec3 P(vec2 u){u=(floor(u/px)+.5)*px;float d=texture2D(tD,u).x;vec4 q=iP*vec4(u*2.-1.,d*2.-1.,1.);return q.xyz/q.w;}vec3 N(vec2 u){return texture2D(tN,u).xyz*2.-1.;}";
function _dvFx(S){
  const V = dvS(S), T = THREE; if(V.fx) return V.fx; const u = {tN:{value:null}, tD:{value:null}, tA:{value:null}, iP:{value:new T.Matrix4()}, pr:{value:new T.Vector2()}, px:{value:new T.Vector2()}, rad:{value:0.5}, far:{value:50}, k:{value:1}, ink:{value:0}, pap:{value:0}, w:{value:1}};
  const mk = (fs, o) => new T.ShaderMaterial(Object.assign({uniforms:u, vertexShader:_DV_VS, fragmentShader:fs, depthTest:false, depthWrite:false, toneMapped:false}, o));
  const ao = mk(_DV_POS + `uniform vec2 pr;uniform float rad,far;float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){float d0=texture2D(tD,v).x;if(d0>.99999){gl_FragColor=vec4(1.);return;}vec3 p=P(v);float fd=smoothstep(far,far*.55,-p.z);if(fd<=0.){gl_FragColor=vec4(1.);return;}vec3 n=normalize(N(v));float a=h(gl_FragCoord.xy)*6.2831,s=0.;vec2 r=rad*pr*.5/max(.05,-p.z);r=min(r,vec2(.18));
    for(int i=0;i<18;i++){float t=(float(i)+.5)/18.;float g=a+float(i)*2.39996;vec2 q=v+vec2(cos(g),sin(g))*r*t;vec3 e=P(q)-p;float l=length(e);s+=max(0.,dot(n,e/max(l,.0001))-.06)*smoothstep(1.,0.,l/(rad*1.6));}
    gl_FragColor=vec4(vec3(1.-min(1.,s/18.*2.1)*fd),1.);}`);
  const mul = mk(_DV_POS + `uniform sampler2D tA;uniform float k;void main(){float z=P(v).z,s=0.,w=0.;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){vec2 q=v+vec2(float(x),float(y))*px*2.;float g=1.-min(1.,abs(P(q).z-z)/(.02*abs(z)+.03));s+=texture2D(tA,q).x*g;w+=g;}float a=w>0.?s/w:1.;gl_FragColor=vec4(vec3(mix(1.,a,k)),1.);}`, {blending:T.MultiplyBlending, transparent:true});
  // a line where the surface turns or the depth jumps, measured against the plane through the point
  const ln = mk(_DV_POS + `uniform float ink,pap,w;void main(){float d0=texture2D(tD,v).x;vec3 p=P(v),n=N(v);bool sky=d0>.99999;float e=0.;for(int i=0;i<4;i++){vec2 o=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.);vec2 q=v+o*px*w;float d1=texture2D(tD,q).x;bool s1=d1>.99999;if(sky||s1){if(sky!=s1)e=1.;continue;}
    vec3 m=N(q);e=max(e,smoothstep(.25,.6,1.-dot(normalize(n),normalize(m))));float j=abs(dot(P(q)-p,normalize(n)));e=max(e,smoothstep(.012,.03,j/max(.4,-p.z))*step(.12,abs(normalize(n).z)));}
    float a=max(e*ink,pap);vec3 c=mix(vec3(1.),vec3(.09,.15,.25),pap>0.?e*ink:1.);gl_FragColor=vec4(c,a);}`, {transparent:true});
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), ao), sc = new T.Scene(); q.frustumCulled = false; sc.add(q);
  return (V.fx = {u, ao, mul, ln, q, sc, cam:new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), nm:new T.MeshNormalMaterial({side:T.FrontSide}), a:null, g:null});
}
function _dvFxFree(S){ const V = dvS(S), F = V.fx; if(!F) return; [F.ao, F.mul, F.ln, F.nm, F.g, F.a].forEach(x => x && x.dispose()); if(F.g && F.g.depthTexture) F.g.depthTexture.dispose(); V.fx = null; }
// v361: the shade in the corners went out at every step and came back at every stop, and with it the colour of a fifth of the picture.
// It stays while one moves. A phone that cannot keep the pace with it lets it go softly, once, and brings it back softly at rest.
function dvPace(P, gap){      // P: {n, s, off}; gap: milliseconds from one moving picture to the next
  if(P.off || !(gap > 0) || gap > 400){ if(gap > 400){ P.n = 0; P.s = 0; } return !P.off; } P.n = (P.n || 0) + 1; if(P.n > 4) P.s = (P.s || 0) + gap; if(P.n >= 18){ if(P.s / (P.n - 4) > 30) P.off = true; P.n = 4; P.s = 0; } return !P.off;
}
function dvFine(S){      // 0 without the fine shade … 1 with all of it
  const V = dvS(S), now = performance.now(), gap = V.ft ? now - V.ft : 0, mv = dvMoving(S), P = V.pace || (V.pace = {}); V.ft = now; if(mv && V.fmv) dvPace(P, gap); else { P.n = 0; P.s = 0; } V.fmv = mv; const to = mv && P.off ? 0 : 1;
  if(V.fq == null || _dvCalm() || gap > 1500) V.fq = to; else if(V.fq !== to){ const e = Math.max(16, gap) / 280; V.fq = to > V.fq ? Math.min(to, V.fq + e) : Math.max(to, V.fq - e); } if(V.fq !== to && !mv) setTimeout(() => { if(_dw3 === S) _dw3Need(); }, 0); return V.fq;
}
function dvPost(S, draw){
  const V = dvS(S), R = S.R, line = V.look === "line", white = V.look === "white", fine = dvFine(S), shade = fine > 0 && !S.lite && !V.noAo && V.look !== "xray" && !line; if(!shade && !line && !(white && fine > 0)) return; const T = THREE;
  try{
    const F = _dvFx(S), sz = R.getDrawingBufferSize(new T.Vector2()), w = sz.x, h = sz.y, t0 = performance.now(); if(!F.g || F.g.width !== w || F.g.height !== h){ if(F.g){ F.g.depthTexture.dispose(); F.g.dispose(); F.a.dispose(); } F.g = new T.WebGLRenderTarget(w, h, {minFilter:T.NearestFilter, magFilter:T.NearestFilter}); F.g.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); F.a = new T.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2)); }
    const hid = [], bg = S.scene.background, fog = S.scene.fog, sh = R.shadowMap.needsUpdate, au = R.autoClear, cc = new T.Color(), ca = R.getClearAlpha(); R.getClearColor(cc);
    S.scene.traverse(o => { if(!o.visible) return; const m = [].concat(o.material || [])[0]; if(o.isSprite || o.isLine || (o.isMesh && (!m || o.userData.ao || o.userData.cap || o.userData.top || m.userData.cw && !line || (m.transparent && !o.userData.keep)))){ hid.push(o); o.visible = false; } });
    F.nm.side = V.pl ? T.DoubleSide : T.FrontSide; F.nm.clippingPlanes = V.pl ? [V.pl] : null; S.scene.overrideMaterial = F.nm; S.scene.background = null; S.scene.fog = null; R.shadowMap.needsUpdate = false; R.setRenderTarget(F.g); R.setClearColor(0x8080FF, 1); R.clear(); draw(S.scene, S.cam);
    S.scene.overrideMaterial = null; S.scene.background = bg; S.scene.fog = fog; hid.forEach(o => { o.visible = true; });
    const u = F.u, out = m => { F.q.material = m; draw(F.sc, F.cam); }; u.tN.value = F.g.texture; u.tD.value = F.g.depthTexture; u.iP.value.copy(S.cam.projectionMatrixInverse); u.px.value.set(1 / w, 1 / h); u.pr.value.set(S.cam.projectionMatrix.elements[0], S.cam.projectionMatrix.elements[5]);
    if(shade){ u.rad.value = S.walk ? 0.55 : Math.max(0.5, Math.min(1.6, S.rad / 26)); u.far.value = S.walk ? 24 : S.cam.position.distanceTo(S.tgt) + S.size * 1.6; u.k.value = (white ? 1 : 0.8) * fine; u.tA.value = null; R.setRenderTarget(F.a); R.setClearColor(0xffffff, 1); R.clear(); out(F.ao); u.tA.value = F.a.texture; }
    R.setRenderTarget(null); R.autoClear = false; if(shade) out(F.mul); if(line || white){ u.ink.value = line ? 0.95 : 0.5 * fine; u.pap.value = line ? 0.86 : 0; u.w.value = Math.max(1, Math.round(Math.max(w, h) / 1500)); out(F.ln); }
    R.autoClear = au; R.setClearColor(cc, ca); R.shadowMap.needsUpdate = sh;
    if(shade && V.aoN == null){ const b = new Uint8Array(4), g = R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); V.aoN = performance.now() - t0; if(V.aoN > 900) V.noAo = true; }      // a phone too slow for it goes on without
  }catch(e){ console.warn("3d fine frame", e); V.noAo = true; V.look = V.look === "line" ? "white" : V.look; S.scene.overrideMaterial = null; try{ S.R.setRenderTarget(null); S.R.autoClear = true; }catch(x){} }
}

// ── Room names (v358) ───────────────────────────────────────────────────────
// Readable at every zoom and never one over the other: the larger room keeps its name, the others show theirs as one comes nearer
function dvNamesFit(L){      // L: [{x, y, w, h, a, on}] in points of the screen → which of them are shown
  const K = [], out = L.map(() => false); L.map((q, i) => [q, i]).sort((p, q) => q[0].a * (q[0].on ? 1.4 : 1) - p[0].a * (p[0].on ? 1.4 : 1) || p[1] - q[1]).forEach(([q, i]) => { if(K.some(k => Math.abs(k.x - q.x) < (k.w + q.w) / 2 + 3 && Math.abs(k.y - q.y) < (k.h + q.h) / 2 + 1)) return; K.push(q); out[i] = true; }); return out;
}
function dvNames(S){
  if(!S.root || S.walk) return; const H = S.cv.clientHeight || 600, W = H * S.cam.aspect, v = new THREE.Vector3(), L = [];
  S.root.traverse(o => { const q = o.userData.lb; if(!q) return; if(q.see && !q.see()){ o.visible = q.on = false; return; } v.copy(o.position); o.parent.localToWorld(v); v.applyMatrix4(S.cam.matrixWorldInverse); const z = -v.z; if(!(z > 0)){ o.visible = false; return; } const m = H * S.cam.projectionMatrix.elements[5] / 2 / z, h = Math.max(30, Math.min(66, q.h * m)); v.applyMatrix4(S.cam.projectionMatrix); o.scale.set(h / m * q.r, h / m, 1); L.push({o, x:v.x * W / 2, y:v.y * H / 2, w:h * q.r, h:h * 0.82, a:q.a, on:q.on}); });
  dvNamesFit(L).forEach((on, i) => { L[i].o.visible = on; L[i].o.userData.lb.on = on; });
}

// ── Build, open, close ──────────────────────────────────────────────────────
// What the building's cached parts share goes back as it was before anything is built or closed
function _dvClean(S){ const V = dvS(S); _dvUncut(S); _dvBare(S); if(S.root) S.root.traverse(o => { if(o.isMesh) [].concat(o.material).forEach(m => { if(m && m.userData && m.userData.ev0 != null){ m.envMapIntensity = m.userData.ev0; if(m.userData.em0 && m.emissive){ m.emissive.setHex(m.userData.em0[0]); m.emissiveIntensity = m.userData.em0[1]; m.opacity = m.userData.em0[2]; } } }); }); const L = V.l0; if(L && S.sun){ S.sun.intensity = L.si; S.sun.color.copy(L.sc); S.hemi.intensity = L.hi; S.scene.background = L.bg; V.l0 = null; } }
const _dvBuild0 = _dw3Build; _dw3Build = function(){ const S = _dw3; if(!S || S.headless || !S.R) return _dvBuild0(); _dvClean(S); _dvBuild0(); dvS(S).fog = S.scene.fog; dvDress(S); dvCut(S); if(S.walk && S.walk.B) dvRoomsUp(S); dvLight(S); };
const _dvOn0 = window.dwWalkOn; window.dwWalkOn = function(){
  const S = _dw3; if(!S || S.walk || !S.R) return; const V = dvS(S); dvHalt(S); if(V.sec){ _dvUncut(S); V.sec = ""; } _dvOn0(); const W = S.walk; if(!W) return; const el = document.getElementById("dwWk"), m = document.createElement("div"); m.className = "v3-map" + (V.mapBig ? " big" : ""); m.innerHTML = `<canvas id="dvMap" aria-label="Map: touch a place to go there"></canvas><button type="button" aria-label="Larger or smaller map" onclick="dvMapBig()">\u2922</button>`; el.appendChild(m); m.querySelector("canvas").addEventListener("pointerdown", _dvMapTap); dvMapMake(S); V.tab = ""; _dw3Bar(); _dw3Apply(); _dvRest(S);
};
dwWalkOn = window.dwWalkOn;
const _dvOff0 = window.dwWalkOff; window.dwWalkOff = function(){ const S = _dw3; if(!S || !S.walk) return; const V = dvS(S); if(V.show && !V.hop) V.show.stop = true; cancelAnimationFrame(V.zq); V.zq = 0; V.map = null; dvRoomsDown(S); V.tab = ""; _dvOff0(); dvLight(S); _dvRest(S); };
const _dvFloor0 = window.dwWalkFloor; window.dwWalkFloor = function(k){ const S = _dw3; _dvFloor0(k); if(S && S.walk){ dvMapMake(S); _dvRest(S); } };
const _dvOpen0 = window.dw3dOpen; window.dw3dOpen = async function(bl){
  if(document.getElementById("dw3d")) return; await _dvOpen0(bl); const S = _dw3; if(!S || !S.R || S.headless || dvS(S).up) return; const V = dvS(S), z = S.ov.querySelector(".dw-zm"); V.look = dwRlLite() ? "lite" : "real";
  z.classList.add("v3-zm"); z.innerHTML = `<button type="button" aria-label="Zoom in" onclick="dw3dZoom(1/1.35)">+</button><div class="v3-zs"><input type="range" id="dvZ" min="-100" max="500" step="1" value="0" aria-label="Zoom"></div><button type="button" aria-label="Zoom out" onclick="dw3dZoom(1.35)">\u2212</button><button type="button" class="v3-zl" id="dvZl" aria-label="Back to the whole picture" onclick="dvZoomBack()">1.0\u00D7</button>`;
  const r = z.querySelector("#dvZ"); r.addEventListener("input", () => { r._d = 1; dvZoomTo(Math.pow(2, Number(r.value) / 100), 1); }); r.addEventListener("change", () => { r._d = 0; _dvRest(S); });
  const r0 = S.R.render.bind(S.R); S.R.render = (sc, cam) => { if(sc === S.scene && cam === S.cam && !V.busy) dvNames(S); r0(sc, cam); if(sc !== S.scene || cam !== S.cam || V.busy) return; V.busy = true; try{ dvPost(S, r0); if(V.rec) dvRecFrame(S); } finally { V.busy = false; } }; V.r0 = r0;
  if(!S.fitR) S.fitR = S.rad; V.up = true; dvLight(S); _dw3Bar(); _dw3Apply(); _dvRest(S);
};
dw3dOpen = window.dw3dOpen;
const _dvClose0 = window.dw3dClose; window.dw3dClose = function(fromBack){
  const S = _dw3; if(S && S.R && !S.headless){ const V = dvS(S); dvHalt(S); clearTimeout(V.rs); cancelAnimationFrame(V.raf); cancelAnimationFrame(V.zq); if(typeof dvBye === "function") dvBye(S); try{ dvRoomsDown(S); _dvClean(S); _dvFxFree(S); if(V.sky) V.sky.dispose(); if(V.mt) Object.values(V.mt).forEach(m => m.dispose()); if(V.capM) V.capM.dispose(); }catch(e){ console.warn("3d close", e); } } return _dvClose0(fromBack);
};
dw3dClose = window.dw3dClose;

// v373: jsArg writes a value for HTML that is read as text (&quot;). Put on a button by setAttribute it is not
// read again, and the tap ended in an error: "Smoke, fire, water", "Drive a vehicle" and the saved views.
const _dvAct = f => String(f).replace(/&quot;/g, '"').replace(/&#0?39;|&#x27;/gi, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
// ── The bar: a row of groups, the open one above it ─────────────────────────
// The files before this one write their buttons as they always did; here they are put in groups.
const _dvBar0 = _dw3Bar; _dw3Bar = function(){
  _dvBar0(); const S = _dw3, b = document.getElementById("dw3bar"); if(!S || !S.R || !b || S.headless) return; const V = dvS(S), W = S.walk, rec = !!((W && W.mr) || V.rec), G = {}, put = (k, n) => (G[k] = G[k] || []).push(n), by = n => String(n.getAttribute("onclick") || n.getAttribute("onchange") || "");
  [...b.children].forEach(n => { if(n.classList.contains("dw3-sep")) return; const c = by(n); put(/dwWalkOn\(|dwWalkOff\(/.test(c) ? "main" : /dw3dView\(/.test(c) ? "view" : /dw3dLook\(/.test(c) ? "gone" : /dw3dOpt\('cut'\)|dw3dCutH\(/.test(c) ? "sec" : /dwWalkFloor\(|dwWalkTo\(|dwWalkTour\(|dwWalkVideo\(/.test(c) ? "go" : "show", n); });
  (G.main || []).forEach(n => { n.textContent = W ? "\u2190 Leave" : "\u{1F6B6} Walk"; n.setAttribute("aria-label", W ? "Leave the walk" : "Walk inside"); }); const btn = (on, f, lb, o) => { const e = document.createElement("button"); e.type = "button"; if(on) e.className = "on"; e.setAttribute("onclick", _dvAct(f)); e.innerHTML = lb; if(o && o.off) e.disabled = true; return e; }, tx = t => { const e = document.createElement("span"); e.className = "v3-t"; e.textContent = t; return e; };
  if(W){ put("view", tx("Lens")); Object.keys(DV_LENS).forEach(k => put("view", btn(V.lens === k, `dvLens('${k}')`, DV_LENS[k][0], {off:rec}))); put("view", tx("Eyes")); Object.keys(DV_EYE).forEach(k => put("view", btn(V.eye === k, `dvEye('${k}')`, DV_EYE[k][0]))); }
  else {
    put("view", btn(V.ortho, "dvOrtho()", "Without perspective")); put("view", btn(V.spin, "dvSpin()", "\u21BB Turn"));
    if(!S.bl && G.sec) G.sec[0].textContent = G.sec[0].textContent.replace(/^Cut /, "At "); put("sec", tx("From")); Object.keys(DV_SIDES).forEach(k => { if(k === "top" && !S.bl) return; put("sec", btn(V.sec === k, `dvSec('${k}')`, DV_SIDES[k])); });
    if(V.sec){ const r = document.createElement("input"); r.type = "range"; r.className = "dw3-cut v3-cut"; r.min = 1; r.max = 99; r.value = V.st; r.setAttribute("aria-label", "How far the cut goes in"); r.oninput = () => dvSecAt(r.value); r.onchange = () => dvSecAt(r.value, 1); put("sec", r); }
  }
  Object.keys(DV_LOOK).forEach(k => { if(k === "lite" && !dwRlOk()) return; put("look", btn(V.look === k, `dvLook('${k}')`, DV_LOOK[k], {off:rec})); }); put("look", tx("Light")); Object.keys(DV_TIME).forEach(k => put("look", btn(V.tm === k, `dvTime('${k}')`, DV_TIME[k].lb)));
  if(typeof dvBarMore === "function") dvBarMore(S, put, btn, tx);
  const T = W ? [["go", "Rooms"], ["me", "Me"], ["sim", "Systems"], ["view", "View"], ["look", "Look"], ["tool", "Tools"], ["pres", "Present"]] : [["sim", "Systems"], ["view", "View"], ["show", "Show"], ["look", "Look"], ["sec", "Section"], ["tool", "Tools"], ["pres", "Present"]], open = V.tab && G[V.tab] ? V.tab : "";
  b.textContent = ""; b.classList.add("v3-bar"); const pan = document.createElement("div"), tabs = document.createElement("div"); pan.className = "v3-pan"; tabs.className = "v3-tabs"; if(open) G[open].forEach(n => pan.appendChild(n)); (G.main || []).forEach(n => tabs.appendChild(n));
  T.forEach(([k, lb]) => { if(!G[k] || (S.sm && S.sm.dr && (k === "go" || k === "pres"))) return; const e = btn(open === k, `dvTab('${k}')`, lb); e.setAttribute("aria-expanded", open === k ? "true" : "false"); tabs.appendChild(e); }); if(open) b.appendChild(pan); b.appendChild(tabs); if(V.barH !== b.offsetHeight){ V.barH = b.offsetHeight; if(V.up) _dw3Size(); }
};
window.dvTab = function(k){ const S = _dw3; if(!S) return; const V = dvS(S); V.tab = V.tab === k ? "" : k; _dw3Bar(); _dvRest(S); };

Object.assign(window, {dvPace, dvLampPic, dvLampAt, dvLampMat, dvSunWay, dvS, dvFly, dvPose, dvHit, dvRay, dvDolly, dvZoomNow, dvZoomIn, dvFov, dvWay, dvGoTo, dvWalkPath, dvLampSpots, dvPlane, dvLight, dvMoving, dvHalt});

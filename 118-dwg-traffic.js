// Girêk — ELV Drawings (v369, v372) · vehicles that move in the walk
// ═══════════════════════════════════════════════════════════════════════════
//  1. The picture of a moving vehicle: wheels that turn, brake lamps, a plate
//     of its own, lamps in the evening, a trailer on its pin. Its shade on the
//     ground goes with it: the shadow picture of the whole site is drawn again
//     only when a vehicle has come to stand.
//  2. Traffic of every kind, and what stops it: a barrier or a gate across the
//     road. The plate camera of the barrier reads the plate; without one the
//     driver uses a card or a remote. The loop under the arm sees all of them.
//  3. The vehicles placed on the drawing (117): parked, on the road, or going
//     ahead and back. A card tells what each does and lets it go or stop.
//  Nothing real is reached. The drawing is not changed.
// ═══════════════════════════════════════════════════════════════════════════
Object.keys(VC).forEach(k => { if(VH_K[k]) return; const D = vcOf(k); VH_K[k] = [D.L, D.W, D.H, D.loop, D.lb]; });
const vcPlateNew = () => { const r = Math.random; return `${21 + Math.floor(r() * 4)} ${"ABCDEFGHJK"[Math.floor(r() * 10)]} ${10000 + Math.floor(r() * 89999)}`; };
// What drives on a road by itself: how many of a hundred
const VR_W = [["sedan", 25], ["suv1", 19], ["hatch", 15], ["pick", 10], ["jeep", 9], ["taxi", 8], ["van1", 6], ["pick1", 3], ["cross", 9], ["estate", 6], ["ev", 5], ["mini", 6], ["lux", 3], ["mpv", 4], ["coupe", 2], ["off", 3], ["van2", 4], ["bus7", 3], ["box", 2], ["flat", 1]];
function rdKind(){ let r = Math.random() * 100; for(const [k, w] of VR_W){ if((r -= w) < 0) return k; } return "sedan"; }
const rdCol = kd => /^(sedan|hatch|suv1?|jeep|pick1?|car)$/.test(kd) ? DW_PK_CAR[Math.floor(Math.random() * DW_PK_CAR.length)] : vcHex("", VC[kd] ? kd : "vanh");

// ════ THE PICTURE ═══════════════════════════════════════════════════════════
let _vrTx = null;
function _vrShade(){      // the shade under a body: dark in the middle, nothing at the edge
  if(_vrTx) return _vrTx; const c = document.createElement("canvas"); c.width = 128; c.height = 64; const g = c.getContext("2d"), D = g.createImageData(128, 64), s = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for(let j = 0; j < 64; j++) for(let i = 0; i < 128; i++){ const u = Math.abs(i - 63.5) / 63.5, v = Math.abs(j - 31.5) / 31.5; D.data[(j * 128 + i) * 4 + 3] = 235 * (1 - s(0.7, 1, u)) * (1 - s(0.5, 1, v)); } g.putImageData(D, 0, 0); return (_vrTx = new THREE.CanvasTexture(c));
}
let _vrBx = null;
function _vrBeam(){ if(_vrBx) return _vrBx; const c = document.createElement("canvas"); c.width = 128; c.height = 64; const g = c.getContext("2d"); [22, 42].forEach(y => { const q = g.createRadialGradient(46, y, 1, 46, y, 46); q.addColorStop(0, "rgba(255,244,214,.75)"); q.addColorStop(0.45, "rgba(255,240,204,.3)"); q.addColorStop(1, "rgba(255,240,204,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 64); }); return (_vrBx = new THREE.CanvasTexture(c)); }
// o.me: one that is driven: wheels that steer, an inside, clear glass
function vcRig(S, kd, col, o){
  o = o || {}; const T = THREE, D = vcOf(vcPick(kd, col)), lite = vcLite(S), pm = vcPlateMat(" ", lite), P = {}, g = new T.Group(), C = new Map(), one = new Map(), lv = o.me ? 3 : _dwRlDet > 0 ? 1 : 0, was = _dwRlDet, K = _dw3MdKit((c, q) => { const {glow, ...r} = q || {}; return new T.MeshLambertMaterial(Object.assign({color:new T.Color(c)}, r, glow ? {emissive:new T.Color(c), emissiveIntensity:0.5} : {})); }); g.rotation.order = "ZYX"; g.name = "vehicle";
  try{ _dwRlDet = Math.min(2, lv); g.add(vcAny(K, D.kd, col, {lv, op:o.op, plate:D.own === "bike" ? null : pm, parts:P})); } finally { _dwRlDet = was; }
  const q = {g, kd, col, ok:vcOpKey(o.op), D, pm, on:0, i:-1, sp:0, x:null, y:0, ax:[], wh:[], me:!!o.me, P}, lamp = /lamp|Indicator|Beacon/, cv = m => { if(m === pm) return m; if(!lamp.test(m.name || "")) return _dwRlConv(m, C); let r = one.get(m); if(!r){ r = _dwRlConv(m, new Map()); if(r === m) r = m.clone(); r.name = m.name; one.set(m, r); } return r; }, join = n => { try{ dwRlMerge(n, cv); }catch(e){ console.warn("vehicle", e); } };
  const W = P.wh || []; if(o.me) W.forEach(w => { w.h.userData.nb = 1; join(w.w); q.wh.push(w); }); else { const by = new Map(); W.forEach(w => { const p = w.h.parent, k = p.uuid + w.h.position.x.toFixed(3); let A = by.get(k); if(!A){ A = new T.Group(); A.position.set(w.h.position.x, 0, w.h.position.z); A.userData.nb = 1; p.add(A); by.set(k, A); } w.h.position.x = 0; w.h.position.z = 0; A.add(w.h); }); by.forEach(A => { join(A); q.ax.push(A); }); }
  if(P.wheel){ P.wheel.userData.nb = 1; join(P.wheel); } if(P.trl){ P.trl.userData.nb = 1; join(P.trl); } if(P.lean){ P.lean.userData.nb = 1; join(P.lean); } join(g);
  q.L = []; const ms = new Set(); g.traverse(m => { if(!m.isMesh) return; m.frustumCulled = !o.me; if(m.castShadow){ m.castShadow = false; q.L.push(m); } [].concat(m.material).forEach(x => ms.add(x)); }); q.ms = [...ms]; q.ms.forEach(m => { if(m.envMapIntensity != null) m.userData.ev0 = m.envMapIntensity; }); const nm = r => q.ms.filter(m => m.emissive && r.test(m.name || "")); q.tl = nm(/^Tail lamp/); q.rv = nm(/^Reverse lamp/); q.hl = nm(/^Headlamp/); q.iL = nm(/^Indicator left/); q.iR = nm(/^Indicator right/); q.b1 = nm(/^Beacon left/); q.b2 = nm(/^Beacon right/);
  const sm = new T.MeshBasicMaterial({map:_vrShade(), color:0x000000, transparent:true, depthWrite:false, toneMapped:false, opacity:0.62}), sh = q.sh = new T.Mesh(new T.PlaneGeometry(D.L * 1.12, D.W * 1.42), sm); sh.position.z = 0.012; sh.renderOrder = 1; g.add(sh); vcRigLight(S, q); return q;
}
function vcRigFree(S, q){ if(!q) return; S.scene.remove(q.g); q.g.traverse(o => { if(o.isMesh) o.geometry.dispose(); }); q.ms.forEach(m => m.dispose()); q.sh.material.dispose(); if(q.bm) q.bm.material.dispose(); if(q.di) q.di.t.dispose(); }
function vcRigPlate(q, pl){ if(!q || q.pl === pl) return; q.pl = pl; const n = !q.pm.map; q.pm.map = vcPlateTx(pl); if(n) q.pm.needsUpdate = true; }
// It stands: its real shadow is drawn once, and it is part of the picture like all that stands
function vcRigStill(S, c, no){ const q = c && c.g; if(!q) return; const on = !no; if(q.cast !== on){ q.cast = on; q.L.forEach(m => { m.castShadow = on; }); S.R.shadowMap.needsUpdate = true; } }
// By the time of day, and its own lamps
function vcRigLight(S, q){
  const V = dvS(S), K = DV_TIME[V.tm] || DV_TIME.noon, lite = !!S.lite, dk = V.tm === "night" || V.tm === "sunset"; q.ms.forEach(m => { if(m.userData.ev0 == null) return; if(!lite) dvLampMat(m); m.envMapIntensity = m.userData.ev0 * K.env * 0.8; }); q.dk = dk; q.sh.material.opacity = {morning:0.55, noon:0.62, sunset:0.5, night:0.42}[V.tm] || 0.6; q.lt = null; vcRigLamps(S, q, {});
}
// st: {br brakes, rv reverse, hl lamps by hand (null: by the time of day), il ir indicators, bc beacons}
function vcRigLamps(S, q, st){
  const on = st.hl == null ? q.dk : st.hl, k = [on, !!st.br, !!st.rv, !!st.il, !!st.ir, st.bc || 0].join(); if(q.lt === k) return; q.lt = k; const set = (L, c, v) => L.forEach(m => { m.emissive.set(v ? c : "#000000"); m.emissiveIntensity = v; }); set(q.hl, "#FFF1CF", on ? 1.5 : 0); set(q.tl, "#FF1208", st.br ? 1.7 : on ? 0.45 : 0); set(q.rv, "#FFFFFF", st.rv ? 1.4 : 0); set(q.iL, "#FF8A00", st.il ? 1.6 : 0); set(q.iR, "#FF8A00", st.ir ? 1.6 : 0); set(q.b1, "#2A6BFF", st.bc === 1 ? 2 : 0); set(q.b2, q.D.kd === "fork" ? "#FF9A1F" : "#FF2010", st.bc === 2 ? 2 : 0);
  if(on && !q.bm){ const T = THREE, l = q.D.big ? 11 : 9; q.bm = new T.Mesh(new T.PlaneGeometry(l, 5), new T.MeshBasicMaterial({map:_vrBeam(), transparent:true, depthWrite:false, toneMapped:false, blending:T.AdditiveBlending, opacity:0.5})); q.bm.position.set(q.D.L / 2 + l * 0.36, 0, 0.03); q.bm.renderOrder = 2; q.g.add(q.bm); } if(q.bm) q.bm.visible = on && q.dk;
}
const _vrLt0 = dvLight; dvLight = window.dvLight = function(S){ _vrLt0(S); const V = S && S.sm && S.sm.vh; if(!V || !dsW(S)) return; V.pool.forEach(q => vcRigLight(S, q)); if(S.sm.dr && S.sm.dr.rig) vcRigLight(S, S.sm.dr.rig); };
function vcRigPut(S, q, c){
  const g = q.g, D = q.D; g.position.set(c.x, c.y, dsW(S).z + (c.z || 0.045)); g.rotation.set(c.ro || 0, c.pi || 0, c.a); if(q.x != null){ const m = (c.x - q.x) * Math.cos(c.a) + (c.y - q.y) * Math.sin(c.a); if(Math.abs(m) < 4) q.sp = (q.sp + m / D.R) % 6283.185; } q.x = c.x; q.y = c.y; q.ax.forEach(A => { A.rotation.y = q.sp; }); q.wh.forEach(w => { if(w.ax === "y") w.w.rotation.y = q.sp; else w.w.rotation.z = q.sp * w.s; if(w.st) w.h.rotation.z = (c.st || 0) * w.st; }); if(q.P.trl) q.P.trl.rotation.z = c.ta || 0;
  if(!q.me){ const em = (D.kd === "pol" || D.kd === "amb" || D.kd === "fire") && c.bc, b = em ? 1 + Math.floor(Date.now() / 260) % 2 : 0; vcRigLamps(S, q, {br:c.br && !c.pk, rv:c.rev && !c.pk, bc:b, hl:c.pk ? false : null}); if(!c.pk && q.cast) vcRigStill(S, {g:q}, 1); }
}
// The car that the barrier's panel sends (98) looks like the others
_dcMk = function(S, pl){ const q = vcRig(S, "car", {[DC_CARS.ok[0]]:"#B0BEC5", [DC_CARS.blk[0]]:"#263238", [DC_CARS.unk[0]]:"#1E88E5"}[pl] || "#ECEFF1"); vcRigPlate(q, pl); q.g.userData.rig = q; return q.g; };
const _vrRid0 = _dcRid; _dcRid = function(S, o){ if(o && o.userData && o.userData.rig) vcRigFree(S, o.userData.rig); else _vrRid0(S, o); };
const _vrAt0 = _dcAt; _dcAt = function(S, c){ _vrAt0(S, c); const q = c.g && c.g.userData.rig; if(q) vcRigPut(S, q, {x:c.wx, y:c.wy, a:c.wa, z:0.02, br:c.v < 0.05, rev:c.st === "back"}); };

// ════ BARRIERS AND GATES ACROSS THE WAY ═════════════════════════════════════
const vrArm = it => ((dwMdSize(it) || {}).o || {}).boom / 1000 || 4;
function vrCut(P, A, B){ const s = [B[0] - A[0], B[1] - A[1]]; for(let i = 1; i < P.p.length; i++){ const a = P.p[i - 1], b = P.p[i], r = [b[0] - a[0], b[1] - a[1]], d = r[0] * s[1] - r[1] * s[0]; if(Math.abs(d) < 1e-9) continue; const t = ((A[0] - a[0]) * s[1] - (A[1] - a[1]) * s[0]) / d, v = ((A[0] - a[0]) * r[1] - (A[1] - a[1]) * r[0]) / d; if(t >= 0 && t <= 1 && v >= 0 && v <= 1) return P.c[i - 1] + t * Math.hypot(r[0], r[1]); } return null; }
const vrBars = S => { const c = S.sm && S.sm.f && S.sm.f.cc; return c && c.bar || []; };
// What stands across a way: [{s: where, it: a barrier | G: a gate}]
function vrStops(S, P){ const F = S.sm.f, L = [], put = (o, A, B) => { const s = vrCut(P, A, B); if(s != null) L.push(Object.assign(o, {s})); }; vrBars(S).forEach(it => { const R = _vhFr(F, it); put({it}, R.at(0, -0.2), R.at(0, vrArm(it) + 0.4)); }); (F.gt || new Map()).forEach(G => { if(G.gt !== "ped") put({G}, G.R.at(0, -G.W / 2), G.R.at(0, G.W / 2)); }); return L.sort((a, b) => a.s - b.s); }
const vrCam = (S, it, h) => dcLpr(S, it).find(C => Math.cos((Number(C.it.a) || 0) * Math.PI / 180 - h) < 0) || null;
// What dcRead wants to know of a car whose plate is at its front
const vrFace = c => { const l = VH_K[c.kd][0] / 2 - 2.27; return {wx:c.x + Math.cos(c.a) * l, wy:c.y + Math.sin(c.a) * l, wa:c.a, pl:c.pl || (c.pl = vcPlateNew())}; };
// Who drives here by himself is mostly known to the plate camera on his way
function vrPl(S, w){ for(const q of w.sp || []){ const C = q.it && dcLpr(S, q.it)[0], L = C && C.al.filter(e => !vhM(S).L.some(c => c.pl === e.p)); if(L && L.length && Math.random() < 0.8) return L[Math.floor(Math.random() * L.length)].p; } return vcPlateNew(); }
// Where it has to wait, or null
function vrHold(S, c, dt){
  if(!c.sp) return null; const L = VH_K[c.kd][0] / 2; for(const q of c.sp){ if(c.s + L > q.s - 0.25) continue; if(q.s - c.s - L > 26) return null; const B = q.it ? dcBar(S, q.it) : q.G.s; if(B.q > 0.95 && (q.it ? B.to === 1 : B.mv >= 0)) continue; const line = q.s - (q.it ? 1.7 : 2.1) - L; if(line - c.s < 0.5 && c.v < 0.1){ q.t = (q.t || 0) + dt; if(q.t > 0.8 && Date.now() > (q.at || 0)) vrAsk(S, c, q); } return Math.max(line, c.s); } return null;
}
// Its driver asks to be let through: by the plate, by a card or a remote; then the guard, then somebody turns the crank
function vrAsk(S, c, q){
  q.n = (q.n || 0) + 1; q.at = Date.now() + 9000; if(q.G){ if(q.G.s.mv > 0 || q.G.s.q === 1) return; if(q.n > 2 && gtDead(S, q.G)) gtGo(S, q.G, true, "by hand", true); else gtGo(S, q.G, true, "by remote control"); return; } const it = q.it, B = dcBar(S, it), C = vrCam(S, it, c.a), dead = _dsDead(dsSt(S, it)) || B.f.mot; B.idl = 40; if(B.to === 1) return; if(dead){ if(q.n > 2) dsBoom(S, it, true, "by hand", true); else if(q.n === 1) dsBoom(S, it, true); return; }
  if(C && q.n === 1) return dcArrive(S, Object.assign({br:true, it}, vrFace(c))); const r = vrReader(S, it); dsBoom(S, it, true, C ? "the guard knows the driver" : r ? `a good card at ${dyNm(r)}` : "by remote control");
}
// The reader or intercom that belongs to a barrier: the nearest one that no door and no gate has
function vrReader(S, it){ const c = dyXY(S.sm.f, it); return (S.sm.f.d.items || []).filter(q => vrBarOf(S, q) === it).sort((a, b) => { const d = q => { const p = dyXY(S.sm.f, q); return Math.hypot(p[0] - c[0], p[1] - c[1]); }; return d(a) - d(b); })[0] || null; }
function vrBarOf(S, r){ const F = S.sm.f; if(!/^acs_(reader|bio|icom)$/.test(r.k) || F.sets.get(r.id) || _vhGate(S, r)) return null; const p = dyXY(F, r); let b = null, m = 9; vrBars(S).forEach(it => { const c = dyXY(F, it), d = Math.hypot(c[0] - p[0], c[1] - p[1]); if(d < m){ m = d; b = it; } }); return b; }
function vrUnder(S, it){ const F = S.sm.f, V = S.sm.vh; if(!V || !V.L.length) return false; const R = _vhFr(F, it), n = vrArm(it), c0 = dyXY(F, it), L = V.L.filter(c => c.f === F.k && Math.hypot(c.x - c0[0], c.y - c0[1]) < 14); if(!L.length) return false; for(let y = 0.45; y < n; y += 0.7) for(const x of [-0.7, 0, 0.7]){ const p = R.at(x, y); if(L.some(c => vhIn(c, p[0], p[1], 0.05))) return true; } return false; }
const _vrOcc0 = dcOcc; dcOcc = window.dcOcc = function(S, it){ return _vrOcc0(S, it) || vrUnder(S, it); };
// It shuts behind the last one, or when nobody has driven in
function vrBarTick(S, dt){
  vrBars(S).forEach(it => { const B = dcBar(S, it), u = vrUnder(S, it), ok = B.to === 1 && B.auto && !B.hold && !B.f.loop; if(u){ B.cl = 0; B.idl = 0; } else if(B.vu && ok && !B.cl){ B.cl = 1.2; dcGo(S); } else if(ok && B.idl > 0 && B.q === 1 && (B.idl -= dt) <= 0) dsBoom(S, it, false, "nobody has driven in"); B.vu = u; });
}
// The car from the barrier's panel does not drive into the others
const _vrCs0 = dcCarStep; dcCarStep = window.dcCarStep = function(S, dt){ const c = dcS(S).car, V = S.sm.vh; if(c && V && c.st !== "wait"){ const k = c.st === "back" ? -1 : 1; for(let d = 2.4; d < 4; d += 0.5){ const x = c.wx + Math.cos(c.wa) * d * k, y = c.wy + Math.sin(c.wa) * d * k; if(V.L.some(o => o.f === S.sm.f.k && vhIn(o, x, y, 0.5))){ c.v = 0; return true; } } } return _vrCs0(S, dt); };
// Cars that stand in a bay are solid too
const vrBay = S => { const L = []; (S.sm.f.pk || new Map()).forEach(P => P.L.forEach(b => { if(b.s.on && !b.s.v){ const c = b.sc && b.sc.kd === (b.s.kd || b.kd) ? b.sc : (b.sc = {x:b.c[0], y:b.c[1], a:b.a, kd:b.s.kd || b.kd, col:b.s.col || b.col, bay:{P, b}}); L.push(c); } })); return L; };
const _vrMv0 = dwWkMove; dwWkMove = window.dwWkMove = function(B, x, y, dx, dy, r){ const q = _vrMv0(B, x, y, dx, dy, r), S = _dw3; if(!S || !dsW(S) || dsW(S).B !== B || !S.sm || !S.sm.f || !S.sm.f.pk || !S.sm.f.pk.size) return q; for(const c of vrBay(S)) if(Math.abs(c.x - q[0]) < 4 && Math.abs(c.y - q[1]) < 4 && vhIn(c, q[0], q[1], 0.25) && !vhIn(c, x, y, 0.2)) return [x, y]; return q; };

// ════ THE VEHICLES OF THE DRAWING ═══════════════════════════════════════════
function vrM(S){ const M = S.sm; return M.vr || (M.vr = {it:new Map(), q:[]}); }
function vrInit(S, F){
  const V = vhM(S), Z = vrM(S); (F.d.items || []).filter(it => dwVehIs(it) && (it.p || {}).sz !== "sym").forEach(it => {
    let c = Z.it.get(it.id); if(c && !c.away && !V.L.includes(c)) c = null; if(c){ if(c.out) vrShow(S, c, false); return; } const p = dyXY(F, it), kd = vcKd(it), a = (Number(it.a) || 0) * Math.PI / 180, z = dwSiteGroundZ(it, F.d) + 0.004;
    c = {id:++V.n, kd, D:vcOf(kd), col:vcHex((it.p || {}).col, kd), op:vcOp(it.p), pl:vcPlateOf(it), it, own:"it", pk:1, f:F.k, x:p[0], y:p[1], a, ta:0, z, v:0, s:0, vm:4, P:null, hold:null, stop:1, by:0, horn:0, g:null, at0:[p[0], p[1], a, 0, z]}; Z.it.set(it.id, c); V.L.push(c); if((it.p || {}).mv) vrGo(S, c);
  }); vhGo(S);
}
// The one that the drawing shows: hidden while the vehicle is somewhere else
function vrShow(S, c, on){ (S.sm.f.mv.get(c.it.id) || []).forEach(t => dsHide(t, !on)); if(S.R && S.R.shadowMap) S.R.shadowMap.needsUpdate = true; }
function vrOut(S, c){ if(c.it && !c.out){ c.out = 1; vrShow(S, c, false); } if(!c.g) _vhG(S, c); }
function vrGo(S, c){ return ((c.it.p || {}).mv === "go" ? vrRun(S, c) : vrRoad(S, c)) ? (c.pk = 0, vrOut(S, c), vhGo(S), true) : false; }
// Ahead and back, as far as the drawing says
function vrRun(S, c){ const n = _vcC(Number((c.it.p || {}).run) || 20, 2, 200) + 0.1, at = d => [c.x + Math.cos(c.a) * d, c.y + Math.sin(c.a) * d]; Object.assign(c, {P:vhPath([c.x, c.y].length ? [at(0), at(n)] : []), s:0.1, v:0, rev:false, vm:c.D.own === "fork" ? 2.4 : 3.2, way:null, sp:null, tw:0, end:null, hold:n - 0.1, ctl:(S2, q, h) => { q.hold = q.P.len - 0.1; if(q.hold - q.s > 0.1 || q.v > 0.05) return; q.tw += h; if(q.tw < 3) return; q.tw = 0; q.P = vhPath(q.P.p.slice().reverse()); q.s = 0.1; q.rev = !q.rev; }}); c.s = 0.05; return true; }
// Along the road it stands on, out at its end and in again at another
function vrLane(S, c){ const G = S.sm.f.rd; let b = null; if(G) G.L.forEach(l => { const q = vhOn(l.P, c.x, c.y); if(!q || q.d > 3.4) return; const t = Math.abs(_dvTurn(vhDir(l.P, q.s), c.a)), w = q.d + t * 1.5; if(t < 1 && (!b || w < b.w)) b = {l, s:q.s, w}; }); return b; }
function vrRoad(S, c){ const b = vrLane(S, c); return b ? vrOn(S, c, b.l, b.s, 0) : false; }
function vrOn(S, c, l, s, v){ const w = rdWay(S, l); if(!w) return false; Object.assign(c, w, {s:Math.max(c.D.L / 2, s), v, vm:(7.4 + (c.id % 5) * 0.3) * (c.D.big ? 0.75 : 1), rev:false, own:"itr", z:0, hold:null, ctl:rdCtl, end:vrAway}); vhPose(c); return true; }
function vrAway(S, c){ const G = S.sm.f.rd; if(G) G.J.forEach(j => j.use.delete(c.id)); vhOff(S, c); c.away = 1; vrM(S).q.push({c, t:3 + (c.id % 5)}); }
function vrBack(S, c){ const V = vhM(S), G = S.sm.f.rd; if(!G || !G.in.length) return false; const l = G.in[Math.floor(Math.random() * G.in.length)]; vrOn(S, c, l, 0, 4); if(V.L.some(o => o.f === c.f && vhTouch(c, o, 2))) return false; c.away = 0; V.L.push(c); _vhG(S, c); vhGo(S); return true; }
function vrStop(S, c){ c.v = 0; c.pk = 1; const G = S.sm.f.rd; if(G) G.J.forEach(j => j.use.delete(c.id)); vcRigStill(S, c); if(S.R && !S.headless) _dw3Need(); }
function vrHome(S, c){ const V = vhM(S), Z = vrM(S); Z.q = Z.q.filter(q => q.c !== c); vhOff(S, c); vrShow(S, c, true); const [x, y, a, ta, z] = c.at0; Object.assign(c, {x, y, a, ta, z, v:0, s:0, P:null, way:null, sp:null, ctl:null, end:null, rev:false, own:"it", pk:1, out:0, away:0, bay:null, d:null}); V.L.push(c); vrPick(S, c); if(S.R && !S.headless) _dw3Need(); }
// The place where a finger finds it goes with it
function vrPick(S, c){ if(S.headless || !S.R) return; const p = dvOf(S, c.it.id, dsW(S).k); if(!p) return; const co = Math.abs(Math.cos(c.a)), si = Math.abs(Math.sin(c.a)), K = VH_K[c.kd]; p.b.x = c.away ? 1e6 : c.x; p.b.y = c.y; p.h.x = (K[0] * co + K[1] * si) / 2; p.h.y = (K[0] * si + K[1] * co) / 2; }
function vrTick(S, dt){ const Z = vrM(S); vrBarTick(S, dt); Z.q = Z.q.filter(q => { if(q.c.f !== S.sm.f.k || (q.t -= dt) > 0) return true; if(vrBack(S, q.c)) return false; q.t = 2; return true; }); Z.it.forEach(c => { if(c.out && c.f === S.sm.f.k) vrPick(S, c); }); }
const vrSt = c => c.me ? "You are at its wheel" : c.away ? "Gone, it comes back in a moment" : !c.pk ? c.stop ? "Waits" : `Drives, ${Math.round(c.v * 3.6)} km/h` : c.out ? "Stands where it was left" : "Parked";
dsSys({key:"vr", init:vrInit, tick:vrTick,
  acts(S, p, r){
    const it = p.it, F = S.sm.f, b = (t, a, x, on) => r.B.push([t, "sy:vr:" + a, x == null ? "" : x, on]), c = dwVehIs(it) && vrM(S).it.get(it.id); if(c){ r.B = r.B.filter(x => x[1] !== "fail"); const m = (it.p || {}).mv; r.L.push([vrSt(c), c.pk ? "" : DS_C.ok], ...(it.k === "veh_bike" ? [] : [[`Plate ${c.pl}`, ""]])); if(!c.me && !c.away) r.B.push(["Drive it", "sy:dr:item", "", 1]); if(!c.pk) b("Stop it", "stop"); else if(!c.me && (m === "go" || (F.rd && F.rd.L.length && vrLane(S, c)))) b(m === "go" ? "Let it go ahead and back" : "Let it drive along the road", "go"); if(c.out && !c.me) b("Put it back in its place", "home"); return; }
    const B = vrBarOf(S, it); if(B){ r.L = r.L.filter(l => !/No door/.test(l[0])); r.L.push([`Opens ${dyNm(B)}`, DS_C.ok]); if(it.k === "acs_icom") b("Answer and open the barrier", "rd", "ok", 1); else { b("Good card", "rd", "ok", 1); b("Unknown card", "rd", "no"); } }
  },
  do(S, act, x, it){ const c = it && vrM(S).it.get(it.id); if(act === "rd"){ if(it) vrCard(S, it, x); return; } if(!c) return; if(act === "stop") vrStop(S, c); else if(act === "home") vrHome(S, c); else if(act === "go"){ if(!vrGo(S, c)) dsSay(S, "There is no road under it to drive along", "warn"); } },
  reset(S){ const Z = vrM(S); Z.it.forEach(c => { if(c.f === S.sm.f.k) vrShow(S, c, true); }); S.sm.vr = null; vrBars(S).forEach(it => { const B = dcBar(S, it); B.vu = false; B.idl = 0; }); vrInit(S, S.sm.f); }, free(S){ S.sm.vr = null; }});
// A card or a call at the reader of a barrier or a gate
function vrCard(S, r, x){ const nm = dyNm(r), B = vrBarOf(S, r), G = B ? null : _vhGate(S, r), D = !B && !G && S.sm.f.sets.get(r.id); if(D){ if(r.k === "acs_icom") dsCard(S, D, "icom"); else dsCard(S, D, x === "ok" ? "ok" : "unk"); return true; } if(!B && !G) return false; if(_dsDead(dsSt(S, r))){ _dsBeep(S, "no"); dsSay(S, `${nm}: no power`, "warn"); return false; } const o = B || G.it; if(x !== "ok"){ _dsBeep(S, "no"); dsLog(S, "I:" + o.id, `${dyNm(o)}: card not known at ${nm}, it stays shut`, "bad"); dsSay(S, `${dyNm(o)}: card not known at ${nm}, it stays shut`, "bad"); return false; } _dsBeep(S, "yes"); const why = r.k === "acs_icom" ? "from the intercom" : `a good card at ${nm}`; if(B){ dcBar(S, B).idl = 40; return dsBoom(S, B, true, why); } return gtGo(S, G, true, why); }
Object.assign(window, {vcRig, vcRigPut, vrStops, vrHold, vrUnder, vrBarOf, vrCard, vrInit, vrGo, vrHome, vrStop, vrBay, vcPlateNew, rdKind});
// Answers when this file has loaded.
function _dwTrafficReady(){ return true; }
